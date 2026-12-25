import type { APIRoute } from "astro";
import { siteConfig } from "@/content/site.config";
import { sitemapXml } from "@/lib/seo";

export const GET: APIRoute = ({ site }) =>
  new Response(sitemapXml(siteConfig, site), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
