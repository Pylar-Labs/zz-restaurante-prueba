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
// Barra, botón y panel del desplegable con el punto de corte w (xl en Negocio+, lg en Catálogo).
const PARTS = (w) => `<nav class="hidden items-center gap-6 ${w}:flex"></nav><button id="menu-btn" class="flex p-2 ${w}:hidden"></button><div id="mobile-menu" class="hidden border-t ${w}:hidden"></div>`;
const OK_FLOAT ="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-6 bg-primary text-primary-foreground shadow-sm active:scale-[0.97]";
const VIEWPORT = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">';
// Paleta como la emite theme.css en el CSS construido: «H S% L%» (por defecto, la del template: ~5,9:1).
const PALETTE = (primary = "8 74% 45%", fg = "0 0% 100%") => `:root{--primary:${primary};--primary-foreground:${fg}}`;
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

const PHOTOS = [
  { url: "https://placehold.co/800x800?text=1", alt: "Salón principal" },
  { url: "https://placehold.co/600x900?text=2", alt: 'Chef\'s "special" & drinks' },
  { url: "https://placehold.co/800x800?text=1", alt: "Barra" },
];
const OK_GAL_ATTRS = 'width="800" height="800" loading="lazy" decoding="async"';
// Escapa como Astro (comillas y & como entidades); `o.galEnc` lo cambia para probar otras entidades.
const defaultEnc = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

// HTML de la sección #galeria (spec 004) según los datos `o.gallery`; los `o.gal*` introducen un defecto.
function gallerySection(o) {
  const photos = o.gallery ?? [];
  if (o.noGallerySection || (photos.length === 0 && !o.forceGallery)) return "";
  const enc = o.galEnc ?? defaultEnc;
  const shown = o.galShown ?? photos;
  const imgs = shown
    .map((p) => `<div><img src="${enc(p.url)}"${o.galAlt === null ? "" : ` alt="${enc(o.galAlt ?? p.alt)}"`} ${o.galAttrs ?? OK_GAL_ATTRS}></div>`)
    .join("");
  const h2 = o.galH2 === null ? "" : `<h2>${o.galH2 ?? o.sections?.gallery?.title ?? "Galería"}</h2>`;
  const sub = o.sections?.gallery?.subtitle ? `<p>${o.sections.gallery.subtitle}</p>` : "";
  return `<section id="galeria">${h2}${sub}<div>${imgs}</div>${o.galExtra ?? ""}</section>`;
}

// HTML de la sección #contacto (spec 006: S4) según `o.contactData` ({phone?, email?}); `o.contact*` introducen un defecto.
const telOf = (phone) => (phone.trim().startsWith("+") ? "+" : "") + phone.replace(/\D/g, "");
function contactSection(o) {
  const c = o.contactData ?? {};
  const msg = encodeURIComponent(o.contactMsg ?? "Hola Casa Demo, quiero hacer una consulta");
  const wa = `<a href="https://wa.me/${NUMBER}?text=${msg}" ${o.contactA ?? OK_A}>Escribinos por WhatsApp</a>`;
  const cls = `class="${o.contactOutline ?? "border border-muted-foreground"}"`;
  const tel = c.phone ? `<a ${cls} href="tel:${o.contactTel ?? telOf(c.phone)}">${o.contactTelText ?? c.phone}</a>` : "";
  const mail = c.email ? `<a ${cls} href="mailto:${o.contactMail ?? c.email}">${o.contactMailText ?? c.email}</a>` : "";
  return `<section id="contacto"><h2>Hablemos</h2>${o.contactWa ?? wa}${tel}${mail}${o.contactExtra ?? ""}</section>`;
}

const PAGE = {
  slug: "historia",
  title: "Nuestra historia",
  blocks: [
    { title: "Los comienzos", text: "Una cocina de barrio.", image: { url: "https://placehold.co/800x600?text=1", alt: 'Salón "viejo" & nuevo' } },
    { title: "El equipo", text: "Gente de la zona." },
  ],
};

const SEO_HEAD = '<meta property="og:title" content="t"><script type="application/ld+json">{"@type":"Restaurant"}</script>';

// Construye un dist mínimo válido, aplica los cambios de `o` y devuelve el resultado de check-dist.
function run(o = {}) {
  const cats = o.cats ?? [
    { name: "Entradas", dishes: 2 },
    { name: "Postres ricos", dishes: 1 },
  ];
  const dir = join(tmp, `case-${counter++}`);
  mkdirSync(join(dir, "dist", "_astro"), { recursive: true });
  // Categorías con sus platos; `hc`/`hd` son los niveles de título de la categoría y del plato (h3/h4 en la principal, h2/h3 en /menu/).
  const categorySections = (hc, hd) => {
    let dishNo = 0;
    return cats
      .map((c, i) => {
        const dishes = Array.from({ length: c.dishes }, (_, d) => {
          dishNo++;
          const img = d === 0 ? `<img src="/a.jpg" ${o.imgAttrs ?? 'width="800" height="600" alt="Foto"'}>` : "";
          return `<div class="${o.cardClass ?? "flex rounded-2xl border"}">${img}<h${hd}>Plato ${dishNo}</h${hd}>${o.noLinks ? "" : `<a href="https://wa.me/${NUMBER}" ${o.linkAttrs ?? 'target="_blank" rel="noopener noreferrer"'} ${o.dishAria ?? `aria-label="Consultar: Plato ${dishNo}"`} class="inline-flex">Consultar</a>`}</div>`;
        }).join("");
        return `<section id="${categoryAnchor(c.name)}"><h${hc}>${c.name}</h${hc}>${o.skipH4 && i === 0 ? "" : dishes}</section>`;
      })
      .join("");
  };
  const sections = categorySections(3, 4);
  const negocio = o.plan === "negocio";
  const chips = (o.chips ?? cats.map((c) => `#${categoryAnchor(c.name)}`)).map((h) => `<li><a href="${h}">x</a></li>`).join("");
  const label = o.navLabel === null ? "" : ` aria-label="${o.navLabel ?? "Categorías del menú"}"`;
  const nav = cats.length >= 2 || o.forceNav ? `<nav${label}><ul>${chips}</ul></nav>` : "";
  const preload = '<link rel="preload" as="font" type="font/woff2" href="/_astro/nunito-sans-latin-wght-normal.BBBB.woff2" crossorigin>';
  const remote = o.remoteFont ? '<link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet">' : "";
  const menuFull = `<section id="menu">${o.h2 === null ? "" : `<h2>${o.h2 ?? "La carta"}</h2>`}${nav}${o.headings ?? sections}</section>`;
  const menuHtml = o.plan === "negocio" ? "@@TEASER@@" : menuFull;
  const contactHtml = o.noContact ? "" : contactSection(o);
  const loc = o.noSection ? "" : locationSection(o);
  const gal = gallerySection(o);
  const parts = o.locPos === "before" ? [loc, menuHtml, contactHtml] : o.locPos === "after" ? [menuHtml, contactHtml, loc] : [menuHtml, loc, contactHtml];
  // La galería va tras el menú salvo que `o.galPos` la mueva.
  const galAt = { before: 0, afterLoc: parts.indexOf(loc) + 1, afterContact: parts.length }[o.galPos] ?? parts.indexOf(menuHtml) + 1;
  parts.splice(galAt, 0, gal);
  const body = parts.join("");
  writeFileSync(join(dir, "dist", "robots.txt"), o.robots ?? "User-agent: *\n");
  if (!o.noSitemap) writeFileSync(join(dir, "dist", "sitemap.xml"), "<urlset></urlset>");
  const html = `<html lang="es"><head>${o.seoHead ?? SEO_HEAD}${o.viewport ?? VIEWPORT}${preload.repeat(o.preloads ?? 1)}${remote}</head><body>${o.banner ?? ""}
${o.header ?? ""}<a href="https://wa.me/${NUMBER}" aria-label="Contactar por WhatsApp" ${o.floatAttrs ?? OK_A} class="${o.floatClass ?? OK_FLOAT}"></a><main>${o.h1 ?? "<h1>Casa Demo</h1>"}${o.hero ?? ""}${o.noAbout || /id="nosotros"/.test(o.hero ?? "") ? "" : '<section id="nosotros"><h2>Nosotros</h2></section>'}
${body}</main></body></html>`;
  writeFileSync(join(dir, "dist", "index.html"), html);
  const writeIndex = (teaser) => writeFileSync(join(dir, "dist", "index.html"), html.replace("@@TEASER@@", () => teaser));
  writeFileSync(join(dir, "dist", "_astro", "a.css"), o.css ?? PALETTE());
  for (const [name, bytes] of o.fonts ?? OK_FONTS) writeFileSync(join(dir, "dist", "_astro", name), Buffer.alloc(bytes));
  let n = 0;
  const categories = cats.map((c) => ({
    name: c.name,
    dishes: Array.from({ length: c.dishes }, () => {
      n++;
      return { id: `d${n}`, name: `Plato ${n}`, ...((o.featured ?? []).includes(n - 1) && { featured: true }) };
    }),
  }));
  // Principal con plan negocio: los destacados (los marcados o, sin marca, los 4 primeros) en lugar del menú completo.
  const flat = categories.flatMap((c) => c.dishes);
  const marked = flat.filter((d) => d.featured);
  const shown = o.featShown ?? (marked.length ? marked : flat.slice(0, 4)).map((d) => d.name);
  const card = (name) => `<div class="flex rounded-2xl border"><h3>${name}</h3>${o.featNoLinks ? "" : `<a href="https://wa.me/${NUMBER}" ${OK_A} aria-label="Consultar: ${name}" class="inline-flex">Consultar</a>`}</div>`;
  const teaser = `<section id="menu"><h2>La carta</h2><div>${shown.map(card).join("")}</div>${o.noViewFull ? "" : `<a href="${o.viewFullHref ?? "/menu/"}">Ver menú completo</a>`}</section>`;
  if (negocio) {
    // Reemplaza el menú de la principal y escribe /menu/ (sin hero: el h1 es el título del menú).
    const menuPage = o.menuPage ?? `<html lang="es"><head><title>${o.menuTitle ?? "Menú · Casa Demo"}</title>${o.menuViewport ?? VIEWPORT}${o.menuHead ?? preload}</head><body>${o.menuBanner ?? o.banner ?? ""}${o.menuHeader ?? ""}<a href="https://wa.me/${NUMBER}" aria-label="Contactar por WhatsApp" ${OK_A} class="${o.menuFloatClass ?? OK_FLOAT}"></a><main><section id="menu">${o.menuH1 ?? "<h1>La carta</h1>"}${nav}${categorySections(o.menuHc ?? 2, o.menuHd ?? 3)}</section></main></body></html>`;
    if (!o.noMenuFile) {
      mkdirSync(join(dir, "dist", "menu"), { recursive: true });
      writeFileSync(join(dir, "dist", "menu", "index.html"), menuPage);
    }
  } else if (o.strayMenuFile) {
    mkdirSync(join(dir, "dist", "menu"), { recursive: true });
    writeFileSync(join(dir, "dist", "menu", "index.html"), "<html lang=\"es\"></html>");
  }
  // Página libre (spec 007: S3): con negocio, dist/<slug>/index.html con h1, un h2 por bloque y la foto de los bloques que la tienen.
  const page = negocio ? (o.pageData ?? PAGE) : undefined;
  if (page && !o.noPageFile) {
    const blocks = page.blocks
      .map((b) => `<section><h2>${b.title}</h2><p>${b.text}</p>${b.image ? (o.pageImg ?? ((i) => `<img src="${defaultEnc(i.url)}" alt="${defaultEnc(i.alt)}" width="800" height="600" loading="lazy">`))(b.image) : ""}</section>`)
      .join("");
    mkdirSync(join(dir, "dist", page.slug), { recursive: true });
    writeFileSync(join(dir, "dist", page.slug, "index.html"), `<html lang="${o.pageLang ?? "es"}"><head><title>${o.pageTitle ?? `${page.title} · Casa Demo`}</title>${o.pageViewport ?? VIEWPORT}${o.pageHead ?? preload}</head><body>${o.pageBanner ?? o.banner ?? ""}${o.pageHeader ?? ""}<a href="https://wa.me/${NUMBER}" aria-label="Contactar por WhatsApp" ${OK_A} class="${o.pageFloatClass ?? OK_FLOAT}"></a><main>${o.pageH1 ?? `<h1>${page.title}</h1>`}${o.pageBlocks ?? blocks}${o.pageExtra ?? ""}</main></body></html>`);
  }
  if (o.strayPage) {
    mkdirSync(join(dir, "dist", "otra"), { recursive: true });
    writeFileSync(join(dir, "dist", "otra", "index.html"), "<html lang=\"es\"></html>");
  }
  writeFileSync(join(dir, "data.json"), JSON.stringify({ language: "es", name: "Casa Demo", plan: o.plan, about: o.aboutData ?? {}, contact: { whatsapp: NUMBER, ...o.contactData }, menu: { categories }, schedule: o.schedule, location: o.location, gallery: o.gallery, sections: o.sections, hero: o.heroData, page, analytics: o.analytics }));
  writeIndex(typeof teaser === "string" ? teaser : "");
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
    test("enlace de plato sin aria-label, sin el nombre del plato o que no empieza por el texto visible", () => {
      fails({ dishAria: "" }, /aria-label/);
      fails({ dishAria: 'aria-label="Consultar"' }, /aria-label/);
      fails({ dishAria: 'aria-label="Plato 1 Consultar"' }, /aria-label/);
    });
    test("menos enlaces wa.me que platos", () => fails({ noLinks: true }, /enlaces wa\.me y/));
    test("tarjeta con hover:", () => fails({ cardClass: "rounded-2xl hover:shadow-md" }, /hover/));
    test("tarjeta con transition", () => fails({ cardClass: "rounded-2xl transition-all" }, /transition/));
  });
});

describe("check-dist del SEO mínimo del inicio", () => {
  test("exige og:title, JSON-LD, sitemap.xml y canonical del dominio del sitemap", () => {
    const robots = "Sitemap: https://ejemplo.com/sitemap.xml\n";
    const canonical = (host) => `${SEO_HEAD}<link rel="canonical" href="https://${host}/">`;
    assert.equal(run({ robots, seoHead: canonical("ejemplo.com") }).status, 0);
    fails({ seoHead: SEO_HEAD.replace('property="og:title"', "") }, /og:title/);
    fails({ seoHead: '<meta property="og:title" content="t">' }, /JSON-LD/);
    fails({ seoHead: SEO_HEAD.replace('{"@type"', "{@type") }, /JSON-LD/);
    fails({ noSitemap: true }, /sitemap\.xml/);
    fails({ robots }, /canonical/);
    fails({ robots, seoHead: canonical("otro.com") }, /canonical/);
  });
});

describe("check-dist de la analítica (contrato 1.2)", () => {
  const analytics = { ga4Id: "G-ABC123" };
  const banner = '<div data-cookie-consent data-ga4="G-ABC123" hidden></div><button data-cookie-preferences></button>';
  const on = (o = {}) => ({ plan: "negocio", analytics, banner, ...o });

  test("con analítica, el aviso en las tres páginas pasa", () => {
    const r = run(on());
    assert.equal(r.status, 0, r.out);
  });
  test("con analítica, falta el aviso en una página", () => {
    fails(on({ banner: "" }), /aviso de cookies o/);
    fails(on({ menuBanner: "" }), /aviso de cookies \(\/menu\/\)/);
    fails(on({ pageBanner: "" }), /aviso de cookies \(\/historia\/\)/);
  });
  test("con analítica, ninguna etiqueta que el navegador cargue sola apunta a Google o a Meta", () => {
    for (const tag of ['<script src="https://www.googletagmanager.com/gtag/js"></script>', '<link rel="preconnect" href="https://connect.facebook.net">', '<noscript><img src="https://www.facebook.com/tr?id=1"></noscript>']) {
      fails(on({ pageBanner: banner + tag }), /antes de aceptar.*\/historia\//);
    }
  });
  test("sin analítica no hay rastro", () => {
    for (const trace of [banner, "<script>localStorage.getItem('cookie-consent')</script>", "<script>'https://connect.facebook.net/en_US/fbevents.js'</script>"]) {
      fails({ plan: "negocio", menuBanner: trace }, /Sin analytics.*\/menu\//);
    }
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
    fails({ ...both, locH3s: ["Horarios"] }, /h3 de Ubicación.*\[Horarios\]/);
    fails({ ...both, locH3s: ["Hours", "Dirección"] }, /h3 de Ubicación.*\[Hours, Dirección\]/);
  });
  test("8. <li> distintos de las filas de schedule", () => fails({ ...both, locLis: 3 }, /tiene 3 <li> y hay 2 filas/));
  test("9. iframe con un defecto cada vez", () => {
    for (const [iframe, pattern] of [
      ['loading="lazy" referrerpolicy="strict-origin"', /title del iframe es "null"/],
      ['title="Otro" loading="lazy" referrerpolicy="strict-origin"', /title del iframe es "Otro"/],
      ['title="Mapa de la ubicación" referrerpolicy="strict-origin"', /loading="lazy"/],
      [`${OK_IFRAME} allow="geolocation"`, /no debe llevar allow con valor/],
      [`${OK_IFRAME} allowfullscreen`, /no debe llevar allowfullscreen/],
      ['title="Mapa de la ubicación" loading="lazy"', /debe llevar referrerpolicy=/],
      ['title="Mapa de la ubicación" loading="lazy" referrerpolicy="unsafe-url"', /debe llevar referrerpolicy=/],
    ]) fails({ ...both, locIframe: iframe }, pattern);
    passes({ ...both, locIframe: `${OK_IFRAME} allow=""` });
  });
  test("10. iframe sin mapEmbedUrl en los datos", () =>
    fails({ schedule: SCHEDULE, location: { address: "Calle 1" }, locExtra: `<iframe src="https://x.example" ${OK_IFRAME}></iframe>` }, /1 iframe.*0/));
  test("11. «Cómo llegar»: sin target, sin rel, href distinto; & como entidad pasa", () => {
    fails({ ...both, locA: 'rel="noopener noreferrer"' }, /target/);
    fails({ ...both, locA: 'target="_blank"' }, /rel/);
    fails({ ...both, locHref: "https://otro.example" }, /href/);
    passes({ ...both, locHref: defaultHref(PLACE.address).replace("&amp;", "&#38;") });
    passes({ schedule: SCHEDULE, location: { ...PLACE, directionsUrl: "https://maps.example.com/?a=1&b=2" } });
  });
  test("12. <script dentro de la sección", () => fails({ ...both, locExtra: "<script>1</script>" }, /script/));
});

describe("check-dist de la galería (spec 004)", () => {
  const passes = (o) => {
    const r = run(o);
    assert.equal(r.status, 0, r.out);
  };
  const g = { gallery: PHOTOS };
  const twelve = Array.from({ length: 12 }, (_, i) => ({ url: `https://placehold.co/800x800?text=${i}`, alt: `Foto ${i + 1}` }));
  const ORDER = /debe ir después del menú y antes de Ubicación y del contacto/;

  test("1. galería correcta, con y sin subtítulo, con y sin Ubicación, pasa", () => {
    passes(g);
    passes({ ...g, sections: { gallery: { title: "Fotos del local", subtitle: "Mirá" } } });
    passes({ ...g, schedule: SCHEDULE, location: PLACE });
    passes({ ...g, sections: { gallery: { title: "Fotos del local" } }, schedule: SCHEDULE });
  });
  test("2. sin datos y sin sección pasa; con 1 y con 12 fotos pasan", () => {
    passes({});
    passes({ gallery: [PHOTOS[0]] });
    passes({ gallery: twelve });
  });
  test("3. título y subtítulo sin fotos (o lista vacía): con sección falla, sin ella pasa (RF-2)", () => {
    const sections = { gallery: { title: "Fotos", subtitle: "Mirá" } };
    fails({ sections, forceGallery: true, galH2: "Fotos" }, /id="galeria"/);
    fails({ sections, gallery: [], forceGallery: true, galH2: "Fotos" }, /id="galeria"/);
    passes({ sections });
    passes({ sections, gallery: [] });
  });
  test("4. hay fotos y falta la sección; imágenes de menos, de más o en otro orden", () => {
    fails({ ...g, noGallerySection: true }, /falta la sección id="galeria"/);
    fails({ ...g, galShown: PHOTOS.slice(0, 2) }, /tiene 2 <img> y hay 3 fotos/);
    fails({ ...g, galShown: [...PHOTOS, PHOTOS[0]] }, /tiene 4 <img> y hay 3 fotos/);
    fails({ ...g, galShown: [PHOTOS[1], PHOTOS[0], PHOTOS[2]] }, /foto 1.*src.*600x900\?text=2/);
    fails({ ...g, galShown: [PHOTOS[0], PHOTOS[1], { ...PHOTOS[2], alt: "Otra" }] }, /foto 3.*"Otra".*"Barra"/);
  });
  test("5. h2 distinto del esperado o ausente", () => {
    fails({ ...g, galH2: "Otro título" }, /h2 de la galería.*"Otro título".*"Galería"/);
    fails({ ...g, sections: { gallery: { title: "Fotos del local" } }, galH2: "Galería" }, /h2 de la galería.*"Galería".*"Fotos del local"/);
    fails({ ...g, galH2: null }, /h2 de la galería.*\(ninguno\).*"Galería"/);
  });
  test("6. sección antes del menú, tras Ubicación o tras Contacto falla; Menú → Galería → Contacto pasa (RF-1)", () => {
    const both = { ...g, schedule: SCHEDULE, location: PLACE };
    fails({ ...both, galPos: "before" }, ORDER);
    fails({ ...both, galPos: "afterLoc" }, ORDER);
    fails({ ...g, galPos: "afterContact" }, ORDER);
    passes(g);
  });
  test("7. <img> sin alt, width o height, no cuadrada o sin carga diferida falla; decoding opcional", () => {
    fails({ ...g, galAlt: null }, /Una <img> de la galería no tiene alt/);
    fails({ ...g, galAttrs: 'height="800" loading="lazy"' }, /galería.*width/);
    fails({ ...g, galAttrs: 'width="800" loading="lazy"' }, /galería.*height/);
    fails({ ...g, galAttrs: 'width="800" height="600" loading="lazy"' }, /cuadrada.*width="800".*height="600"/);
    fails({ ...g, galAttrs: 'width="800" height="800"' }, /loading="lazy"/);
    fails({ ...g, galAttrs: 'width="800" height="800" loading="eager"' }, /loading="lazy"/);
    passes({ ...g, galAttrs: 'width="800" height="800" loading="lazy" decoding="async"' });
    passes({ ...g, galAttrs: 'width="800" height="800" loading="lazy"' });
  });
  test("8. <a, <script, astro-island, hover: o transition dentro de la sección", () => {
    fails({ ...g, galExtra: '<a href="https://x.example">x</a>' }, /no debe llevar enlaces <a>/);
    fails({ ...g, galExtra: "<script>1</script>" }, /astro-island/);
    fails({ ...g, galExtra: '<astro-island uid="x"></astro-island>' }, /astro-island/);
    fails({ ...g, galExtra: '<div class="hover:opacity-50"></div>' }, /no debe llevar hover:/);
    fails({ ...g, galExtra: '<div class="transition-all"></div>' }, /no debe llevar transition/);
  });
  test("9. enlaces de la cabecera: Galería solo con fotos, Ubicación solo con la sección, en el orden de la página (005 S1)", () => {
    const head = (...hrefs) => `<header>${PARTS("lg")}<nav>${hrefs.map((h) => `<a href="#${h}">x</a>`).join("")}</nav><a href="#contacto">x</a></header>`;
    const BASE = ["inicio", "nosotros", "menu"];
    const WRONG = /Los enlaces internos de la cabecera son/;
    const place = { schedule: SCHEDULE, location: PLACE };
    const ANCHORS = '<section id="inicio"></section><section id="nosotros"><h2>Nosotros</h2></section>';
    const ok = (o) => passes({ hero: ANCHORS, ...o });
    const bad = (o, re) => fails({ hero: ANCHORS, ...o }, re);
    ok({ header: head(...BASE) });
    ok({ ...g, header: head(...BASE, "galeria") });
    ok({ ...place, header: head(...BASE, "ubicacion") });
    ok({ ...g, ...place, header: head(...BASE, "galeria", "ubicacion") });
    bad({ ...g, header: head(...BASE) }, WRONG);
    bad({ header: head(...BASE, "galeria") }, WRONG);
    bad({ ...place, header: head(...BASE) }, WRONG);
    bad({ header: head(...BASE, "ubicacion") }, WRONG);
    bad({ ...g, ...place, header: head(...BASE, "ubicacion", "galeria") }, WRONG);
    ok({ ...g, header: head(...BASE, "galeria"), hero: ANCHORS + '<a href="#galeria">Ver fotos</a>' });
  });
  test("10. alt y src con entidades (&#34;, &#38;, &amp;) pasan; direcciones repetidas pasan", () => {
    const tricky = [
      { url: "https://placehold.co/800x800?a=1&b=2", alt: 'Chef\'s "special" & drinks' },
      { url: "https://placehold.co/800x800?a=1&b=2", alt: "Tom & Jerry" },
    ];
    passes({ gallery: tricky, galEnc: (t) => t.replace(/&/g, "&#38;").replace(/"/g, "&#34;") });
    passes({ gallery: tricky, galEnc: (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;") });
    passes({ gallery: tricky, galEnc: (t) => t.replace(/&/g, "&#x26;").replace(/"/g, "&#x22;") });
    fails({ gallery: tricky, galAlt: "Chef's special" }, /La foto 1 de la galería/);
  });
});

describe("check-dist del hero (spec 006: S2)", () => {
  const PHOTO = { url: "https://placehold.co/1600x900?text=Hero", alt: 'Mesa "larga" & fuego' };
  const imgTag = (attrs = 'width="1600" height="900"') => `<img src="https://placehold.co/1600x900?text=Hero" alt="Mesa &quot;larga&quot; &amp; fuego" ${attrs} fetchpriority="high">`;
  const hero = (inner) => `<section id="inicio">${inner}</section>`;
  test("con foto: una img con src, alt, width y height pasa", () => {
    const r = run({ heroData: { image: PHOTO }, hero: hero(imgTag()) });
    assert.equal(r.status, 0, r.out);
  });
  test("con foto: sin img en #inicio", () => fails({ heroData: { image: PHOTO }, hero: hero("<p>x</p>") }, /hero/));
  test("con foto: src distinto de los datos", () =>
    fails({ heroData: { image: PHOTO }, hero: hero(imgTag().replace("Hero", "Otra")) }, /src/));
  test("con foto: img sin width", () => fails({ heroData: { image: PHOTO }, hero: hero(imgTag('height="900"')) }, /width/));
  test("con foto: img sin height", () => fails({ heroData: { image: PHOTO }, hero: hero(imgTag('width="1600"')) }, /height/));
  test("sin foto: img en #inicio falla", () => fails({ hero: hero(imgTag()) }, /hero/));
  test("sin foto: #inicio sin img pasa", () => {
    const r = run({ hero: hero("<p>x</p>") });
    assert.equal(r.status, 0, r.out);
  });
  test("con foto: la img del hero no lleva loading=\"lazy\"", () => {
    fails({ heroData: { image: PHOTO }, hero: hero(imgTag().replace("<img", '<img loading="lazy"')) }, /hero.*lazy/);
  });
  test("animate-bounce en #inicio", () => fails({ hero: hero('<div class="animate-bounce"></div>') }, /animate-bounce/));
});

describe("check-dist de Nosotros (spec 006: S3)", () => {
  const PHOTO = { url: "https://placehold.co/800x600?text=Nosotros", alt: 'Cocina "abierta" & brasas' };
  const imgTag = (attrs = 'width="800" height="600"') => `<img src="https://placehold.co/800x600?text=Nosotros" alt="Cocina &quot;abierta&quot; &amp; brasas" ${attrs} loading="lazy">`;
  const about = (inner) => `<section id="nosotros"><h2>Nosotros</h2>${inner}</section>`;
  test("con foto: una img con src, alt, width y height pasa", () => {
    const r = run({ aboutData: { image: PHOTO }, hero: about(imgTag()) });
    assert.equal(r.status, 0, r.out);
  });
  test("con foto: sin img en #nosotros", () => fails({ aboutData: { image: PHOTO }, hero: about("<p>x</p>") }, /Nosotros/));
  test("con foto: src distinto de los datos", () =>
    fails({ aboutData: { image: PHOTO }, hero: about(imgTag().replace("Nosotros", "Otra")) }, /src/));
  test("con foto: img sin width", () => fails({ aboutData: { image: PHOTO }, hero: about(imgTag('height="600"')) }, /width/));
  test("con foto: img sin height", () => fails({ aboutData: { image: PHOTO }, hero: about(imgTag('width="800"')) }, /height/));
  test("sin foto: img en #nosotros falla", () => fails({ hero: about(imgTag()) }, /Nosotros/));
  test("sin #nosotros en el HTML falla", () => fails({ noAbout: true }, /No se encontró la sección id="nosotros"/));
  test("sin foto: #nosotros sin img pasa", () => {
    const r = run({ hero: about("<p>x</p>") });
    assert.equal(r.status, 0, r.out);
  });
});

describe("check-dist de Contacto (spec 006: S4)", () => {
  const both = { contactData: { phone: "+54 9 11 5555-0000", email: "hola@casa.example" } };
  test("con teléfono y email correctos pasa; con solo uno de los dos o ninguno, también", () => {
    for (const o of [both, { contactData: { phone: "(011) 5555-0000" } }, { contactData: { email: "hola@casa.example" } }, {}]) {
      const r = run(o);
      assert.equal(r.status, 0, r.out);
    }
  });
  test("sin <form, <input ni <textarea", () => {
    for (const tag of ["<form></form>", "<input>", "<textarea></textarea>"]) fails({ contactExtra: tag }, /Contacto.*formulario/);
  });
  test("un wa.me con target y rel: sin target, sin rel, ninguno o dos fallan", () => {
    fails({ contactA: 'rel="noopener noreferrer"' }, /Contacto.*target/);
    fails({ contactA: 'target="_blank"' }, /Contacto.*rel/);
    fails({ contactWa: "" }, /Contacto.*wa\.me/);
    fails({ contactExtra: `<a href="https://wa.me/${NUMBER}" ${OK_A}>x</a>` }, /Contacto.*wa\.me/);
  });
  test("el mensaje del wa.me es el general del idioma, no el de un plato", () => {
    fails({ contactMsg: "Hola, quiero consultar por: Milanesa" }, /Contacto.*mensaje general/);
  });
  test("teléfono: tel: con + y dígitos y texto visible; sin teléfono, sin tel:", () => {
    fails({ ...both, contactTel: "+54 9 11 5555-0000" }, /Contacto.*tel:/);
    fails({ ...both, contactTelText: "llamar" }, /Contacto.*teléfono visible/);
    fails({ contactData: { email: "hola@casa.example" }, contactExtra: '<a href="tel:+541100000000">x</a>' }, /Contacto.*tel:/);
  });
  test("email: mailto: con el email y texto visible; sin email, sin mailto:", () => {
    fails({ ...both, contactMail: "otro@casa.example" }, /Contacto.*mailto:/);
    fails({ ...both, contactMailText: "escribir" }, /Contacto.*email visible/);
    fails({ contactData: { phone: "+54 9 11 5555-0000" }, contactExtra: '<a href="mailto:x@y.example">x</a>' }, /Contacto.*mailto:/);
  });
  test("sin #contacto en el HTML falla", () => fails({ noContact: true }, /No se encontró la sección id="contacto"/));
  test("location.address no se repite en #contacto", () => {
    fails({ location: PLACE, contactExtra: `<p>${PLACE.address.replace("&", "&amp;")}</p>` }, /Contacto.*location\.address/);
  });
});

describe("check-dist del borde de los botones outline de Contacto (008: S2)", () => {
  test("tel: y mailto: llevan border-muted-foreground y no border-input", () => {
    const both = { contactData: { phone: "+54 9 11 5555-0000", email: "hola@casa.example" } };
    assert.equal(run(both).status, 0);
    fails({ ...both, contactOutline: "border border-input" }, /border-muted-foreground/);
    fails({ ...both, contactOutline: "border border-muted-foreground border-input" }, /border-input/);
  });
});

describe("check-dist del contraste de primary (008: S3)", () => {
  test("un primary claro con texto blanco falla; uno oscuro pasa; un formato ilegible falla", () => {
    fails({ css: PALETTE("8 74% 60%") }, /contraste de primary.*4,5:1/);
    assert.equal(run({ css: PALETTE("8 74% 40%") }).status, 0);
    fails({ css: PALETTE("#ff0000") }, /No se puede leer.*#ff0000/);
  });
});

describe("check-dist del viewport (008: S1)", () => {
  test("viewport-fit=cover en la principal, /menu/ y la página libre", () => {
    const neg = (o) => ({ plan: "negocio", ...o });
    assert.equal(run(neg({})).status, 0);
    fails({ viewport: '<meta name="viewport" content="width=device-width, initial-scale=1">' }, /viewport de la página principal.*viewport-fit=cover/);
    fails(neg({ menuViewport: "" }), /viewport de \/menu\/.*viewport-fit=cover/);
    fails(neg({ pageViewport: "" }), /viewport de \/historia\/.*viewport-fit=cover/);
  });
});

describe("check-dist del botón flotante (spec 006: S5)", () => {
  test("con clases de tokens, target y rel pasa", () => {
    const r = run();
    assert.equal(r.status, 0, r.out);
  });
  test("sin colores fijos (#25D366 ni ninguna clase [#hex])", () => {
    fails({ floatClass: `${OK_FLOAT} bg-[#25D366]` }, /flotante.*color fijo/);
    fails({ floatClass: `${OK_FLOAT} focus:ring-[#abc]` }, /flotante.*color fijo/);
  });
  test("lleva bg-primary y text-primary-foreground", () => {
    fails({ floatClass: OK_FLOAT.replace("bg-primary ", "") }, /flotante.*bg-primary/);
    fails({ floatClass: OK_FLOAT.replace("text-primary-foreground", "") }, /flotante.*text-primary-foreground/);
  });
  test("sin scale-110", () => {
    fails({ floatClass: `${OK_FLOAT} hover:scale-110` }, /flotante.*scale-110/);
  });
  test("conserva target y rel", () => {
    fails({ floatAttrs: 'rel="noopener noreferrer"' }, /flotante.*target/);
    fails({ floatAttrs: 'target="_blank"' }, /flotante.*rel/);
  });
});

describe("check-dist de Negocio+ (spec 007: S2, S5)", () => {
  const neg = (o = {}) => ({ plan: "negocio", ...o });
  const HEADER_OK = `<header>${PARTS("xl")}<a href="/#inicio">a</a><a href="/#nosotros">a</a><a href="/menu/" aria-current="page" class="text-foreground">a</a><a href="/historia/">a</a><a href="/#contacto">a</a></header>`;
  test("con negocio, destacados en #menu y /menu/ completo pasa (sin marcas: los 4 primeros)", () => {
    const r = run(neg({ cats: [{ name: "Entradas", dishes: 3 }, { name: "Postres", dishes: 3 }], menuHeader: HEADER_OK, hero: '<section id="inicio"></section>' }));
    assert.equal(r.status, 0, r.out);
  });
  test("con negocio y platos marcados, pasan solo los marcados", () => {
    const r = run(neg({ featured: [1, 4], cats: [{ name: "Entradas", dishes: 3 }, { name: "Postres", dishes: 3 }] }));
    assert.equal(r.status, 0, r.out);
  });
  test("negocio sin /menu/ falla", () => fails(neg({ noMenuFile: true }), /dist\/menu\/index\.html/));
  test("catalogo con /menu/ falla", () => fails({ strayMenuFile: true }, /El plan es "catalogo".*menu/));
  describe("destacados en la principal", () => {
    test("más de 4 tarjetas", () => fails(neg({ cats: [{ name: "Entradas", dishes: 5 }], featShown: ["Plato 1", "Plato 2", "Plato 3", "Plato 4", "Plato 5"] }), /destacados/));
    test("no son los esperados (con marcas)", () => fails(neg({ featured: [1], featShown: ["Plato 1"] }), /destacados/));
    test("no son los 4 primeros (sin marcas)", () => fails(neg({ cats: [{ name: "Entradas", dishes: 5 }], featShown: ["Plato 2", "Plato 3", "Plato 4", "Plato 5"] }), /destacados/));
    test("tarjeta sin wa.me", () => fails(neg({ featNoLinks: true }), /wa\.me/));
    test("sin enlace «Ver menú completo» a /menu/", () => fails(neg({ noViewFull: true }), /\/menu\//));
  });
  describe("página /menu/", () => {
    test("sin h1", () => fails(neg({ menuH1: "" }), /h1/));
    test("dos h1", () => fails(neg({ menuH1: "<h1>A</h1><h1>B</h1>" }), /h1/));
    test("niveles de la principal (h3 de categoría) en vez de h2", () => fails(neg({ menuHc: 3, menuHd: 4 }), /h1.*h2|h2/));
    test("platos sin h3", () => fails(neg({ menuHd: 4 }), /h3/));
    test("sin barra con 2 categorías", () => fails(neg({ menuPage: '<html lang="es"><body><main><section id="menu"><h1>x</h1></section></main></body></html>' }), /\/menu\/.*(nav|categor)/));
  });
  test("<title> de /menu/ y de /<slug>/ es «título · nombre» (no solo el nombre)", () => {
    fails(neg({ menuTitle: "Casa Demo" }), /<title>.*\/menu\//);
    fails(neg({ pageTitle: "Casa Demo" }), /<title>.*\/historia\//);
  });
  describe("página libre (spec 007: S3)", () => {
    const IMG = '<img src="https://placehold.co/800x600?text=1" alt="Salón &quot;viejo&quot; &amp; nuevo" width="800" height="600" loading="lazy">';
    test("con negocio, h1, un h2 por bloque y foto solo donde hay pasa; con 6 bloques también", () => {
      const r = run(neg());
      assert.equal(r.status, 0, r.out);
      const blocks = Array.from({ length: 6 }, (_, i) => ({ title: `Bloque ${i + 1}`, text: "t", ...(i % 2 === 0 && { image: { url: `https://placehold.co/800x600?text=${i}`, alt: `Foto ${i}` } }) }));
      assert.equal(run(neg({ pageData: { ...PAGE, blocks } })).status, 0);
    });
    test("negocio sin dist/<slug>/index.html falla", () => fails(neg({ noPageFile: true }), /dist\/historia\/index\.html/));
    test("catalogo con una página extra en dist falla", () => fails({ strayPage: true }, /página.*otra/));
    test("h1 único igual a page.title", () => {
      fails(neg({ pageH1: "" }), /\/historia\/.*h1/);
      fails(neg({ pageH1: "<h1>Otro</h1>" }), /\/historia\/.*h1.*Nuestra historia/);
      fails(neg({ pageH1: "<h1>Nuestra historia</h1><h1>Nuestra historia</h1>" }), /\/historia\/.*h1/);
    });
    test("un h2 por bloque, en orden y con su título", () => {
      fails(neg({ pageBlocks: `<h2>Los comienzos</h2>${IMG}` }), /\/historia\/.*h2/);
      fails(neg({ pageBlocks: `<h2>El equipo</h2><h2>Los comienzos</h2>${IMG}` }), /\/historia\/.*h2/);
    });
    test("la foto del bloque: src y alt de los datos, width, height y lazy; sin foto, sin img", () => {
      fails(neg({ pageImg: () => '<img src="/otra.jpg" alt="x" width="800" height="600" loading="lazy">' }), /\/historia\/.*src/);
      fails(neg({ pageImg: (i) => `<img src="${i.url}" alt="x" width="800" height="600" loading="lazy">` }), /\/historia\/.*alt/);
      fails(neg({ pageImg: (i) => `<img src="${i.url}" alt="Salón &quot;viejo&quot; &amp; nuevo" height="600" loading="lazy">` }), /\/historia\/.*width/);
      fails(neg({ pageImg: (i) => `<img src="${i.url}" alt="Salón &quot;viejo&quot; &amp; nuevo" width="800" height="600">` }), /\/historia\/.*lazy/);
      fails(neg({ pageExtra: '<img src="/x.jpg" alt="x" width="1" height="1" loading="lazy">' }), /\/historia\/.*img/);
    });
    test("sin form, script, hover: ni transition", () => {
      for (const extra of ["<form></form>", "<script>1</script>", '<p class="hover:underline">x</p>', '<p class="transition">x</p>']) fails(neg({ pageExtra: extra }), /\/historia\/.*(form|script|hover|transition)/);
    });
    test("lang del idioma de la web y sin textos fijos de otro idioma", () => {
      fails(neg({ pageLang: "en" }), /\(\/historia\/\).*lang="en"/);
      fails(neg({ pageExtra: "<p>Contact us</p>" }), /texto fijo/);
    });
    test("enlaces internos de la página libre resuelven", () => {
      fails(neg({ pageHeader: '<header><a href="/#nada">a</a></header>' }), /\/#nada/);
      fails(neg({ pageHeader: '<header><a href="#inicio">a</a></header>' }), /#inicio/);
    });
  });
  describe("enlaces internos entre páginas", () => {
    test("/#ancla inexistente desde /menu/", () => fails(neg({ menuHeader: '<header><a href="/#nada">a</a></header>' }), /\/#nada/));
    test("ruta interna sin página", () => fails(neg({ menuHeader: '<header><a href="/otra/">a</a></header>' }), /\/otra\//));
    test("cabecera de /menu/ con enlaces de sección sin prefijo /", () => {
      fails(neg({ menuHeader: '<header><a href="#inicio">a</a><a href="#nosotros">a</a><a href="#menu">a</a><a href="#contacto">a</a></header>' }), /cabecera de \/menu\//);
    });
  });

  describe("cabecera de Negocio+ (S4)", () => {
    // Enlaces de la barra y del desplegable (se repiten, como en la web); `current` lleva aria-current y text-foreground.
    const hdr = (prefix, current, hrefs = [`${prefix}#inicio`, `${prefix}#nosotros`, "/menu/", "/historia/", `${prefix}#contacto`]) => {
      const one = hrefs.map((h) => `<a href="${h}"${h === current ? ' aria-current="page" class="text-foreground"' : ' class="text-muted-foreground hover:text-foreground"'}>x</a>`).join("");
      return `<header>${PARTS("xl")}${one}${one}</header>`;
    };
    const all = { hero: '<section id="inicio"></section>', header: hdr(""), menuHeader: hdr("/", "/menu/"), pageHeader: hdr("/", "/historia/") };
    test("las tres cabeceras correctas pasan", () => {
      const r = run(neg(all));
      assert.equal(r.status, 0, r.out);
    });
    test("punto de corte: xl: con negocio y lg: con catalogo, en la barra y en el botón del desplegable", () => {
      const bp = (header, w) => header.replace(/\b(xl|lg):/g, `${w}:`);
      const xl = all;
      assert.equal(run(neg(xl)).status, 0);
      fails(neg({ ...xl, header: bp(all.header, "lg") }), /barra horizontal.*xl:flex/);
      fails(neg({ ...xl, menuHeader: bp(all.menuHeader, "lg") }), /botón del desplegable.*\/menu\/.*xl:hidden/);
      fails(neg({ ...xl, pageHeader: bp(all.pageHeader, "lg") }), /barra horizontal.*\/historia\/.*xl:flex/);
      const cat = (w) => `<header>${PARTS(w)}<a href="#inicio">x</a><a href="#nosotros">x</a><a href="#menu">x</a><a href="#contacto">x</a></header>`;
      const hero = '<section id="inicio"></section>';
      assert.equal(run({ hero, header: cat("lg") }).status, 0);
      fails({ hero, header: cat("xl") }, /La barra horizontal de la cabecera debe usar lg:flex/);
    });
    test("el panel del desplegable usa el punto de corte del plan (xl: con negocio, lg: con catalogo)", () => {
      const panel = (w) => PARTS("xl").replace(/(id="mobile-menu"[^>]*?)xl:hidden/, `$1${w}:hidden`);
      const hdrP = (w) => hdr("/", "/menu/").replace(PARTS("xl"), panel(w));
      fails(neg({ ...all, menuHeader: hdrP("lg") }), /panel del desplegable.*\/menu\/.*xl:hidden/);
      const hero = '<section id="inicio"></section>';
      const cat = (w) => `<header>${PARTS("lg").replace(/(id="mobile-menu"[^>]*?)lg:hidden/, `$1${w}:hidden`)}<a href="#inicio">x</a><a href="#nosotros">x</a><a href="#menu">x</a><a href="#contacto">x</a></header>`;
      fails({ hero, header: cat("xl") }, /panel del desplegable.*lg:hidden/);
    });
    test("sin la barra, el botón o el panel en la cabecera falla (no se salta)", () => {
      const without = (re) => hdr("", "").replace(PARTS("xl"), PARTS("xl").replace(re, ""));
      fails(neg({ ...all, header: without(/<nav[^>]*><\/nav>/) }), /barra horizontal.*no existe/);
      fails(neg({ ...all, header: without(/<button[^>]*><\/button>/) }), /botón del desplegable.*no existe/);
      fails(neg({ ...all, header: without(/<div[^>]*><\/div>/) }), /panel del desplegable.*no existe/);
    });
    test("/menu/ y la página libre llevan botón flotante y precarga de fuente", () => {
      fails(neg({ menuFloatClass: OK_FLOAT.replace("bg-primary ", "") }), /flotante no lleva bg-primary.*\/menu\//);
      fails(neg({ pageFloatClass: OK_FLOAT.replace("bg-primary ", "") }), /flotante no lleva bg-primary.*\/historia\//);
      fails(neg({ menuHead: "" }), /precarga de fuente y hay 0 \(\/menu\/\)/);
      fails(neg({ pageHead: "" }), /precarga de fuente y hay 0 \(\/historia\/\)/);
    });
    test("la principal con la lista de Catálogo (sin /menu/ ni la página) falla", () => {
      fails(neg({ ...all, header: '<header><a href="#inicio">a</a><a href="#nosotros">a</a><a href="#menu">a</a><a href="#contacto">a</a></header>' }), /de la cabecera son/);
    });
    test("/menu/ con la lista de Catálogo falla", () => {
      fails(neg({ ...all, menuHeader: '<header><a href="/#inicio">a</a><a href="/#nosotros">a</a><a href="/#menu">a</a><a href="/#contacto">a</a></header>' }), /cabecera de \/menu\/ son/);
    });
    test("la página libre sin su enlace en la cabecera falla", () => {
      fails(neg({ ...all, pageHeader: hdr("/", "", ["/#inicio", "/#nosotros", "/menu/", "/#contacto"]) }), /cabecera de \/historia\/ son/);
    });
    test("el enlace de la página actual sin aria-current falla", () => {
      fails(neg({ ...all, menuHeader: hdr("/", "") }), /\("\/menu\/"\) debe llevar aria-current/);
      fails(neg({ ...all, pageHeader: hdr("/", "") }), /"\/historia\/".*aria-current/);
    });
    test("aria-current en otro enlace falla", () => {
      fails(neg({ ...all, menuHeader: hdr("/", "/menu/").replace('<a href="/#inicio"', '<a aria-current="page" href="/#inicio"') }), /"\/#inicio" lleva aria-current/);
      fails(neg({ ...all, header: hdr("", "/menu/") }), /"\/menu\/" lleva aria-current/);
    });
  });
});
