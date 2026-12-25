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
//   7. Ubicación y horarios (spec 003: RF-1, RF-2, RF-4 a RF-8, RF-11, RF-12, RF-15): la sección #ubicacion existe
//      si y solo si hay horarios o ubicación, entre el menú y el contacto; su h2 es el título esperado; los h3 son
//      los rótulos del idioma de cada parte presente; un <li> por fila de horarios; un solo enlace «Cómo llegar»
//      (href = directionsUrl o la búsqueda por defecto, target="_blank", rel noopener noreferrer); un iframe solo
//      con mapEmbedUrl (src, title, loading="lazy", referrerpolicy strict-origin o no-referrer, sin allow con valor
//      ni allowfullscreen); sin <script ni astro-island.
//   8. Galería (spec 004: RF-1, RF-2, RF-5, RF-7 a RF-9, RF-13): la sección #galeria existe si y solo si hay fotos, después
//      del menú y antes de Ubicación y del contacto; su h2 es el título esperado; una <img> por foto, por posición, con
//      src y alt iguales a los datos (tras decodificar entidades), width y height presentes e iguales y loading="lazy";
//      sin <a, <script, astro-island, hover: ni transition en la sección.
//      Cabecera (spec 005: S1): sus enlaces internos son, sin repetir y en este orden, #inicio, #nosotros, #menu,
//      #galeria (solo con fotos), #ubicacion (solo si existe la sección) y #contacto; se omite si no hay <header>.
//      Spec 007 (S4), con plan negocio y en las tres páginas: #inicio, #nosotros, /menu/, /<slug>/, #galeria, #ubicacion y
//      #contacto (con «/» delante de los # fuera de la principal); aria-current="page" y text-foreground solo en el enlace
//      de la página actual (en la principal, en ninguno).
//   9. Hero (spec 006: S2): con hero.image, #inicio tiene exactamente una <img> con src y alt de los datos (tras decodificar
//      entidades), width y height; sin hero.image, ninguna <img>; nunca animate-bounce.
//  10. Nosotros (spec 006: S3): con about.image, #nosotros tiene exactamente una <img> con src y alt de los datos (tras
//      decodificar entidades), width y height; sin about.image, ninguna <img>.
//  11. Contacto (spec 006: S4): #contacto sin <form, <input ni <textarea; exactamente un wa.me con target="_blank", rel
//      noopener noreferrer y el mensaje general del idioma; tel: (+ y dígitos) con el teléfono visible y mailto: con el
//      email visible solo si están en los datos; sin repetir location.address.
//  13. Negocio+ (spec 007: S2, S5): /menu/ (dist/menu/index.html) existe si y solo si plan es "negocio"; se revisa con las mismas
//      reglas de menú (barra, tarjetas, wa.me) pero con h1 único y jerarquía h1>h2>h3; la cabecera de /menu/ enlaza a /#ancla; en la
//      principal #menu es el adelanto de destacados (1-4 tarjetas con wa.me, las marcadas con featured o los 4 primeros, y un
//      enlace a /menu/); todo enlace interno de cualquier página (#x, /#x, /ruta/) resuelve a una página o ancla que existe.
//  14. Página libre (spec 007: S3): con plan "negocio" existe dist/<slug>/index.html y no hay otras páginas que index, menu/ y esa (con
//      catalogo solo index.html); en <main>, un h1 igual a page.title, un h2 por bloque en orden, una img por foto (src/alt de los datos,
//      width, height, loading="lazy"), ninguna en bloques sin foto, sin form, script, hover: ni transition; lang y textos del idioma de la web.
//  12. Botón flotante (spec 006: S5): el enlace de WhatsApp con el aria-label del idioma, sin color fijo (#25D366, [#…]) ni
//      scale-110, con target="_blank" y rel noopener noreferrer.
//  16. Analítica (contrato 1.2), en cada página: con `analytics` existen el aviso y el botón de preferencias y ninguna etiqueta
//      que se cargue sola apunta a Google o a Meta; sin él no hay rastro.
// La carpeta construida es DIST_DIR (por defecto `dist`). Los datos se leen de SITE_DATA o, si no existe, de src/content/site.data.json.
// Salida del proceso: 0 = sin problemas · 1 = hay problemas · 2 = no se pudo leer algún archivo.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { applyDefaults, categoryAnchor } from "../src/content/site.schema.ts";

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
// Página del menú (solo con plan negocio): dist/menu/index.html.
const { plan, page: pageData } = applyDefaults(data);
const menuPagePath = join(distDir, "menu", "index.html");
const menuPageHtml = existsSync(menuPagePath) ? read(menuPagePath, "") : null;
// Página libre (solo con plan negocio): dist/<slug>/index.html.
const freePagePath = pageData ? join(distDir, pageData.slug, "index.html") : null;
const freePageHtml = freePagePath !== null && existsSync(freePagePath) ? read(freePagePath, "") : null;
const freePageUrl = pageData ? `/${pageData.slug}/` : "";
// Los textos y los enlaces wa.me se revisan en todas las páginas generadas.
const allHtml = [html, menuPageHtml, freePageHtml].filter((h) => h !== null).join("\n");
// Páginas generadas con el sufijo que identifica a las secundarias en los mensajes (suelto en la principal).
const pagesWhere = [[html, ""], ...(menuPageHtml === null ? [] : [[menuPageHtml, " (/menu/)"]]), ...(freePageHtml === null ? [] : [[freePageHtml, ` (${freePageUrl})`]])];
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
// Spec 007 (S2): enlaces entre páginas (<a href="/ruta/#ancla">) y los `#` de /menu/. La ruta debe tener su página en dist.
{
  const pageHtml = (path) => {
    if (path === "/") return html;
    if (path === "/menu/") return menuPageHtml;
    if (path === freePageUrl) return freePageHtml;
    const file = join(distDir, path, "index.html");
    return existsSync(file) ? read(file, "") : null;
  };
  const pages = [["/", html], ...(menuPageHtml === null ? [] : [["/menu/", menuPageHtml]]), ...(freePageHtml === null ? [] : [[freePageUrl, freePageHtml]])];
  for (const [from, source] of pages) {
    const hrefs = [...new Set([...source.matchAll(/<a\b[^>]*?\shref="(\/[^"/][^"]*|\/(?:#[^"]*)?)"/g)].map((m) => m[1]))];
    for (const href of hrefs) {
      const [path, anchor] = href.split("#");
      const target = pageHtml(path);
      if (target === null) problems.push(`Enlace roto en ${from}: href="${href}" no tiene página en dist (${path}index.html).`);
      else if (anchor !== undefined && (anchor === "" || ![...target.matchAll(/\sid="([^"]+)"/g)].some((m) => m[1] === anchor))) {
        problems.push(`Enlace roto en ${from}: href="${href}" no tiene ningún elemento con id="${anchor}" en ${path}.`);
      }
    }
    if (from !== "/") {
      const own = new Set([...source.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
      for (const anchor of new Set([...source.matchAll(/\shref="#([^"]*)"/g)].map((m) => m[1]))) {
        if (anchor === "" || !own.has(anchor)) problems.push(`Enlace roto en ${from}: href="#${anchor}" no tiene ningún elemento con id="${anchor}".`);
      }
    }
  }
}

// 2) Todos los enlaces wa.me usan el WhatsApp de contacto.
const waLinks = [...allHtml.matchAll(/https:\/\/wa\.me\/([^?"'\s&<>]*)/g)].map((m) => m[1]);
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
// Decodifica las entidades HTML que emite Astro (se reutiliza en la sección 7 para comparar atributos).
const decodeEntities = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const visibleText = decodeEntities(
  allHtml
    .replace(/<script\b[\s\S]*?<\/script>/g, " ")
    .replace(/<style\b[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " "),
)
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
for (const [from, source] of [["", html], ...(menuPageHtml === null ? [] : [[" (/menu/)", menuPageHtml]]), ...(freePageHtml === null ? [] : [[` (${freePageUrl})`, freePageHtml]])]) {
  const lang = /<html\b[^>]*\slang="([^"]*)"/.exec(source)?.[1];
  if (lang !== own.htmlLang) problems.push(`La página${from} declara lang="${lang}" y debería declarar "${own.htmlLang}" (idioma "${language}").`);
}

// 5b) Textos de otros idiomas en el texto visible y en los atributos que se leen en voz alta o se ven.
const attributeTexts = [...allHtml.matchAll(/\s(?:aria-label|placeholder|title)="([^"]*)"/g)].map((m) => m[1]);
// Las direcciones de correo (la del cliente) no son texto de interfaz:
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
for (const raw of new Set([...allHtml.matchAll(/https:\/\/wa\.me\/[^?"'\s<>]*\?text=([^"\s<>]*)/g)].map((m) => m[1]))) {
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

// 6) Menú por categorías y fuentes (spec 002). Con plan negocio (spec 007) hay tres casos: la principal lleva el adelanto de
// destacados en #menu; /menu/ lleva el menú completo con h1 > h2 > h3; con catalogo, la principal lleva el menú completo (h2 > h3 > h4).
const flatDishes = (data.menu?.categories ?? []).flatMap((c) => c.dishes);
const markedDishes = flatDishes.filter((d) => d.featured === true);
const featuredDishes = markedDishes.length > 0 ? markedDishes : flatDishes.slice(0, 4);
const text = (inner) => decodeEntities(inner.replace(/<[^>]+>/g, "")).trim();

// `top` es el nivel del título del menú (2 en la principal, 1 en /menu/); la categoría es top+1 y el plato top+2. `label` prefija los problemas.
function checkMenu(source, { top, label = "", teaser = false }) {
  const add = (message) => problems.push(label ? `${label}: ${message}` : message);
  const hc = top + 1;
  const hd = top + 2;
  const menuStart = source.search(/<section\b[^>]*\sid="menu"/);
  if (menuStart < 0) {
    add('No se encontró la sección del menú (id="menu").');
    return;
  }
  const rest = source.slice(menuStart + 1);
  const nextFixed = rest.search(/<section\b[^>]*\sid="(?:inicio|nosotros|galeria|ubicacion|contacto)"|<\/main>/);
  const menu = nextFixed < 0 ? rest : rest.slice(0, nextFixed);
  const categories = (data.menu?.categories ?? []).filter((c) => c.dishes.length > 0);
  const dishCount = teaser ? featuredDishes.length : categories.reduce((n, c) => n + c.dishes.length, 0);

  // RF-1 y RF-4: barra de categorías solo con 2 o más, con aria-label, un chip por categoría y en orden.
  const navs = [...menu.matchAll(/<nav\b([^>]*)>([\s\S]*?)<\/nav>/g)];
  if (teaser) {
    if (navs.length > 0) add("El adelanto de destacados no debe llevar <nav> de categorías.");
  } else if (categories.length >= 2) {
    if (navs.length !== 1) {
      add(`El menú debe tener un solo <nav> de categorías y tiene ${navs.length}.`);
    } else {
      const navLabel = /\saria-label="([^"]*)"/.exec(navs[0][1])?.[1];
      const expected = own.aria.menuCategories;
      if (!navLabel) add("El <nav> de categorías del menú no tiene aria-label.");
      else if (navLabel !== expected) add(`El aria-label del <nav> de categorías es "${navLabel}" y debería ser "${expected}".`);
      const hrefs = [...navs[0][2].matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1]);
      const wanted = categories.map((c) => `#${categoryAnchor(c.name)}`);
      if (hrefs.length !== wanted.length) add(`La barra tiene ${hrefs.length} chips y hay ${wanted.length} categorías.`);
      else if (hrefs.some((h, i) => h !== wanted[i])) add(`Los href de los chips (${hrefs.join(", ")}) no coinciden en orden con categoryAnchor (${wanted.join(", ")}).`);
    }
  } else if (navs.some((n) => /\saria-label=/.test(n[1]))) {
    add("Con una sola categoría el menú no debe tener <nav> de categorías.");
  }

  // RF-5 y RF-14: un h1 por página; el título del menú antes de los niveles de categoría (uno por categoría) y de plato (uno por plato).
  const h1s = (source.match(/<h1\b/g) ?? []).length;
  if (h1s !== 1) add(`La página debe tener un solo h1 y tiene ${h1s}.`);
  const headings = [...menu.matchAll(new RegExp(`<h([${top}-${hd}])\\b`, "g"))].map((m) => Number(m[1]));
  if (headings[0] !== top) add(`El menú debe empezar por su h${top}, antes de cualquier h${hc} o h${hd}.`);
  if (teaser) {
    // Adelanto: h2 y un h3 por tarjeta, con los platos esperados en orden.
    const names = [...menu.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => text(m[1]));
    const wanted = featuredDishes.map((d) => d.name);
    if (names.join("|") !== wanted.join("|")) add(`Los destacados de la principal son [${names.join(", ")}] y deberían ser [${wanted.join(", ")}] (los marcados con featured o, sin marcas, los 4 primeros; máximo 4).`);
    const links = [...menu.matchAll(/<a\b[^>]*\shref="\/menu\/"[^>]*>([\s\S]*?)<\/a>/g)];
    if (links.length !== 1) add(`El adelanto de destacados debe llevar exactamente un enlace a /menu/ y tiene ${links.length}.`);
    else if (text(links[0][1]) !== own.menuPage.viewFull) add(`El enlace a /menu/ dice "${text(links[0][1])}" y debería decir "${own.menuPage.viewFull}".`);
  } else {
    const perCategory = [];
    for (const level of headings) {
      if (level === hc) perCategory.push(0);
      else if (level === hd) {
        if (perCategory.length === 0) add(`Hay un h${hd} antes del primer h${hc} del menú.`);
        else perCategory[perCategory.length - 1]++;
      }
    }
    if (perCategory.length !== categories.length) add(`El menú tiene ${perCategory.length} h${hc} y hay ${categories.length} categorías con platos.`);
    else
      categories.forEach((c, i) => {
        if (perCategory[i] !== c.dishes.length) add(`La categoría "${c.name}" tiene ${perCategory[i]} h${hd} y ${c.dishes.length} platos.`);
      });
  }

  // RF-7: toda imagen del menú lleva width, height y alt.
  for (const [tag] of menu.matchAll(/<img\b[^>]*>/g)) {
    for (const attr of ["width", "height", "alt"]) {
      if (!new RegExp(`\\s${attr}=`).test(tag)) add(`Una <img> del menú no tiene ${attr}: ${tag.slice(0, 80)}`);
    }
  }

  // RF-9 y RF-10: un enlace wa.me por plato (por destacado en el adelanto), abierto en pestaña nueva y con rel seguro.
  const dishLinks = [...menu.matchAll(/<a\b[^>]*\shref="https:\/\/wa\.me\/[^"]*"[^>]*>/g)].map((m) => m[0]);
  if (dishLinks.length !== dishCount) add(`El menú tiene ${dishLinks.length} enlaces wa.me y ${dishCount} platos.`);
  // S4 (008): el nombre accesible empieza por el texto visible (WCAG 2.5.3) y lleva el nombre del plato (el h3/h4 previo).
  const dishHeads = [...menu.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/g)].map((m) => ({ at: m.index, name: text(m[1]) }));
  for (const m of menu.matchAll(/<a\b[^>]*\shref="https:\/\/wa\.me\/[^"]*"[^>]*>([\s\S]*?)<\/a>/g)) {
    const label = decodeEntities(/\saria-label="([^"]*)"/.exec(m[0])?.[1] ?? "");
    const dish = dishHeads.filter((h) => h.at < m.index).at(-1)?.name ?? "";
    if (!label.startsWith(text(m[1])) || !label.includes(dish)) add(`Un enlace de plato debe tener aria-label que empiece por su texto visible y contenga el plato "${dish}": "${label}".`);
  }
  for (const tag of dishLinks) {
    if (!/\starget="_blank"/.test(tag)) add(`Un enlace de plato no tiene target="_blank": ${tag.slice(0, 80)}`);
    const rel = /\srel="([^"]*)"/.exec(tag)?.[1] ?? "";
    if (!/\bnoopener\b/.test(rel) || !/\bnoreferrer\b/.test(rel)) add(`Un enlace de plato no tiene rel="noopener noreferrer": ${tag.slice(0, 80)}`);
  }

  // RF-13: sin hover: ni transition en las tarjetas (todo lo del menú salvo la barra y los enlaces/botones).
  const cards = menu.replace(/<nav\b[\s\S]*?<\/nav>/g, "");
  for (const [, name, attrs] of cards.matchAll(/<(?!a\b)([a-z][a-z0-9]*)\b([^>]*)>/gi)) {
    const cls = /\sclass="([^"]*)"/.exec(attrs)?.[1] ?? "";
    if (/hover:/.test(cls)) add(`Una tarjeta del menú (<${name}>) usa hover: (${cls.slice(0, 60)}).`);
    if (/transition/.test(cls)) add(`Una tarjeta del menú (<${name}>) usa transition (${cls.slice(0, 60)}).`);
  }
}
checkMenu(html, { top: 2, teaser: plan === "negocio" });
// Spec 007 (S2): /menu/ existe si y solo si el plan es negocio.
if (plan === "negocio" && menuPageHtml === null) problems.push('El plan es "negocio" y falta dist/menu/index.html (la página del menú).');
if (plan !== "negocio" && menuPageHtml !== null) problems.push(`El plan es "${plan}" y existe dist/menu/index.html: la página del menú solo se genera con el plan "negocio".`);
if (plan === "negocio" && menuPageHtml !== null) checkMenu(menuPageHtml, { top: 1, label: "/menu/" });
// <title> propio de cada página secundaria: «título · nombre» (la principal lleva solo el nombre).
for (const [pageHtml, where, title] of [[menuPageHtml, "/menu/", applyDefaults(data).sections.menu.title], [freePageHtml, freePageUrl, pageData?.title]]) {
  if (pageHtml === null) continue;
  const got = /<title>([\s\S]*?)<\/title>/.exec(pageHtml)?.[1];
  const want = `${title} · ${data.name}`;
  if (got === undefined || decodeEntities(got) !== want) problems.push(`El <title> de ${where} es "${got}" y debería ser "${want}".`);
}
// 008 (S1): viewport-fit=cover en las tres páginas (lo fijo en los bordes respeta env(safe-area-inset-*)).
for (const [pageHtml, where] of [[html, "la página principal"], [menuPageHtml, "/menu/"], [freePageHtml, freePageUrl]]) {
  if (pageHtml === null) continue;
  const viewport = /<meta\b[^>]*\sname="viewport"[^>]*>/.exec(pageHtml)?.[0] ?? "";
  if (!/viewport-fit=cover/.test(viewport)) problems.push(`El meta viewport de ${where} debe llevar viewport-fit=cover.`);
}

// 7) Ubicación y horarios (spec 003). Los valores esperados salen de applyDefaults (la misma regla que el componente).
{
  const resolved = applyDefaults(data);
  const { schedule, location: place, ui } = resolved;
  const hasData = schedule.length > 0 || place !== undefined;
  const start = html.search(/<section\b[^>]*\sid="ubicacion"/);
  if (!hasData) {
    if (start >= 0) problems.push('Sin horarios ni ubicación en los datos no debe existir la sección id="ubicacion".');
  } else if (start < 0) {
    problems.push('Hay horarios o ubicación en los datos y falta la sección id="ubicacion".');
  } else {
    const menuAt = html.search(/<section\b[^>]*\sid="menu"/);
    const contactAt = html.search(/<section\b[^>]*\sid="contacto"/);
    if (menuAt < 0 || menuAt > start || (contactAt >= 0 && contactAt < start)) {
      problems.push('La sección id="ubicacion" debe estar entre el menú y el contacto.');
    }
    const rest = html.slice(start + 1);
    const nextFixed = rest.search(/<section\b[^>]*\sid="(?:inicio|nosotros|menu|galeria|contacto)"|<\/main>/);
    const box = nextFixed < 0 ? rest : rest.slice(0, nextFixed);
    const text = (inner) => decodeEntities(inner.replace(/<[^>]+>/g, "")).trim();
    const attr = (tag, name) => {
      const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
      return m && decodeEntities(m[1]);
    };

    const h2 = /<h2\b[^>]*>([\s\S]*?)<\/h2>/.exec(box);
    if (!h2 || text(h2[1]) !== resolved.sections.location.title) {
      problems.push(`El h2 de Ubicación es "${h2 ? text(h2[1]) : "(ninguno)"}" y debería ser "${resolved.sections.location.title}".`);
    }
    const h3s = [...box.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => text(m[1]));
    const wantedH3 = [schedule.length > 0 ? ui.place.hours : null, place ? ui.place.address : null].filter(Boolean);
    if (h3s.join("|") !== wantedH3.join("|")) problems.push(`Los h3 de Ubicación son [${h3s.join(", ")}] y deberían ser [${wantedH3.join(", ")}].`);

    const lis = (box.match(/<li\b/g) ?? []).length;
    if (lis !== schedule.length) problems.push(`Ubicación tiene ${lis} <li> y hay ${schedule.length} filas de horarios.`);

    const links = [...box.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
    if (links.length !== (place ? 1 : 0)) problems.push(`Ubicación tiene ${links.length} enlaces <a> y debería tener ${place ? 1 : 0}.`);
    else if (place) {
      const href = attr(links[0], "href");
      if (href !== place.directionsUrl) problems.push(`El href de «Cómo llegar» es "${href}" y debería ser "${place.directionsUrl}".`);
      if (!/\starget="_blank"/.test(links[0])) problems.push(`El enlace «Cómo llegar» no tiene target="_blank": ${links[0].slice(0, 80)}`);
      const rel = attr(links[0], "rel") ?? "";
      if (!/\bnoopener\b/.test(rel) || !/\bnoreferrer\b/.test(rel)) problems.push(`El enlace «Cómo llegar» no tiene rel="noopener noreferrer": ${links[0].slice(0, 80)}`);
    }

    const iframes = [...box.matchAll(/<iframe\b[^>]*>/g)].map((m) => m[0]);
    const wantedMap = place?.mapEmbedUrl;
    if (iframes.length !== (wantedMap ? 1 : 0)) problems.push(`Ubicación tiene ${iframes.length} iframe y debería tener ${wantedMap ? 1 : 0} (según mapEmbedUrl).`);
    else if (wantedMap) {
      const tag = iframes[0];
      if (attr(tag, "src") !== wantedMap) problems.push(`El src del iframe es "${attr(tag, "src")}" y debería ser mapEmbedUrl.`);
      if (attr(tag, "title") !== ui.place.mapTitle) problems.push(`El title del iframe es "${attr(tag, "title")}" y debería ser "${ui.place.mapTitle}".`);
      if (attr(tag, "loading") !== "lazy") problems.push('El iframe del mapa debe llevar loading="lazy".');
      if (!["strict-origin", "no-referrer"].includes(attr(tag, "referrerpolicy") ?? "")) problems.push('El iframe del mapa debe llevar referrerpolicy="strict-origin" o "no-referrer".');
      if (attr(tag, "allow")) problems.push(`El iframe del mapa no debe llevar allow con valor: allow="${attr(tag, "allow")}".`);
      if (/\sallowfullscreen\b/.test(tag)) problems.push("El iframe del mapa no debe llevar allowfullscreen.");
    }

    if (/<script\b|astro-island/.test(box)) problems.push("La sección de Ubicación no debe llevar <script ni astro-island (sin JS de cliente).");
  }
}

// 8) Galería (spec 004). Los valores esperados salen de applyDefaults (la misma regla que el componente).
{
  const resolved = applyDefaults(data);
  const { gallery } = resolved;
  const start = html.search(/<section\b[^>]*\sid="galeria"/);
  // Spec 005 (S1): enlaces de la cabecera (sin repetir; el escritorio, el botón y el móvil comparten href), en el orden
  // de la página y solo a secciones que existen. Sin <header> no se comprueba.
  // Spec 007: en /menu/ los mismos enlaces llevan el prefijo / (/#contacto) y apuntan a la principal.
  const hasPlace = resolved.schedule.length > 0 || resolved.location !== undefined;
  const wanted = ["#inicio", "#nosotros", "#menu", ...(gallery.length > 0 ? ["#galeria"] : []), ...(hasPlace ? ["#ubicacion"] : []), "#contacto"];
  // Spec 007 (S4): con negocio la lista cambia (Menú -> /menu/, la página libre -> /<slug>/) y se comprueba también en la página libre.
  const headerPages = [[html, "", "la cabecera", ""], ...(menuPageHtml === null ? [] : [[menuPageHtml, "/", "la cabecera de /menu/", "/menu/"]]), ...(freePageHtml === null ? [] : [[freePageHtml, "/", `la cabecera de ${freePageUrl}`, freePageUrl]])];
  for (const [source, prefix, label, current] of headerPages) {
    const header = /<header\b[\s\S]*?<\/header>/.exec(source);
    if (!header) continue;
    const negocio = plan === "negocio";
    const got = [...new Set([...header[0].matchAll(negocio ? /\shref="([/#][^"]*)"/g : /\shref="(\/?#[^"]*)"/g)].map((m) => m[1]))];
    // Punto de corte (spec 007: S4): la barra y el botón del desplegable usan xl: con negocio y lg: con catalogo.
    // La barra, el botón #menu-btn y el panel #mobile-menu existen siempre (Layout.astro): si falta alguno es un fallo.
    {
      const [want, other] = negocio ? ["xl", "lg"] : ["lg", "xl"];
      const classes = (tag) => (/\sclass="([^"]*)"/.exec(tag)?.[1] ?? "").split(/\s+/);
      const navTag = /<nav\b(?=[^>]*\sclass="[^"]*\bhidden\b)[^>]*>/.exec(header[0])?.[0];
      const btnTag = /<button\b(?=[^>]*\sid="menu-btn")[^>]*>/.exec(header[0])?.[0];
      const panelTag = /<div\b(?=[^>]*\sid="mobile-menu")[^>]*>/.exec(header[0])?.[0];
      for (const [tag, what, variant] of [[navTag, "La barra horizontal", "flex"], [btnTag, "El botón del desplegable", "hidden"], [panelTag, "El panel del desplegable", "hidden"]]) {
        if (!tag) {
          problems.push(`${what} de ${label} no existe.`);
          continue;
        }
        const c = classes(tag);
        if (!c.includes(`${want}:${variant}`) || c.includes(`${other}:${variant}`)) {
          problems.push(`${what} de ${label} debe usar ${want}:${variant} (plan "${plan}") y no ${other}:${variant}.`);
        }
      }
    }
    const sections = wanted.map((h) => prefix + h);
    // En Negocio+ «#menu» se sustituye por /menu/ y la página libre va justo después.
    const expected = negocio ? [...sections.slice(0, 2), "/menu/", freePageUrl, ...sections.slice(3)] : sections;
    if (got.join(" ") !== expected.join(" ")) {
      problems.push(`Los enlaces internos de ${label} son [${got.join(", ")}] y deberían ser [${expected.join(", ")}] (en el orden de la página, solo secciones que existen).`);
    }
    if (negocio) {
      // aria-current="page" solo en el enlace de la página actual (en la principal, en ninguno) y con text-foreground.
      // La barra y el desplegable repiten los enlaces: cada defecto se anota una vez.
      const seen = new Set();
      const add = (msg) => seen.has(msg) || (seen.add(msg), problems.push(msg));
      for (const [tag] of header[0].matchAll(/<a\b[^>]*>/g)) {
        const href = /\shref="([^"]*)"/.exec(tag)?.[1];
        const has = /\saria-current="page"/.test(tag);
        if (has && href !== current) add(`En ${label} el enlace "${href}" lleva aria-current="page" y no es la página actual.`);
        if (!has && href === current && current !== "") add(`En ${label} el enlace de la página actual ("${href}") debe llevar aria-current="page".`);
        if (has && href === current && !/(?<![\w:-])text-foreground(?![\w-])/.test(tag)) add(`En ${label} el enlace actual ("${href}") debe llevar la clase text-foreground.`);
      }
    }
  }
  if (gallery.length === 0) {
    if (start >= 0) problems.push('Sin fotos en la galería de los datos no debe existir la sección id="galeria".');
  } else if (start < 0) {
    problems.push('Hay fotos en la galería de los datos y falta la sección id="galeria".');
  } else {
    const menuAt = html.search(/<section\b[^>]*\sid="menu"/);
    const placeAt = html.search(/<section\b[^>]*\sid="ubicacion"/);
    const contactAt = html.search(/<section\b[^>]*\sid="contacto"/);
    if (menuAt < 0 || menuAt > start || (placeAt >= 0 && placeAt < start) || (contactAt >= 0 && contactAt < start)) {
      problems.push('La sección id="galeria" debe ir después del menú y antes de Ubicación y del contacto.');
    }
    const rest = html.slice(start + 1);
    const nextFixed = rest.search(/<section\b[^>]*\sid="(?:inicio|nosotros|menu|ubicacion|contacto)"|<\/main>/);
    const box = nextFixed < 0 ? rest : rest.slice(0, nextFixed);
    const text = (inner) => decodeEntities(inner.replace(/<[^>]+>/g, "")).trim();
    const attr = (tag, name) => {
      const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
      return m && decodeEntities(m[1]);
    };

    const h2 = /<h2\b[^>]*>([\s\S]*?)<\/h2>/.exec(box);
    if (!h2 || text(h2[1]) !== resolved.sections.gallery.title) {
      problems.push(`El h2 de la galería es "${h2 ? text(h2[1]) : "(ninguno)"}" y debería ser "${resolved.sections.gallery.title}".`);
    }

    const imgs = [...box.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    if (imgs.length !== gallery.length) problems.push(`La galería tiene ${imgs.length} <img> y hay ${gallery.length} fotos.`);
    imgs.slice(0, gallery.length).forEach((tag, i) => {
      const photo = gallery[i];
      const src = attr(tag, "src");
      const alt = attr(tag, "alt");
      if (src !== photo.url || alt !== photo.alt) {
        problems.push(`La foto ${i + 1} de la galería tiene src "${src}" y alt "${alt}" y debería tener src "${photo.url}" y alt "${photo.alt}".`);
      }
    });
    for (const tag of imgs) {
      let complete = true;
      for (const name of ["width", "height", "alt"]) {
        if (!new RegExp(`\\s${name}=`).test(tag)) {
          problems.push(`Una <img> de la galería no tiene ${name}: ${tag.slice(0, 80)}`);
          complete = false;
        }
      }
      if (complete && attr(tag, "width") !== attr(tag, "height")) {
        problems.push(`Una <img> de la galería no es cuadrada (width="${attr(tag, "width")}", height="${attr(tag, "height")}"): ${tag.slice(0, 80)}`);
      }
      if (attr(tag, "loading") !== "lazy") problems.push(`Una <img> de la galería debe llevar loading="lazy": ${tag.slice(0, 80)}`);
    }

    if (/<a\b/.test(box)) problems.push("La galería no debe llevar enlaces <a> (foto estática).");
    if (/<script\b|astro-island/.test(box)) problems.push("La galería no debe llevar <script ni astro-island (sin JS de cliente).");
    if (/hover:/.test(box)) problems.push("La galería no debe llevar hover: en sus clases.");
    if (/transition/.test(box)) problems.push("La galería no debe llevar transition en sus clases.");
  }
}

// 9) Hero (spec 006: S2).
{
  const photo = data.hero?.image;
  const start = html.search(/<section\b[^>]*\sid="inicio"/);
  const rest = start < 0 ? "" : html.slice(start + 1);
  const nextFixed = rest.search(/<section\b[^>]*\sid="(?:nosotros|menu|galeria|ubicacion|contacto)"|<\/main>/);
  const box = nextFixed < 0 ? rest : rest.slice(0, nextFixed);
  const imgs = [...box.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const attr = (tag, name) => {
    const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
    return m && decodeEntities(m[1]);
  };
  if (/animate-bounce/.test(box)) problems.push('El hero no debe llevar animate-bounce (sin animaciones infinitas).');
  if (!photo) {
    if (imgs.length > 0) problems.push(`Sin hero.image en los datos, el hero no debe llevar <img> y tiene ${imgs.length}.`);
  } else if (imgs.length !== 1) {
    problems.push(`Con hero.image en los datos, el hero debe llevar exactamente una <img> y tiene ${imgs.length}.`);
  } else {
    const [tag] = imgs;
    if (attr(tag, "src") !== photo.url || attr(tag, "alt") !== photo.alt) {
      problems.push(`La <img> del hero tiene src "${attr(tag, "src")}" y alt "${attr(tag, "alt")}" y debería tener src "${photo.url}" y alt "${photo.alt}".`);
    }
    for (const name of ["width", "height"]) {
      if (!attr(tag, name)) problems.push(`La <img> del hero no tiene ${name}.`);
    }
    if (attr(tag, "loading") === "lazy") problems.push('La <img> del hero (LCP) no debe llevar loading="lazy".');
  }
}

// 10) Nosotros (spec 006: S3).
{
  const photo = data.about?.image;
  const start = html.search(/<section\b[^>]*\sid="nosotros"/);
  const rest = start < 0 ? "" : html.slice(start + 1);
  const nextFixed = rest.search(/<section\b[^>]*\sid="(?:inicio|menu|galeria|ubicacion|contacto)"|<\/main>/);
  const box = nextFixed < 0 ? rest : rest.slice(0, nextFixed);
  const imgs = [...box.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const attr = (tag, name) => {
    const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
    return m && decodeEntities(m[1]);
  };
  if (start < 0) problems.push('No se encontró la sección id="nosotros".');
  else {
    if (!photo) {
      if (imgs.length > 0) problems.push(`Sin about.image en los datos, Nosotros no debe llevar <img> y tiene ${imgs.length}.`);
    } else if (imgs.length !== 1) {
      problems.push(`Con about.image en los datos, Nosotros debe llevar exactamente una <img> y tiene ${imgs.length}.`);
    } else {
      const [tag] = imgs;
      if (attr(tag, "src") !== photo.url || attr(tag, "alt") !== photo.alt) {
        problems.push(`La <img> de Nosotros tiene src "${attr(tag, "src")}" y alt "${attr(tag, "alt")}" y debería tener src "${photo.url}" y alt "${photo.alt}".`);
      }
      for (const name of ["width", "height"]) {
        if (!attr(tag, name)) problems.push(`La <img> de Nosotros no tiene ${name}.`);
      }
    }
  }
}

// 11) Contacto (spec 006: S4).
{
  const start = html.search(/<section\b[^>]*\sid="contacto"/);
  if (start < 0) problems.push('No se encontró la sección id="contacto".');
  else {
    const rest = html.slice(start + 1);
    const nextFixed = rest.search(/<section\b[^>]*\sid="(?:inicio|nosotros|menu|galeria|ubicacion)"|<\/main>/);
    const box = nextFixed < 0 ? rest : rest.slice(0, nextFixed);
    const attr = (tag, name) => {
      const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
      return m && decodeEntities(m[1]);
    };
    const tags = [...box.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
    const hrefs = (prefix) => tags.filter((t) => attr(t, "href")?.startsWith(prefix));
    const boxText = decodeEntities(box.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").toLowerCase();
    const shows = (value) => boxText.includes(String(value).trim().replace(/\s+/g, " ").toLowerCase());
    if (/<(?:form|input|textarea)\b/.test(box)) problems.push("Contacto no debe llevar formulario (<form, <input ni <textarea).");
    const wa = hrefs("https://wa.me/");
    if (wa.length !== 1) problems.push(`Contacto debe llevar exactamente un enlace wa.me y tiene ${wa.length}.`);
    for (const tag of wa) {
      const rel = attr(tag, "rel") ?? "";
      if (attr(tag, "target") !== "_blank") problems.push('El enlace wa.me de Contacto no tiene target="_blank".');
      if (!/\bnoopener\b/.test(rel) || !/\bnoreferrer\b/.test(rel)) problems.push('El enlace wa.me de Contacto no tiene rel="noopener noreferrer".');
      let text = "";
      try {
        text = decodeURIComponent(/\?text=(.*)$/.exec(attr(tag, "href"))?.[1] ?? "");
      } catch {
        // mensaje mal codificado: queda vacío y falla el patrón general
      }
      if (!generalPattern.test(text)) problems.push(`El enlace wa.me de Contacto no usa el mensaje general del idioma "${language}": "${text.slice(0, 80)}".`);
    }
    const phone = data.contact?.phone;
    const tel = hrefs("tel:");
    if (!phone) {
      if (tel.length > 0) problems.push("Sin contact.phone en los datos, Contacto no debe llevar enlaces tel:.");
    } else {
      const wanted = `tel:${phone.trim().startsWith("+") ? "+" : ""}${phone.replace(/\D/g, "")}`;
      if (tel.length !== 1 || attr(tel[0], "href") !== wanted) problems.push(`Contacto debe llevar un enlace ${wanted} y tiene ${tel.map((t) => attr(t, "href")).join(", ") || "ninguno"}.`);
      if (!shows(phone)) problems.push(`Contacto no muestra el teléfono visible "${phone}".`);
    }
    const email = data.contact?.email;
    const mail = hrefs("mailto:");
    if (!email) {
      if (mail.length > 0) problems.push("Sin contact.email en los datos, Contacto no debe llevar enlaces mailto:.");
    } else {
      if (mail.length !== 1 || attr(mail[0], "href") !== `mailto:${email}`) problems.push(`Contacto debe llevar un enlace mailto:${email} y tiene ${mail.map((t) => attr(t, "href")).join(", ") || "ninguno"}.`);
      if (!shows(email)) problems.push(`Contacto no muestra el email visible "${email}".`);
    }
    // 008 (S2): los botones outline (tel:, mailto:) llevan border-muted-foreground (contorno ≥ 3:1) y no border-input (~1,3:1).
    for (const tag of [...tel, ...mail]) {
      const c = (attr(tag, "class") ?? "").split(/\s+/);
      if (!c.includes("border-muted-foreground") || c.includes("border-input")) problems.push(`El botón outline de Contacto (${attr(tag, "href")}) debe llevar border-muted-foreground y no border-input.`);
    }
    const address = data.location?.address;
    if (address && shows(address)) problems.push("Contacto no debe repetir location.address (vive en Ubicación).");
  }
}

// 14) Página libre (spec 007: S3). Con plan negocio existe dist/<slug>/index.html y no hay más páginas que la principal, /menu/ y esa;
// con catalogo solo existe index.html. Dentro de <main>: un h1 con page.title, un h2 por bloque (en orden), una img por foto.
{
  const htmlFiles = [];
  (function walk(dir, rel) {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path, `${rel}${name}/`);
      else if (name.endsWith(".html")) htmlFiles.push(`${rel}${name}`);
    }
  })(distDir, "");
  const expected = ["index.html", ...(plan === "negocio" ? ["menu/index.html", ...(pageData ? [`${pageData.slug}/index.html`] : [])] : [])];
  for (const f of htmlFiles.filter((f) => !expected.includes(f))) problems.push(`El plan es "${plan}" y dist tiene una página de más: ${f}.`);
  if (pageData && freePageHtml === null) problems.push(`El plan es "negocio" y falta dist/${pageData.slug}/index.html (la página libre).`);
  if (pageData && freePageHtml !== null) {
    const main = /<main\b[\s\S]*<\/main>/.exec(freePageHtml)?.[0] ?? "";
    const where = `En ${freePageUrl}`;
    const attr = (tag, name) => {
      const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
      return m && decodeEntities(m[1]);
    };
    const h1s = [...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => text(m[1]));
    if (h1s.length !== 1) problems.push(`${where} debe haber un solo h1 y hay ${h1s.length}.`);
    else if (h1s[0] !== pageData.title) problems.push(`${where} el h1 es "${h1s[0]}" y debería ser el título de la página "${pageData.title}".`);
    const h2s = [...main.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => text(m[1]));
    const titles = pageData.blocks.map((b) => b.title);
    if (h2s.join("\n") !== titles.join("\n")) problems.push(`${where} los h2 son [${h2s.join(" | ")}] y deberían ser los títulos de los bloques [${titles.join(" | ")}].`);
    const imgs = [...main.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    const photos = pageData.blocks.filter((b) => b.image).map((b) => b.image);
    if (imgs.length !== photos.length) problems.push(`${where} hay ${imgs.length} img y ${photos.length} bloques con foto (un bloque sin foto no lleva img).`);
    imgs.slice(0, photos.length).forEach((tag, i) => {
      if (attr(tag, "src") !== photos[i].url || attr(tag, "alt") !== photos[i].alt) problems.push(`${where} la foto ${i + 1} tiene src "${attr(tag, "src")}" y alt "${attr(tag, "alt")}" y debería tener src "${photos[i].url}" y alt "${photos[i].alt}".`);
      for (const name of ["width", "height"]) if (!attr(tag, name)) problems.push(`${where} la foto ${i + 1} no tiene ${name}.`);
      if (attr(tag, "loading") !== "lazy") problems.push(`${where} la foto ${i + 1} debe llevar loading="lazy".`);
    });
    for (const [pattern, name] of [[/<form\b/, "<form"], [/<script\b|astro-island/, "<script ni astro-island"], [/hover:/, "hover:"], [/transition/, "transition"]]) {
      if (pattern.test(main)) problems.push(`${where} el contenido no debe llevar ${name}.`);
    }
  }
}

// 12) Botón flotante (spec 006: S5): el <a> con el aria-label de WhatsApp.
for (const [source, from] of pagesWhere) {
  const tag = [...source.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).find((t) => /\saria-label="([^"]*)"/.exec(t)?.[1] === own.aria.whatsapp && /\shref="https:\/\/wa\.me\//.test(t));
  if (!tag) {
    problems.push(`No se encontró el botón flotante de WhatsApp (<a> con aria-label "${own.aria.whatsapp}")${from}.`);
  } else {
    const attr = (name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "";
    const cls = attr("class");
    if (/#25D366|\[#/i.test(cls)) problems.push("El botón flotante lleva un color fijo (#25D366 o clase [#…]); debe usar los tokens del tema." + from);
    if (/scale-110/.test(cls)) problems.push("El botón flotante lleva scale-110." + from);
    for (const token of ["bg-primary", "text-primary-foreground"]) {
      if (!cls.split(/\s+/).includes(token)) problems.push(`El botón flotante no lleva ${token}.${from}`);
    }
    if (attr("target") !== "_blank") problems.push('El botón flotante no tiene target="_blank".' + from);
    if (!/\bnoopener\b/.test(attr("rel")) || !/\bnoreferrer\b/.test(attr("rel"))) problems.push('El botón flotante no tiene rel="noopener noreferrer".' + from);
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
for (const [source, from] of pagesWhere) {
  const preloads = [...source.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).filter((t) => /\srel="preload"/.test(t) && /\sas="font"/.test(t));
  if (preloads.length !== 1) problems.push(`Debe haber una sola precarga de fuente y hay ${preloads.length}${from}.`);
  else if (!/\stype="font\/woff2"/.test(preloads[0]) || !/\scrossorigin\b/.test(preloads[0]) || !/nunito-sans/.test(preloads[0])) {
    problems.push(`La precarga de fuente debe ser font/woff2, con crossorigin y de Nunito Sans${from}: ${preloads[0].slice(0, 100)}`);
  }
}
const woff2 = files.filter((f) => f.endsWith(".woff2"));
const familyOk = ["bricolage-grotesque", "nunito-sans"].every((fam) => woff2.filter((f) => f.includes(`${fam}-latin-wght-`)).length === 1);
if (woff2.length !== 2 || !familyOk) {
  problems.push(`Debe haber exactamente 2 .woff2 latin (bricolage-grotesque y nunito-sans) y hay: ${woff2.map((f) => f.slice(distDir.length + 1)).join(", ") || "ninguno"}.`);
}
const fontKB = woff2.reduce((n, f) => n + statSync(f).size, 0) / 1024;
if (fontKB > FONT_BUDGET_KB) problems.push(`Los .woff2 pesan ${fontKB.toFixed(1)} KB y el presupuesto es ${FONT_BUDGET_KB} KB.`);

// 008 (S3): contraste de --primary con --primary-foreground (WCAG 1.4.3, mínimo 4,5:1) en la paleta construida.
// shortcut: solo se lee el formato «H S% L%» que emite theme.css (sin hsl()); otro formato falla con mensaje en vez de saltarse. Soportar otros si theme.css cambia.
{
  const css = files.filter((f) => f.endsWith(".css")).map((f) => read(f, "")).join("\n");
  const token = (name) => new RegExp(`--${name}:\\s*([^;}]+)`).exec(css)?.[1].trim();
  const rgb = (v) => {
    const m = /^(-?[\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%$/.exec(v ?? "");
    if (!m) return null;
    const [h, sat, l] = [((+m[1] % 360) + 360) % 360, +m[2] / 100, +m[3] / 100];
    const f = (n) => {
      const k = (n + h / 30) % 12;
      return l - sat * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    return [f(0), f(8), f(4)];
  };
  const lum = (c) => c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
  const [bg, fg] = [token("primary"), token("primary-foreground")];
  const [cb, cf] = [rgb(bg), rgb(fg)];
  if (!cb || !cf) problems.push(`No se puede leer el contraste de primary: --primary es "${bg}" y --primary-foreground es "${fg}" (se espera «H S% L%»).`);
  else {
    const [hi, lo] = [lum(cb), lum(cf)].sort((x, y) => y - x);
    const ratio = (hi + 0.05) / (lo + 0.05);
    console.log(`Contraste primary / primary-foreground: ${ratio.toFixed(2)}:1`);
    if (ratio < 4.5) problems.push(`El contraste de primary con primary-foreground es ${ratio.toFixed(2)}:1 y el mínimo es 4,5:1.`);
  }
}

// 15) SEO mínimo del inicio: que borrar las etiquetas del .astro no pase en silencio.
if (!/<meta\b[^>]*\sproperty="og:title"/.test(html)) problems.push("El inicio no tiene og:title.");
const jsonLdTypes = [...html.matchAll(/<script\b[^>]*\stype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => {
  try {
    return JSON.parse(m[1])["@type"];
  } catch {
    return undefined;
  }
});
if (!jsonLdTypes.includes("Restaurant")) problems.push('El inicio no tiene un JSON-LD legible con @type "Restaurant".');
for (const file of ["robots.txt", "sitemap.xml"]) {
  if (!existsSync(join(distDir, file))) problems.push(`Falta dist/${file}.`);
}
const robotsPath = join(distDir, "robots.txt");
const sitemapUrl = existsSync(robotsPath) ? /^Sitemap:\s*(\S+)/m.exec(read(robotsPath, ""))?.[1] : undefined;
if (sitemapUrl) {
  const link = /<link\b[^>]*\srel="canonical"[^>]*>/.exec(html)?.[0] ?? "";
  const canonical = /\shref="([^"]*)"/.exec(link)?.[1] ?? "";
  if (!URL.canParse(canonical) || new URL(canonical).origin !== new URL(sitemapUrl).origin) {
    problems.push(`robots.txt enlaza ${sitemapUrl} y el canonical del inicio es "${canonical}": deben tener el mismo dominio.`);
  }
}

// 16) Analítica (contrato 1.2), en cada página: con `analytics`, el aviso existe y ninguna etiqueta que el navegador cargue
// sola apunta a Google o a Meta; sin él, no queda rastro.
const { analytics } = applyDefaults(data);
for (const [source, from] of pagesWhere) {
  if (!analytics) {
    if (/data-cookie-|cookie-consent|googletagmanager|connect\.facebook\.net|fbevents/.test(source)) problems.push(`Sin analytics en los datos no debe haber aviso de cookies ni código de medición${from}.`);
    continue;
  }
  if (!/<div\b[^>]*\sdata-cookie-consent\b/.test(source) || !/<button\b[^>]*\sdata-cookie-preferences\b/.test(source)) {
    problems.push(`Falta el aviso de cookies${from} o su botón de preferencias.`);
  }
  const auto = source.match(/<(?:script|link|img|iframe)\b[^>]*\s(?:src|href)="[^"]*(?:googletagmanager\.com|connect\.facebook\.net|facebook\.com\/tr)[^>]*>/);
  if (auto) problems.push(`Una etiqueta carga Google o Meta antes de aceptar${from}: ${auto[0].slice(0, 100)}`);
}

if (problems.length > 0) {
  console.log(`dist/index.html: ${problems.length} problema(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log(
  `dist/index.html: ${anchors.length} enlace(s) interno(s) con destino y ${waLinks.length} enlace(s) wa.me con el número de contacto. Sin problemas.`,
);
