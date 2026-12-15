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
//   9. Hero (spec 006: S2): con hero.image, #inicio tiene exactamente una <img> con src y alt de los datos (tras decodificar
//      entidades), width y height; sin hero.image, ninguna <img>; nunca animate-bounce.
//  10. Nosotros (spec 006: S3): con about.image, #nosotros tiene exactamente una <img> con src y alt de los datos (tras
//      decodificar entidades), width y height; sin about.image, ninguna <img>.
//  11. Contacto (spec 006: S4): #contacto sin <form, <input ni <textarea; exactamente un wa.me con target="_blank", rel
//      noopener noreferrer y el mensaje general del idioma; tel: (+ y dígitos) con el teléfono visible y mailto: con el
//      email visible solo si están en los datos; sin repetir location.address.
//  12. Botón flotante (spec 006: S5): el enlace de WhatsApp con el aria-label del idioma, sin color fijo (#25D366, [#…]) ni
//      scale-110, con target="_blank" y rel noopener noreferrer.
// La carpeta construida es DIST_DIR (por defecto `dist`). Los datos se leen de SITE_DATA o, si no existe, de src/content/site.data.json.
// Salida del proceso: 0 = sin problemas · 1 = hay problemas · 2 = no se pudo leer algún archivo.
import { readdirSync, readFileSync, statSync } from "node:fs";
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
  html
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
const lang = /<html\b[^>]*\slang="([^"]*)"/.exec(html)?.[1];
if (lang !== own.htmlLang) problems.push(`La página declara lang="${lang}" y debería declarar "${own.htmlLang}" (idioma "${language}").`);

// 5b) Textos de otros idiomas en el texto visible y en los atributos que se leen en voz alta o se ven.
const attributeTexts = [...html.matchAll(/\s(?:aria-label|placeholder|title)="([^"]*)"/g)].map((m) => m[1]);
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
      const expected = own.aria.menuCategories;
      if (!label) problems.push("El <nav> de categorías del menú no tiene aria-label.");
      else if (label !== expected) problems.push(`El aria-label del <nav> de categorías es "${label}" y debería ser "${expected}".`);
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
  const header = /<header\b[\s\S]*?<\/header>/.exec(html);
  if (header) {
    const hasPlace = resolved.schedule.length > 0 || resolved.location !== undefined;
    const wanted = ["#inicio", "#nosotros", "#menu", ...(gallery.length > 0 ? ["#galeria"] : []), ...(hasPlace ? ["#ubicacion"] : []), "#contacto"];
    const got = [...new Set([...header[0].matchAll(/\shref="(#[^"]*)"/g)].map((m) => m[1]))];
    if (got.join(" ") !== wanted.join(" ")) {
      problems.push(`Los enlaces internos de la cabecera son [${got.join(", ")}] y deberían ser [${wanted.join(", ")}] (en el orden de la página, solo secciones que existen).`);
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
    const address = data.location?.address;
    if (address && shows(address)) problems.push("Contacto no debe repetir location.address (vive en Ubicación).");
  }
}

// 12) Botón flotante (spec 006: S5): el <a> con el aria-label de WhatsApp.
{
  const tag = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).find((t) => /\saria-label="([^"]*)"/.exec(t)?.[1] === own.aria.whatsapp && /\shref="https:\/\/wa\.me\//.test(t));
  if (!tag) {
    problems.push(`No se encontró el botón flotante de WhatsApp (<a> con aria-label "${own.aria.whatsapp}").`);
  } else {
    const attr = (name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "";
    const cls = attr("class");
    if (/#25D366|\[#/i.test(cls)) problems.push("El botón flotante lleva un color fijo (#25D366 o clase [#…]); debe usar los tokens del tema.");
    if (/scale-110/.test(cls)) problems.push("El botón flotante lleva scale-110.");
    for (const token of ["bg-primary", "text-primary-foreground"]) {
      if (!cls.split(/\s+/).includes(token)) problems.push(`El botón flotante no lleva ${token}.`);
    }
    if (attr("target") !== "_blank") problems.push('El botón flotante no tiene target="_blank".');
    if (!/\bnoopener\b/.test(attr("rel")) || !/\bnoreferrer\b/.test(attr("rel"))) problems.push('El botón flotante no tiene rel="noopener noreferrer".');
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
