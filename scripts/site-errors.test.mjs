// Spec 001 (contrato 1.0), RF-12: el informe de validación es completo. Una lista que excede su máximo no oculta los errores de sus
// elementos, y ningún error oculta a otro independiente.
// Ejecutar: node --test scripts/site-errors.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { ERROR_CODES, formatReport, siteSchema, validateSite } from "../src/content/site.schema.ts";

const FIXTURES = join(fileURLToPath(new URL(".", import.meta.url)), "fixtures");
const load = (name) => JSON.parse(readFileSync(join(FIXTURES, name), "utf8"));
const MAX = () => load("site.max.json");
const MIN = () => load("site.min.json");

const errorsOf = (data) => validateSite(data).errors;
const has = (errors, path, code) => errors.some((e) => e.path === path && e.code === code);
const dump = (errors) => JSON.stringify(errors.map((e) => `${e.path}:${e.code}`));

// Las cuatro listas con máximo (`LIST_LIMITS`). `bad` estropea un elemento; `badPath`/`badCode` dicen qué error esperar.
// `extra` fabrica el elemento que sobra (por defecto, un clon del último).
const LISTS = [
  {
    path: "about.highlights",
    max: 5,
    get: (d) => d.about.highlights,
    set: (d, value) => (d.about.highlights = value),
    bad: () => "h".repeat(41),
    badPath: (i) => `about.highlights[${i}]`,
    badCode: "too_long",
  },
  {
    path: "menu.categories",
    max: 12,
    get: (d) => d.menu.categories,
    set: (d, value) => (d.menu.categories = value),
    // La categoría que sobra lleva nombre y plato propios para no provocar repetidos.
    extra: () => ({ name: "Categoría extra", dishes: [{ id: "plato-extra", name: "Plato extra" }] }),
    bad: (el) => ({ ...el, name: "N".repeat(41) }),
    badPath: (i) => `menu.categories[${i}].name`,
    badCode: "too_long",
  },
  {
    path: "schedule",
    max: 7,
    get: (d) => d.schedule,
    set: (d, value) => (d.schedule = value),
    bad: (el) => ({ ...el, hours: "h".repeat(81) }),
    badPath: (i) => `schedule[${i}].hours`,
    badCode: "too_long",
  },
  {
    path: "gallery",
    max: 12,
    get: (d) => d.gallery,
    set: (d, value) => (d.gallery = value),
    bad: (el) => ({ ...el, url: "ftp://x" }),
    badPath: (i) => `gallery[${i}].url`,
    badCode: "invalid_url",
  },
];
const [HIGHLIGHTS, CATEGORIES, SCHEDULE, GALLERY] = LISTS;

// El fixture máximo trae cada lista justo en su máximo. Una lista excedida en 1 añade un elemento más.
function withExcess(list) {
  const data = MAX();
  const items = list.get(data);
  assert.equal(items.length, list.max, `${list.path}: el fixture máximo debe tener ${list.max} elementos`);
  list.set(data, [...items, list.extra ? list.extra() : structuredClone(items.at(-1))]);
  return data;
}

// Estropea el elemento `index` de la lista de `data` (modifica `data`).
function breakItem(list, data, index) {
  const items = list.get(data);
  items[index] = list.bad(items[index]);
}

// Menú sobre el fixture mínimo: `cats` = [[nombre, [platos]]]; un plato es un id o un objeto.
const menuOf = (cats) => {
  const data = MIN();
  data.menu.categories = cats.map(([name, dishes]) => ({
    name,
    dishes: dishes.map((d) => (typeof d === "string" ? { id: d, name: `Plato ${d}` } : d)),
  }));
  return data;
};

describe("RF-2 y RF-12: una lista excedida informa también los errores de sus elementos", () => {
  for (const list of LISTS) {
    it(`${list.path}: excedida en 1, informa too_many y el error de un elemento de dentro`, () => {
      const data = withExcess(list);
      breakItem(list, data, 0);
      const errors = errorsOf(data);
      assert.ok(has(errors, list.path, "too_many"), `falta too_many; salió: ${dump(errors)}`);
      assert.ok(has(errors, list.badPath(0), list.badCode), `falta ${list.badPath(0)}; salió: ${dump(errors)}`);
    });

    it(`${list.path}: excedida en 1, informa el error del elemento que está por encima del máximo`, () => {
      const data = withExcess(list);
      breakItem(list, data, list.max);
      const errors = errorsOf(data);
      assert.ok(has(errors, list.path, "too_many"), `falta too_many; salió: ${dump(errors)}`);
      assert.ok(has(errors, list.badPath(list.max), list.badCode), `falta ${list.badPath(list.max)}; salió: ${dump(errors)}`);
    });

    it(`${list.path}: errores dentro y fuera del máximo salen todos, y la cantidad va antes que sus elementos`, () => {
      const data = withExcess(list);
      breakItem(list, data, 0);
      breakItem(list, data, list.max);
      const errors = errorsOf(data);
      const paths = errors.map((e) => e.path);
      for (const path of [list.path, list.badPath(0), list.badPath(list.max)]) {
        assert.ok(paths.includes(path), `falta ${path}; salió: ${dump(errors)}`);
      }
      assert.ok(paths.indexOf(list.path) < paths.indexOf(list.badPath(0)), `orden: ${dump(errors)}`);
      assert.ok(paths.indexOf(list.badPath(0)) < paths.indexOf(list.badPath(list.max)), `orden: ${dump(errors)}`);
    });

    it(`${list.path}: justo en el máximo, el error de un elemento sale y no hay too_many`, () => {
      const data = MAX();
      breakItem(list, data, 0);
      const errors = errorsOf(data);
      assert.ok(has(errors, list.badPath(0), list.badCode), `falta ${list.badPath(0)}; salió: ${dump(errors)}`);
      assert.ok(!has(errors, list.path, "too_many"), `no debía haber too_many; salió: ${dump(errors)}`);
    });
  }
});

describe("RF-12: elementos de tipo equivocado en una lista excedida", () => {
  const WRONG = [["un texto", "texto"], ["un número", 42], ["null", null], ["un array", []]];
  for (const list of LISTS.filter((l) => l !== HIGHLIGHTS)) {
    for (const [label, value] of WRONG) {
      it(`${list.path}: un elemento que es ${label} da invalid_type y la lista sigue dando too_many`, () => {
        const data = withExcess(list);
        list.get(data)[0] = value;
        const errors = errorsOf(data);
        assert.ok(has(errors, `${list.path}[0]`, "invalid_type"), `falta invalid_type en ${list.path}[0]; salió: ${dump(errors)}`);
        assert.ok(has(errors, list.path, "too_many"), `falta too_many; salió: ${dump(errors)}`);
      });
    }
  }
  for (const [label, value] of [["un número", 5], ["null", null], ["un objeto", {}]]) {
    it(`about.highlights: un destacado que es ${label} da invalid_type en una lista excedida`, () => {
      const data = withExcess(HIGHLIGHTS);
      data.about.highlights[0] = value;
      const errors = errorsOf(data);
      assert.ok(has(errors, "about.highlights[0]", "invalid_type"), `falta invalid_type; salió: ${dump(errors)}`);
      assert.ok(has(errors, "about.highlights", "too_many"), `falta too_many; salió: ${dump(errors)}`);
    });
  }
});

describe("RF-2: límites del menú (12 categorías, 120 platos en total)", () => {
  // `n` platos repartidos en `cats` categorías, con ids únicos.
  const spread = (cats, n) => {
    const out = Array.from({ length: cats }, (_, c) => [`Categoría ${c}`, []]);
    for (let i = 0; i < n; i++) out[i % cats][1].push(`plato-${i}`);
    return menuOf(out);
  };

  it("120 platos en 12 categorías: válido", () => {
    assert.deepEqual(errorsOf(spread(12, 120)), []);
  });

  it("121 platos (generado en el test): too_many en `menu`, y la lista de categorías no se queja", () => {
    const errors = errorsOf(spread(12, 121));
    assert.ok(has(errors, "menu", "too_many"), dump(errors));
    assert.ok(!has(errors, "menu.categories", "too_many"), dump(errors));
  });

  it("121 platos con otros errores: salen todos (el total no oculta nada)", () => {
    const data = spread(12, 121);
    data.menu.categories[0].dishes[0].id = "ID Malo";
    data.menu.categories[1].dishes[0].price = 0;
    data.menu.buttonMode = "mesa";
    const errors = errorsOf(data);
    assert.ok(has(errors, "menu", "too_many"), dump(errors));
    assert.ok(has(errors, "menu.categories[0].dishes[0].id", "invalid_id"), dump(errors));
    assert.ok(has(errors, "menu.categories[1].dishes[0].price", "price_not_positive"), dump(errors));
    assert.ok(has(errors, "menu.buttonMode", "unknown_button_mode"), dump(errors));
  });

  it("13 categorías: too_many en `menu.categories`", () => {
    assert.ok(has(errorsOf(spread(13, 13)), "menu.categories", "too_many"));
  });

  it("13 categorías, 140 platos, categoría vacía, id repetido entre dentro y fuera del máximo: salen todos", () => {
    const data = spread(13, 140);
    data.menu.categories[2].dishes = [];
    data.menu.categories[12].dishes[0].id = data.menu.categories[0].dishes[0].id;
    const errors = errorsOf(data);
    assert.ok(has(errors, "menu.categories", "too_many"), dump(errors));
    assert.ok(has(errors, "menu", "too_many"), dump(errors));
    assert.ok(has(errors, "menu.categories[2].dishes", "empty_category"), dump(errors));
    assert.ok(has(errors, "menu.categories[12].dishes[0].id", "duplicate_id"), dump(errors));
  });

  it("menú ausente: required; sin categorías: too_few; una categoría con un plato: válido", () => {
    const sinMenu = MIN();
    delete sinMenu.menu;
    assert.ok(has(errorsOf(sinMenu), "menu", "required"));
    const sinCategorias = MIN();
    sinCategorias.menu.categories = [];
    assert.ok(has(errorsOf(sinCategorias), "menu.categories", "too_few"));
    assert.deepEqual(errorsOf(MIN()), []);
  });

  it("el nombre de categoría de 41 caracteres o con salto de línea se rechaza", () => {
    assert.ok(has(errorsOf(menuOf([["N".repeat(41), ["a"]]])), "menu.categories[0].name", "too_long"));
    assert.ok(has(errorsOf(menuOf([["Pla\ntos", ["a"]]])), "menu.categories[0].name", "line_break"));
  });
});

describe("RF-3: categorías vacías y repetidas, anclas", () => {
  const codesAt = (data, path) => errorsOf(data).filter((e) => e.path === path).map((e) => e.code);

  it("empty_category: un error por cada categoría vacía, en la ruta de sus platos", () => {
    const errors = errorsOf(menuOf([["A", []], ["B", ["b"]], ["C", []]]));
    assert.deepEqual(errors.filter((e) => e.code === "empty_category").map((e) => e.path), ["menu.categories[0].dishes", "menu.categories[2].dishes"]);
  });

  for (const [label, first, second] of [
    ["mayúsculas", "Postres", "POSTRES"],
    ["espacios sobrantes", "Postres", "  postres "],
    ["tildes", "Postres", "Póstres"],
    ["Unicode compuesto o descompuesto (NFC/NFD)", "Postré".normalize("NFC"), "Postré".normalize("NFD")],
  ]) {
    it(`duplicate_category: nombres que solo difieren en ${label}`, () => {
      const errors = errorsOf(menuOf([[first, ["a"]], [second, ["b"]]]));
      assert.ok(has(errors, "menu.categories[1].name", "duplicate_category"), dump(errors));
    });
  }

  it("nombres distintos no dan duplicate_category", () => {
    assert.deepEqual(errorsOf(menuOf([["Entradas", ["a"]], ["Postres", ["b"]]])), []);
  });

  it("duplicate_category_anchor: nombres distintos con la misma ancla («Carnes!» y «Carnes»)", () => {
    assert.deepEqual(codesAt(menuOf([["Carnes", ["a"]], ["Carnes!", ["b"]]]), "menu.categories[1].name"), ["duplicate_category_anchor"]);
  });

  it("empty_category_anchor: un nombre solo de símbolos", () => {
    assert.deepEqual(codesAt(menuOf([["¡¡!!", ["a"]]]), "menu.categories[0].name"), ["empty_category_anchor"]);
  });

  for (const name of ["Menú", "Inicio", "Nosotros", "Galería", "Ubicación", "Contacto"]) {
    it(`duplicate_category_anchor: «${name}» choca con una sección fija`, () => {
      assert.deepEqual(codesAt(menuOf([[name, ["a"]]]), "menu.categories[0].name"), ["duplicate_category_anchor"]);
    });
  }

  it("una categoría vacía con nombre repetido da los dos errores", () => {
    const errors = errorsOf(menuOf([["A", ["a"]], ["a", []]]));
    assert.ok(has(errors, "menu.categories[1].dishes", "empty_category"), dump(errors));
    assert.ok(has(errors, "menu.categories[1].name", "duplicate_category"), dump(errors));
  });
});

describe("RF-4, RF-5, RF-6: platos, modo del botón y moneda", () => {
  const withDish = (extra) => menuOf([["A", [{ id: "a", name: "A", ...extra }]]]);
  const PRICE = "menu.categories[0].dishes[0].price";

  it("duplicate_id: el mismo id en dos categorías", () => {
    assert.ok(has(errorsOf(menuOf([["A", ["x"]], ["B", ["x"]]])), "menu.categories[1].dishes[0].id", "duplicate_id"));
  });
  for (const id of ["Mayus", "con espacio", "x".repeat(61)]) {
    it(`invalid_id: «${id.slice(0, 12)}»`, () => {
      assert.ok(has(errorsOf(withDish({ id })), "menu.categories[0].dishes[0].id", "invalid_id"));
    });
  }
  it("precio: cero, negativo, texto, 3 decimales, sobre el máximo; el máximo exacto es válido", () => {
    assert.ok(has(errorsOf(withDish({ price: 0 })), PRICE, "price_not_positive"));
    assert.ok(has(errorsOf(withDish({ price: -3 })), PRICE, "price_not_positive"));
    assert.ok(has(errorsOf(withDish({ price: "12,50" })), PRICE, "invalid_type"));
    assert.ok(has(errorsOf(withDish({ price: 1.234 })), PRICE, "price_too_many_decimals"));
    assert.ok(has(errorsOf(withDish({ price: 100000000 })), PRICE, "price_too_high"));
    assert.deepEqual(errorsOf(withDish({ price: 99999999.99 })), []);
  });
  it("foto del plato: URL http/https y texto alternativo obligatorio", () => {
    assert.ok(has(errorsOf(withDish({ image: { url: "ftp://x", alt: "a" } })), "menu.categories[0].dishes[0].image.url", "invalid_url"));
    assert.ok(has(errorsOf(withDish({ image: { url: "https://x.example/a.jpg" } })), "menu.categories[0].dishes[0].image.alt", "required"));
  });
  it("unknown_button_mode: lista los tres valores permitidos; los tres modos válidos pasan", () => {
    const data = MIN();
    data.menu.buttonMode = "Reservar";
    const e = errorsOf(data).find((x) => x.path === "menu.buttonMode");
    assert.equal(e?.code, "unknown_button_mode");
    assert.deepEqual([...e.expected].sort(), ["consultar", "pedir", "reservar"]);
    for (const mode of ["reservar", "pedir", "consultar"]) {
      data.menu.buttonMode = mode;
      assert.deepEqual(errorsOf(data), [], mode);
    }
  });
  it("unknown_currency lista las 9 monedas; CLP con decimales da price_currency_decimals", () => {
    const data = MIN();
    data.menu.currency = "XXX";
    const e = errorsOf(data).find((x) => x.path === "menu.currency");
    assert.equal(e?.code, "unknown_currency");
    assert.equal(e.expected.length, 9);
    const clp = withDish({ price: 10.5 });
    clp.menu.currency = "CLP";
    assert.ok(has(errorsOf(clp), PRICE, "price_currency_decimals"));
  });
});

describe("RF-8 a RF-11: horarios, ubicación, galería y enlaces internos", () => {
  it("invalid_https_url: el mapa embebido con http, con credenciales o con espacios", () => {
    for (const url of ["http://maps.example/x", "https://u:p@maps.example/x", "https://maps.example/a b"]) {
      const data = MIN();
      data.location = { address: "Calle 1", mapEmbedUrl: url };
      assert.ok(has(errorsOf(data), "location.mapEmbedUrl", "invalid_https_url"), url);
    }
  });
  it("«Cómo llegar» admite http pero no otros esquemas (invalid_url)", () => {
    const data = MIN();
    data.location = { address: "Calle 1", directionsUrl: "http://maps.example/x" };
    assert.deepEqual(errorsOf(data), []);
    data.location.directionsUrl = "ftp://x";
    assert.ok(has(errorsOf(data), "location.directionsUrl", "invalid_url"));
  });
  it("ubicación sin dirección: required", () => {
    const data = MIN();
    data.location = {};
    assert.ok(has(errorsOf(data), "location.address", "required"));
  });
  it("un botón del hero a #ubicacion o #galeria sin datos da unknown_anchor con las secciones disponibles", () => {
    for (const href of ["#ubicacion", "#galeria"]) {
      const data = MIN();
      data.hero.ctaPrimary.href = href;
      const e = errorsOf(data).find((x) => x.path === "hero.ctaPrimary.href");
      assert.equal(e?.code, "unknown_anchor", href);
      assert.deepEqual(e.expected, ["#contacto", "#inicio", "#menu", "#nosotros"]);
    }
  });
  it("con horarios, #ubicacion existe; con galería, #galeria existe", () => {
    const data = MIN();
    data.schedule = [{ day: "Lunes", hours: "Cerrado" }];
    data.gallery = [{ url: "https://x.example/a.jpg", alt: "Foto" }];
    data.hero.ctaPrimary.href = "#ubicacion";
    data.hero.ctaSecondary = { label: "Fotos", href: "#galeria" };
    assert.deepEqual(errorsOf(data), []);
  });
  it("horarios: salto de línea, día de 41 y horas de 81 caracteres", () => {
    const data = MIN();
    data.schedule = [{ day: "d".repeat(41), hours: "a\nb" }, { day: "x", hours: "h".repeat(81) }];
    const errors = errorsOf(data);
    assert.ok(has(errors, "schedule[0].day", "too_long"), dump(errors));
    assert.ok(has(errors, "schedule[0].hours", "line_break"), dump(errors));
    assert.ok(has(errors, "schedule[1].hours", "too_long"), dump(errors));
  });
  it("galería: foto sin texto alternativo (required)", () => {
    const data = MIN();
    data.gallery = [{ url: "https://x.example/a.jpg" }];
    assert.ok(has(errorsOf(data), "gallery[0].alt", "required"));
  });
});

describe("RF-1: campos eliminados con su sustituto", () => {
  const REMOVED = [
    ["products", (d) => (d.products = []), ["menu"]],
    ["productGridConfig", (d) => (d.productGridConfig = {}), ["menu.buttonMode", "menu.currency"]],
    ["contact.address", (d) => (d.contact.address = "Calle 1"), ["location.address"]],
    ["services", (d) => (d.services = []), ["no tiene sustituto"]],
    ["testimonials", (d) => (d.testimonials = []), ["no tiene sustituto"]],
    ["about.stats", (d) => (d.about.stats = []), ["no tiene sustituto"]],
  ];
  for (const [path, apply, mentions] of REMOVED) {
    it(`${path}: removed_field, con el mensaje que indica ${mentions.join(" y ")}`, () => {
      const data = MIN();
      apply(data);
      const errors = errorsOf(data);
      const e = errors.find((x) => x.path === path);
      assert.equal(e?.code, "removed_field", dump(errors));
      for (const text of mentions) assert.ok(e.message.includes(text), e.message);
      assert.ok(!errors.some((x) => x.path === path && x.code === "unrecognized_field"));
    });
  }
  it("un campo desconocido (no eliminado) sigue dando unrecognized_field", () => {
    const data = MIN();
    data.inventado = 1;
    assert.ok(has(errorsOf(data), "inventado", "unrecognized_field"));
  });
});

describe("RF-12: forma del informe", () => {
  it("cada error trae ruta, código estable publicado y mensaje en español", () => {
    const data = withExcess(CATEGORIES);
    breakItem(CATEGORIES, data, 0);
    data.contact.whatsapp = "abc";
    data.services = [];
    const known = new Set(ERROR_CODES.map((c) => c.code));
    const errors = errorsOf(data);
    assert.ok(errors.length >= 4, dump(errors));
    for (const e of errors) {
      assert.equal(typeof e.path, "string");
      assert.ok(known.has(e.code), `código no publicado: ${e.code}`);
      assert.ok(typeof e.message === "string" && e.message.length > 0, `${e.path}: sin mensaje`);
    }
  });
  it("los códigos nuevos están publicados y `inconsistent_category` ya no existe", () => {
    const known = ERROR_CODES.map((c) => c.code);
    for (const code of ["empty_category", "duplicate_category", "empty_category_anchor", "duplicate_category_anchor", "unknown_button_mode", "invalid_https_url", "removed_field"]) {
      assert.ok(known.includes(code), code);
    }
    assert.ok(!known.includes("inconsistent_category"));
    assert.equal(new Set(known).size, known.length, "códigos repetidos");
  });
});

describe("RF-12: lo que no cambia", () => {
  const fixtureNames = readdirSync(FIXTURES).filter((f) => /^site\..+\.json$/.test(f));

  it("hay fixtures que recorrer", () => {
    assert.ok(fixtureNames.length >= 10, `solo ${fixtureNames.length} fixtures`);
  });

  for (const name of fixtureNames) {
    it(`${name}: validateSite y siteSchema coinciden en aceptar`, () => {
      const data = load(name);
      assert.equal(validateSite(data).ok, siteSchema.safeParse(data).success);
      assert.equal(validateSite(data).ok, true);
    });
  }

  for (const list of LISTS) {
    it(`${list.path} excedida: validateSite y siteSchema coinciden en rechazar`, () => {
      const data = withExcess(list);
      assert.equal(siteSchema.safeParse(data).success, false);
      assert.equal(validateSite(data).ok, false);
    });
    it(`${list.path} con un elemento inválido dentro del máximo: coinciden en rechazar`, () => {
      const data = MAX();
      breakItem(list, data, 0);
      assert.equal(siteSchema.safeParse(data).success, false);
      assert.equal(validateSite(data).ok, false);
    });
  }

  it("el esquema JSON conserva los máximos de las listas (maxItems)", async () => {
    const { z } = await import("astro/zod");
    const json = z.toJSONSchema(siteSchema);
    assert.equal(json.properties.menu.properties.categories.maxItems, 12);
    assert.equal(json.properties.schedule.maxItems, 7);
    assert.equal(json.properties.gallery.maxItems, 12);
    assert.equal(json.properties.about.properties.highlights.maxItems, 5);
  });

  it("el informe de texto lista exactamente los errores del informe estructurado", () => {
    const data = withExcess(SCHEDULE);
    breakItem(SCHEDULE, data, 0);
    const report = validateSite(data);
    const lines = formatReport(report).split("\n").slice(1);
    assert.equal(lines.length, report.errors.length);
    report.errors.forEach((e, i) => assert.ok(lines[i].includes(`${e.path === "" ? "(raíz)" : e.path} [${e.code}]`), lines[i]));
  });

  it("un mismo problema sale una sola vez por ruta y código", () => {
    const data = withExcess(CATEGORIES);
    breakItem(CATEGORIES, data, 0);
    breakItem(CATEGORIES, data, 12);
    data.menu.categories[12].dishes[0].id = data.menu.categories[3].dishes[0].id;
    const keys = errorsOf(data).map((e) => `${e.path}|${e.code}`);
    assert.equal(new Set(keys).size, keys.length, `repetidos: ${keys.join(" ")}`);
  });

  it("el orden es por ruta y luego por código, igual con claves en otro orden", () => {
    const a = withExcess(GALLERY);
    breakItem(GALLERY, a, 0);
    const b = Object.fromEntries(Object.entries(a).reverse());
    assert.deepEqual(validateSite(a), validateSite(b));
    const errors = validateSite(a).errors;
    const sorted = [...errors].sort((x, y) => (x.path < y.path ? -1 : x.path > y.path ? 1 : x.code < y.code ? -1 : x.code > y.code ? 1 : 0));
    assert.deepEqual(errors, sorted);
  });
});

// ---------- RF-12: ningún error oculta a otro independiente ----------
// Se parte del fixture máximo con cada lista reducida a 2 elementos y se recorren sus campos hoja de forma
// genérica: un campo o una lista futuros entran solos. Cada campo recibe dos mutaciones (tipo equivocado y valor
// malo). Para todo par de campos independientes, el informe de las dos mutaciones juntas contiene todos los errores
// de cada una por separado. Los pares con dependencia declarada (contacto; menú y su moneda) quedan fuera:
// en ellos un error puede cambiar legítimamente el resultado del otro. Si falla un par que no es de esos grupos, es
// un caso nuevo (RF-7): se para y se consulta, no se corrige aquí.
describe("RF-12: ningún error oculta a otro independiente (comprobación sistemática)", () => {
  const reduced = () => {
    const data = MAX();
    for (const list of LISTS) list.set(data, list.get(data).slice(0, 2));
    for (const category of data.menu.categories) category.dishes = category.dishes.slice(0, 2);
    return data;
  };

  // Campos hoja: [ruta, valor, forma de asignar]. Las rutas usan el mismo formato que el informe.
  function leaves(node, path = "") {
    if (Array.isArray(node)) return node.flatMap((el, i) => leaves(el, `${path}[${i}]`));
    if (node !== null && typeof node === "object") {
      return Object.entries(node).flatMap(([key, value]) => leaves(value, path === "" ? key : `${path}.${key}`));
    }
    return [{ path, value: node }];
  }
  const tokens = (path) => path.match(/[^.[\]]+/g).map((t) => (/^\d+$/.test(t) ? Number(t) : t));
  function assign(data, path, value) {
    const t = tokens(path);
    let o = data;
    for (let i = 0; i < t.length - 1; i++) o = o[t[i]];
    o[t.at(-1)] = value;
  }

  const MUTATIONS = (value) => {
    const kinds = [["tipo equivocado", { x: 1 }]];
    if (typeof value === "string") kinds.push(["texto demasiado largo", "x".repeat(2000)]);
    if (typeof value === "number") kinds.push(["número negativo", -1]);
    return kinds;
  };

  // Dependencias declaradas: contacto (método de contacto) y menú (ids, precios, nombres de categoría y moneda, que se comparan entre sí).
  const group = (path) => {
    if (/^contact\.(whatsapp|email|phone)$/.test(path)) return "contacto";
    if (/^menu\.categories\[\d+\](\.name|\.dishes\[\d+\]\.(id|price))$/.test(path) || path === "menu.currency") return "menú";
    return null;
  };

  const base = reduced();
  const LEAVES = leaves(base);
  const MUTATED = LEAVES.flatMap(({ path, value }) =>
    MUTATIONS(value).map(([kind, bad]) => {
      const data = structuredClone(base);
      assign(data, path, bad);
      return { path, kind, bad, data, errors: errorsOf(data) };
    }),
  );
  const keyOf = (e) => `${e.path}|${e.code}`;

  it("el fixture reducido es válido y tiene campos que recorrer", () => {
    assert.equal(validateSite(base).ok, true, dump(errorsOf(base)));
    assert.ok(LEAVES.length >= 50, `solo ${LEAVES.length} campos hoja`);
    assert.ok(MUTATED.length >= 100, `solo ${MUTATED.length} mutaciones`);
  });

  it("cada mutación sola da al menos un error en su propia ruta (la prueba es válida)", () => {
    const sinError = MUTATED.filter((m) => !m.errors.some((e) => e.path === m.path));
    assert.deepEqual(sinError.map((m) => `${m.path} (${m.kind}): ${dump(m.errors)}`), []);
  });

  it("para todo par de campos independientes, el informe combinado trae los errores de cada uno", () => {
    const started = Date.now();
    const failures = [];
    let pairs = 0;
    for (let i = 0; i < MUTATED.length; i++) {
      for (let j = i + 1; j < MUTATED.length; j++) {
        const a = MUTATED[i];
        const b = MUTATED[j];
        if (a.path === b.path) continue;
        const ga = group(a.path);
        if (ga !== null && ga === group(b.path)) continue;
        pairs++;
        const data = structuredClone(a.data);
        assign(data, b.path, b.bad);
        const got = new Set(errorsOf(data).map(keyOf));
        const missing = [...a.errors, ...b.errors].map(keyOf).filter((k) => !got.has(k));
        if (missing.length > 0) failures.push(`${a.path} (${a.kind}) + ${b.path} (${b.kind}): faltan ${[...new Set(missing)].join(", ")}`);
      }
    }
    assert.ok(pairs > 3000, `solo se comprobaron ${pairs} pares`);
    assert.deepEqual(failures.slice(0, 10), [], `${failures.length} pares ocultan un error`);
    // 008 (S6): son >3000 pares con structuredClone + validación cada uno; con la máquina cargada tardaba ~33 s, así que el límite es 60 s (sigue acotando una regresión de orden de magnitud).
    assert.ok(Date.now() - started < 60000, `la comprobación tardó ${Date.now() - started} ms`);
  });

  for (const list of LISTS) {
    it(`${list.path} excedida: su too_many y los errores de campos de otras partes salen juntos`, () => {
      const inList = (path) => path === list.path || path.startsWith(`${list.path}[`);
      const failures = [];
      for (const m of MUTATED.filter((x) => !inList(x.path))) {
        const data = structuredClone(m.data);
        const items = list.get(data);
        const clones = Array.from({ length: list.max + 1 - items.length }, () => structuredClone(items.at(-1)));
        if (list === CATEGORIES) clones.forEach((c, k) => ((c.name = `Extra ${k}`), (c.dishes = [{ id: `plato-extra-${k}`, name: "Extra" }])));
        list.set(data, [...items, ...clones]);
        const got = new Set(errorsOf(data).map(keyOf));
        const missing = [...m.errors.map(keyOf), `${list.path}|too_many`].filter((k) => !got.has(k));
        if (missing.length > 0) failures.push(`${m.path} (${m.kind}): faltan ${[...new Set(missing)].join(", ")}`);
      }
      assert.deepEqual(failures.slice(0, 10), [], `${failures.length} casos ocultan un error`);
    });
  }
});

// ---------- Una solicitud sintética con muchos errores se informa completa a la primera ----------
describe("RF-12: una solicitud con muchos errores se informa completa a la primera", () => {
  const ROOT = fileURLToPath(new URL("..", import.meta.url));
  const SCRIPT = join(ROOT, "scripts", "validate-site.mjs");
  const NODE_FLAGS = ["--experimental-strip-types", "--disable-warning=ExperimentalWarning"];

  // Un restaurante en portugués con los errores típicos de un generador que aún escribe el contrato 2.x.
  const request = () => ({
    language: "pt-BR",
    name: "Cantina Vitalis",
    tagline: "Cozinha de mercado\ncom ingredientes frescos",
    description: "Restaurante fictício de cozinha de mercado em São Paulo.",
    hero: {
      headline: "Sabores da estação",
      subheadline: "Pratos de temporada para compartilhar.",
      ctaPrimary: { label: "Ver produtos", href: "#produtos" },
      ctaSecondary: { label: "Ver fotos", href: "#galeria" },
    },
    about: {
      title: "Sobre nós",
      body: "Uma família e uma cozinha aberta.",
      stats: [{ value: "12", label: "anos" }],
    },
    contact: { whatsapp: "011 98765-4321", email: "contato@cantinavitalis", address: "Rua Um, 1" },
    social: { instagram: "instagram.com/cantinavitalis" },
    services: [{ icon: "Star", title: "Serviço", description: "Descrição." }],
    menu: {
      buttonMode: "reserva",
      currency: "CLP",
      categories: [
        { name: "Entradas", dishes: [{ id: "e1", name: "Bruschetta", price: 12.5 }] },
        { name: "entradas", dishes: [] },
        { name: "Menú", dishes: [{ id: "e1", name: "Prato do dia" }] },
        { name: "???", dishes: [{ id: "s1", name: "Sobremesa" }] },
      ],
    },
    location: { address: "Rua Um, 1", mapEmbedUrl: "http://maps.example/x" },
  });
  const EXPECTED = [
    "about.stats|removed_field",
    "contact.address|removed_field",
    "contact.email|invalid_email",
    "contact.whatsapp|invalid_whatsapp",
    "hero.ctaPrimary.href|unknown_anchor",
    "hero.ctaSecondary.href|unknown_anchor",
    "language|unknown_language",
    "location.mapEmbedUrl|invalid_https_url",
    "menu.buttonMode|unknown_button_mode",
    "menu.categories[0].dishes[0].price|price_currency_decimals",
    "menu.categories[1].dishes|empty_category",
    "menu.categories[1].name|duplicate_category",
    "menu.categories[2].dishes[0].id|duplicate_id",
    "menu.categories[2].name|duplicate_category_anchor",
    "menu.categories[3].name|empty_category_anchor",
    "services|removed_field",
    "social.instagram|invalid_url",
    "tagline|line_break",
  ];

  it("validateSite lista los errores a la primera, sin que unos oculten a otros", () => {
    const keys = errorsOf(request()).map((e) => `${e.path}|${e.code}`);
    assert.deepEqual([...keys].sort(), [...EXPECTED].sort());
  });

  it("el comando validate (con --json) lista los mismos errores y sale con código 1", () => {
    const dir = mkdtempSync(join(tmpdir(), "site-errors-"));
    try {
      const file = join(dir, "solicitud.json");
      writeFileSync(file, JSON.stringify(request()));
      const base = { ...process.env };
      delete base.SITE_DATA;
      const result = spawnSync(process.execPath, [...NODE_FLAGS, SCRIPT, file, "--json"], { cwd: ROOT, env: base, encoding: "utf8" });
      assert.equal(result.status, 1, result.stderr);
      const report = JSON.parse(result.stdout);
      assert.equal(report.ok, false);
      assert.deepEqual(report.errors.map((e) => `${e.path}|${e.code}`).sort(), [...EXPECTED].sort());
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
