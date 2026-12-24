// Tests de los textos de sección y de la no-corrección de textos del contrato 1.0 (spec 001):
// títulos y subtítulos de `sections`, valores por defecto, cifras eliminadas, versión y docs.
// Ejecutar: node --test scripts/site-text-fields.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as schema from "../src/content/site.schema.ts";

const { validateSite, applyDefaults, formatReport } = schema;

// ---------- Ayudantes ----------
const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const MIN = (lang = "") => load(`site.min${lang}.json`);
const MAX = () => load("site.max.json");
const doc = (name) => readFileSync(fileURLToPath(new URL(`../docs/${name}`, import.meta.url)), "utf8");

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const count = (text) => [...segmenter.segment(text)].length;

// Datos mínimos válidos con cambios.
const withData = (fn, base = MIN()) => {
  fn(base);
  return base;
};
const withSections = (sections) => withData((d) => (d.sections = sections));

const errorsOf = (data) => validateSite(data).errors;
const find = (errors, path, code) => errors.find((e) => e.path === path && e.code === code);

function assertValid(data, label = "datos") {
  const r = validateSite(data);
  assert.equal(r.ok, true, `${label} deberían ser válidos: ${formatReport(r)}`);
}
function assertRejected(data, path, code) {
  const errors = errorsOf(data);
  assert.ok(
    find(errors, path, code),
    `se esperaba el error ${code} en "${path}"; salió: ${JSON.stringify(errors.map((e) => `${e.path}:${e.code}`))}`,
  );
}

const SECTIONS = ["menu", "gallery", "location", "contact"];
// Títulos neutros por idioma (RF-11); coinciden con `ui.nav` y con la documentación generada.
const NEUTRAL = {
  es: { menu: "Menú", gallery: "Galería", location: "Ubicación y horarios", contact: "Contacto" },
  en: { menu: "Menu", gallery: "Gallery", location: "Location & hours", contact: "Contact" },
  pt: { menu: "Cardápio", gallery: "Galeria", location: "Localização e horários", contact: "Contato" },
};
const LANG_FIXTURE = { es: "", en: ".en", pt: ".pt" };

// ---------- RF-1: cifras eliminadas ----------
describe("RF-1: `about.stats` ya no existe", () => {
  it("about.stats con cifras → removed_field (sin sustituto)", () => {
    const data = withData((d) => (d.about.stats = [{ value: "+14", label: "años" }]));
    const error = find(errorsOf(data), "about.stats", "removed_field");
    assert.ok(error, "se esperaba removed_field en about.stats");
    assert.ok(error.message.length > 0);
  });
  it("about.stats vacío también se rechaza (el campo ya no existe)", () => {
    assertRejected(withData((d) => (d.about.stats = [])), "about.stats", "removed_field");
  });
  it("applyDefaults no inventa cifras: `about` no trae `stats`", () => {
    assert.equal("stats" in applyDefaults(MIN()).about, false);
  });
});

// ---------- RF-11: títulos y subtítulos de sección ----------
describe("RF-11: títulos y subtítulos de sección", () => {
  it("las cuatro secciones aceptan título y subtítulo", () => {
    const sections = Object.fromEntries(SECTIONS.map((s) => [s, { title: `Título ${s}`, subtitle: `Subtítulo ${s}` }]));
    assertValid(withSections(sections));
  });
  it("título sin subtítulo, y subtítulo sin título, son válidos", () => {
    assertValid(withSections({ menu: { title: "La carta" } }));
    assertValid(withSections({ menu: { subtitle: "Todo hecho al momento" } }));
  });
  for (const section of SECTIONS) {
    for (const [field, max] of [["title", 80], ["subtitle", 200]]) {
      const path = `sections.${section}.${field}`;
      const build = (text) => withSections({ [section]: { [field]: text } });
      it(`${path}: ${max} caracteres es válido; ${max + 1}, too_long`, () => {
        assertValid(build("x".repeat(max)));
        assertRejected(build("x".repeat(max + 1)), path, "too_long");
      });
      it(`${path}: salto de línea → line_break; vacío o espacios → empty`, () => {
        assertRejected(build("a\nb"), path, "line_break");
        assertRejected(build(""), path, "empty");
        assertRejected(build("  "), path, "empty");
      });
    }
  }
  it("un emoji o una tilde combinada cuentan 1 en título y subtítulo", () => {
    assertValid(withSections({ menu: { title: "😀".repeat(80), subtitle: "e\u0301".repeat(200) } }));
    assertRejected(withSections({ menu: { title: "😀".repeat(81) } }), "sections.menu.title", "too_long");
    assertRejected(withSections({ menu: { subtitle: "e\u0301".repeat(201) } }), "sections.menu.subtitle", "too_long");
  });
  it("un texto enviado como número → invalid_type", () => {
    assertRejected(withSections({ menu: { title: 5 } }), "sections.menu.title", "invalid_type");
  });
  it("el mensaje de too_long está en español y nombra el campo, el máximo y el largo real", () => {
    const error = find(errorsOf(withSections({ menu: { title: "x".repeat(81) } })), "sections.menu.title", "too_long");
    assert.match(error.message, /sections\.menu\.title/);
    assert.match(error.message, /80/);
    assert.match(error.message, /81/);
  });
  it("las secciones eliminadas (services, products, testimonials) y desconocidas → unrecognized_field", () => {
    for (const key of ["services", "products", "testimonials", "blog"]) {
      assertRejected(withSections({ [key]: { title: "x" } }), `sections.${key}`, "unrecognized_field");
    }
  });
});

// ---------- RF-11: valores por defecto ----------
describe("RF-11: títulos neutros en es/en/pt y subtítulos sin valor por defecto", () => {
  it("DEFAULT_SECTION_TITLES tiene exactamente las cuatro claves menu, gallery, location y contact", () => {
    assert.deepEqual(Object.keys(schema.DEFAULT_SECTION_TITLES).sort(), [...SECTIONS].sort());
  });
  for (const [language, titles] of Object.entries(NEUTRAL)) {
    it(`sin el campo sections, cada sección resuelve su título neutro en ${language} y ningún subtítulo`, () => {
      const site = applyDefaults(MIN(LANG_FIXTURE[language]));
      assert.equal(site.language, language);
      for (const section of SECTIONS) {
        // min.en trae título y subtítulo propios de location (prueba RF-2 de la 003: sin datos no hay sección)
        if (language === "en" && section === "location") continue;
        assert.equal(site.sections[section].title, titles[section], `${language}/${section}`);
        assert.equal(site.sections[section].subtitle, undefined);
      }
    });
  }
  it("un título propio reemplaza al neutro y el subtítulo se conserva", () => {
    const site = applyDefaults(withSections({ menu: { title: "Nuestra carta", subtitle: "Hecho a mano" } }));
    assert.equal(site.sections.menu.title, "Nuestra carta");
    assert.equal(site.sections.menu.subtitle, "Hecho a mano");
    assert.equal(site.sections.gallery.title, "Galería");
  });
  it("un subtítulo sin título usa el título neutro", () => {
    const site = applyDefaults(withSections({ contact: { subtitle: "Escribinos" } }));
    assert.equal(site.sections.contact.title, "Contacto");
    assert.equal(site.sections.contact.subtitle, "Escribinos");
  });
  it("applyDefaults no modifica los datos de entrada", () => {
    const data = withSections({ menu: { title: " La carta " } });
    const copy = structuredClone(data);
    applyDefaults(data);
    assert.deepEqual(data, copy);
  });
});

// ---------- RF-9, RF-10, RF-11: secciones omitidas ----------
describe("RF-11: textos de una sección que no se muestra", () => {
  it("título y subtítulo de galería y ubicación sin sus datos → datos válidos", () => {
    const data = withSections({ gallery: { title: "Fotos", subtitle: "Sin fotos" }, location: { title: "Dónde", subtitle: "Sin datos" } });
    assert.equal(data.gallery, undefined);
    assert.equal(data.location, undefined);
    assertValid(data);
  });
  it("sections vacío, o con secciones vacías → datos válidos", () => {
    assertValid(withSections({}));
    assertValid(withSections({ menu: {}, gallery: {}, location: {}, contact: {} }));
  });
});

// ---------- Sin recortes ni correcciones ----------
describe("No se corrige ni se recorta nada", () => {
  it("espacios al principio y al final se aceptan y se conservan", () => {
    const data = withSections({ menu: { title: " La carta ", subtitle: " Del día " } });
    const copy = structuredClone(data);
    assertValid(data);
    assert.deepEqual(data, copy);
    assert.equal(applyDefaults(data).sections.menu.title, " La carta ");
  });
  it("un texto con solo signos o emojis se acepta", () => {
    assertValid(withSections({ menu: { title: "★★★", subtitle: "!!!" } }));
  });
  it("títulos repetidos entre secciones se aceptan", () => {
    assertValid(withSections({ menu: { title: "Contacto" }, contact: { title: "Contacto" } }));
  });
  it("un dato inválido no se corrige: la entrada queda igual", () => {
    const data = withSections({ menu: { title: "x".repeat(81) } });
    const copy = structuredClone(data);
    validateSite(data);
    assert.deepEqual(data, copy);
  });
});

// ---------- RF-12: forma de los errores ----------
describe("RF-12: errores de los textos de sección", () => {
  it("cada error trae ruta, código estable y mensaje en español, sumados al resto en una lista", () => {
    const data = withData((d) => {
      delete d.name;
      d.sections = { menu: { title: "x".repeat(81) }, gallery: { subtitle: "  " }, contact: { title: "a\nb" } };
    });
    const r = validateSite(data);
    assert.equal(r.ok, false);
    const codes = r.errors.map((e) => `${e.path}:${e.code}`);
    for (const expected of ["name:required", "sections.menu.title:too_long", "sections.gallery.subtitle:empty", "sections.contact.title:line_break"]) {
      assert.ok(codes.includes(expected), `falta ${expected}; salió ${JSON.stringify(codes)}`);
    }
    for (const e of r.errors) {
      assert.equal(typeof e.path, "string");
      assert.match(e.code, /^[a-z_]+$/);
      assert.ok(e.message.length > 0 && /[a-záéíóúñ]/i.test(e.message));
    }
    const text = formatReport(r);
    for (const e of r.errors) assert.ok(text.includes(e.path) && text.includes(e.code));
  });
  it("todos los códigos que emiten los textos de sección están documentados", () => {
    const documented = new Set(schema.ERROR_CODES.map((e) => e.code));
    const data = withData((d) => {
      d.about.stats = [];
      d.sections = { menu: { title: 5, extra: 1 }, gallery: { title: "" }, location: { subtitle: "x".repeat(201) }, contact: { title: "a\nb" }, extra: {} };
    });
    const errors = errorsOf(data);
    assert.ok(errors.length >= 6);
    for (const e of errors) assert.ok(documented.has(e.code), `código sin documentar: ${e.code}`);
  });
  it("un campo no previsto en una sección → unrecognized_field", () => {
    assertRejected(withSections({ menu: { title: "a", footer: "b" } }), "sections.menu.footer", "unrecognized_field");
  });
  it("sections que no es un objeto → invalid_type", () => {
    assertRejected(withData((d) => (d.sections = "Menú")), "sections", "invalid_type");
  });
});

// ---------- RF-1, RF-13: versión 1.0 y fixtures ----------
describe("RF-1, RF-13: versión 1.0 y variantes mínima y máxima", () => {
  it("la versión del contrato es 1.2", () => {
    assert.equal(schema.SCHEMA_VERSION, "1.2");
    assert.equal(validateSite(MIN()).schemaVersion, "1.2");
  });
  it("el registro de cambios abre con la 1.2 (después la 1.1 y la 1.0), con cambios descritos", () => {
    assert.deepEqual(schema.CHANGELOG.map((e) => e.version), ["1.2", "1.1", "1.0"]);
    assert.equal(schema.CHANGELOG[0].version, "1.2");
    assert.ok(schema.CHANGELOG[0].changes.length >= 1);
  });
  it("la variante mínima no trae `sections` y es válida en los tres idiomas", () => {
    for (const suffix of Object.values(LANG_FIXTURE)) {
      const min = MIN(suffix);
      // excepción: min.en trae solo `sections.location` para probar RF-2 de la 003 (sin datos no se dibuja)
      if (suffix === ".en") assert.deepEqual(Object.keys(min.sections), ["location"]);
      else assert.equal(min.sections, undefined);
      assertValid(min, `min${suffix}`);
    }
  });
  it("la variante máxima trae las cuatro secciones con título de 80 y subtítulo de 200 caracteres", () => {
    for (const suffix of Object.values(LANG_FIXTURE)) {
      const max = load(`site.max${suffix}.json`);
      assertValid(max, `max${suffix}`);
      for (const section of SECTIONS) {
        assert.equal(count(max.sections[section].title), 80, `título de ${section}${suffix}`);
        assert.equal(count(max.sections[section].subtitle), 200, `subtítulo de ${section}${suffix}`);
      }
    }
  });
  it("la variante máxima no trae cifras", () => {
    assert.equal(MAX().about.stats, undefined);
  });
});

// ---------- RF-12: documentación generada ----------
describe("RF-12: documentación de los textos de sección", () => {
  const json = () => JSON.parse(doc("site.schema.json"));
  it("el JSON Schema describe cada sección con título y subtítulo, y los deja opcionales", () => {
    const j = json();
    const sections = j.properties.sections.properties;
    assert.deepEqual(Object.keys(sections).sort(), [...SECTIONS].sort());
    for (const section of SECTIONS) {
      const node = sections[section];
      assert.ok(node.description?.length > 10, `sections.${section} sin descripción`);
      assert.match(node.properties.title.description, /80/);
      assert.match(node.properties.subtitle.description, /200/);
    }
    assert.ok(!j.required.includes("sections"), "sections es opcional");
  });
  it("el JSON Schema ya no tiene `about.stats`", () => {
    assert.equal(json().properties.about.properties.stats, undefined);
  });
  it("el Markdown declara 1.2, lista cada campo y los títulos neutros en los tres idiomas", () => {
    const md = doc("site-schema.md");
    assert.ok(md.includes("Versión del contrato: 1.2"));
    assert.ok(!md.includes("about.stats[]"), "about.stats[] ya no debe documentarse como campo");
    for (const section of SECTIONS) {
      assert.ok(md.includes(`sections.${section}.title`), `falta sections.${section}.title`);
      assert.ok(md.includes(`sections.${section}.subtitle`), `falta sections.${section}.subtitle`);
    }
    for (const titles of Object.values(NEUTRAL)) {
      for (const title of Object.values(titles)) assert.ok(md.includes(`"${title}"`), `falta el valor por defecto "${title}"`);
    }
  });
});
