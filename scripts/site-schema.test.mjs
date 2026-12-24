// Casos de ejemplo del contrato de datos 1.0 del restaurante (spec 001): RF-1 a RF-7 (parte 1) y RF-8 a RF-13 (parte 2).
// Ejecutar: node --test scripts/site-schema.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateSite } from "../src/content/site.schema.ts";
import * as schema from "../src/content/site.schema.ts";
import { compareDocument } from "./text-compare.mjs";

// ---------- Ayudantes ----------
const load = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const MIN = () => load("site.min.json");
const MAX = () => load("site.max.json");

const tokens = (path) =>
  path.match(/[^.[\]]+/g).map((t) => (/^\d+$/.test(t) ? Number(t) : t));

function parentOf(obj, path) {
  const t = tokens(path);
  let o = obj;
  for (let i = 0; i < t.length - 1; i++) o = o[t[i]];
  return [o, t[t.length - 1]];
}
const mutate = (base, fn) => {
  const d = structuredClone(base);
  fn(d);
  return d;
};
const setPath = (base, path, value) =>
  mutate(base, (d) => {
    const [o, k] = parentOf(d, path);
    o[k] = value;
  });
const delPath = (base, path) =>
  mutate(base, (d) => {
    const [o, k] = parentOf(d, path);
    delete o[k];
  });

const dish = (id, extra = {}) => ({ id, name: `Plato ${id}`, ...extra });
const category = (name, ids) => ({ name, dishes: ids.map((id) => dish(id)) });
// n categorías de un plato cada una.
const categories = (n) => Array.from({ length: n }, (_, i) => category(`Categoría ${i}`, [`c${i}-p`]));
// n categorías con `total` platos repartidos de forma pareja.
const spread = (n, total) =>
  Array.from({ length: n }, (_, i) =>
    category(
      `Categoría ${i}`,
      Array.from({ length: Math.floor(total / n) + (i < total % n ? 1 : 0) }, (_, j) => `c${i}-p${j}`),
    ),
  );
const withCategories = (cats) => setPath(MIN(), "menu.categories", cats);

// Datos mínimos más un ejemplo de cada opcional de esta parte (para borrarlos de a uno).
const full = () =>
  mutate(MIN(), (d) => {
    d.hero.ctaSecondary = { label: "Escribinos", href: "#contacto" };
    d.about.highlights = ["Cocina de mercado"];
    d.contact.phone = "+54 11 1234-5678";
    d.social = {
      instagram: "https://instagram.com/mirador",
      facebook: "https://facebook.com/mirador",
    };
    d.menu.buttonMode = "pedir";
    d.menu.ctaLabel = "Pedir ahora";
    d.menu.currency = "USD";
    d.menu.categories = [
      {
        name: "Entradas",
        dishes: [
          {
            id: "empanadas",
            name: "Empanadas",
            description: "Horneadas, de carne cortada a cuchillo.",
            price: 12.5,
            image: { url: "https://placehold.co/400x300", alt: "Tres empanadas" },
          },
          dish("provoleta"),
        ],
      },
      category("Postres", ["flan"]),
    ];
  });

const errorPaths = (r) => r.errors.map((e) => e.path);
const errorAt = (data, path) => validateSite(data).errors.find((e) => e.path === path);
const codeAt = (data, path) => errorAt(data, path)?.code;
const expectValid = (data, msg = "") => {
  const r = validateSite(data);
  assert.equal(r.ok, true, `${msg} esperaba datos válidos; errores: ${JSON.stringify(r.errors)}`);
};
const expectInvalidAt = (data, path, msg = "") => {
  const r = validateSite(data);
  assert.equal(r.ok, false, `${msg} esperaba rechazo en "${path}" pero los datos se aceptaron`);
  assert.ok(
    errorPaths(r).includes(path),
    `${msg} esperaba un error en "${path}"; hubo: [${errorPaths(r).join(", ")}]`,
  );
};
const expectCode = (data, path, code) => assert.equal(codeAt(data, path), code, `código en "${path}"`);
// Busca un código concreto en una ruta (varias reglas pueden coincidir en la misma ruta).
const hasError = (data, path, code) => validateSite(data).errors.some((e) => e.path === path && e.code === code);

const DISH = "menu.categories[0].dishes[0]";

// ---------- RF-1: versión, historial y campos eliminados ----------
describe("RF-1: versión 1.2 y campos eliminados", () => {
  it("la versión es 1.2 y el historial abre con la 1.2 seguida de la 1.1 y la 1.0", () => {
    assert.equal(schema.SCHEMA_VERSION, "1.2");
    assert.deepEqual(schema.CHANGELOG.map((e) => e.version), ["1.2", "1.1", "1.0"]);
    assert.ok(schema.CHANGELOG[0].changes.length > 0);
  });
  it("el informe lleva la versión 1.2, en datos válidos y en inválidos", () => {
    assert.equal(validateSite(full()).schemaVersion, "1.2");
    assert.equal(validateSite(delPath(full(), "name")).schemaVersion, "1.2");
  });

  const REMOVED = [
    ["products", [], /menu/],
    ["productGridConfig", { showPrice: true }, /menu\.buttonMode.*menu\.currency/],
    ["contact.address", "Jujuy 123", /location\.address/],
    ["services", [], /no tiene sustituto/],
    ["testimonials", [], /no tiene sustituto/],
    ["about.stats", [], /no tiene sustituto/],
  ];
  for (const [path, value, substitute] of REMOVED) {
    it(`"${path}" → removed_field y el mensaje indica el sustituto`, () => {
      const e = errorAt(setPath(full(), path, value), path);
      assert.equal(e?.code, "removed_field");
      assert.match(e.message, /eliminado/);
      assert.match(e.message, substitute);
    });
  }
  it("un campo eliminado es el único error si el resto de los datos es válido", () => {
    const r = validateSite(setPath(full(), "services", []));
    assert.equal(r.ok, false);
    assert.deepEqual(errorPaths(r), ["services"]);
  });
  it("los datos no llevan versión: `version` y `schemaVersion` son campos no previstos", () => {
    expectCode(setPath(full(), "version", "1.0"), "version", "unrecognized_field");
    expectCode(setPath(full(), "schemaVersion", "1.0"), "schemaVersion", "unrecognized_field");
  });
});

// ---------- Obligatorios y opcionales ----------
describe("obligatorios y opcionales", () => {
  it("los fixtures mínimo y máximo y los datos completos son válidos", () => {
    expectValid(MIN(), "min");
    expectValid(MAX(), "max");
    expectValid(full(), "full");
  });

  const REQUIRED = [
    "name", "tagline", "description",
    "hero", "hero.headline", "hero.subheadline",
    "hero.ctaPrimary", "hero.ctaPrimary.label", "hero.ctaPrimary.href",
    "about", "about.title", "about.body",
    "contact", "contact.whatsapp",
    "menu", "menu.categories",
    "menu.categories[0].name", "menu.categories[0].dishes",
    `${DISH}.id`, `${DISH}.name`,
  ];
  for (const path of REQUIRED) {
    it(`falta el obligatorio "${path}" → error en ese campo`, () => {
      expectInvalidAt(delPath(full(), path), path);
    });
  }

  // `full()` lleva email y teléfono: quitar uno de los dos deja el otro.
  const OPTIONAL = [
    "language", "social", "social.instagram", "social.facebook",
    "hero.ctaSecondary", "about.highlights",
    "contact.phone", "contact.email",
    "menu.buttonMode", "menu.ctaLabel", "menu.currency",
    `${DISH}.description`, `${DISH}.price`, `${DISH}.image`,
  ];
  for (const path of OPTIONAL) {
    it(`falta el opcional "${path}" → datos válidos`, () => {
      expectValid(delPath(full(), path));
    });
  }

  it("botón secundario con solo etiqueta → error en el enlace", () => {
    expectInvalidAt(setPath(full(), "hero.ctaSecondary", { label: "Solo etiqueta" }), "hero.ctaSecondary.href");
  });
  it("botón secundario con solo enlace → error en la etiqueta", () => {
    expectInvalidAt(setPath(full(), "hero.ctaSecondary", { href: "#menu" }), "hero.ctaSecondary.label");
  });

  const EMPTY_TEXT = [
    "contact.phone", "contact.email", "social.instagram", "social.facebook",
    "about.highlights[0]", "menu.ctaLabel", `${DISH}.description`,
  ];
  for (const path of EMPTY_TEXT) {
    it(`"${path}" = "" → se rechaza`, () => {
      expectInvalidAt(setPath(full(), path, ""), path);
    });
  }
  it("lista vacía de destacados = [] → válido (equivale a ausente)", () => {
    expectValid(setPath(full(), "about.highlights", []));
  });
  it("destacados: 5 válidos, 6 inválidos", () => {
    const h = (n) => Array.from({ length: n }, (_, i) => `Destacado ${i}`);
    expectValid(setPath(full(), "about.highlights", h(5)));
    expectInvalidAt(setPath(full(), "about.highlights", h(6)), "about.highlights");
  });
});

describe("campos no previstos", () => {
  for (const path of ["extra", "hero.foo", "contact.fax", "menu.foo", "menu.categories[0].foo", `${DISH}.foo`, `${DISH}.image.foo`]) {
    it(`campo desconocido "${path}" → unrecognized_field con esa ruta`, () => {
      expectCode(setPath(full(), path, "x"), path, "unrecognized_field");
    });
  }
  it("otra red social distinta de Instagram y Facebook es un campo no previsto", () => {
    expectCode(setPath(full(), "social.tiktok", "https://tiktok.com/@x"), "social.tiktok", "unrecognized_field");
  });
});

// ---------- RF-2: menú obligatorio, categorías y platos ----------
describe("RF-2: el menú es obligatorio y su tamaño está acotado", () => {
  it("sin menú → required en `menu`", () => {
    expectCode(delPath(MIN(), "menu"), "menu", "required");
  });
  it("menú sin `categories` → required", () => {
    expectCode(setPath(MIN(), "menu", {}), "menu.categories", "required");
  });
  it("menú con 0 categorías → too_few", () => {
    expectCode(withCategories([]), "menu.categories", "too_few");
  });
  it("menú que no es un objeto, o categorías que no son una lista → invalid_type", () => {
    expectCode(setPath(MIN(), "menu", "x"), "menu", "invalid_type");
    expectCode(setPath(MIN(), "menu.categories", "x"), "menu.categories", "invalid_type");
  });
  it("una categoría con un plato (el menú mínimo) es válida", () => {
    expectValid(withCategories([category("Platos", ["a"])]));
  });
  it("1 y 12 categorías son válidas; 13 → too_many", () => {
    expectValid(withCategories(categories(1)));
    expectValid(withCategories(categories(12)));
    expectCode(withCategories(categories(13)), "menu.categories", "too_many");
  });
  it("120 platos son válidos; 121 → too_many en `menu`", () => {
    expectValid(withCategories(spread(12, 120)));
    expectCode(withCategories(spread(12, 121)), "menu", "too_many");
  });
  it("120 platos en una sola categoría también son válidos", () => {
    expectValid(withCategories(spread(1, 120)));
    expectCode(withCategories(spread(1, 121)), "menu", "too_many");
  });
  it("con 13 categorías se informan también los errores internos", () => {
    const cats = categories(13);
    delete cats[12].dishes[0].name;
    cats[0].dishes = [];
    const paths = errorPaths(validateSite(withCategories(cats)));
    for (const p of ["menu.categories", "menu.categories[12].dishes[0].name", "menu.categories[0].dishes"]) {
      assert.ok(paths.includes(p), `falta el error de "${p}"; hubo [${paths.join(", ")}]`);
    }
  });
  it("con más de 120 platos se informan también los errores internos", () => {
    const cats = spread(12, 121);
    delete cats[3].dishes[0].id;
    const paths = errorPaths(validateSite(withCategories(cats)));
    assert.ok(paths.includes("menu"));
    assert.ok(paths.includes("menu.categories[3].dishes[0].id"));
  });
  it("el orden de la carta es el de los datos: el informe apunta a la posición original", () => {
    const cats = [category("Zeta", ["z"]), category("Alfa", ["a"])];
    cats[1].dishes[0].price = -1;
    expectCode(withCategories(cats), "menu.categories[1].dishes[0].price", "price_not_positive");
  });
  it("la lista de platos de una categoría debe ser una lista", () => {
    expectCode(setPath(full(), "menu.categories[0].dishes", "x"), "menu.categories[0].dishes", "invalid_type");
  });
});

// ---------- RF-3: categorías vacías, nombres y anclas ----------
describe("RF-3: categorías", () => {
  it("categoría sin platos → empty_category en sus `dishes`", () => {
    expectCode(setPath(full(), "menu.categories[1].dishes", []), "menu.categories[1].dishes", "empty_category");
  });
  it("un error por cada categoría vacía", () => {
    const cats = [category("Uno", ["a"]), { name: "Dos", dishes: [] }, { name: "Tres", dishes: [] }, { name: "Cuatro", dishes: [] }];
    const empties = validateSite(withCategories(cats)).errors.filter((e) => e.code === "empty_category").map((e) => e.path);
    assert.deepEqual(empties, ["menu.categories[1].dishes", "menu.categories[2].dishes", "menu.categories[3].dishes"]);
  });
  it("categoría vacía y platos erróneos de otra categoría salen juntos", () => {
    const cats = [{ name: "Vacía", dishes: [] }, { name: "Con error", dishes: [{ id: "A", name: "x" }] }];
    const paths = errorPaths(validateSite(withCategories(cats)));
    assert.ok(paths.includes("menu.categories[0].dishes"));
    assert.ok(paths.includes("menu.categories[1].dishes[0].id"));
  });

  describe("nombres repetidos (sin distinguir mayúsculas, tildes ni espacios sobrantes)", () => {
    const DUPLICATES = [
      ["Postres", "postres "],
      ["Postres", "POSTRES"],
      ["Postres", " Postres"],
      ["Café", "Cafe"],
      ["Café", "CAFÉ"],
      ["Platos del día", "Platos  del   día"],
      ["Café", "Café"], // NFC frente a NFD
      ["Café", "Café"],
    ];
    for (const [a, b] of DUPLICATES) {
      it(`${JSON.stringify(a)} y ${JSON.stringify(b)} → duplicate_category en la segunda`, () => {
        const cats = [category(a, ["a"]), category(b, ["b"])];
        expectCode(withCategories(cats), "menu.categories[1].name", "duplicate_category");
      });
    }
    it("tres categorías con el mismo nombre → un error en la segunda y otro en la tercera", () => {
      const cats = [category("Pizzas", ["a"]), category("pizzas", ["b"]), category("PIZZAS ", ["c"])];
      const paths = validateSite(withCategories(cats)).errors.filter((e) => e.code === "duplicate_category").map((e) => e.path);
      assert.deepEqual(paths, ["menu.categories[1].name", "menu.categories[2].name"]);
    });
    it("nombres distintos son válidos", () => {
      expectValid(withCategories([category("Pastas", ["a"]), category("Pizzas", ["b"])]));
    });
  });

  describe("anclas", () => {
    it("«Carnes!» y «Carnes» dan la misma ancla → duplicate_category_anchor en la segunda", () => {
      const cats = [category("Carnes!", ["a"]), category("Carnes", ["b"])];
      expectCode(withCategories(cats), "menu.categories[1].name", "duplicate_category_anchor");
    });
    it("la repetición de ancla se detecta con símbolos y espacios distintos", () => {
      const cats = [category("Pastas & Risottos", ["a"]), category("Pastas - Risottos", ["b"])];
      expectCode(withCategories(cats), "menu.categories[1].name", "duplicate_category_anchor");
    });
    for (const name of ["!!!", "¿?", "---", "   ·  ", "🍕"]) {
      it(`${JSON.stringify(name)} no deja ancla → empty_category_anchor`, () => {
        assert.ok(hasError(withCategories([category(name, ["a"])]), "menu.categories[0].name", "empty_category_anchor"));
      });
    }
    // Anclas de las secciones fijas de la web.
    for (const name of ["Menú", "menu", "Inicio", "Nosotros", "Galería", "Ubicación", "Contacto", "CONTACTO!"]) {
      it(`${JSON.stringify(name)} coincide con una sección fija → duplicate_category_anchor`, () => {
        expectCode(withCategories([category(name, ["a"])]), "menu.categories[0].name", "duplicate_category_anchor");
      });
    }
    it("un nombre que contiene una sección fija pero deja otra ancla es válido", () => {
      expectValid(withCategories([category("Menú infantil", ["a"]), category("Contacto directo", ["b"])]));
    });
    it("un nombre con signos y tildes que deja ancla es válido", () => {
      expectValid(withCategories([category("¡Pizzas y más!", ["a"])]));
    });
  });

  it("un nombre de categoría que no es texto → invalid_type, sin romper las reglas de nombres", () => {
    expectCode(withCategories([{ name: 5, dishes: [dish("a")] }, category("X", ["b"])]), "menu.categories[0].name", "invalid_type");
  });
});

// ---------- RF-4: platos ----------
describe("RF-4: platos", () => {
  it("un plato con solo `id` y nombre es válido", () => {
    expectValid(withCategories([{ name: "Platos", dishes: [{ id: "solo", name: "Solo nombre" }] }]));
  });
  it("un plato con todos los campos es válido", () => {
    expectValid(full());
  });

  describe("identificador", () => {
    const P = `${DISH}.id`;
    for (const ok of ["a", "dulce-cayote", "p1", "3d", "a".repeat(60), "-"]) {
      it(`"${ok.slice(0, 20)}" (${ok.length}) es válido`, () => expectValid(setPath(full(), P, ok)));
    }
    for (const bad of ["Mayus", "con espacio", "a".repeat(61), "ñandú", "a_b", "", "a.b", " a"]) {
      it(`"${bad.slice(0, 20)}" (${bad.length}) → invalid_id`, () => expectCode(setPath(full(), P, bad), P, "invalid_id"));
    }
    it("un número → invalid_type", () => expectCode(setPath(full(), P, 5), P, "invalid_type"));
    it("repetido en la misma categoría → duplicate_id en el segundo", () => {
      expectCode(setPath(full(), "menu.categories[0].dishes[1].id", "empanadas"), "menu.categories[0].dishes[1].id", "duplicate_id");
    });
    it("repetido entre categorías → duplicate_id en el segundo", () => {
      expectCode(setPath(full(), "menu.categories[1].dishes[0].id", "empanadas"), "menu.categories[1].dishes[0].id", "duplicate_id");
    });
    it("un id usado tres veces → un error en cada repetido", () => {
      const cats = [category("A", ["x", "x"]), category("B", ["x"])];
      const dupes = validateSite(withCategories(cats)).errors.filter((e) => e.code === "duplicate_id").map((e) => e.path);
      assert.deepEqual(dupes, ["menu.categories[0].dishes[1].id", "menu.categories[1].dishes[0].id"]);
    });
    it("ids distintos en todo el menú → válido", () => {
      expectValid(withCategories(spread(4, 40)));
    });
  });

  describe("nombre y descripción", () => {
    it("el nombre admite 80 caracteres y 81 → too_long", () => {
      expectValid(setPath(full(), `${DISH}.name`, "á".repeat(80)));
      expectCode(setPath(full(), `${DISH}.name`, "á".repeat(81)), `${DISH}.name`, "too_long");
    });
    it("la descripción admite 160 caracteres y 161 → too_long", () => {
      expectValid(setPath(full(), `${DISH}.description`, "á".repeat(160)));
      const e = errorAt(setPath(full(), `${DISH}.description`, "á".repeat(161)), `${DISH}.description`);
      assert.equal(e?.code, "too_long");
      assert.match(e.message, /160/);
    });
    for (const f of ["name", "description"]) {
      it(`${f} con salto de línea → line_break`, () => {
        expectCode(setPath(full(), `${DISH}.${f}`, "uno\ndos"), `${DISH}.${f}`, "line_break");
        expectCode(setPath(full(), `${DISH}.${f}`, "uno\rdos"), `${DISH}.${f}`, "line_break");
      });
      it(`${f} solo con espacios → empty`, () => {
        expectCode(setPath(full(), `${DISH}.${f}`, "   "), `${DISH}.${f}`, "empty");
      });
    }
    it("el nombre de una categoría con salto de línea → line_break", () => {
      expectCode(setPath(full(), "menu.categories[0].name", "uno\ndos"), "menu.categories[0].name", "line_break");
    });
  });

  describe("precio", () => {
    const P = `${DISH}.price`;
    for (const ok of [0.01, 10.5, 12.5, 1500, 19.99, 99999999.99]) {
      it(`${ok} es válido`, () => expectValid(setPath(full(), P, ok)));
    }
    const BAD = [
      [0, "price_not_positive"], [-1, "price_not_positive"], [-0.01, "price_not_positive"],
      [100000000, "price_too_high"], [1.234, "price_too_many_decimals"], [0.001, "price_too_many_decimals"],
      ["12,50", "invalid_type"], ["1800", "invalid_type"], [Number.NaN, "invalid_type"],
      [Number.POSITIVE_INFINITY, "invalid_type"], [null, "invalid_type"],
    ];
    for (const [bad, code] of BAD) {
      it(`${String(bad)} (${typeof bad}) → ${code}`, () => expectCode(setPath(full(), P, bad), P, code));
    }
    it("sin precio es válido (carta sin precios)", () => expectValid(delPath(full(), P)));
  });

  describe("foto", () => {
    const IMG = `${DISH}.image`;
    it("con URL y `alt` es válida", () => expectValid(setPath(full(), IMG, { url: "https://example.com/a.jpg", alt: "Plato" })));
    it("sin `alt` → required en `alt`", () => {
      expectCode(setPath(full(), IMG, { url: "https://example.com/a.jpg" }), `${IMG}.alt`, "required");
    });
    it("sin `url` → required en `url`", () => {
      expectCode(setPath(full(), IMG, { alt: "Plato" }), `${IMG}.url`, "required");
    });
    it("`alt` vacío → empty", () => expectCode(setPath(full(), `${IMG}.alt`, " "), `${IMG}.alt`, "empty"));
    it("`alt` admite 120 caracteres y 121 → too_long", () => {
      expectValid(setPath(full(), `${IMG}.alt`, "á".repeat(120)));
      expectCode(setPath(full(), `${IMG}.alt`, "á".repeat(121)), `${IMG}.alt`, "too_long");
    });
    it("`alt` con salto de línea → line_break", () => {
      expectCode(setPath(full(), `${IMG}.alt`, "a\nb"), `${IMG}.alt`, "line_break");
    });
    it("la foto como texto plano (contrato 2.x) → invalid_type", () => {
      expectCode(setPath(full(), IMG, "https://example.com/a.jpg"), IMG, "invalid_type");
    });
    for (const bad of ["ftp://example.com/a.jpg", "javascript:alert(1)", "data:text/html,x", "example.com/a.jpg", "#menu", ""]) {
      it(`URL ${JSON.stringify(bad)} → invalid_url`, () => expectCode(setPath(full(), `${IMG}.url`, bad), `${IMG}.url`, "invalid_url"));
    }
  });
});

// ---------- RF-5: modo del botón ----------
describe("RF-5: modo del botón de los platos", () => {
  const P = "menu.buttonMode";
  for (const ok of ["reservar", "pedir", "consultar"]) {
    it(`"${ok}" es válido`, () => expectValid(setPath(full(), P, ok)));
  }
  for (const bad of ["Pedir", "RESERVAR", "pedir ", "comprar", "", "reserva"]) {
    it(`${JSON.stringify(bad)} → unknown_button_mode con los valores permitidos`, () => {
      const e = errorAt(setPath(full(), P, bad), P);
      assert.equal(e?.code, "unknown_button_mode");
      assert.deepEqual([...e.expected].sort(), ["consultar", "pedir", "reservar"]);
    });
  }
  for (const bad of [5, null, true, ["pedir"]]) {
    it(`${JSON.stringify(bad)} (no es un texto) → invalid_type`, () => expectCode(setPath(full(), P, bad), P, "invalid_type"));
  }
  it("la etiqueta propia admite 40 caracteres y 41 → too_long", () => {
    expectValid(setPath(full(), "menu.ctaLabel", "á".repeat(40)));
    expectCode(setPath(full(), "menu.ctaLabel", "á".repeat(41)), "menu.ctaLabel", "too_long");
  });
  it("la etiqueta propia con salto de línea → line_break", () => {
    expectCode(setPath(full(), "menu.ctaLabel", "a\nb"), "menu.ctaLabel", "line_break");
  });
  it("sin modo, `applyDefaults` usa «consultar» y la etiqueta de ese modo en el idioma de la web", () => {
    const base = delPath(delPath(full(), "menu.buttonMode"), "menu.ctaLabel");
    const es = schema.applyDefaults(base);
    assert.equal(es.menu.buttonMode, "consultar");
    assert.equal(es.menu.ctaLabel, es.ui.catalog.consultar);
    const en = schema.applyDefaults(setPath(base, "language", "en"));
    assert.equal(en.menu.ctaLabel, en.ui.catalog.consultar);
    assert.notEqual(en.menu.ctaLabel, es.menu.ctaLabel);
  });
  it("cada modo tiene su etiqueta por idioma y la etiqueta propia gana", () => {
    for (const language of ["es", "en", "pt"]) {
      for (const mode of ["reservar", "pedir", "consultar"]) {
        const base = delPath(setPath(setPath(full(), "language", language), P, mode), "menu.ctaLabel");
        const out = schema.applyDefaults(base);
        assert.equal(out.menu.ctaLabel, out.ui.catalog[mode], `${language}/${mode}`);
        assert.equal(schema.applyDefaults(setPath(base, "menu.ctaLabel", "Propia")).menu.ctaLabel, "Propia");
      }
    }
  });
  it("`applyDefaults` no muta la entrada ni inventa otros datos", () => {
    const input = full();
    const before = structuredClone(input);
    const out = schema.applyDefaults(input);
    assert.deepEqual(input, before);
    for (const key of ["name", "tagline", "description", "hero", "contact"]) assert.deepEqual(out[key], before[key]);
    assert.deepEqual(out.menu.categories, before.menu.categories);
  });
  it("lo ausente equivale a vacío: destacados [] y redes {}; moneda ARS", () => {
    const out = schema.applyDefaults(MIN());
    assert.deepEqual(out.about.highlights, []);
    assert.deepEqual(out.social, {});
    assert.equal(out.menu.currency, "ARS");
  });
});

// ---------- RF-7: WhatsApp, contacto, idioma y redes ----------
describe("RF-7: WhatsApp", () => {
  const P = "contact.whatsapp";
  for (const ok of ["12345678", "123456789012345", "5491112345678"]) {
    it(`"${ok}" (${ok.length} dígitos) es válido`, () => expectValid(setPath(full(), P, ok)));
  }
  for (const bad of ["1234567", "1234567890123456", "+5491112345678", "54 9 11 1234 5678", "54-9-11-1234", "54911abc5678", ""]) {
    it(`"${bad}" → invalid_whatsapp`, () => expectCode(setPath(full(), P, bad), P, "invalid_whatsapp"));
  }
  it("un número (no texto) → invalid_type", () => expectCode(setPath(full(), P, 5491112345678), P, "invalid_type"));
  it("el mensaje explica el formato", () => {
    assert.match(errorAt(setPath(full(), P, "+54"), P).message, /d[ií]gitos/);
  });
  it("el contrato no admite otros números de WhatsApp (ni en el menú ni por plato)", () => {
    expectCode(setPath(full(), "menu.whatsapp", "5491112345678"), "menu.whatsapp", "unrecognized_field");
    expectCode(setPath(full(), `${DISH}.whatsapp`, "5491112345678"), `${DISH}.whatsapp`, "unrecognized_field");
  });
});

describe("RF-7: teléfono", () => {
  const P = "contact.phone";
  for (const ok of ["+54 9 11 1234-5678", "(011) 4321-8765", "1234-5678", "123456789012345"]) {
    it(`"${ok}" es válido y se acepta tal cual`, () => expectValid(setPath(full(), P, ok)));
  }
  for (const bad of ["11 abcd 5678", "1234567", "1234567890123456", "+++", "11.1234.5678", "llamar al 12345678"]) {
    it(`"${bad}" → invalid_phone`, () => expectCode(setPath(full(), P, bad), P, "invalid_phone"));
  }
});

describe("RF-7: email", () => {
  const P = "contact.email";
  const longEmail = (domainTail) =>
    `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(domainTail)}.com`;
  it("254 caracteres es válido y 255 → invalid_email", () => {
    assert.equal(longEmail(57).length, 254);
    expectValid(setPath(full(), P, longEmail(57)));
    expectCode(setPath(full(), P, longEmail(58)), P, "invalid_email");
  });
  for (const ok of ["a@b.co", "hola@restaurante-mirador.com.ar", "nombre.apellido+tag@dominio.org"]) {
    it(`"${ok}" es válido`, () => expectValid(setPath(full(), P, ok)));
  }
  for (const bad of ["sin-arroba", "a@", "@x.com", "a b@c.com", "a@b", "a@@b.com"]) {
    it(`"${bad}" → invalid_email`, () => expectCode(setPath(full(), P, bad), P, "invalid_email"));
  }
});

describe("RF-7: al menos un email o un teléfono", () => {
  it("sin email ni teléfono → missing_contact_method en `contact`", () => {
    expectCode(delPath(delPath(full(), "contact.phone"), "contact.email"), "contact", "missing_contact_method");
  });
  it("con solo email o solo teléfono es válido", () => {
    expectValid(MIN());
    expectValid(delPath(full(), "contact.email"));
    expectValid(setPath(delPath(MIN(), "contact.email"), "contact.phone", "1234-5678"));
  });
  it("un teléfono inválido no cuenta como ausente: solo se informa el teléfono", () => {
    const d = setPath(delPath(MIN(), "contact.email"), "contact.phone", "abc");
    expectCode(d, "contact.phone", "invalid_phone");
    assert.equal(codeAt(d, "contact"), undefined);
  });
});

describe("RF-7: idioma", () => {
  for (const ok of ["es", "en", "pt"]) it(`"${ok}" es válido`, () => expectValid(setPath(full(), "language", ok)));
  for (const bad of ["ES", "es ", "fr", "es-AR", "", "español"]) {
    it(`${JSON.stringify(bad)} → unknown_language con los idiomas permitidos`, () => {
      const e = errorAt(setPath(full(), "language", bad), "language");
      assert.equal(e?.code, "unknown_language");
      assert.deepEqual([...e.expected].sort(), ["en", "es", "pt"]);
    });
  }
  it("un valor que no es texto → invalid_type", () => expectCode(setPath(full(), "language", 5), "language", "invalid_type"));
  it("sin idioma, `applyDefaults` usa español", () => {
    assert.equal(schema.applyDefaults(delPath(full(), "language")).language, "es");
  });
});

describe("RF-7: redes sociales", () => {
  it("no se valida el dominio: una URL ajena a la red es válida", () => {
    expectValid(setPath(full(), "social.instagram", "https://example.com/perfil"));
    expectValid(setPath(full(), "social.facebook", "https://fb.com/mirador"));
  });
  it("una red social no admite anclas internas", () => {
    expectCode(setPath(full(), "social.instagram", "#contacto"), "social.instagram", "invalid_url");
  });
});

// ---------- Enlaces: URLs y anclas ----------
const urlOfLength = (n) => "https://example.com/" + "a".repeat(n - "https://example.com/".length);
const GOOD_URLS = [
  "https://example.com", "http://example.com/ruta?q=1#x", "HTTPS://EXAMPLE.COM",
  "https://localhost:4321/x", urlOfLength(2000),
];
const BAD_URLS = [
  "javascript:alert(1)", "data:text/html,x", "mailto:a@b.com", "tel:+5491112345678",
  "ftp://example.com", "https://user:pass@example.com", "https://exa mple.com",
  " https://example.com", "https://example.com ", "//example.com", "example.com",
  "https://", "", urlOfLength(2001),
];

describe("URLs de fotos de plato, redes y botones (http/https)", () => {
  const URL_FIELDS = [`${DISH}.image.url`, "social.instagram", "social.facebook", "hero.ctaPrimary.href", "hero.ctaSecondary.href"];
  for (const path of URL_FIELDS) {
    for (const ok of GOOD_URLS) {
      it(`${path}: "${ok.slice(0, 40)}" (${ok.length}) es válida`, () => expectValid(setPath(full(), path, ok)));
    }
    for (const bad of BAD_URLS) {
      it(`${path}: "${bad.slice(0, 40)}" (${bad.length}) → invalid_url`, () => expectCode(setPath(full(), path, bad), path, "invalid_url"));
    }
  }
});

describe("anclas internas en botones (formato)", () => {
  for (const path of ["hero.ctaPrimary.href", "hero.ctaSecondary.href"]) {
    for (const ok of ["#inicio", "#nosotros", "#menu", "#contacto"]) {
      it(`${path}: "${ok}" es válido`, () => expectValid(setPath(full(), path, ok)));
    }
    for (const bad of ["#", "#Contacto", "#con tacto", "# contacto", "#con_tacto", "#ñandú"]) {
      it(`${path}: "${bad}" → invalid_anchor`, () => expectCode(setPath(full(), path, bad), path, "invalid_anchor"));
    }
    it(`${path}: "#servicios" (sección eliminada) → unknown_anchor con las secciones disponibles`, () => {
      const e = errorAt(setPath(full(), path, "#servicios"), path);
      assert.equal(e?.code, "unknown_anchor");
      assert.deepEqual([...e.expected].sort(), ["#contacto", "#inicio", "#menu", "#nosotros"]);
    });
    it(`${path}: un ancla de categoría no es una sección → unknown_anchor`, () => {
      expectCode(setPath(full(), path, "#postres"), path, "unknown_anchor");
    });
  }
});

// ---------- Reglas de texto ----------
const LABEL_FIELDS = ["hero.ctaPrimary.label", "hero.ctaSecondary.label", "about.highlights[0]", "menu.ctaLabel", "menu.categories[0].name"];
const SHORT_FIELDS = ["name", "tagline", "hero.headline", "about.title", `${DISH}.name`];
const LONG_FIELDS = ["description", "hero.subheadline", "about.body"];
const MAX_BY_FIELD = new Map([
  ...LABEL_FIELDS.map((p) => [p, 40]),
  ...SHORT_FIELDS.map((p) => [p, 80]),
  ...LONG_FIELDS.map((p) => [p, 500]),
]);

describe("longitudes máximas por tipo de campo", () => {
  for (const [path, max] of MAX_BY_FIELD) {
    it(`"${path}": ${max} caracteres válido, ${max + 1} → too_long`, () => {
      expectValid(setPath(full(), path, "á".repeat(max)), path);
      const e = errorAt(setPath(full(), path, "á".repeat(max + 1)), path);
      assert.equal(e?.code, "too_long", `se esperaba too_long en ${path}`);
      assert.match(e.message, new RegExp(String(max)));
    });
  }
  it("un emoji con tono de piel y una letra con tilde combinada cuentan como 1", () => {
    const emoji = "\u{1F44D}\u{1F3FD}";
    assert.ok(emoji.length > 1);
    expectValid(setPath(full(), "name", emoji.repeat(80)));
    expectInvalidAt(setPath(full(), "name", emoji.repeat(81)), "name");
    expectValid(setPath(full(), "tagline", "é".repeat(80)));
  });
});

describe("al menos un carácter visible", () => {
  for (const path of [...LABEL_FIELDS, ...SHORT_FIELDS, ...LONG_FIELDS]) {
    it(`"${path}" solo con espacios → empty`, () => assert.ok(hasError(setPath(full(), path, "   "), path, "empty")));
  }
  it("un largo solo con saltos de línea también cuenta como vacío", () => {
    expectCode(setPath(full(), "about.body", "\n\n \t\n"), "about.body", "empty");
  });
  it("un texto con espacios alrededor pero con contenido es válido y no se recorta", () => {
    const data = setPath(full(), "name", "  Mirador  ");
    expectValid(data);
    assert.equal(data.name, "  Mirador  ");
  });
});

describe("saltos de línea y texto plano", () => {
  for (const path of [...LABEL_FIELDS, ...SHORT_FIELDS]) {
    it(`"${path}" con salto de línea → line_break`, () => {
      assert.ok(hasError(setPath(full(), path, "uno\ndos"), path, "line_break"));
      assert.ok(hasError(setPath(full(), path, "uno\rdos"), path, "line_break"));
    });
  }
  for (const path of LONG_FIELDS) {
    it(`"${path}" admite saltos de línea`, () => expectValid(setPath(full(), path, "primera línea\nsegunda línea")));
  }
  it("el HTML escrito en un texto es válido (se mostrará como texto literal)", () => {
    expectValid(setPath(full(), "name", "<b>Mirador</b> & Co"));
    expectValid(setPath(full(), `${DISH}.name`, "<script>alert(1)</script>"));
  });
});

// ---------- Informe de errores ----------
describe("forma de cada error", () => {
  const SNAKE = /^[a-z][a-z0-9_]*$/;
  it("falta un obligatorio → código `required`, mensaje en español con la ruta", () => {
    const e = errorAt(delPath(full(), "hero.headline"), "hero.headline");
    assert.equal(e?.code, "required");
    assert.match(e.code, SNAKE);
    assert.match(e.message, /obligatorio/);
    assert.match(e.message, /hero\.headline/);
  });
  it("tipo incorrecto → código `invalid_type`", () => {
    const e = errorAt(setPath(full(), `${DISH}.name`, 5), `${DISH}.name`);
    assert.equal(e?.code, "invalid_type");
    assert.match(e.message, /debe ser/);
  });
  it("texto vacío → código `empty`", () => {
    const e = errorAt(setPath(full(), "hero.headline", ""), "hero.headline");
    assert.equal(e?.code, "empty");
    assert.match(e.message, /vac[ií]o/);
  });
  it("campo desconocido → código `unrecognized_field`", () => {
    const e = errorAt(setPath(full(), "extra", 1), "extra");
    assert.equal(e?.code, "unrecognized_field");
    assert.match(e.message, /no est[aá] previsto/);
  });
  it("la ruta incluye la posición en categorías y platos", () => {
    const r = validateSite(delPath(full(), "menu.categories[1].dishes[0].name"));
    assert.ok(errorPaths(r).includes("menu.categories[1].dishes[0].name"));
  });
  it("todos los códigos que emite el validador están documentados en ERROR_CODES", () => {
    const documented = new Set(schema.ERROR_CODES.map((e) => e.code));
    let d = delPath(full(), "name");
    d = setPath(d, "extra", 1);
    d = setPath(d, "services", []);
    d = setPath(d, "contact.whatsapp", "x");
    d = setPath(d, "menu.buttonMode", "Nope");
    d = delPath(delPath(d, "contact.phone"), "contact.email");
    d = setPath(d, "hero.ctaPrimary.href", "#otra");
    d = setPath(d, "menu.categories", [
      { name: "Menú", dishes: [{ id: "A", name: "x", price: -1, image: { url: "ftp://x", alt: "a" } }, dish("b"), dish("b")] },
      { name: "Vacía", dishes: [] },
      { name: "vacía", dishes: [dish("c")] },
      { name: "!!", dishes: [dish("d")] },
    ]);
    const codes = new Set(validateSite(d).errors.map((e) => e.code));
    for (const c of [
      "required", "unrecognized_field", "removed_field", "invalid_whatsapp", "unknown_button_mode",
      "missing_contact_method", "unknown_anchor", "duplicate_category_anchor", "invalid_id",
      "price_not_positive", "invalid_url", "duplicate_id", "empty_category", "duplicate_category",
      "empty_category_anchor",
    ]) {
      assert.ok(codes.has(c), `se esperaba el código ${c}; hubo ${[...codes].join(", ")}`);
    }
    for (const c of codes) assert.ok(documented.has(c), `el código ${c} no está en ERROR_CODES`);
  });
});

describe("todos los errores a la vez, sin tope y en orden determinista", () => {
  it("errores en distintos niveles salen todos", () => {
    let d = delPath(full(), "hero.headline");
    d = setPath(d, `${DISH}.name`, 5);
    d = setPath(d, "extra", 1);
    d = setPath(d, "products", []);
    const paths = errorPaths(validateSite(d));
    for (const p of ["hero.headline", `${DISH}.name`, "extra", "products"]) {
      assert.ok(paths.includes(p), `falta el error de "${p}"; hubo [${paths.join(", ")}]`);
    }
  });
  it("sin tope: 120 platos sin id dan 120 errores o más", () => {
    const cats = spread(12, 120).map((c) => ({ ...c, dishes: c.dishes.map(({ id, ...rest }) => rest) }));
    const r = validateSite(withCategories(cats));
    assert.ok(r.errors.length >= 120, `se esperaban ≥ 120 errores; hubo ${r.errors.length}`);
  });
  it("el orden es determinista y no depende del orden de las claves de entrada", () => {
    const a = { ...full() };
    delete a.name;
    delete a.tagline;
    const b = Object.fromEntries(Object.entries(a).reverse());
    assert.deepEqual(validateSite(a), validateSite(a));
    assert.deepEqual(errorPaths(validateSite(a)), errorPaths(validateSite(b)));
  });
  it("los errores salen ordenados por ruta", () => {
    let d = delPath(full(), "tagline");
    d = delPath(d, "name");
    d = delPath(d, "about.title");
    const paths = errorPaths(validateSite(d));
    assert.deepEqual(paths, [...paths].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)));
  });
  it("un error de campo y varios cruzados salen juntos", () => {
    let d = setPath(full(), "hero.headline", 5);
    d = delPath(delPath(d, "contact.phone"), "contact.email");
    d = setPath(d, "menu.categories[1].dishes", []);
    d = setPath(d, "hero.ctaPrimary.href", "#otra");
    const paths = errorPaths(validateSite(d));
    for (const p of ["hero.headline", "contact", "menu.categories[1].dishes", "hero.ctaPrimary.href"]) {
      assert.ok(paths.includes(p), `falta "${p}"; hubo [${paths.join(", ")}]`);
    }
  });
  it("un mismo problema se informa una sola vez por ruta y código", () => {
    const r = validateSite(setPath(full(), "menu.categories[1].dishes", []));
    const keys = r.errors.map((e) => `${e.path}|${e.code}`);
    assert.equal(new Set(keys).size, keys.length);
  });
});

describe("datos degenerados no rompen el validador", () => {
  for (const [label, value] of [["null", null], ["texto", "x"], ["lista", []], ["undefined", undefined], ["número", 5]]) {
    it(`entrada completa = ${label} → rechazada con un error en la raíz`, () => {
      const r = validateSite(value);
      assert.equal(r.ok, false);
      assert.equal(r.errors[0].path, "");
      assert.equal(r.errors[0].code, "invalid_type");
    });
  }
  const CASES = [
    ["name", null], ["hero", null], ["menu", null], ["menu.categories", "x"], ["menu.categories[0]", null],
    ["menu.categories[0].dishes", "x"], ["menu.categories[0].dishes[0]", 5], [`${DISH}.price`, "12,50"],
    [`${DISH}.price`, Number.NaN], [`${DISH}.image`, []], ["hero.ctaSecondary", null], ["social", []],
  ];
  for (const [path, value] of CASES) {
    it(`${path} = ${String(value)} → error con esa ruta, sin excepción`, () => {
      const data = setPath(full(), path, value);
      let r;
      assert.doesNotThrow(() => {
        r = validateSite(data);
      });
      assert.equal(r.ok, false);
      assert.ok(errorPaths(r).includes(path), `esperaba error en ${path}; hubo [${errorPaths(r).join(", ")}]`);
    });
  }
  it("las reglas cruzadas toleran cualquier forma", () => {
    for (const data of [
      { menu: "x", contact: null, hero: 5 },
      { menu: { categories: [null, 5, "x"] }, contact: [], hero: { ctaPrimary: null } },
      { menu: { categories: [{ name: 1, dishes: [{ id: 1, price: "x" }, null] }], currency: 5 } },
      { menu: { categories: [{ name: "A", dishes: "x" }] }, schedule: "x", gallery: 3, location: [] },
    ]) {
      assert.doesNotThrow(() => validateSite(data));
      assert.equal(validateSite(data).ok, false);
    }
  });
  it("la entrada no se muta y el informe no devuelve datos corregidos", () => {
    const data = setPath(full(), "name", "  Nombre con espacios  ");
    const before = structuredClone(data);
    const r = validateSite(data);
    assert.deepEqual(data, before);
    assert.equal("data" in r, false);
  });
});

describe("texto legible y estructura equivalentes", () => {
  it("el informe es JSON puro", () => {
    const r = validateSite(delPath(full(), "name"));
    assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
  });
  it("formatReport() lista cada error con su ruta, código y mensaje, y la versión", () => {
    const r = validateSite(setPath(delPath(full(), "name"), "extra", 1));
    const text = schema.formatReport(r);
    for (const e of r.errors) {
      assert.ok(text.includes(e.path), `el texto debe incluir la ruta ${e.path}`);
      assert.ok(text.includes(e.code), `el texto debe incluir el código ${e.code}`);
      assert.ok(text.includes(e.message), `el texto debe incluir el mensaje de ${e.path}`);
    }
    assert.match(text, /1\.2/);
  });
  it("formatReport() de datos válidos lo indica", () => {
    assert.match(schema.formatReport(validateSite(full())), /v[aá]lidos/);
  });
});

// ======================= PARTE 2 (T12): RF-8 a RF-13 =======================
// Datos con todo lo opcional de la parte 2 (horarios, ubicación, galería e imágenes) para borrarlo de a uno.
const rich = () =>
  mutate(full(), (d) => {
    d.schedule = [{ day: "Lunes a viernes", hours: "12:00 a 23:00" }, { day: "Domingo", hours: "Cerrado" }];
    d.location = {
      address: "Av. del Puerto 1234, Ciudad Ejemplo",
      mapEmbedUrl: "https://www.google.com/maps/embed?pb=x",
      directionsUrl: "https://maps.example.com/ir",
    };
    d.gallery = [{ url: "https://placehold.co/800x600", alt: "Salón principal" }];
    d.hero.image = { url: "https://placehold.co/1600x900", alt: "Fachada" };
    d.about.image = { url: "https://placehold.co/800x600", alt: "Cocina" };
  });
const rows = (n) => Array.from({ length: n }, (_, i) => ({ day: `Día ${i}`, hours: "12:00 a 23:00" }));
const photos = (n) => Array.from({ length: n }, (_, i) => ({ url: `https://placehold.co/${i + 1}`, alt: `Foto ${i}` }));

// ---------- RF-8: horarios ----------
describe("RF-8: horarios", () => {
  it("sin horarios es válido y con horarios también", () => {
    expectValid(MIN());
    expectValid(rich());
  });
  it("1 y 7 filas son válidas; 8 → too_many", () => {
    expectValid(setPath(rich(), "schedule", rows(1)));
    expectValid(setPath(rich(), "schedule", rows(7)));
    expectCode(setPath(rich(), "schedule", rows(8)), "schedule", "too_many");
  });
  it("con 8 filas se informan también los errores de sus elementos", () => {
    const r = rows(8);
    delete r[7].hours;
    const paths = errorPaths(validateSite(setPath(rich(), "schedule", r)));
    assert.ok(paths.includes("schedule") && paths.includes("schedule[7].hours"), paths.join(", "));
  });
  it("`day` admite 40 caracteres y 41 → too_long; `hours` admite 80 y 81 → too_long", () => {
    expectValid(setPath(rich(), "schedule[0].day", "á".repeat(40)));
    expectCode(setPath(rich(), "schedule[0].day", "á".repeat(41)), "schedule[0].day", "too_long");
    expectValid(setPath(rich(), "schedule[0].hours", "á".repeat(80)));
    expectCode(setPath(rich(), "schedule[0].hours", "á".repeat(81)), "schedule[0].hours", "too_long");
  });
  for (const f of ["day", "hours"]) {
    it(`${f} con salto de línea → line_break`, () => {
      expectCode(setPath(rich(), `schedule[0].${f}`, "a\nb"), `schedule[0].${f}`, "line_break");
    });
    it(`${f} vacío o solo espacios → empty`, () => {
      expectCode(setPath(rich(), `schedule[0].${f}`, "  "), `schedule[0].${f}`, "empty");
    });
    it(`falta ${f} → required`, () => {
      expectCode(delPath(rich(), `schedule[0].${f}`), `schedule[0].${f}`, "required");
    });
  }
  it("texto libre: «Cerrado», turnos partidos y filas repetidas son válidos", () => {
    const schedule = [
      { day: "Lunes", hours: "Cerrado" },
      { day: "Martes", hours: "12:00 a 15:00 y 20:00 a 00:00" },
      { day: "Martes", hours: "12:00 a 15:00 y 20:00 a 00:00" },
      { day: "Lunes", hours: "Cerrado" },
    ];
    expectValid(setPath(rich(), "schedule", schedule));
  });
  it("lista vacía equivale a ausente: es válida", () => {
    expectValid(setPath(rich(), "schedule", []));
  });
  it("fila con campo desconocido → unrecognized_field", () => {
    expectCode(setPath(rich(), "schedule[0].extra", "x"), "schedule[0].extra", "unrecognized_field");
  });
  it("horarios que no son una lista → invalid_type", () => {
    expectCode(setPath(rich(), "schedule", "x"), "schedule", "invalid_type");
  });
});

// ---------- RF-9: ubicación ----------
describe("RF-9: ubicación", () => {
  const L = "location";
  it("ubicación solo con dirección es válida", () => {
    expectValid(setPath(rich(), L, { address: "Calle 1" }));
  });
  it("ubicación sin dirección → required en `location.address`", () => {
    expectCode(setPath(rich(), L, { mapEmbedUrl: "https://example.com/m" }), "location.address", "required");
    expectCode(setPath(rich(), L, {}), "location.address", "required");
  });
  it("la dirección admite 150 caracteres y 151 → too_long; con salto de línea → line_break; vacía → empty", () => {
    expectValid(setPath(rich(), "location.address", "á".repeat(150)));
    expectCode(setPath(rich(), "location.address", "á".repeat(151)), "location.address", "too_long");
    expectCode(setPath(rich(), "location.address", "a\nb"), "location.address", "line_break");
    expectCode(setPath(rich(), "location.address", " "), "location.address", "empty");
  });
  it("campo desconocido en la ubicación → unrecognized_field", () => {
    expectCode(setPath(rich(), "location.lat", 1), "location.lat", "unrecognized_field");
  });

  describe("mapEmbedUrl (solo https)", () => {
    const P = "location.mapEmbedUrl";
    for (const ok of ["https://example.com/embed", "HTTPS://EXAMPLE.COM/x", "https://www.google.com/maps/embed?pb=!1m18", urlOfLength(2000)]) {
      it(`"${ok.slice(0, 40)}" es válida (no se restringe el dominio)`, () => expectValid(setPath(rich(), P, ok)));
    }
    for (const bad of [
      "http://example.com/embed", "https://user:pass@example.com/x", "https://exa mple.com", "https://example.com/a b",
      "javascript:alert(1)", "data:text/html,x", "ftp://example.com", "//example.com", "example.com", "", "https://", urlOfLength(2001),
    ]) {
      it(`${JSON.stringify(bad.slice(0, 40))} → invalid_https_url`, () => expectCode(setPath(rich(), P, bad), P, "invalid_https_url"));
    }
    it("sin mapa es válido", () => expectValid(delPath(rich(), P)));
  });

  describe("directionsUrl («Cómo llegar», http o https)", () => {
    const P = "location.directionsUrl";
    for (const ok of ["https://example.com/ir", "http://example.com/ir"]) {
      it(`"${ok}" es válida`, () => expectValid(setPath(rich(), P, ok)));
    }
    for (const bad of ["javascript:alert(1)", "ftp://example.com", "https://u:p@example.com", "https://exa mple.com", "example.com", ""]) {
      it(`${JSON.stringify(bad)} → invalid_url`, () => expectCode(setPath(rich(), P, bad), P, "invalid_url"));
    }
    it("sin «Cómo llegar» es válido", () => expectValid(delPath(rich(), P)));
  });

  describe("applyDefaults de la ubicación", () => {
    it("sin `directionsUrl` el enlace es una búsqueda de Google Maps con la dirección codificada", () => {
      const address = "Av. del Puerto 1234, Ñandú & Co #5";
      const out = schema.applyDefaults(setPath(delPath(rich(), "location.directionsUrl"), "location.address", address));
      assert.ok(out.location.directionsUrl.startsWith("https://www.google.com/maps/search/"), out.location.directionsUrl);
      assert.ok(out.location.directionsUrl.includes(encodeURIComponent(address)), out.location.directionsUrl);
      assert.equal(new URL(out.location.directionsUrl).searchParams.get("query"), address);
    });
    it("con `directionsUrl` se respeta tal cual", () => {
      assert.equal(schema.applyDefaults(rich()).location.directionsUrl, "https://maps.example.com/ir");
    });
    it("sin ubicación no se inventa una", () => {
      const out = schema.applyDefaults(delPath(rich(), "location"));
      assert.equal(out.location, undefined);
    });
    it("horarios y galería ausentes equivalen a listas vacías", () => {
      const out = schema.applyDefaults(MIN());
      assert.deepEqual(out.schedule, []);
      assert.deepEqual(out.gallery, []);
    });
  });
});

// ---------- RF-10: galería ----------
describe("RF-10: galería", () => {
  it("1 y 12 fotos son válidas; 13 → too_many", () => {
    expectValid(setPath(rich(), "gallery", photos(1)));
    expectValid(setPath(rich(), "gallery", photos(12)));
    expectCode(setPath(rich(), "gallery", photos(13)), "gallery", "too_many");
  });
  it("con 13 fotos se informan también los errores de sus elementos", () => {
    const g = photos(13);
    delete g[12].alt;
    const paths = errorPaths(validateSite(setPath(rich(), "gallery", g)));
    assert.ok(paths.includes("gallery") && paths.includes("gallery[12].alt"), paths.join(", "));
  });
  it("foto sin `alt` → required; sin `url` → required", () => {
    expectCode(setPath(rich(), "gallery", [{ url: "https://example.com/a.jpg" }]), "gallery[0].alt", "required");
    expectCode(setPath(rich(), "gallery", [{ alt: "x" }]), "gallery[0].url", "required");
  });
  it("`alt` admite 120 caracteres y 121 → too_long; vacío → empty; con salto de línea → line_break", () => {
    expectValid(setPath(rich(), "gallery[0].alt", "á".repeat(120)));
    expectCode(setPath(rich(), "gallery[0].alt", "á".repeat(121)), "gallery[0].alt", "too_long");
    expectCode(setPath(rich(), "gallery[0].alt", " "), "gallery[0].alt", "empty");
    expectCode(setPath(rich(), "gallery[0].alt", "a\nb"), "gallery[0].alt", "line_break");
  });
  for (const bad of ["ftp://example.com/a.jpg", "javascript:alert(1)", "example.com/a.jpg", "https://u:p@example.com/a.jpg"]) {
    it(`URL ${JSON.stringify(bad)} → invalid_url`, () => expectCode(setPath(rich(), "gallery[0].url", bad), "gallery[0].url", "invalid_url"));
  }
  it("galería vacía equivale a ausente: es válida", () => {
    expectValid(setPath(rich(), "gallery", []));
  });
  it("una foto como texto plano → invalid_type", () => {
    expectCode(setPath(rich(), "gallery", ["https://example.com/a.jpg"]), "gallery[0]", "invalid_type");
  });
});

// ---------- RF-11: imágenes de hero y nosotros, títulos de sección ----------
describe("RF-11: hero.image, about.image y sections", () => {
  for (const base of ["hero.image", "about.image"]) {
    it(`${base}: con URL y \`alt\` es válida y es opcional`, () => {
      expectValid(rich());
      expectValid(delPath(rich(), base));
    });
    it(`${base}: sin \`alt\` → required; sin \`url\` → required`, () => {
      expectCode(setPath(rich(), base, { url: "https://example.com/a.jpg" }), `${base}.alt`, "required");
      expectCode(setPath(rich(), base, { alt: "x" }), `${base}.url`, "required");
    });
    it(`${base}: \`alt\` 120 válido, 121 → too_long, vacío → empty`, () => {
      expectValid(setPath(rich(), `${base}.alt`, "á".repeat(120)));
      expectCode(setPath(rich(), `${base}.alt`, "á".repeat(121)), `${base}.alt`, "too_long");
      expectCode(setPath(rich(), `${base}.alt`, ""), `${base}.alt`, "empty");
    });
    for (const bad of ["ftp://example.com/a.jpg", "javascript:alert(1)", "#menu", "https://u:p@example.com/a.jpg"]) {
      it(`${base}.url ${JSON.stringify(bad)} → invalid_url`, () => expectCode(setPath(rich(), `${base}.url`, bad), `${base}.url`, "invalid_url"));
    }
    it(`${base}: como texto plano → invalid_type`, () => {
      expectCode(setPath(rich(), base, "https://example.com/a.jpg"), base, "invalid_type");
    });
  }

  describe("sections", () => {
    const sec = (obj, base = rich) => setPath(base(), "sections", obj);
    for (const key of ["menu", "gallery", "location", "contact"]) {
      it(`${key}: título y subtítulo opcionales y válidos`, () => {
        expectValid(sec({ [key]: { title: "Título", subtitle: "Subtítulo" } }));
        expectValid(sec({ [key]: {} }));
      });
      it(`${key}: título 80/81 y subtítulo 200/201`, () => {
        expectValid(sec({ [key]: { title: "á".repeat(80), subtitle: "á".repeat(200) } }));
        expectCode(sec({ [key]: { title: "á".repeat(81) } }), `sections.${key}.title`, "too_long");
        expectCode(sec({ [key]: { subtitle: "á".repeat(201) } }), `sections.${key}.subtitle`, "too_long");
      });
    }
    it("una sección que no existe en el contrato (about) → unrecognized_field", () => {
      expectCode(sec({ about: { title: "x" } }), "sections.about", "unrecognized_field");
    });
    it("con sección sin datos (galería ausente) los títulos se aceptan sin efecto", () => {
      expectValid(sec({ gallery: { title: "Fotos" } }, MIN));
    });
    it("applyDefaults: títulos neutros por idioma y subtítulo solo si se dio", () => {
      for (const language of ["es", "en", "pt"]) {
        const out = schema.applyDefaults(setPath(MIN(), "language", language));
        for (const key of ["menu", "gallery", "location", "contact"]) {
          assert.equal(out.sections[key].title, out.ui.nav[key], `${language}/${key}`);
          assert.equal(out.sections[key].subtitle, undefined);
        }
      }
      const out = schema.applyDefaults(sec({ menu: { title: "Carta", subtitle: "Del día" } }, MIN));
      assert.deepEqual(out.sections.menu, { title: "Carta", subtitle: "Del día" });
    });
  });
});

// ---------- RF-11, RF-9, RF-10: anclas condicionales ----------
describe("anclas condicionales #galeria y #ubicacion", () => {
  const BUTTONS = ["hero.ctaPrimary.href", "hero.ctaSecondary.href"];
  const bare = () => MIN();
  const withSecondary = (d) => setPath(d, "hero.ctaSecondary", { label: "Ir", href: "#menu" });
  const ALWAYS = ["#contacto", "#inicio", "#menu", "#nosotros"];

  for (const path of BUTTONS) {
    const to = (d, anchor) => setPath(withSecondary(d), path, anchor);
    it(`${path}: #galeria con fotos es válido; sin galería o con galería vacía → unknown_anchor`, () => {
      const g = setPath(bare(), "gallery", photos(1));
      expectValid(to(g, "#galeria"));
      expectCode(to(bare(), "#galeria"), path, "unknown_anchor");
      expectCode(to(setPath(bare(), "gallery", []), "#galeria"), path, "unknown_anchor");
    });
    it(`${path}: #ubicacion con solo horarios, con solo ubicación o con ambos es válido`, () => {
      expectValid(to(setPath(bare(), "schedule", rows(1)), "#ubicacion"));
      expectValid(to(setPath(bare(), "location", { address: "Calle 1" }), "#ubicacion"));
      expectValid(to(rich(), "#ubicacion"));
    });
    it(`${path}: #ubicacion sin horarios ni ubicación (o con horarios vacíos) → unknown_anchor`, () => {
      expectCode(to(bare(), "#ubicacion"), path, "unknown_anchor");
      expectCode(to(setPath(bare(), "schedule", []), "#ubicacion"), path, "unknown_anchor");
    });
    it(`${path}: el error lista solo las secciones disponibles`, () => {
      assert.deepEqual([...errorAt(to(bare(), "#otra"), path).expected].sort(), ALWAYS);
      const e = errorAt(to(setPath(setPath(bare(), "gallery", photos(1)), "schedule", rows(1)), "#otra"), path);
      assert.deepEqual([...e.expected].sort(), [...ALWAYS, "#galeria", "#ubicacion"].sort());
      const onlyLocation = errorAt(to(setPath(bare(), "location", { address: "x" }), "#otra"), path);
      assert.deepEqual([...onlyLocation.expected].sort(), [...ALWAYS, "#ubicacion"].sort());
    });
  }
  it("las secciones fijas siempre existen", () => {
    for (const a of ALWAYS) expectValid(setPath(bare(), "hero.ctaPrimary.href", a));
  });
});

// ---------- RF-13: fixtures y datos demo ----------
describe("RF-13: fixtures del contrato 1.0", () => {
  const FIXTURES = [
    "site.min.json", "site.min.en.json", "site.min.pt.json",
    "site.max.json", "site.max.en.json", "site.max.pt.json",
    "site.mode.pedir.en.json", "site.mode.reservar.pt.json",
    "site.price.ars.en.json", "site.price.ars.pt.json", "site.price.clp.es.json",
    "site.price.mxn.es.json", "site.price.usd.es.json",
  ];
  for (const file of FIXTURES) {
    it(`${file} es válido`, () => expectValid(load(file), file));
  }
  it("las variantes de idioma, modo y moneda traen lo que su nombre dice", () => {
    for (const [file, path, value] of [
      ["site.min.en.json", "language", "en"], ["site.min.pt.json", "language", "pt"],
      ["site.max.en.json", "language", "en"], ["site.max.pt.json", "language", "pt"],
      ["site.mode.pedir.en.json", "menu.buttonMode", "pedir"], ["site.mode.reservar.pt.json", "menu.buttonMode", "reservar"],
      ["site.price.clp.es.json", "menu.currency", "CLP"], ["site.price.mxn.es.json", "menu.currency", "MXN"],
      ["site.price.usd.es.json", "menu.currency", "USD"],
    ]) {
      const [o, k] = parentOf(load(file), path);
      assert.equal(o[k], value, `${file}: ${path}`);
    }
  });
  it("las fixtures de galería (spec 004) son válidas y traen lo que su nombre dice", () => {
    const one = load("site.gal.one.es.json");
    const five = load("site.gal.five.en.json");
    expectValid(one, "site.gal.one.es.json");
    expectValid(five, "site.gal.five.en.json");
    assert.equal(one.language, "es");
    assert.equal(one.gallery.length, 1);
    assert.equal(five.language, "en");
    assert.equal(five.gallery.length, 5);
    assert.equal(five.hero.ctaSecondary.href, "#galeria");
    assert.ok(five.gallery.some((p) => p.alt.includes('"') && p.alt.includes("&")), "un alt con comillas y &");
    for (const [file, d] of [["one", one], ["five", five]]) assert.equal(d.sections, undefined, `${file}: sin sections`);
  });
  it("el máximo llena los límites: 12 categorías, 120 platos, 7 filas de horarios y 12 fotos", () => {
    const max = MAX();
    assert.equal(max.menu.categories.length, 12);
    assert.equal(max.menu.categories.reduce((n, c) => n + c.dishes.length, 0), 120);
    assert.equal(max.schedule.length, 7);
    assert.equal(max.gallery.length, 12);
  });
  it("el mínimo no trae ningún opcional de la parte 2", () => {
    const min = MIN();
    for (const k of ["schedule", "location", "gallery", "social", "sections"]) assert.equal(min[k], undefined, k);
    assert.equal(min.hero.image, undefined);
    assert.equal(min.about.image, undefined);
  });
});

describe("RF-13: datos demo (src/content/site.data.json)", () => {
  const demo = () => JSON.parse(readFileSync(new URL("../src/content/site.data.json", import.meta.url), "utf8"));
  const dishes = () => demo().menu.categories.flatMap((c) => c.dishes);

  it("cumple el contrato 1.0", () => {
    const r = validateSite(demo());
    assert.equal(r.ok, true, schema.formatReport(r));
  });
  it("tiene 4 categorías y de 9 a 12 platos", () => {
    assert.equal(demo().menu.categories.length, 4);
    assert.ok(dishes().length >= 9 && dishes().length <= 12, `platos: ${dishes().length}`);
  });
  it("incluye un plato sin foto, otro sin precio y otro sin descripción", () => {
    assert.ok(dishes().some((d) => d.image === undefined));
    assert.ok(dishes().some((d) => d.price === undefined));
    assert.ok(dishes().some((d) => d.description === undefined));
  });
  it("horarios con una fila «Cerrado»; ubicación con mapa y «Cómo llegar»; galería", () => {
    const d = demo();
    assert.ok(d.schedule.some((r) => r.hours === "Cerrado"));
    assert.ok(d.location.mapEmbedUrl && d.location.directionsUrl);
    assert.ok(d.gallery.length > 0);
  });
  it("las fotos de hero, nosotros y galería usan URLs de marcador de posición", () => {
    const d = demo();
    for (const photo of [d.hero.image, d.about.image, ...d.gallery]) {
      assert.ok(photo, "falta una foto");
      assert.match(photo.url, /^https:\/\/placehold\.co\//);
    }
  });
  it("no usa campos eliminados ni el WhatsApp propio del catálogo", () => {
    const d = demo();
    for (const k of ["products", "productGridConfig", "services", "testimonials"]) assert.equal(d[k], undefined, k);
    assert.equal(d.contact.address, undefined);
    assert.equal(d.about.stats, undefined);
    assert.ok(d.contact.whatsapp);
  });
});

// ---------- RF-12: script de validación (CLI) ----------
describe("RF-12: validate-site (línea de comandos)", () => {
  const ROOT = fileURLToPath(new URL("..", import.meta.url));
  const SCRIPT = join(ROOT, "scripts", "validate-site.mjs");
  const NODE_FLAGS = ["--experimental-strip-types", "--disable-warning=ExperimentalWarning"];
  const dir = mkdtempSync(join(tmpdir(), "site-cli-"));

  const writeJson = (name, data) => {
    const file = join(dir, name);
    writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data));
    return file;
  };
  const run = (args = [], env = {}) => {
    const base = { ...process.env };
    delete base.SITE_DATA;
    return spawnSync(process.execPath, [...NODE_FLAGS, SCRIPT, ...args], { cwd: ROOT, env: { ...base, ...env }, encoding: "utf8" });
  };
  const invalid = () => {
    let d = delPath(rich(), "hero.headline");
    d = setPath(d, `${DISH}.name`, 5);
    d = setPath(d, "services", []);
    return setPath(d, "menu.categories[1].dishes", []);
  };
  const PATHS = ["hero.headline", `${DISH}.name`, "services", "menu.categories[1].dishes"];

  it("datos válidos → salida 0 y lo indica", () => {
    const r = run([writeJson("ok.json", rich())]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /v[aá]lidos/);
  });
  it("datos inválidos → salida 1 con la lista completa de errores y sus códigos", () => {
    const r = run([writeJson("bad.json", invalid())]);
    assert.equal(r.status, 1, r.stderr);
    for (const p of PATHS) assert.ok(r.stdout.includes(p), `la salida debe incluir ${p}:\n${r.stdout}`);
    for (const c of ["removed_field", "empty_category", "invalid_type", "required"]) assert.ok(r.stdout.includes(c), c);
  });
  it("el texto es idéntico al de la API (formatReport)", () => {
    const data = invalid();
    const r = run([writeJson("same.json", data)]);
    assert.equal(r.stdout.trim(), schema.formatReport(validateSite(data)).trim());
  });
  it("--json entrega el mismo informe que la API, con la versión 1.2", () => {
    const data = invalid();
    const r = run([writeJson("json.json", data), "--json"]);
    assert.equal(r.status, 1);
    assert.deepEqual(JSON.parse(r.stdout), validateSite(data));
    assert.equal(JSON.parse(r.stdout).schemaVersion, "1.2");
  });
  it("--json con datos válidos → salida 0 e informe ok", () => {
    const r = run([writeJson("okjson.json", rich()), "--json"]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).ok, true);
  });
  it("sin argumentos valida los datos por defecto (demo válida) → salida 0", () => {
    const r = run([]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
  it("respeta SITE_DATA cuando no hay argumento, y el argumento tiene prioridad", () => {
    const r = run([], { SITE_DATA: writeJson("env-bad.json", invalid()) });
    assert.equal(r.status, 1);
    assert.ok(r.stdout.includes("hero.headline"));
    const r2 = run([writeJson("arg-good.json", rich())], { SITE_DATA: writeJson("env-bad2.json", invalid()) });
    assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  });
  it("archivo inexistente → salida 2 con mensaje en español (no es un error de datos)", () => {
    const r = run([join(dir, "no-existe.json")]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /No se pudo leer/);
  });
  it("JSON mal formado → salida 2 con mensaje en español", () => {
    const r = run([writeJson("roto.json", "{ no es json")]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /JSON/);
  });
  it("no modifica el archivo de datos", () => {
    const file = writeJson("intacto.json", invalid());
    const before = readFileSync(file, "utf8");
    run([file]);
    assert.equal(readFileSync(file, "utf8"), before);
  });
  it("limpieza", () => rmSync(dir, { recursive: true, force: true }));
});

// ---------- RF-12: documentación del contrato ----------
describe("RF-12: documentación generada desde el esquema", () => {
  const docsDir = new URL("../docs/", import.meta.url);
  const committed = (name) => readFileSync(new URL(name, docsDir), "utf8");
  const generator = () => import("./export-schema.mjs");
  const NEW_CODES = ["empty_category", "duplicate_category", "empty_category_anchor", "duplicate_category_anchor", "unknown_button_mode", "invalid_https_url"];

  it("docs/site.schema.json coincide con lo que genera el esquema", async () => {
    const { renderSchemaJson } = await generator();
    const problem = compareDocument("docs/site.schema.json", committed("site.schema.json"), renderSchemaJson());
    assert.equal(problem, null, problem ?? undefined);
  });
  it("docs/site-schema.md coincide con lo que genera el esquema", async () => {
    const { renderSchemaMarkdown } = await generator();
    const problem = compareDocument("docs/site-schema.md", committed("site-schema.md"), renderSchemaMarkdown());
    assert.equal(problem, null, problem ?? undefined);
  });
  it("todo campo del esquema tiene descripción", () => {
    const json = JSON.parse(committed("site.schema.json"));
    const missing = [];
    const walk = (node, prefix) => {
      for (const [key, sub] of Object.entries(node.properties ?? {})) {
        const isList = sub.type === "array";
        const path = prefix ? `${prefix}.${key}` : key;
        if (!sub.description) missing.push(path);
        const child = isList ? sub.items : sub;
        if (child?.properties) walk(child, isList ? `${path}[]` : path);
      }
    };
    walk(json, "");
    assert.deepEqual(missing, [], `campos sin descripción: ${missing.join(", ")}`);
  });
  it("el JSON Schema refleja obligatoriedad y límites de listas del contrato 1.0", () => {
    const json = JSON.parse(committed("site.schema.json"));
    assert.equal(json.additionalProperties, false);
    for (const key of ["name", "tagline", "description", "hero", "about", "contact", "menu"]) {
      assert.ok(json.required.includes(key), `"${key}" debe ser obligatorio`);
    }
    for (const key of ["language", "social", "schedule", "location", "gallery", "sections"]) {
      assert.ok(!json.required.includes(key), `"${key}" debe ser opcional`);
    }
    for (const key of ["products", "productGridConfig", "services", "testimonials"]) {
      assert.equal(json.properties[key], undefined, `"${key}" no debe existir`);
    }
    assert.equal(json.properties.contact.properties.address, undefined);
    assert.equal(json.properties.about.properties.stats, undefined);
    assert.equal(json.properties.menu.properties.categories.minItems, 1);
    assert.equal(json.properties.menu.properties.categories.maxItems, 12);
    assert.equal(json.properties.schedule.maxItems, 7);
    assert.equal(json.properties.gallery.maxItems, 12);
    assert.equal(json.properties.about.properties.highlights.maxItems, 5);
    assert.ok(json.properties.hero.properties.image && json.properties.about.properties.image);
  });
  it("el Markdown declara la versión 1.2, el registro de cambios y que los datos no llevan versión", () => {
    const md = committed("site-schema.md");
    assert.ok(md.includes("Versión del contrato: 1.2"));
    for (const entry of schema.CHANGELOG) {
      assert.ok(md.includes(`### ${entry.version}`), `falta la versión ${entry.version}`);
      for (const change of entry.changes) assert.ok(md.includes(change), `falta el cambio: ${change}`);
    }
    assert.match(md, /no llevan (un campo de )?versi[oó]n/);
  });
  it("cada código de ERROR_CODES (con significado) y cada regla cruzada aparece en el Markdown", () => {
    const md = committed("site-schema.md");
    assert.ok(schema.ERROR_CODES.length > 0);
    for (const { code, meaning } of schema.ERROR_CODES) {
      assert.ok(md.includes(`\`${code}\``), `falta el código ${code}`);
      assert.ok(meaning && meaning.length > 0, `el código ${code} necesita significado`);
    }
    for (const { code, rule } of schema.CROSS_RULES) {
      assert.ok(md.includes(rule), `falta la regla de ${code}`);
    }
  });
  it("los códigos nuevos están en ERROR_CODES y en el Markdown; `inconsistent_category` ya no es un código", () => {
    const md = committed("site-schema.md");
    const codes = schema.ERROR_CODES.map((e) => e.code);
    for (const c of NEW_CODES) {
      assert.ok(codes.includes(c), `${c} falta en ERROR_CODES`);
      assert.ok(md.includes(`\`${c}\``), `${c} falta en el Markdown`);
    }
    for (const gone of ["inconsistent_category", "unknown_icon", "invalid_rating", "too_many_categories"]) {
      assert.ok(!codes.includes(gone), `${gone} no debe estar en ERROR_CODES`);
      assert.ok(!schema.CROSS_RULES.some((r) => r.code === gone), `${gone} no debe estar en CROSS_RULES`);
    }
  });
  it("los códigos que se mantienen conservan su significado", () => {
    const meaning = (c) => schema.ERROR_CODES.find((e) => e.code === c)?.meaning ?? "";
    assert.match(meaning("duplicate_id"), /repetido/);
    assert.match(meaning("missing_contact_method"), /email o un teléfono/);
    assert.match(meaning("unknown_anchor"), /secci[oó]n/);
    assert.match(meaning("invalid_whatsapp"), /8 a 15/);
    assert.match(meaning("price_not_positive"), /0/);
  });
  it("todos los códigos que emite el validador están documentados (cobertura de reglas de la parte 2)", () => {
    const documented = new Set(schema.ERROR_CODES.map((e) => e.code));
    let d = setPath(rich(), "location", { mapEmbedUrl: "http://x.example", directionsUrl: "ftp://x" });
    d = setPath(d, "schedule", rows(8));
    d = setPath(d, "gallery", photos(13));
    d = setPath(d, "hero.ctaPrimary.href", "#nada");
    const codes = new Set(validateSite(d).errors.map((e) => e.code));
    for (const c of ["required", "invalid_https_url", "invalid_url", "too_many", "unknown_anchor"]) {
      assert.ok(codes.has(c), `se esperaba ${c}; hubo ${[...codes].join(", ")}`);
    }
    for (const c of codes) assert.ok(documented.has(c), `el código ${c} no está en ERROR_CODES`);
  });
});

// ---------- Contrato 1.1: plan, destacados y página libre (spec 007) ----------
describe("Contrato 1.1: plan Negocio+", () => {
  const block = (n = 0, extra = {}) => ({ title: `Bloque ${n}`, text: `Texto del bloque ${n}.`, ...extra });
  const PAGE = (extra = {}) => ({ slug: "historia", title: "Nuestra historia", blocks: [block()], ...extra });
  const negocio = (page = PAGE()) => mutate(MIN(), (d) => { d.plan = "negocio"; d.page = page; });
  const withFeatured = (n) =>
    mutate(MIN(), (d) => {
      d.menu.categories = [{ name: "Platos", dishes: Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, ...(i < n && { featured: true }) })) }];
    });

  it("una web 1.0 sin `plan` ni `page` sigue siendo válida; `catalogo` sin page y `negocio` con page también", () => {
    expectValid(MIN());
    expectValid(MAX());
    expectValid(setPath(MIN(), "plan", "catalogo"));
    expectValid(negocio());
  });
  it("plan fuera de la lista → unknown_plan", () => {
    expectCode(setPath(MIN(), "plan", "premium"), "plan", "unknown_plan");
  });
  it("`negocio` sin `page` → plan_requires_page", () => {
    expectCode(setPath(MIN(), "plan", "negocio"), "page", "plan_requires_page");
  });
  it("`page` sin `plan: negocio` → page_requires_plan (sin plan y con `catalogo`)", () => {
    expectCode(setPath(MIN(), "page", PAGE()), "page", "page_requires_plan");
    expectCode(mutate(MIN(), (d) => { d.plan = "catalogo"; d.page = PAGE(); }), "page", "page_requires_plan");
  });
  it("plan inválido con `page` → solo unknown_plan (sin page_requires_plan)", () => {
    const errors = validateSite(mutate(MIN(), (d) => { d.plan = "Negocio"; d.page = PAGE(); })).errors;
    assert.deepEqual(errors.map((e) => e.code), ["unknown_plan"]);
  });
  it("hasta 4 destacados es válido; 5 → too_many_featured", () => {
    expectValid(withFeatured(4));
    expectCode(withFeatured(5), "menu", "too_many_featured");
  });
  it("bloques: 1 y 6 válidos; 0 → too_few; 7 → too_many", () => {
    expectValid(negocio(PAGE({ blocks: Array.from({ length: 6 }, (_, i) => block(i)) })));
    expectCode(negocio(PAGE({ blocks: [] })), "page.blocks", "too_few");
    expectCode(negocio(PAGE({ blocks: Array.from({ length: 7 }, (_, i) => block(i)) })), "page.blocks", "too_many");
  });
  it("slug: solo minúsculas, números y guiones → invalid_slug", () => {
    for (const bad of ["Historia", "mi página", "-a", "a--b", "a_b", ""]) {
      expectCode(negocio(PAGE({ slug: bad })), "page.slug", "invalid_slug");
    }
    expectValid(negocio(PAGE({ slug: "quienes-somos-2" })));
  });
  it("slug: 60 caracteres válido; 61 → too_long", () => {
    expectValid(negocio(PAGE({ slug: "a".repeat(60) })));
    expectCode(negocio(PAGE({ slug: "a".repeat(61) })), "page.slug", "too_long");
  });
  it("slug reservado (`menu`, `404`, `index`) → reserved_slug", () => {
    for (const bad of ["menu", "404", "index"]) expectCode(negocio(PAGE({ slug: bad })), "page.slug", "reserved_slug");
  });
  it("la foto de un bloque lleva `url` http(s) y `alt` como las demás fotos", () => {
    expectValid(negocio(PAGE({ blocks: [block(0, { image: { url: "https://placehold.co/1", alt: "Salón" } })] })));
    expectCode(negocio(PAGE({ blocks: [block(0, { image: { url: "ftp://x.example/a.jpg", alt: "x" } })] })), "page.blocks[0].image.url", "invalid_url");
    expectCode(negocio(PAGE({ blocks: [block(0, { image: { url: "https://placehold.co/1" } })] })), "page.blocks[0].image.alt", "required");
  });
});
