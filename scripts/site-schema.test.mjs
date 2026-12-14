// Casos de ejemplo del contrato de datos 1.0 del restaurante (spec 001), parte 1: RF-1 a RF-7.
// La parte 2 (horarios, ubicación, galería, imágenes, demo, CLI y documentación; RF-8 a RF-13) se añade en T12.
// Ejecutar: node --test scripts/site-schema.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateSite } from "../src/content/site.schema.ts";
import * as schema from "../src/content/site.schema.ts";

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
describe("RF-1: versión 1.0 y campos eliminados", () => {
  it("la versión es 1.0 y el historial tiene una sola entrada, la 1.0", () => {
    assert.equal(schema.SCHEMA_VERSION, "1.0");
    assert.equal(schema.CHANGELOG.length, 1);
    assert.equal(schema.CHANGELOG[0].version, "1.0");
    assert.ok(schema.CHANGELOG[0].changes.length > 0);
  });
  it("el informe lleva la versión 1.0, en datos válidos y en inválidos", () => {
    assert.equal(validateSite(full()).schemaVersion, "1.0");
    assert.equal(validateSite(delPath(full(), "name")).schemaVersion, "1.0");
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
    assert.match(text, /1\.0/);
  });
  it("formatReport() de datos válidos lo indica", () => {
    assert.match(schema.formatReport(validateSite(full())), /v[aá]lidos/);
  });
});
