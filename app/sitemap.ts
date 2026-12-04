import type { MetadataRoute } from "next";
import { knownHandlesForSitemap } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const pages = [
    "",
    "/range",
    "/field-care",
    "/about",
    "/refill-programme",
    "/inner-circle",
    "/contact",
    "/questions",
    "/shipping",
    "/privacy",
    "/terms",
    "/cookies",
    "/accessibility",
  ];
  return [...pages, ...knownHandlesForSitemap().map((h) => `/products/${h}`)].map((path) => ({ url: `${base}${path}` }));
}
