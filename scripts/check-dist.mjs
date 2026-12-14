// Comprueba la web ya construida del template de restaurante (spec 001: RF-14).
//
// Uso (tras `npm run build`):  node scripts/check-dist.mjs
//   1. Todo enlace interno (href="#x") debe tener su elemento con id="x": no hay enlaces rotos.
//   2. Todo enlace de WhatsApp (wa.me) debe usar el número de contacto de los datos.
//   3. Ninguno de los restos del landing que el template traía escrito («Servicios», «Testimonios»,
//      cifras de experiencia…) puede verse si no está en los datos (spec 001).
//   4. Cada sección que se muestra tiene su título (h2).
//   5. La página declara el idioma de los datos (`language`, `es` por defecto) y no muestra textos fijos
//      ni mensajes de WhatsApp de otro idioma (spec 001).
//   6. Menú por categorías, imágenes, encabezados, fuentes locales y peso (spec 002: RF-1, RF-4, RF-5, RF-7,
//      RF-9, RF-10, RF-12, RF-13, RF-14).
// La carpeta construida es DIST_DIR (por defecto `dist`). Los datos se leen de SITE_DATA o, si no existe, de src/content/site.data.json.
// Salida del proceso: 0 = sin problemas · 1 = hay problemas · 2 = no se pudo leer algún archivo.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { categoryAnchor } from "../src/content/site.schema.ts";

// Presupuesto de las dos fuentes .woff2 juntas (T1: miden ~72 KB).
const FONT_BUDGET_KB = 120;

const root = fileURLToPath(new URL("..", import.meta.url));
const distDir = process.env.DIST_DIR ? resolve(process.cwd(), process.env.DIST_DIR) : resolve(root, "dist");
const htmlPath = join(distDir, "index.html");
const dataPath = process.env.SITE_DATA
  ? resolve(process.cwd(), process.env.SITE_DATA)
  : resolve(root, "src/content/site.data.json");

function read(path, hint) {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    console.error(`No se pudo leer "${path}": ${error instanceof Error ? error.message : String(error)}${hint}`);
    process.exit(2);
  }
}

const html = read(htmlPath, " (¿ejecutaste `npm run build` antes?)");
const data = JSON.parse(read(dataPath, ""));
const whatsapp = String(data.contact?.whatsapp ?? "");

const problems = [];

// 1) Enlaces internos con destino.
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const anchors = [...new Set([...html.matchAll(/\shref="#([^"]*)"/g)].map((m) => m[1]))];
for (const anchor of anchors) {
  if (anchor === "" || !ids.has(anchor)) {
    problems.push(`Enlace roto: href="#${anchor}" no tiene ningún elemento con id="${anchor}".`);
  }
}

// 2) Todos los enlaces wa.me usan el WhatsApp de contacto.
const waLinks = [...html.matchAll(/https:\/\/wa\.me\/([^?"'\s&<>]*)/g)].map((m) => m[1]);
if (waLinks.length === 0) {
  problems.push("No se encontró ningún enlace wa.me (el botón flotante y el contacto deben tenerlo).");
}
for (const number of new Set(waLinks)) {
  if (number !== whatsapp) {
    problems.push(`Un enlace wa.me usa "${number}" en lugar del WhatsApp de contacto "${whatsapp}".`);
  }
}

// 3) Textos que el template traía escritos (spec 001: RF-14): solo pueden verse si están en los datos.
const OLD_FIXED_TEXTS = [
  "años de experiencia",
  "clientes satisfechos",
  "Nuestros servicios",
  "Testimonios",
  "Servicios",
  "Productos",
  "Nuestros productos",
  "Contactanos",
];
const strings = [];
(function collect(node) {
  if (typeof node === "string") strings.push(node.toLowerCase());
  else if (node && typeof node === "object") Object.values(node).forEach(collect);
})(data);
const visibleText = html
  .replace(/<script\b[\s\S]*?<\/script>/g, " ")
  .replace(/<style\b[\s\S]*?<\/style>/g, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&quot;/g, '"')
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">")
  .replace(/&amp;/g, "&")
  .replace(/\s+/g, " ")
  .toLowerCase();
for (const text of OLD_FIXED_TEXTS) {
  const needle = text.toLowerCase();
  if (visibleText.includes(needle) && !strings.some((s) => s.includes(needle))) {
    problems.push(`La web muestra "${text}", un texto del template que no está en los datos.`);
  }
}

// 4) Cada sección que se muestra conserva un título (h2) (spec 001: RF-14).
const SECTION_IDS = ["nosotros", "menu", "galeria", "ubicacion", "contacto"];
for (const id of SECTION_IDS) {
  const match = html.match(new RegExp(`<section\\b[^>]*\\sid="${id}"[^>]*>([\\s\\S]*?)</section>`));
  if (match && !/<h2\b/.test(match[1])) problems.push(`La sección "${id}" se muestra sin título (h2).`);
}

// 5) Idioma de la interfaz (spec 001: RF-5, RF-14). La web lleva `lang`, y ningún
// texto fijo (visible, `aria-label` o `placeholder`) ni mensaje de WhatsApp de otro idioma puede estar
// presente si no viene de los datos. Se busca por palabra completa para que "Contact" no salte dentro
// de "Contacto", y se eximen los textos que son iguales en el idioma de la web ("Email").
const { LANGUAGES, UI_TEXT } = await import("../src/content/ui-text.ts");
const language = LANGUAGES.includes(data.language) ? data.language : "es";
const own = UI_TEXT[language];

function flatten(node, skip, out = []) {
  for (const [key, value] of Object.entries(node)) {
    if (skip.includes(key)) continue;
    if (typeof value === "object") flatten(value, skip, out);
    else out.push(value);
  }
  return out;
}
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ownTexts = new Set(flatten(own, ["htmlLang"]).map((t) => t.toLowerCase()));

// 5a) Atributo de idioma de la página.
const lang = /<html\b[^>]*\slang="([^"]*)"/.exec(html)?.[1];
if (lang !== own.htmlLang) problems.push(`La página declara lang="${lang}" y debería declarar "${own.htmlLang}" (idioma "${language}").`);

// 5b) Textos de otros idiomas en el texto visible y en los atributos que se leen en voz alta o se ven.
const attributeTexts = [...html.matchAll(/\s(?:aria-label|placeholder|title)="([^"]*)"/g)].map((m) => m[1]);
// Las direcciones de correo (el ejemplo del formulario o el del cliente) no son texto de interfaz:
// "voce@email.com" contiene la palabra "email" sin ser una etiqueta en otro idioma.
const scanned = `${visibleText} | ${attributeTexts.join(" | ").toLowerCase()}`.replace(/\S+@\S+/g, " ");
for (const other of LANGUAGES.filter((l) => l !== language)) {
  for (const text of flatten(UI_TEXT[other], ["htmlLang", "message"])) {
    const needle = text.toLowerCase();
    if (ownTexts.has(needle) || strings.some((s) => s.includes(needle))) continue;
    const word = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(needle)}(?![\\p{L}\\p{N}])`, "u");
    if (word.test(scanned)) problems.push(`La web en "${language}" muestra "${text}", un texto fijo del idioma "${other}" que no está en los datos.`);
  }
}

// 5c) Mensajes prellenados de WhatsApp: deben ser los del idioma de la web.
// RF-5: un enlace de plato usa el mensaje del modo configurado; el general vale solo para el resto.
const toPattern = (template) => new RegExp(`^${template.split(/\{\w+\}/).map(escapeRegExp).join(".+")}$`, "s");
const generalPattern = toPattern(own.message.general);
const modePattern = toPattern(own.message[data.menu?.buttonMode ?? "consultar"]);
const otherModePatterns = Object.entries(own.message).filter(([k]) => k !== "general").map(([, t]) => toPattern(t));
for (const raw of new Set([...html.matchAll(/https:\/\/wa\.me\/[^?"'\s<>]*\?text=([^"\s<>]*)/g)].map((m) => m[1]))) {
  let text;
  try {
    text = decodeURIComponent(raw);
  } catch {
    problems.push(`Un enlace de WhatsApp lleva un mensaje mal codificado: ${raw.slice(0, 60)}`);
    continue;
  }
  if (generalPattern.test(text) || modePattern.test(text)) {
    // ok
  } else if (otherModePatterns.some((pattern) => pattern.test(text))) {
    problems.push(`Un mensaje de WhatsApp de plato no usa el modo configurado "${data.menu?.buttonMode ?? "consultar"}": "${text.slice(0, 80)}".`);
  } else {
    problems.push(`Un mensaje de WhatsApp no está en el idioma de la web ("${language}"): "${text.slice(0, 80)}".`);
  }
}

// 6) Menú por categorías y fuentes (spec 002).
// Porción del menú: de id="menu" a la siguiente sección fija o a </main> (las categorías están anidadas).
const menuStart = html.search(/<section\b[^>]*\sid="menu"/);
if (menuStart < 0) {
  problems.push('No se encontró la sección del menú (id="menu").');
} else {
  const rest = html.slice(menuStart + 1);
  const nextFixed = rest.search(/<section\b[^>]*\sid="(?:inicio|nosotros|galeria|ubicacion|contacto)"|<\/main>/);
  const menu = nextFixed < 0 ? rest : rest.slice(0, nextFixed);
  const categories = (data.menu?.categories ?? []).filter((c) => c.dishes.length > 0);
  const dishCount = categories.reduce((n, c) => n + c.dishes.length, 0);

  // RF-1 y RF-4: barra de categorías solo con 2 o más, con aria-label, un chip por categoría y en orden.
  const navs = [...menu.matchAll(/<nav\b([^>]*)>([\s\S]*?)<\/nav>/g)];
  if (categories.length >= 2) {
    if (navs.length !== 1) {
      problems.push(`El menú debe tener un solo <nav> de categorías y tiene ${navs.length}.`);
    } else {
      const label = /\saria-label="([^"]*)"/.exec(navs[0][1])?.[1];
      const expected = own.aria.menuCategories; // existe desde T3
      if (!label) problems.push("El <nav> de categorías del menú no tiene aria-label.");
      else if (expected && label !== expected) problems.push(`El aria-label del <nav> de categorías es "${label}" y debería ser "${expected}".`);
      const hrefs = [...navs[0][2].matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1]);
      const wanted = categories.map((c) => `#${categoryAnchor(c.name)}`);
      if (hrefs.length !== wanted.length) problems.push(`La barra tiene ${hrefs.length} chips y hay ${wanted.length} categorías.`);
      else if (hrefs.some((h, i) => h !== wanted[i])) problems.push(`Los href de los chips (${hrefs.join(", ")}) no coinciden en orden con categoryAnchor (${wanted.join(", ")}).`);
    }
  } else if (navs.some((n) => /\saria-label=/.test(n[1]))) {
    problems.push("Con una sola categoría el menú no debe tener <nav> de categorías.");
  }

  // RF-5 y RF-14: un h1 en la página; h2 del menú antes de los h3 (uno por categoría) y h4 (uno por plato) bajo su h3.
  const h1s = (html.match(/<h1\b/g) ?? []).length;
  if (h1s !== 1) problems.push(`La página debe tener un solo h1 y tiene ${h1s}.`);
  const headings = [...menu.matchAll(/<h([234])\b/g)].map((m) => Number(m[1]));
  if (headings[0] !== 2) problems.push("El menú debe empezar por su h2, antes de cualquier h3 o h4.");
  const perCategory = [];
  for (const level of headings) {
    if (level === 3) perCategory.push(0);
    else if (level === 4) {
      if (perCategory.length === 0) problems.push("Hay un h4 antes del primer h3 del menú.");
      else perCategory[perCategory.length - 1]++;
    }
  }
  if (perCategory.length !== categories.length) problems.push(`El menú tiene ${perCategory.length} h3 y hay ${categories.length} categorías con platos.`);
  else
    categories.forEach((c, i) => {
      if (perCategory[i] !== c.dishes.length) problems.push(`La categoría "${c.name}" tiene ${perCategory[i]} h4 y ${c.dishes.length} platos.`);
    });

  // RF-7: toda imagen del menú lleva width, height y alt.
  for (const [tag] of menu.matchAll(/<img\b[^>]*>/g)) {
    for (const attr of ["width", "height", "alt"]) {
      if (!new RegExp(`\\s${attr}=`).test(tag)) problems.push(`Una <img> del menú no tiene ${attr}: ${tag.slice(0, 80)}`);
    }
  }

  // RF-9 y RF-10: un enlace wa.me por plato, abierto en pestaña nueva y con rel seguro.
  const dishLinks = [...menu.matchAll(/<a\b[^>]*\shref="https:\/\/wa\.me\/[^"]*"[^>]*>/g)].map((m) => m[0]);
  if (dishLinks.length !== dishCount) problems.push(`El menú tiene ${dishLinks.length} enlaces wa.me y ${dishCount} platos.`);
  for (const tag of dishLinks) {
    if (!/\starget="_blank"/.test(tag)) problems.push(`Un enlace de plato no tiene target="_blank": ${tag.slice(0, 80)}`);
    const rel = /\srel="([^"]*)"/.exec(tag)?.[1] ?? "";
    if (!/\bnoopener\b/.test(rel) || !/\bnoreferrer\b/.test(rel)) problems.push(`Un enlace de plato no tiene rel="noopener noreferrer": ${tag.slice(0, 80)}`);
  }

  // RF-13: sin hover: ni transition en las tarjetas (todo lo del menú salvo la barra y los enlaces/botones).
  const cards = menu.replace(/<nav\b[\s\S]*?<\/nav>/g, "");
  for (const [, name, attrs] of cards.matchAll(/<(?!a\b)([a-z][a-z0-9]*)\b([^>]*)>/gi)) {
    const cls = /\sclass="([^"]*)"/.exec(attrs)?.[1] ?? "";
    if (/hover:/.test(cls)) problems.push(`Una tarjeta del menú (<${name}>) usa hover: (${cls.slice(0, 60)}).`);
    if (/transition/.test(cls)) problems.push(`Una tarjeta del menú (<${name}>) usa transition (${cls.slice(0, 60)}).`);
  }
}

// RF-12: fuentes locales. Nada remoto en html ni css, una precarga de Nunito Sans y exactamente dos .woff2 latin dentro del presupuesto.
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
})(distDir);
for (const file of [htmlPath, ...files.filter((f) => f.endsWith(".css"))]) {
  const text = file === htmlPath ? html : read(file, "");
  if (/fonts\.(googleapis|gstatic)\.com/.test(text)) problems.push(`${file === htmlPath ? "index.html" : file.slice(distDir.length + 1)} carga fuentes remotas (fonts.googleapis/gstatic).`);
}
const preloads = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).filter((t) => /\srel="preload"/.test(t) && /\sas="font"/.test(t));
if (preloads.length !== 1) problems.push(`Debe haber una sola precarga de fuente y hay ${preloads.length}.`);
else if (!/\stype="font\/woff2"/.test(preloads[0]) || !/\scrossorigin\b/.test(preloads[0]) || !/nunito-sans/.test(preloads[0])) {
  problems.push(`La precarga de fuente debe ser font/woff2, con crossorigin y de Nunito Sans: ${preloads[0].slice(0, 100)}`);
}
const woff2 = files.filter((f) => f.endsWith(".woff2"));
const familyOk = ["bricolage-grotesque", "nunito-sans"].every((fam) => woff2.filter((f) => f.includes(`${fam}-latin-wght-`)).length === 1);
if (woff2.length !== 2 || !familyOk) {
  problems.push(`Debe haber exactamente 2 .woff2 latin (bricolage-grotesque y nunito-sans) y hay: ${woff2.map((f) => f.slice(distDir.length + 1)).join(", ") || "ninguno"}.`);
}
const fontKB = woff2.reduce((n, f) => n + statSync(f).size, 0) / 1024;
if (fontKB > FONT_BUDGET_KB) problems.push(`Los .woff2 pesan ${fontKB.toFixed(1)} KB y el presupuesto es ${FONT_BUDGET_KB} KB.`);

if (problems.length > 0) {
  console.log(`dist/index.html: ${problems.length} problema(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log(
  `dist/index.html: ${anchors.length} enlace(s) interno(s) con destino y ${waLinks.length} enlace(s) wa.me con el número de contacto. Sin problemas.`,
);
