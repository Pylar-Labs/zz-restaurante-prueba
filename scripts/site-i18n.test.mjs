// Tests del idioma de la interfaz (spec 001, contrato 1.0): campo `language`, traducciones, modo del
// botón de los platos, valores por defecto por idioma y modo, fixtures y documentación.
// Ejecutar: node --test scripts/site-i18n.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as schema from "../src/content/site.schema.ts";
import { LANGUAGES, UI_TEXT, fill } from "../src/content/ui-text.ts";

const { validateSite, applyDefaults, formatReport } = schema;

// ---------- Ayudantes ----------
const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const doc = (name) => readFileSync(fileURLToPath(new URL(`../docs/${name}`, import.meta.url)), "utf8");
const MIN = () => load("site.min.json");

const withLanguage = (language, base = MIN) => {
  const data = base();
  data.language = language;
  return data;
};
const withMode = (language, mode, ctaLabel) => {
  const data = withLanguage(language);
  if (mode !== undefined) data.menu.buttonMode = mode;
  if (ctaLabel !== undefined) data.menu.ctaLabel = ctaLabel;
  return data;
};
const errorsOf = (data) => validateSite(data).errors;
const find = (errors, path, code) => errors.find((e) => e.path === path && e.code === code);

function assertValid(data, label = "datos") {
  const r = validateSite(data);
  assert.equal(r.ok, true, `${label} deberían ser válidos: ${formatReport(r)}`);
}

// Recorre un objeto de traducciones y devuelve { "nav.home": "Inicio", ... }.
function flatten(node, prefix = "", out = {}) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object") flatten(value, path, out);
    else out[path] = value;
  }
  return out;
}
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const MODES = ["reservar", "pedir", "consultar"];
const SECTIONS = ["menu", "gallery", "location", "contact"];
const ES_TITLES = { menu: "Menú", gallery: "Galería", location: "Ubicación y horarios", contact: "Contacto" };

// ---------- RF-11: valores permitidos ----------
describe("RF-11: campo `language`", () => {
  it("los idiomas incluidos son es, en y pt", () => {
    assert.deepEqual([...LANGUAGES], ["es", "en", "pt"]);
    assert.deepEqual(Object.keys(UI_TEXT).sort(), ["en", "es", "pt"]);
  });
  for (const language of ["es", "en", "pt"]) {
    it(`"${language}" es válido`, () => assertValid(withLanguage(language)));
  }
  it("sin el campo es válido", () => {
    const data = MIN();
    delete data.language;
    assertValid(data);
  });
});

describe("RF-11: idioma no incluido", () => {
  for (const bad of ["fr", "EN", "Es", "pt-BR", "en-US", " en", "en ", "", "español", "xx"]) {
    it(`${JSON.stringify(bad)} → unknown_language en "language" con los valores permitidos`, () => {
      const r = validateSite(withLanguage(bad));
      assert.equal(r.ok, false);
      const error = find(r.errors, "language", "unknown_language");
      assert.ok(error, `salió ${JSON.stringify(r.errors.map((e) => `${e.path}:${e.code}`))}`);
      assert.deepEqual(error.expected, ["es", "en", "pt"]);
      assert.match(error.message, /language/);
      assert.match(error.message, /idioma/);
    });
  }
  it("no corrige el valor: la entrada queda igual", () => {
    const data = withLanguage("EN");
    const copy = structuredClone(data);
    validateSite(data);
    assert.deepEqual(data, copy);
  });
  it("formatReport lista los valores permitidos", () => {
    assert.match(formatReport(validateSite(withLanguage("fr"))), /es, en, pt/);
  });
});

describe("RF-11: language que no es un texto", () => {
  for (const bad of [null, 5, 0, true, false, [], ["en"], {}, { code: "en" }]) {
    it(`${JSON.stringify(bad)} → invalid_type en "language"`, () => {
      const errors = errorsOf(withLanguage(bad));
      assert.ok(find(errors, "language", "invalid_type"), `salió ${JSON.stringify(errors.map((e) => `${e.path}:${e.code}`))}`);
      assert.equal(find(errors, "language", "unknown_language"), undefined);
    });
  }
});

// ---------- RF-12: forma de los errores ----------
describe("RF-12: el error del idioma se suma a los demás en una lista", () => {
  it("language inválido junto con otros errores", () => {
    const data = withLanguage("fr");
    delete data.name;
    data.extra = 1;
    const codes = errorsOf(data).map((e) => `${e.path}:${e.code}`);
    for (const expected of ["language:unknown_language", "name:required", "extra:unrecognized_field"]) {
      assert.ok(codes.includes(expected), `falta ${expected}; salió ${JSON.stringify(codes)}`);
    }
  });
  it("unknown_language y unknown_button_mode están documentados entre los códigos de error", () => {
    for (const code of ["unknown_language", "unknown_button_mode"]) {
      const entry = schema.ERROR_CODES.find((e) => e.code === code);
      assert.ok(entry && entry.meaning.length > 10, code);
    }
  });
  it("el informe es JSON puro y trae la versión 1.1", () => {
    const r = validateSite(withLanguage("fr"));
    assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
    assert.equal(r.schemaVersion, "1.1");
  });
});

// ---------- RF-14: versión ----------
describe("RF-14: contrato 1.0", () => {
  it("la versión es 1.1 y el registro de cambios abre con ella", () => {
    assert.equal(schema.SCHEMA_VERSION, "1.1");
    assert.equal(schema.CHANGELOG[0].version, "1.1");
    assert.ok(schema.CHANGELOG[0].changes.length >= 1);
  });
});

// ---------- RF-11: sin `language` la web va en español ----------
describe("RF-11: sin `language` se usa el español", () => {
  const noLang = () => {
    const d = MIN();
    delete d.language;
    return d;
  };
  it("applyDefaults usa el español y sus textos", () => {
    const site = applyDefaults(noLang());
    assert.equal(site.language, "es");
    assert.deepEqual(site.ui, UI_TEXT.es);
  });
  it("los títulos neutros, el modo y la etiqueta son los del español", () => {
    const site = applyDefaults(noLang());
    for (const section of SECTIONS) assert.equal(site.sections[section].title, ES_TITLES[section], section);
    assert.equal(site.menu.buttonMode, "consultar");
    assert.equal(site.menu.ctaLabel, "Consultar por WhatsApp");
  });
  it("DEFAULT_SECTION_TITLES conserva los títulos neutros en español", () => {
    assert.deepEqual({ ...schema.DEFAULT_SECTION_TITLES }, ES_TITLES);
  });
  it("`es` explícito da lo mismo que sin el campo", () => {
    const implicit = applyDefaults(noLang());
    const explicit = applyDefaults(withLanguage("es"));
    assert.deepEqual({ ...explicit, language: undefined }, { ...implicit, language: undefined });
  });
});

// ---------- RF-5, RF-11: valores por defecto por idioma y modo ----------
describe("RF-5, RF-11: valores por defecto según el idioma y el modo", () => {
  for (const language of ["es", "en", "pt"]) {
    it(`${language}: applyDefaults resuelve el idioma y sus textos`, () => {
      const site = applyDefaults(withLanguage(language));
      assert.equal(site.language, language);
      assert.deepEqual(site.ui, UI_TEXT[language]);
    });
    it(`${language}: los títulos neutros son los de ese idioma`, () => {
      const site = applyDefaults(withLanguage(language));
      for (const section of SECTIONS) assert.equal(site.sections[section].title, UI_TEXT[language].nav[section], section);
    });
    it(`${language}: sin modo, es consultar y la etiqueta es la de ese idioma`, () => {
      const site = applyDefaults(withLanguage(language));
      assert.equal(site.menu.buttonMode, "consultar");
      assert.equal(site.menu.ctaLabel, UI_TEXT[language].catalog.consultar);
    });
    for (const mode of MODES) {
      it(`${language}/${mode}: la etiqueta por defecto es la del modo en ese idioma`, () => {
        const site = applyDefaults(withMode(language, mode));
        assert.equal(site.menu.buttonMode, mode);
        assert.equal(site.menu.ctaLabel, UI_TEXT[language].catalog[mode]);
      });
    }
    it(`${language}: lo que escribe el cliente tiene prioridad y no se traduce`, () => {
      const data = withMode(language, "pedir", "Pedir ya");
      data.sections = { menu: { title: "Nuestra carta", subtitle: "Todo casero" } };
      const site = applyDefaults(data);
      assert.equal(site.sections.menu.title, "Nuestra carta");
      assert.equal(site.sections.menu.subtitle, "Todo casero");
      assert.equal(site.menu.ctaLabel, "Pedir ya");
      assert.equal(site.sections.gallery.title, UI_TEXT[language].nav.gallery);
    });
    it(`${language}: las etiquetas de los tres modos son distintas entre sí`, () => {
      assert.equal(new Set(MODES.map((m) => UI_TEXT[language].catalog[m])).size, 3);
    });
  }
  it("no modifica los datos de entrada", () => {
    const data = withMode("pt", "reservar");
    const copy = structuredClone(data);
    applyDefaults(data);
    assert.deepEqual(data, copy);
  });
});

// ---------- RF-5: modo del botón ----------
describe("RF-5: modo del botón", () => {
  for (const mode of MODES) it(`"${mode}" es válido`, () => assertValid(withMode("es", mode)));
  for (const bad of ["Reservar", "order", "", " pedir", "reservar "]) {
    it(`${JSON.stringify(bad)} → unknown_button_mode con los tres valores`, () => {
      const error = find(errorsOf(withMode("es", bad)), "menu.buttonMode", "unknown_button_mode");
      assert.ok(error);
      assert.deepEqual(error.expected, ["reservar", "pedir", "consultar"]);
    });
  }
});

// ---------- RF-5, RF-11: lang y mensajes ----------
describe("RF-5, RF-11: atributo de idioma y mensajes de WhatsApp", () => {
  it("htmlLang es es, en y pt-BR", () => {
    assert.equal(UI_TEXT.es.htmlLang, "es");
    assert.equal(UI_TEXT.en.htmlLang, "en");
    assert.equal(UI_TEXT.pt.htmlLang, "pt-BR");
  });
  for (const language of ["es", "en", "pt"]) {
    it(`${language}: el mensaje general lleva {name} y el de cada modo lleva {dish}`, () => {
      const m = UI_TEXT[language].message;
      assert.deepEqual(Object.keys(m).sort(), ["consultar", "general", "pedir", "reservar"]);
      assert.deepEqual(placeholders(m.general), ["name"]);
      for (const mode of MODES) assert.deepEqual(placeholders(m[mode]), ["dish"], mode);
    });
    it(`${language}: los tres mensajes por modo son distintos`, () => {
      assert.equal(new Set(MODES.map((m) => UI_TEXT[language].message[m])).size, 3);
    });
  }
  it("fill rellena los marcadores sin interpretar caracteres especiales", () => {
    assert.equal(fill("Hola {name}!", { name: "Café $& \"Ñandú\" 😀" }), 'Hola Café $& "Ñandú" 😀!');
    assert.equal(fill("{name} y {name}", { name: "A" }), "A y A");
    assert.equal(fill("Sin marcadores", { name: "A" }), "Sin marcadores");
    assert.equal(fill("Hola {dish}", {}), "Hola {dish}");
  });
  it("los mensajes por modo salen rellenados en cada idioma", () => {
    assert.equal(fill(UI_TEXT.es.message.general, { name: "Sabores del Norte" }), "Hola Sabores del Norte, quiero hacer una consulta");
    assert.equal(fill(UI_TEXT.es.message.reservar, { dish: "Milanesa" }), "Hola, quiero reservar: Milanesa");
    assert.equal(fill(UI_TEXT.en.message.pedir, { dish: "Pie" }), "Hello, I would like to order: Pie");
    assert.equal(fill(UI_TEXT.pt.message.consultar, { dish: "Feijoada" }), "Olá, tenho uma dúvida sobre: Feijoada");
  });
});

// ---------- RF-14: las traducciones están completas ----------
describe("RF-14: los tres idiomas tienen los mismos textos", () => {
  const es = flatten(UI_TEXT.es);
  it("el español trae 25 textos más el atributo de idioma", () => {
    assert.equal(Object.keys(es).length, 26);
  });
  it("place.* existe y no está vacío en es, en y pt", () => {
    for (const language of ["es", "en", "pt"]) {
      const flat = flatten(UI_TEXT[language]);
      for (const key of ["hours", "address", "directions", "mapTitle"]) {
        assert.ok(flat[`place.${key}`]?.trim(), `${language}: place.${key}`);
      }
    }
  });
  it("incluye las claves nuevas: nav del restaurante, catalog y message por modo", () => {
    for (const key of ["nav.menu", "nav.gallery", "nav.location", "nav.contact", ...MODES.map((m) => `catalog.${m}`), ...MODES.map((m) => `message.${m}`), "message.general"]) {
      assert.ok(key in es, key);
    }
    for (const old of ["nav.services", "nav.products", "nav.testimonials", "catalog.cta", "message.product"]) {
      assert.ok(!(old in es), `${old} ya no existe`);
    }
  });
  for (const language of ["en", "pt"]) {
    const other = flatten(UI_TEXT[language]);
    it(`${language}: mismas claves que el español`, () => {
      assert.deepEqual(Object.keys(other).sort(), Object.keys(es).sort());
    });
    it(`${language}: ningún texto vacío`, () => {
      for (const [key, value] of Object.entries(other)) {
        assert.equal(typeof value, "string", key);
        assert.ok(value.trim() !== "", `${key} está vacío`);
      }
    });
    it(`${language}: mismos marcadores que el español`, () => {
      for (const key of Object.keys(es)) assert.deepEqual(placeholders(other[key]), placeholders(es[key]), key);
    });
    it(`${language}: no repite el texto en español, salvo palabras iguales en ambos idiomas`, () => {
      for (const key of Object.keys(es)) {
        if (key === "htmlLang" || key === "aria.dishButton") continue; // plantilla solo de marcadores, igual en los tres
        assert.notEqual(other[key], es[key], `${key} quedó sin traducir ("${es[key]}")`);
      }
    });
  }
  it("el atributo de idioma es distinto en cada idioma", () => {
    assert.equal(new Set(["es", "en", "pt"].map((l) => UI_TEXT[l].htmlLang)).size, 3);
  });
  it("pt `aria.openMenu` no choca con el «Menu» de en", () => {
    assert.equal(UI_TEXT.pt.aria.openMenu, "Abrir navegação");
    assert.notEqual(UI_TEXT.pt.aria.openMenu, UI_TEXT.en.nav.menu);
  });
});

// ---------- RF-14, RF-15: etiqueta accesible de la barra de categorías del menú ----------
describe("RF-14, RF-15: aria.menuCategories", () => {
  it("existe como texto en es, en y pt", () => {
    for (const language of ["es", "en", "pt"]) {
      assert.equal(typeof UI_TEXT[language].aria.menuCategories, "string", language);
      assert.ok(UI_TEXT[language].aria.menuCategories.trim() !== "", language);
    }
  });
  it("en pt contiene «cardápio»", () => {
    assert.match(UI_TEXT.pt.aria.menuCategories, /cardápio/);
  });
});

// ---------- RF-13: datos de ejemplo ----------
describe("RF-13: fixtures por idioma y modo", () => {
  const cases = [
    ["site.min.json", "es"],
    ["site.min.en.json", "en"],
    ["site.min.pt.json", "pt"],
    ["site.max.json", "es"],
    ["site.max.en.json", "en"],
    ["site.max.pt.json", "pt"],
    ["site.price.ars.en.json", "en"],
    ["site.price.ars.pt.json", "pt"],
    ["site.price.clp.es.json", "es"],
    ["site.price.mxn.es.json", "es"],
    ["site.price.usd.es.json", "es"],
    ["site.mode.pedir.en.json", "en", "pedir"],
    ["site.mode.reservar.pt.json", "pt", "reservar"],
  ];
  for (const [name, language, mode] of cases) {
    it(`${name} es válido y trae language "${language}"`, () => {
      const data = load(name);
      assertValid(data, name);
      assert.equal(data.language, language);
      if (mode) assert.equal(data.menu.buttonMode, mode);
    });
  }
  for (const [name, language, mode] of cases.filter((c) => c[2])) {
    it(`${name}: la etiqueta y el mensaje salen del modo "${mode}" en ${language}`, () => {
      const site = applyDefaults(load(name));
      assert.equal(site.menu.ctaLabel, UI_TEXT[language].catalog[mode]);
      assert.deepEqual(placeholders(site.ui.message[mode]), ["dish"]);
    });
  }
  it("site.max.* traen etiqueta propia, que gana a la del modo", () => {
    for (const name of ["site.max.json", "site.max.en.json", "site.max.pt.json"]) {
      const data = load(name);
      assert.equal(applyDefaults(data).menu.ctaLabel, data.menu.ctaLabel, name);
    }
  });
});

// ---------- RF-12: documentación generada ----------
describe("RF-12: documentación del idioma y del modo", () => {
  it("el JSON Schema lista los tres idiomas y los tres modos, y los deja opcionales", () => {
    const json = JSON.parse(doc("site.schema.json"));
    assert.deepEqual(json.properties.language.enum, ["es", "en", "pt"]);
    assert.ok(json.properties.language.description?.length > 20);
    assert.ok(!json.required.includes("language"));
    assert.deepEqual(json.properties.menu.properties.buttonMode.enum, MODES);
    assert.ok(!json.properties.menu.required.includes("buttonMode"));
  });
  it("el Markdown declara 1.1, el campo, los errores y los valores por defecto de cada idioma", () => {
    const md = doc("site-schema.md");
    assert.ok(md.includes("Versión del contrato: 1.1"));
    assert.ok(md.includes("`language`"));
    assert.ok(md.includes("unknown_language"));
    assert.ok(md.includes("unknown_button_mode"));
    for (const language of ["es", "en", "pt"]) {
      assert.ok(md.includes(`"${UI_TEXT[language].nav.menu}"`), `falta el título por defecto de ${language}`);
      for (const mode of MODES) {
        assert.ok(md.includes(`"${UI_TEXT[language].catalog[mode]}"`), `falta la etiqueta ${mode} de ${language}`);
      }
    }
  });
});

describe("S4 (008): aria.dishButton", () => {
  it("lleva {label} y {dish} en es, en y pt", () => {
    for (const language of ["es", "en", "pt"]) {
      assert.deepEqual(placeholders(UI_TEXT[language].aria.dishButton), ["dish", "label"], language);
    }
  });
});
