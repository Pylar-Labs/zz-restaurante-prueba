// Tests de check-dist (spec 002, T6): HTML mínimo en una carpeta temporal fuera del repo, apuntada con DIST_DIR.
// Ejecutar:  node --test scripts/check-dist.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { categoryAnchor } from "../src/content/site.schema.ts";

const script = fileURLToPath(new URL("./check-dist.mjs", import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "check-dist-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

const NUMBER = "5491100000000";
const OK_FONTS = [
  ["bricolage-grotesque-latin-wght-normal.AAAA.woff2", 41248],
  ["nunito-sans-latin-wght-normal.BBBB.woff2", 31076],
];
let counter = 0;

const SCHEDULE = [
  { day: "Lunes", hours: "12:00 a 23:00" },
  { day: "Martes", hours: "Cerrado" },
];
const PLACE = { address: "Calle Falsa 123 & Co", mapEmbedUrl: "https://maps.example.com/embed?pb=1&x=2" };
const defaultHref = (address) => `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(address)}`;
const OK_A = 'target="_blank" rel="noopener noreferrer"';
const OK_IFRAME = 'title="Mapa de la ubicación" loading="lazy" referrerpolicy="strict-origin"';

// HTML de la sección #ubicacion (spec 003) según los datos de `o`; los `o.loc*` introducen un defecto.
function locationSection(o) {
  const hasHours = (o.schedule ?? []).length > 0;
  const place = o.location;
  if (!hasHours && !place && !o.forceSection) return "";
  const h3s = o.locH3s ?? [hasHours ? "Horarios" : null, place ? "Dirección" : null].filter(Boolean);
  const lis = o.locLis ?? (o.schedule ?? []).length;
  const iframe = place?.mapEmbedUrl
    ? `<iframe src="${(o.locIframeSrc ?? place.mapEmbedUrl).replace(/&/g, "&amp;")}" ${o.locIframe ?? OK_IFRAME}></iframe>`
    : "";
  const a = place ? `<a href="${o.locHref ?? (place.directionsUrl ? place.directionsUrl.replace(/&/g, "&amp;") : defaultHref(place.address))}" ${o.locA ?? OK_A}>Cómo llegar</a>` : "";
  return `<section id="ubicacion"><h2>${o.locH2 ?? o.sections?.location?.title ?? "Ubicación y horarios"}</h2>${h3s.map((t) => `<h3>${t}</h3>`).join("")}<ul>${"<li>x</li>".repeat(lis)}</ul>${iframe}${a}${o.locExtra ?? ""}</section>`;
}

// Construye un dist mínimo válido, aplica los cambios de `o` y devuelve el resultado de check-dist.
function run(o = {}) {
  const cats = o.cats ?? [
    { name: "Entradas", dishes: 2 },
    { name: "Postres ricos", dishes: 1 },
  ];
  const dir = join(tmp, `case-${counter++}`);
  mkdirSync(join(dir, "dist", "_astro"), { recursive: true });
  let dishNo = 0;
  const sections = cats
    .map((c, i) => {
      const dishes = Array.from({ length: c.dishes }, (_, d) => {
        dishNo++;
        const img = d === 0 ? `<img src="/a.jpg" ${o.imgAttrs ?? 'width="800" height="600" alt="Foto"'}>` : "";
        return `<div class="${o.cardClass ?? "flex rounded-2xl border"}">${img}<h4>Plato ${dishNo}</h4>${o.noLinks ? "" : `<a href="https://wa.me/${NUMBER}" ${o.linkAttrs ?? 'target="_blank" rel="noopener noreferrer"'} class="inline-flex">Consultar</a>`}</div>`;
      }).join("");
      return `<section id="${categoryAnchor(c.name)}"><h3>${c.name}</h3>${o.skipH4 && i === 0 ? "" : dishes}</section>`;
    })
    .join("");
  const chips = (o.chips ?? cats.map((c) => `#${categoryAnchor(c.name)}`)).map((h) => `<li><a href="${h}">x</a></li>`).join("");
  const label = o.navLabel === null ? "" : ` aria-label="${o.navLabel ?? "Categorías del menú"}"`;
  const nav = cats.length >= 2 || o.forceNav ? `<nav${label}><ul>${chips}</ul></nav>` : "";
  const preload = '<link rel="preload" as="font" type="font/woff2" href="/_astro/nunito-sans-latin-wght-normal.BBBB.woff2" crossorigin>';
  const remote = o.remoteFont ? '<link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet">' : "";
  const menuHtml = `<section id="menu">${o.h2 === null ? "" : `<h2>${o.h2 ?? "La carta"}</h2>`}${nav}${o.headings ?? sections}</section>`;
  const contactHtml = '<section id="contacto"><h2>Hablemos</h2></section>';
  const loc = o.noSection ? "" : locationSection(o);
  const body = o.locPos === "before" ? loc + menuHtml + contactHtml : o.locPos === "after" ? menuHtml + contactHtml + loc : menuHtml + loc + contactHtml;
  const html = `<html lang="es"><head>${preload.repeat(o.preloads ?? 1)}${remote}</head><body>
<a href="https://wa.me/${NUMBER}" aria-label="Contactar por WhatsApp"></a><main>${o.h1 ?? "<h1>Casa Demo</h1>"}
${body}</main></body></html>`;
  writeFileSync(join(dir, "dist", "index.html"), html);
  writeFileSync(join(dir, "dist", "_astro", "a.css"), o.css ?? "body{margin:0}");
  for (const [name, bytes] of o.fonts ?? OK_FONTS) writeFileSync(join(dir, "dist", "_astro", name), Buffer.alloc(bytes));
  const categories = cats.map((c) => ({
    name: c.name,
    dishes: Array.from({ length: c.dishes }, (_, k) => ({ id: `d${k}`, name: `Plato ${k}` })),
  }));
  writeFileSync(join(dir, "data.json"), JSON.stringify({ language: "es", about: {}, contact: { whatsapp: NUMBER }, menu: { categories }, schedule: o.schedule, location: o.location, sections: o.sections }));
  const r = spawnSync(process.execPath, ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", script], {
    env: { ...process.env, DIST_DIR: join(dir, "dist"), SITE_DATA: join(dir, "data.json") },
    encoding: "utf8",
  });
  return { status: r.status, out: r.stdout + r.stderr };
}

const fails = (o, pattern) => {
  const r = run(o);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, pattern);
};

describe("check-dist del menú", () => {
  test("un dist correcto pasa", () => {
    const r = run();
    assert.equal(r.status, 0, r.out);
  });

  test("una sola categoría sin nav pasa", () => {
    const r = run({ cats: [{ name: "Entradas", dishes: 2 }] });
    assert.equal(r.status, 0, r.out);
  });

  describe("barra de categorías (RF-1, RF-4)", () => {
    test("nav sin aria-label con 2 categorías", () => fails({ navLabel: null }, /aria-label/));
    test("menos chips que categorías", () => fails({ chips: ["#entradas"] }, /chips/));
    test("href distinto de categoryAnchor", () => fails({ chips: ["#entradas", "#postres"] }, /href/));
    test("chips fuera de orden", () => fails({ chips: ["#postres-ricos", "#entradas"] }, /href/));
    test("aria-label distinto del texto del idioma", () => fails({ navLabel: "Otra cosa" }, /debería ser/));
    test("nav con 1 categoría", () => fails({ cats: [{ name: "Entradas", dishes: 1 }], forceNav: true }, /nav/));
  });

  describe("imágenes (RF-7)", () => {
    test("img sin width", () => fails({ imgAttrs: 'height="600" alt="x"' }, /width/));
    test("img sin height", () => fails({ imgAttrs: 'width="800" alt="x"' }, /height/));
    test("img sin alt", () => fails({ imgAttrs: 'width="800" height="600"' }, /alt/));
  });

  describe("encabezados (RF-5, RF-14)", () => {
    test("sin h1", () => fails({ h1: "" }, /h1/));
    test("dos h1", () => fails({ h1: "<h1>A</h1><h1>B</h1>" }, /h1/));
    test("h3 antes del h2 del menú", () => fails({ h2: null }, /h2/));
    test("categoría sin sus h4", () => fails({ skipH4: true }, /h4/));
    test("h4 sin h3 previo", () => fails({ cats: [{ name: "Entradas", dishes: 1 }], headings: "<h4>Plato 1</h4><h3>Entradas</h3>" }, /h4/));
  });

  describe("fuentes (RF-12)", () => {
    test("fuente remota en el html", () => fails({ remoteFont: true }, /fuentes remotas/));
    test("fuente remota en el css", () => fails({ css: "@import url(https://fonts.gstatic.com/x)" }, /fuentes remotas/));
    test("sin precarga", () => fails({ preloads: 0 }, /precarga/));
    test("precarga duplicada", () => fails({ preloads: 2 }, /precarga/));
    test("un .woff2 de más (latin-ext)", () =>
      fails({ fonts: [...OK_FONTS, ["nunito-sans-latin-ext-wght-normal.CCCC.woff2", 1000]] }, /woff2/));
    test("solo un .woff2", () => fails({ fonts: [OK_FONTS[0]] }, /woff2/));
    test("los dos .woff2 son latin-ext", () =>
      fails(
        { fonts: [["bricolage-grotesque-latin-ext-wght-normal.A.woff2", 10], ["nunito-sans-latin-ext-wght-normal.B.woff2", 10]] },
        /latin/,
      ));
    test("peso por encima del presupuesto", () =>
      fails({ fonts: [[OK_FONTS[0][0], 100 * 1024], [OK_FONTS[1][0], 40 * 1024]] }, /presupuesto/));
  });

  describe("enlaces y tarjetas (RF-9, RF-10, RF-13)", () => {
    test("enlace de plato sin target", () => fails({ linkAttrs: 'rel="noopener noreferrer"' }, /target/));
    test("enlace de plato sin rel", () => fails({ linkAttrs: 'target="_blank"' }, /rel/));
    test("menos enlaces wa.me que platos", () => fails({ noLinks: true }, /enlaces wa\.me y/));
    test("tarjeta con hover:", () => fails({ cardClass: "rounded-2xl hover:shadow-md" }, /hover/));
    test("tarjeta con transition", () => fails({ cardClass: "rounded-2xl transition-all" }, /transition/));
  });
});

describe("check-dist de ubicación y horarios (spec 003)", () => {
  const both = { schedule: SCHEDULE, location: PLACE };
  const passes = (o) => {
    const r = run(o);
    assert.equal(r.status, 0, r.out);
  };

  test("1. horarios + ubicación con mapa pasa", () => passes(both));
  test("2. solo horarios, solo ubicación sin mapa y con mapa pasan", () => {
    passes({ schedule: SCHEDULE });
    passes({ location: { address: "Calle 1" } });
    passes({ location: PLACE });
  });
  test("3. sin datos y sin sección pasa", () => passes({}));
  test("4. título y subtítulo sin datos: con sección falla, sin ella pasa (RF-2)", () => {
    const sections = { location: { title: "Dónde estamos", subtitle: "Vení" } };
    fails({ sections, forceSection: true }, /no debe existir/);
    passes({ sections });
  });
  test("5. hay datos y falta la sección", () => fails({ ...both, noSection: true }, /falta la sección/));
  test("6. sección antes del menú o después del contacto (RF-1)", () => {
    fails({ ...both, locPos: "before" }, /entre el menú y el contacto/);
    fails({ ...both, locPos: "after" }, /entre el menú y el contacto/);
  });
  test("7. h2 distinto, h3 ausente o de otro idioma", () => {
    fails({ ...both, locH2: "Otro título" }, /El h2 de Ubicación es "Otro título"/);
    fails({ ...both, locH3s: ["Horarios"] }, /Los h3 de Ubicación son \[Horarios\] y deberían ser/);
    fails({ ...both, locH3s: ["Hours", "Dirección"] }, /Los h3 de Ubicación son \[Hours, Dirección\]/);
  });
  test("8. <li> distintos de las filas de schedule", () => fails({ ...both, locLis: 3 }, /tiene 3 <li> y hay 2 filas/));
  test("9. iframe con un defecto cada vez", () => {
    for (const [iframe, pattern] of [
      ['loading="lazy" referrerpolicy="strict-origin"', /title del iframe es "null"/],
      ['title="Otro" loading="lazy" referrerpolicy="strict-origin"', /title del iframe es "Otro"/],
      ['title="Mapa de la ubicación" referrerpolicy="strict-origin"', /debe llevar loading="lazy"/],
      [`${OK_IFRAME} allow="geolocation"`, /no debe llevar allow con valor/],
      [`${OK_IFRAME} allowfullscreen`, /no debe llevar allowfullscreen/],
      ['title="Mapa de la ubicación" loading="lazy"', /debe llevar referrerpolicy=/],
      ['title="Mapa de la ubicación" loading="lazy" referrerpolicy="unsafe-url"', /debe llevar referrerpolicy=/],
    ]) fails({ ...both, locIframe: iframe }, pattern);
    passes({ ...both, locIframe: `${OK_IFRAME} allow=""` });
  });
  test("10. iframe sin mapEmbedUrl en los datos", () =>
    fails({ schedule: SCHEDULE, location: { address: "Calle 1" }, locExtra: `<iframe src="https://x.example" ${OK_IFRAME}></iframe>` }, /tiene 1 iframe y debería tener 0/));
  test("11. «Cómo llegar»: sin target, sin rel, href distinto; & como entidad pasa", () => {
    fails({ ...both, locA: 'rel="noopener noreferrer"' }, /target/);
    fails({ ...both, locA: 'target="_blank"' }, /rel/);
    fails({ ...both, locHref: "https://otro.example" }, /href/);
    passes({ ...both, locHref: defaultHref(PLACE.address).replace("&amp;", "&#38;") });
    passes({ schedule: SCHEDULE, location: { ...PLACE, directionsUrl: "https://maps.example.com/?a=1&b=2" } });
  });
  test("12. <script dentro de la sección", () => fails({ ...both, locExtra: "<script>1</script>" }, /script/));
});
