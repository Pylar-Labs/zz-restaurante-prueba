// SEO (odd/tasks/seo-y-analitica en admin-panel, S1-S4): etiquetas sociales, JSON-LD, sitemap y robots.
// Ejecutar: node --experimental-strip-types --test scripts/seo.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyDefaults } from "../src/content/site.schema.ts";
import { headTags, jsonLd, robotsTxt, sitemapXml } from "../src/lib/seo.ts";

const BASE = new URL("https://ejemplo.com");
const PHOTO = { url: "https://cdn.example/a.jpg", alt: "Salón" };
const min = () => JSON.parse(readFileSync(new URL("./fixtures/site.min.json", import.meta.url), "utf8"));
const site = (change = () => {}) => {
  const data = min();
  change(data);
  return applyDefaults(data);
};
const negocio = (d) => {
  d.plan = "negocio";
  d.page = { slug: "eventos", title: "Eventos", blocks: [{ title: "T", text: "X" }] };
};
const withPhoto = (url) => (d) => {
  d.hero.image = { ...PHOTO, url };
};
const meta = (tags) => Object.fromEntries(tags.meta.map(([, key, content]) => [key, content]));
const locs = (xml) => [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

describe("etiquetas para compartir (S1, S2)", () => {
  it("con dominio: canonical y og:url con la ruta de la página", () => {
    const data = site();
    const tags = headTags(data, { base: BASE, path: "/menu/", title: "Menú · X" });
    assert.equal(tags.canonical, "https://ejemplo.com/menu/");
    const m = meta(tags);
    assert.equal(m["og:url"], "https://ejemplo.com/menu/");
    assert.equal(m["og:title"], "Menú · X");
    assert.equal(m["og:description"], data.description);
    assert.equal(m["og:type"], "website");
    assert.equal(m["og:site_name"], data.name);
  });

  it("sin dominio: ni canonical ni og:url", () => {
    const tags = headTags(site(), { path: "/", title: "X" });
    assert.equal(tags.canonical, undefined);
    assert.equal(meta(tags)["og:url"], undefined);
  });

  it("sin foto: tarjeta summary y sin og:image", () => {
    const m = meta(headTags(site(), { base: BASE, path: "/", title: "X" }));
    assert.equal(m["twitter:card"], "summary");
    assert.equal(m["og:image"], undefined);
    assert.equal(m["og:image:alt"], undefined);
  });

  it("foto remota: og:image con y sin dominio", () => {
    for (const base of [BASE, undefined]) {
      const m = meta(headTags(site(withPhoto(PHOTO.url)), { base, path: "/", title: "X" }));
      assert.equal(m["og:image"], PHOTO.url);
      assert.equal(m["og:image:alt"], PHOTO.alt);
      assert.equal(m["twitter:card"], "summary_large_image");
    }
  });

  it("foto local: absoluta con dominio, omitida sin él", () => {
    // El contrato solo admite http/https: la ruta local se pone sobre los datos ya resueltos.
    const data = site(withPhoto(PHOTO.url));
    data.hero.image.url = "/fotos/a.jpg";
    assert.equal(meta(headTags(data, { base: BASE, path: "/", title: "X" }))["og:image"], "https://ejemplo.com/fotos/a.jpg");
    const m = meta(headTags(data, { path: "/", title: "X" }));
    assert.equal(m["og:image"], undefined);
    assert.equal(m["twitter:card"], "summary");
  });

  it("og:locale en los tres idiomas", () => {
    for (const [language, locale] of [["es", "es_AR"], ["en", "en_US"], ["pt", "pt_BR"]]) {
      const data = site((d) => { d.language = language; });
      assert.equal(meta(headTags(data, { path: "/", title: "X" }))["og:locale"], locale);
    }
  });
});

describe("JSON-LD Restaurant (S3)", () => {
  it("solo lo que hay: sin dominio, teléfono, redes, ubicación ni foto", () => {
    const data = site((d) => { d.contact = { whatsapp: d.contact.whatsapp }; delete d.social; delete d.location; });
    assert.deepEqual(JSON.parse(jsonLd(data)), {
      "@context": "https://schema.org", "@type": "Restaurant", name: data.name, description: data.description,
    });
  });

  it("completo con Negocio+ y dominio, sin openingHours", () => {
    const data = site((d) => {
      negocio(d);
      withPhoto(PHOTO.url)(d);
      d.contact = { ...d.contact, phone: "+54 11 5555-0123", email: "hola@example.com" };
      d.social = { instagram: "https://instagram.com/x" };
      d.location = { address: "Calle 1" };
      d.schedule = [{ day: "Lunes", hours: "de 9 a 18" }];
    });
    assert.deepEqual(JSON.parse(jsonLd(data, BASE)), {
      "@context": "https://schema.org", "@type": "Restaurant", name: data.name, description: data.description,
      url: "https://ejemplo.com/", image: PHOTO.url, telephone: "+54 11 5555-0123", email: "hola@example.com",
      sameAs: ["https://instagram.com/x"], address: "Calle 1", menu: "https://ejemplo.com/menu/",
    });
  });

  it("menu solo con página de menú y dominio", () => {
    assert.equal(JSON.parse(jsonLd(site(), BASE)).menu, undefined);
    assert.equal(JSON.parse(jsonLd(site(negocio))).menu, undefined);
  });

  it("sameAs descarta URLs no válidas", () => {
    const data = site();
    data.social = { instagram: "javascript:alert(1)", facebook: "usuario" };
    assert.equal(JSON.parse(jsonLd(data)).sameAs, undefined);
  });

  it("un texto con </script> y comillas no cierra el script", () => {
    const text = `Bar "El </script><b>" de Ana`;
    const json = jsonLd(site((d) => { d.name = text; }));
    assert.ok(!json.includes("<"));
    assert.equal(JSON.parse(json).name, text);
  });
});

describe("sitemap.xml y robots.txt (S2)", () => {
  it("Catálogo: solo el inicio", () => {
    assert.deepEqual(locs(sitemapXml(site(), BASE)), ["https://ejemplo.com/"]);
  });

  it("Negocio+: inicio, menú y página libre, con barra final", () => {
    assert.deepEqual(locs(sitemapXml(site(negocio), BASE)), [
      "https://ejemplo.com/", "https://ejemplo.com/menu/", "https://ejemplo.com/eventos/",
    ]);
  });

  it("escapa el XML", () => {
    const data = site(negocio);
    data.page.slug = "a&b<c";
    assert.ok(!/a&b|<c/.test(sitemapXml(data, BASE)));
  });

  it("sin dominio: sitemap sin URLs y robots sin línea de sitemap", () => {
    assert.deepEqual(locs(sitemapXml(site(negocio))), []);
    assert.equal(robotsTxt(), "User-agent: *\nAllow: /\n");
  });

  it("con dominio: robots enlaza el sitemap", () => {
    assert.equal(robotsTxt(BASE), "User-agent: *\nAllow: /\nSitemap: https://ejemplo.com/sitemap.xml\n");
  });
});
