// Tests de la analítica opcional y el aviso de cookies (seo-y-analitica: S7, S8, S11).
// Ejecutar: node --experimental-strip-types --test scripts/analytics.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyDefaults, validateSite } from "../src/content/site.schema.ts";
import { COOKIE_TEXT } from "../src/content/ui-text.ts";
import { expiredCookies, readChoice, toLoad, writeChoice } from "../src/content/consent.ts";

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const demo = json("../src/content/site.data.json");
const withAnalytics = (analytics) => ({ ...structuredClone(demo), analytics });
const errors = (analytics) => validateSite(withAnalytics(analytics)).errors.map((e) => `${e.path} ${e.code}`);

describe("contrato: analytics", () => {
  it("la demo no lo lleva", () => {
    assert.ok(!("analytics" in demo));
  });

  it("el caso de build con analítica es válido y es Negocio+", () => {
    const data = json("./fixtures/analytics.negocio.es.json");
    assert.deepEqual(validateSite(data).errors, []);
    assert.equal(data.plan, "negocio");
    assert.deepEqual(Object.keys(data.analytics), ["ga4Id", "metaPixelId"]);
  });

  it("formatos válidos, objeto vacío y solo uno de los dos", () => {
    for (const analytics of [
      {},
      { ga4Id: "G-ABCD" },
      { ga4Id: "G-A1B2C3D4E5F6G7H8I9J0" },
      { metaPixelId: "12345" },
      { ga4Id: "G-ABC123XYZ", metaPixelId: "12345678901234567890" },
    ]) {
      assert.deepEqual(errors(analytics), [], JSON.stringify(analytics));
    }
  });

  it("ga4Id inválido", () => {
    for (const ga4Id of ["", "G-ABC", "g-abcd", "G-abcd", "UA-12345", " G-ABCD", "G-ABCD ", "G-ABCD\n", "G-AB CD", 'G-ABCD"', "G-ABCD'", "G-ABCD</script>", `G-${"A".repeat(21)}`]) {
      assert.deepEqual(errors({ ga4Id }), ["analytics.ga4Id invalid_analytics_id"], JSON.stringify(ga4Id));
    }
  });

  it("metaPixelId inválido", () => {
    for (const metaPixelId of ["", "1234", "123456789012345678901", "12 345", "12345a", '12345"', "12345</script>", "12345\n"]) {
      assert.deepEqual(errors({ metaPixelId }), ["analytics.metaPixelId invalid_analytics_id"], JSON.stringify(metaPixelId));
    }
    assert.deepEqual(errors({ metaPixelId: 12345 }), ["analytics.metaPixelId invalid_type"]);
  });

  it("objeto estricto", () => {
    assert.deepEqual(errors({ gtmId: "GTM-1" }), ["analytics.gtmId unrecognized_field"]);
  });

  it("vacío equivale a ausente; con uno solo se conserva", () => {
    assert.equal(applyDefaults(withAnalytics({})).analytics, undefined);
    assert.equal(applyDefaults(demo).analytics, undefined);
    assert.deepEqual(applyDefaults(withAnalytics({ ga4Id: "G-ABCD" })).analytics, { ga4Id: "G-ABCD" });
  });
});

describe("textos del aviso", () => {
  it("los tres idiomas", () => {
    assert.deepEqual(COOKIE_TEXT.es, {
      text: "Esta web usa cookies para medir las visitas.",
      textWithAds: "Esta web usa cookies para medir las visitas y la publicidad.",
      accept: "Aceptar",
      reject: "Rechazar",
      preferences: "Preferencias de cookies",
    });
    assert.deepEqual(COOKIE_TEXT.en, {
      text: "This site uses cookies to measure visits.",
      textWithAds: "This site uses cookies to measure visits and advertising.",
      accept: "Accept",
      reject: "Reject",
      preferences: "Cookie preferences",
    });
    assert.deepEqual(COOKIE_TEXT.pt, {
      text: "Este site usa cookies para medir as visitas.",
      textWithAds: "Este site usa cookies para medir as visitas e a publicidade.",
      accept: "Aceitar",
      reject: "Recusar",
      preferences: "Preferências de cookies",
    });
  });
});

describe("decisión de consentimiento", () => {
  const memory = (initial) => {
    const map = new Map(initial);
    const store = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    };
    return () => store;
  };
  const broken = () => {
    throw new Error("SecurityError");
  };
  const ids = { ga4Id: "G-ABCD", metaPixelId: "12345" };

  it("elección aceptada, rechazada, ausente y desconocida", () => {
    assert.equal(readChoice(memory([["cookie-consent", "accepted"]])), "accepted");
    assert.equal(readChoice(memory([["cookie-consent", "rejected"]])), "rejected");
    assert.equal(readChoice(memory()), null);
    assert.equal(readChoice(memory([["cookie-consent", "yes"]])), null);
  });

  it("se guarda bajo la clave cookie-consent", () => {
    const store = memory();
    writeChoice(store, "rejected");
    assert.equal(store().getItem("cookie-consent"), "rejected");
  });

  it("localStorage que lanza: sin elección y nada falla", () => {
    assert.equal(readChoice(broken), null);
    assert.doesNotThrow(() => writeChoice(broken, "accepted"));
  });

  it("si no se puede escribir, no queda la elección anterior", () => {
    const store = memory([["cookie-consent", "accepted"]]);
    store().setItem = broken;
    writeChoice(store, "rejected");
    assert.equal(readChoice(store), null);
  });

  it("solo se carga algo con la elección aceptada, y solo lo configurado", () => {
    assert.deepEqual(toLoad("accepted", ids), ids);
    assert.deepEqual(toLoad("accepted", { ga4Id: "G-ABCD" }), { ga4Id: "G-ABCD" });
    assert.deepEqual(toLoad("accepted", { metaPixelId: "12345" }), { metaPixelId: "12345" });
    assert.deepEqual(toLoad("rejected", ids), {});
    assert.deepEqual(toLoad(null, ids), {});
  });

  it("borra solo _ga*, _fbp y _fbc, en el dominio y sus padres", () => {
    const out = expiredCookies("_ga=1; _ga_ABC=2; _gid=3; _fbp=4; _fbc=5; sesion=6; _fbpx=7", "www.ejemplo.com.ar");
    assert.deepEqual([...new Set(out.map((c) => c.split("=")[0]))], ["_ga", "_ga_ABC", "_fbp", "_fbc"]);
    assert.ok(out.every((c) => c.includes("Max-Age=0") && c.includes("Path=/")));
    assert.ok(out.includes("_ga=; Max-Age=0; Path=/"));
    assert.ok(out.includes("_ga=; Max-Age=0; Path=/; Domain=.ejemplo.com.ar"));
    assert.ok(out.includes("_ga=; Max-Age=0; Path=/; Domain=.www.ejemplo.com.ar"));
    assert.deepEqual(expiredCookies("", "localhost"), []);
  });
});
