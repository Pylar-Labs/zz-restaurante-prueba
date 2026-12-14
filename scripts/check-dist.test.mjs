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
  const html = `<html lang="es"><head>${preload.repeat(o.preloads ?? 1)}${remote}</head><body>
<a href="https://wa.me/${NUMBER}" aria-label="Contactar por WhatsApp"></a><main>${o.h1 ?? "<h1>Casa Demo</h1>"}
<section id="menu">${o.h2 === null ? "" : `<h2>${o.h2 ?? "La carta"}</h2>`}${nav}${o.headings ?? sections}</section>
<section id="contacto"><h2>Hablemos</h2></section></main></body></html>`;
  writeFileSync(join(dir, "dist", "index.html"), html);
  writeFileSync(join(dir, "dist", "_astro", "a.css"), o.css ?? "body{margin:0}");
  for (const [name, bytes] of o.fonts ?? OK_FONTS) writeFileSync(join(dir, "dist", "_astro", name), Buffer.alloc(bytes));
  const categories = cats.map((c) => ({
    name: c.name,
    dishes: Array.from({ length: c.dishes }, (_, k) => ({ id: `d${k}`, name: `Plato ${k}` })),
  }));
  writeFileSync(join(dir, "data.json"), JSON.stringify({ language: "es", contact: { whatsapp: NUMBER }, menu: { categories } }));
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
