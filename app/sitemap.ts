import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { rows } from "@/lib/siteData";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/` }, ...rows().map((e) => ({ url: `${SITE_URL}/entries/${e.slug}/` }))];
}
