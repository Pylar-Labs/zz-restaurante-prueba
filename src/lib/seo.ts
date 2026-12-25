// Etiquetas para compartir, JSON-LD, sitemap y robots. Sin dominio (`base`) se omite todo lo que exige URL absoluta.
// Lo importan también tests de Node (type stripping): solo `import type`.
import type { ResolvedSite } from "../content/site.schema.ts";

const OG_LOCALE = { es: "es_AR", en: "en_US", pt: "pt_BR" };

const isHttp = (url: string) => /^https?:\/\//i.test(url) && URL.canParse(url);
const absolute = (url: string, base?: URL) => (isHttp(url) ? url : base && new URL(url, base).href);

// Las páginas que se generan, con la barra final de los enlaces reales.
function pagePaths(site: ResolvedSite): string[] {
  return site.plan === "negocio" && site.page ? ["/", "/menu/", `/${site.page.slug}/`] : ["/"];
}

export function headTags(site: ResolvedSite, { base, path, title }: { base?: URL; path: string; title: string }) {
  const canonical = base && new URL(path, base).href;
  const photo = site.hero.image;
  const image = photo && absolute(photo.url, base);
  const meta: [attr: "property" | "name", key: string, content: string | undefined][] = [
    ["property", "og:title", title],
    ["property", "og:description", site.description],
    ["property", "og:type", "website"],
    ["property", "og:locale", OG_LOCALE[site.language]],
    ["property", "og:site_name", site.name],
    ["property", "og:url", canonical],
    ["property", "og:image", image],
    ["property", "og:image:alt", image ? photo?.alt : undefined],
    ["name", "twitter:card", image ? "summary_large_image" : "summary"],
  ];
  return { canonical, meta: meta.filter(([, , content]) => content !== undefined) };
}

// JSON.stringify ya omite los campos `undefined`; `<` escapado para que ningún texto cierre el <script>.
export function jsonLd(site: ResolvedSite, base?: URL): string {
  const sameAs = [site.social.instagram, site.social.facebook].filter((url): url is string => !!url && isHttp(url));
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: site.name,
    description: site.description,
    url: base?.href,
    image: site.hero.image && absolute(site.hero.image.url, base),
    telephone: site.contact.phone,
    email: site.contact.email,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    address: site.location?.address,
    menu: base && pagePaths(site).includes("/menu/") ? new URL("/menu/", base).href : undefined,
  }).replace(/</g, "\\u003c");
}

const xml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function sitemapXml(site: ResolvedSite, base?: URL): string {
  const urls = base ? pagePaths(site).map((path) => `  <url><loc>${xml(new URL(path, base).href)}</loc></url>\n`).join("") : "";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`;
}

export function robotsTxt(base?: URL): string {
  const sitemap = base ? `Sitemap: ${new URL("/sitemap.xml", base).href}\n` : "";
  return `User-agent: *\nAllow: /\n${sitemap}`;
}
