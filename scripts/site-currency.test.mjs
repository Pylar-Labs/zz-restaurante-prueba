// Tests de la moneda y del formato de precio (spec 001, RF-6): campo `menu.currency`, regla de
// decimales por moneda, valores por defecto, formato exacto de las 27 combinaciones y documentación.
// Ejecutar: node --test scripts/site-currency.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as schema from "../src/content/site.schema.ts";
import { CURRENCIES, CURRENCY_DECIMALS, formatPrice } from "../src/content/price-format.ts";

const { validateSite, applyDefaults, formatReport } = schema;

// ---------- Ayudantes ----------
const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const doc = (name) => readFileSync(fileURLToPath(new URL(`../docs/${name}`, import.meta.url)), "utf8");
const MIN = () => load("site.min.json");
const MAX = () => load("site.max.json");

const dish = (id, price) => ({ id, name: `Plato ${id}`, description: "Descripción.", price });
// Datos mínimos con un menú de una categoría con platos de esos precios; `menu` extra se mezcla (moneda, modo...).
const catalog = ({ menu = {}, prices = [100], language } = {}) => {
  const data = MIN();
  data.menu = { ...menu, categories: [{ name: "Platos", dishes: prices.map((price, i) => dish(`p${i + 1}`, price)) }] };
  if (language !== undefined) data.language = language;
  return data;
};
const withCurrency = (currency, prices = [100], extra = {}) => catalog({ menu: { currency, ...extra }, prices });
const priceAt = (i) => `menu.categories[0].dishes[${i}].price`;

const errorsOf = (data) => validateSite(data).errors;
const find = (errors, path, code) => errors.find((e) => e.path === path && e.code === code);
const CURRENCY_PATH = "menu.currency";

function assertValid(data, label = "datos") {
  const r = validateSite(data);
  assert.equal(r.ok, true, `${label} deberían ser válidos: ${formatReport(r)}`);
}

const NB = " ";
const un = (s) => s.replaceAll("␣", NB);
const LANGS = ["es", "en", "pt"];
const decimalsOf = (c) => (c === "CLP" || c === "COP" ? 0 : 2);

// Tabla aprobada en el plan 006 (RF-15). [español, inglés, portugués]; el espacio no separable se escribe ␣.
const TYPICAL = {
  ARS: ["$␣1.800,50", "ARS␣1,800.50", "ARS␣1.800,50"], USD: ["US$␣1.800,50", "$1,800.50", "US$␣1.800,50"],
  EUR: ["EUR␣1.800,50", "€1,800.50", "€␣1.800,50"], BRL: ["BRL␣1.800,50", "R$1,800.50", "R$␣1.800,50"],
  MXN: ["$1,800.50", "MX$1,800.50", "MX$␣1.800,50"], CLP: ["$1.800", "CLP␣1,800", "CLP␣1.800"],
  COP: ["$␣1.800", "COP␣1,800", "COP␣1.800"], PEN: ["S/␣1,800.50", "PEN␣1,800.50", "PEN␣1.800,50"],
  UYU: ["$␣1.800,50", "UYU␣1,800.50", "UYU␣1.800,50"],
};
const MAXIMUM = {
  ARS: ["$␣99.999.999,99", "ARS␣99,999,999.99", "ARS␣99.999.999,99"], USD: ["US$␣99.999.999,99", "$99,999,999.99", "US$␣99.999.999,99"],
  EUR: ["EUR␣99.999.999,99", "€99,999,999.99", "€␣99.999.999,99"], BRL: ["BRL␣99.999.999,99", "R$99,999,999.99", "R$␣99.999.999,99"],
  MXN: ["$99,999,999.99", "MX$99,999,999.99", "MX$␣99.999.999,99"], CLP: ["$99.999.999", "CLP␣99,999,999", "CLP␣99.999.999"],
  COP: ["$␣99.999.999", "COP␣99,999,999", "COP␣99.999.999"], PEN: ["S/␣99,999,999.99", "PEN␣99,999,999.99", "PEN␣99.999.999,99"],
  UYU: ["$␣99.999.999,99", "UYU␣99,999,999.99", "UYU␣99.999.999,99"],
};
const MINIMUM = { ARS: ["$␣0,01", "ARS␣0.01", "ARS␣0,01"], USD: ["US$␣0,01", "$0.01", "US$␣0,01"], CLP: ["$1", "CLP␣1", "CLP␣1"] };

// ---------- RF-1: las nueve monedas ----------
describe("RF-6: campo `menu.currency`", () => {
  it("las monedas incluidas son exactamente las nueve", () => {
    assert.deepEqual([...CURRENCIES], ["ARS", "USD", "EUR", "BRL", "MXN", "CLP", "COP", "PEN", "UYU"]);
  });
  for (const currency of ["ARS", "USD", "EUR", "BRL", "MXN", "CLP", "COP", "PEN", "UYU"]) {
    it(`"${currency}" es válido`, () => assertValid(withCurrency(currency, [decimalsOf(currency) === 0 ? 1800 : 1800.5])));
  }
  it("sin el campo es válido", () => {
    assertValid(MIN());
    assertValid(MAX());
    assertValid(catalog({ menu: { buttonMode: "pedir" }, prices: [1800.5] }));
  });
});

// ---------- RF-3: texto fuera de la lista ----------
describe("RF-6: moneda no incluida", () => {
  for (const bad of ["ars", "JPY", " USD", "USD ", "Usd", "", "US$", "dólar", "XXX"]) {
    it(`${JSON.stringify(bad)} → unknown_currency en la moneda, con las nueve válidas`, () => {
      const r = validateSite(withCurrency(bad));
      assert.equal(r.ok, false);
      const error = find(r.errors, CURRENCY_PATH, "unknown_currency");
      assert.ok(error, `salió ${JSON.stringify(r.errors.map((e) => `${e.path}:${e.code}`))}`);
      assert.deepEqual(error.expected, [...CURRENCIES]);
      assert.match(error.message, /currency/);
    });
  }
  it("no corrige el valor: la entrada queda igual", () => {
    const data = withCurrency("ars");
    const copy = structuredClone(data);
    validateSite(data);
    assert.deepEqual(data, copy);
  });
  it("formatReport lista las monedas permitidas", () => {
    assert.match(formatReport(validateSite(withCurrency("JPY"))), /ARS, USD, EUR, BRL, MXN, CLP, COP, PEN, UYU/);
  });
});

// ---------- RF-4: tipo equivocado ----------
describe("RF-6: moneda que no es un texto", () => {
  for (const bad of [null, 5, 0, true, [], ["USD"], {}, { code: "USD" }]) {
    it(`${JSON.stringify(bad)} → invalid_type`, () => {
      const errors = errorsOf(withCurrency(bad));
      assert.ok(find(errors, CURRENCY_PATH, "invalid_type"), `salió ${JSON.stringify(errors.map((e) => `${e.path}:${e.code}`))}`);
      assert.equal(find(errors, CURRENCY_PATH, "unknown_currency"), undefined);
    });
  }
});

// ---------- RF-2, RF-5: valor por defecto ----------
describe("RF-6: ARS por defecto", () => {
  it("sin moneda, la moneda resuelta es ARS", () => {
    assert.equal(applyDefaults(MIN()).menu.currency, "ARS");
    assert.equal(applyDefaults(catalog()).menu.currency, "ARS");
  });
  it("con otras claves del menú pero sin moneda, es ARS", () => {
    assert.equal(applyDefaults(catalog({ menu: { buttonMode: "pedir" } })).menu.currency, "ARS");
  });
  it("con moneda, es esa moneda", () => {
    assert.equal(applyDefaults(withCurrency("CLP", [1800])).menu.currency, "CLP");
  });
  it("la moneda es válida aunque ningún plato lleve precio", () => {
    const data = withCurrency("CLP");
    for (const d of data.menu.categories[0].dishes) delete d.price;
    assertValid(data);
    assert.equal(applyDefaults(data).menu.currency, "CLP");
  });
});

// ---------- RF-10: decimales por moneda ----------
describe("RF-6: un precio con decimales en una moneda que no los usa", () => {
  for (const currency of ["CLP", "COP"]) {
    it(`${currency} con 1800.5 → price_currency_decimals en la ruta del precio, con la moneda en el mensaje`, () => {
      const errors = errorsOf(withCurrency(currency, [1800, 1800.5]));
      const error = find(errors, priceAt(1), "price_currency_decimals");
      assert.ok(error, `salió ${JSON.stringify(errors.map((e) => `${e.path}:${e.code}`))}`);
      assert.ok(error.message.includes(currency), "el mensaje nombra la moneda");
      assert.equal(find(errors, priceAt(0), "price_currency_decimals"), undefined, "el entero es válido");
    });
    it(`${currency} se comprueba también con otro modo de botón`, () => {
      const errors = errorsOf(withCurrency(currency, [1800.5], { buttonMode: "pedir" }));
      assert.ok(find(errors, priceAt(0), "price_currency_decimals"));
    });
    it(`${currency} con un entero, o con ruido de coma flotante, es válido`, () => {
      assertValid(withCurrency(currency, [1800]));
      assertValid(withCurrency(currency, [1800.0000000000002]));
    });
    it(`${currency} con 1.005 da solo el error de "más de 2 decimales", sin duplicar`, () => {
      const codes = errorsOf(withCurrency(currency, [1.005])).filter((e) => e.path === priceAt(0)).map((e) => e.code);
      assert.deepEqual(codes, ["price_too_many_decimals"]);
    });
  }
  for (const currency of ["ARS", "USD", "EUR", "BRL", "MXN", "PEN", "UYU"]) {
    it(`${currency} admite hasta 2 decimales`, () => {
      assertValid(withCurrency(currency, [1800.5, 0.01, 99999999.99]));
      assert.ok(find(errorsOf(withCurrency(currency, [1.005])), priceAt(0), "price_too_many_decimals"));
    });
  }
  it("sin moneda (ARS) un precio con 2 decimales es válido", () => assertValid(catalog({ prices: [1800.5] })));
  it("el ruido de coma flotante en una moneda con decimales sigue siendo válido", () => {
    assertValid(withCurrency("USD", [0.30000000000000004, 19.989999999999998]));
  });
});

// ---------- RF-14: forma de los errores ----------
describe("RF-6, RF-12: los errores nuevos se suman a los demás en una lista", () => {
  it("moneda inválida más precio con decimales → solo el error de la moneda", () => {
    const codes = errorsOf(withCurrency("JPY", [1800.5])).map((e) => `${e.path}:${e.code}`);
    assert.ok(codes.includes(`${CURRENCY_PATH}:unknown_currency`));
    assert.equal(codes.some((c) => c.endsWith("price_currency_decimals")), false);
  });
  it("errores de moneda y de otros campos salen juntos y con la forma de siempre", () => {
    const data = withCurrency("CLP", [1800.5]);
    delete data.name;
    data.extra = 1;
    const r = validateSite(data);
    const codes = r.errors.map((e) => `${e.path}:${e.code}`);
    for (const expected of ["name:required", "extra:unrecognized_field", `${priceAt(0)}:price_currency_decimals`]) {
      assert.ok(codes.includes(expected), `falta ${expected}; salió ${JSON.stringify(codes)}`);
    }
    for (const e of r.errors) {
      assert.match(e.code, /^[a-z_]+$/);
      assert.ok(e.message.length > 0 && typeof e.path === "string");
    }
  });
  it("los dos códigos nuevos están documentados y la regla también", () => {
    const codes = schema.ERROR_CODES.map((e) => e.code);
    assert.ok(codes.includes("unknown_currency") && codes.includes("price_currency_decimals"));
    assert.ok(schema.CROSS_RULES.some((r) => r.code === "price_currency_decimals"));
  });
});

// ---------- RF-6, RF-7, RF-8: el formato exacto ----------
describe("RF-6: formatPrice con la tabla aprobada", () => {
  for (const currency of ["ARS", "USD", "EUR", "BRL", "MXN", "CLP", "COP", "PEN", "UYU"]) {
    LANGS.forEach((language, i) => {
      it(`${currency} en ${language}: típico y máximo`, () => {
        const typical = decimalsOf(currency) === 0 ? 1800 : 1800.5;
        const max = decimalsOf(currency) === 0 ? 99999999 : 99999999.99;
        assert.equal(formatPrice(typical, currency, language), un(TYPICAL[currency][i]));
        assert.equal(formatPrice(max, currency, language), un(MAXIMUM[currency][i]));
      });
    });
  }
  for (const [currency, row] of Object.entries(MINIMUM)) {
    it(`${currency}: precio mínimo en los tres idiomas`, () => {
      LANGS.forEach((language, i) => assert.equal(formatPrice(decimalsOf(currency) === 0 ? 1 : 0.01, currency, language), un(row[i])));
    });
  }
  it("un precio entero lleva dos decimales en las monedas que los usan y ninguno en CLP y COP", () => {
    assert.equal(formatPrice(1800, "ARS", "es"), un("$␣1.800,00"));
    assert.equal(formatPrice(1800, "USD", "en"), "$1,800.00");
    assert.equal(formatPrice(1800, "CLP", "es"), "$1.800");
    assert.equal(formatPrice(1800, "COP", "pt"), un("COP␣1.800"));
  });
  it("el símbolo no se confunde: pesos argentinos en inglés salen como ARS, no como dólar", () => {
    assert.ok(formatPrice(1800.5, "ARS", "en").startsWith("ARS"));
    assert.notEqual(formatPrice(1800.5, "ARS", "en")[0], "$");
  });
  it("símbolo y número no se parten: nunca hay un espacio normal, solo el no separable", () => {
    for (const c of CURRENCIES) for (const l of LANGS) assert.equal(formatPrice(1800, c, l).includes(" "), false, `${c}/${l}`);
  });
  it("el espacio no separable (U+00A0) aparece donde la tabla lo marca", () => {
    for (const c of CURRENCIES) LANGS.forEach((l, i) => assert.equal(formatPrice(1800.5, c, l).includes(NB), TYPICAL[c][i].includes("␣"), `${c}/${l}`));
  });
  it("el texto más ancho mide 17 caracteres (USD en español; ARS en inglés y portugués)", () => {
    for (const l of LANGS) {
      const widest = Math.max(...CURRENCIES.map((c) => formatPrice(decimalsOf(c) === 0 ? 99999999 : 99999999.99, c, l).length));
      assert.equal(widest, 17, l);
    }
  });
});

// ---------- RF-7, RF-9: decimales y no redondeo ----------
describe("RF-6: decimales por moneda y nada de redondeo", () => {
  it("la tabla de decimales coincide con lo que informa la plataforma", () => {
    for (const c of CURRENCIES) {
      const real = new Intl.NumberFormat("en-US", { style: "currency", currency: c }).resolvedOptions().maximumFractionDigits;
      assert.equal(CURRENCY_DECIMALS[c], real, c);
    }
  });
  it("CLP y COP no tienen decimales y el resto tiene 2", () => {
    for (const c of CURRENCIES) assert.equal(CURRENCY_DECIMALS[c], decimalsOf(c), c);
  });
  it("el ruido de coma flotante no cambia el valor mostrado", () => {
    assert.equal(formatPrice(0.30000000000000004, "ARS", "es"), un("$␣0,30"));
    assert.equal(formatPrice(19.989999999999998, "USD", "en"), "$19.99");
  });
  it("los dígitos mostrados son exactamente los del precio (sin redondear)", () => {
    for (const price of [0.01, 0.1, 0.29, 1.1, 19.99, 1234.56, 99999999.99, 5000, 0.05]) {
      for (const l of LANGS) {
        const digits = formatPrice(price, "USD", l).replace(/\D/g, "");
        assert.equal(Number(digits), Math.round(price * 100), `${price} en ${l}`);
      }
    }
  });
});

// ---------- RF-12: contrato 1.0 y documentación ----------
describe("RF-12: contrato 1.0", () => {
  it("la versión es 1.1 y el registro de cambios abre con ella", () => {
    assert.equal(schema.SCHEMA_VERSION, "1.1");
    assert.equal(schema.CHANGELOG[0].version, "1.1");
  });
  it("el JSON Schema lista las nueve monedas y deja el campo opcional", () => {
    const menu = JSON.parse(doc("site.schema.json")).properties.menu;
    const node = menu.properties.currency;
    assert.deepEqual(node.enum, [...CURRENCIES]);
    assert.ok(node.description?.length > 20);
    assert.ok(!(menu.required ?? []).includes("currency"));
  });
  it("el Markdown declara 1.1, el campo, los dos errores y la regla", () => {
    const md = doc("site-schema.md");
    assert.ok(md.includes("Versión del contrato: 1.1"));
    assert.ok(md.includes("`menu.currency`"));
    assert.ok(md.includes("unknown_currency"));
    assert.ok(md.includes("price_currency_decimals"));
  });
  it("la descripción del precio ya no dice que se muestra con el símbolo $ y formato argentino", () => {
    const row = doc("site-schema.md").split("\n").find((line) => line.startsWith("| `menu.categories[].dishes[].price`"));
    assert.ok(row, "falta la fila del precio");
    assert.equal(/símbolo \$/.test(row), false);
    assert.equal(/formato argentino/.test(row), false);
  });
});

// ---------- RF-17, RF-18: datos de ejemplo ----------
describe("RF-6: fixtures de precio", () => {
  const fixtures = [
    ["site.price.usd.es.json", "es", "USD", [0.01, 1800.5, 99999999.99]],
    ["site.price.ars.en.json", "en", "ARS", [0.01, 1800.5, 99999999.99]],
    ["site.price.ars.pt.json", "pt", "ARS", [0.01, 1800.5, 99999999.99]],
    ["site.price.clp.es.json", "es", "CLP", [1, 1800, 99999999]],
    ["site.price.mxn.es.json", "es", "MXN", [0.01, 1800.5, 99999999.99]],
  ];
  for (const [name, language, currency, prices] of fixtures) {
    it(`${name}: válido, ${language}, ${currency} y sus tres precios`, () => {
      const data = load(name);
      assertValid(data, name);
      assert.equal(data.language, language);
      assert.equal(data.menu.currency, currency);
      assert.deepEqual(data.menu.categories.flatMap((c) => c.dishes).map((d) => d.price), prices);
    });
  }
  it("los precios de los fixtures se muestran con el texto de la tabla", () => {
    assert.equal(formatPrice(99999999.99, "USD", "es"), un(MAXIMUM.USD[0]));
    assert.equal(formatPrice(99999999.99, "ARS", "en"), un(MAXIMUM.ARS[1]));
    assert.equal(formatPrice(99999999.99, "ARS", "pt"), un(MAXIMUM.ARS[2]));
    assert.equal(formatPrice(99999999, "CLP", "es"), un(MAXIMUM.CLP[0]));
    assert.equal(formatPrice(99999999.99, "MXN", "es"), un(MAXIMUM.MXN[0]));
  });
});
