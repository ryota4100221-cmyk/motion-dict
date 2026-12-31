import type { MetadataRoute } from "next";
import { FEELS } from "@/lib/feel";
import { SITE_URL } from "@/lib/site";
import { dateOf, latest, rows } from "@/lib/siteData";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const all = rows();
  const page = (path: string, lastModified?: string, images?: string[]) => ({ url: `${SITE_URL}${path}`, ...(lastModified ? { lastModified } : {}), ...(images ? { images } : {}) });
  const hub = (path: string, list: typeof all) => (list.length ? [page(path, latest(list))] : []);
  return [
    page("/", latest(all)),
    page("/guide/", dateOf("_guide").mod),
    ...[...new Set(all.map((r) => r.cat))].flatMap((c) => hub(`/place/${c}/`, all.filter((r) => r.cat === c))),
    ...FEELS.flatMap((f) => hub(`/feel/${f.id}/`, all.filter((r) => r.feel[0] === f.id))),
    ...all.map((e) => page(`/entries/${e.slug}/`, dateOf(e.slug).mod, [`${SITE_URL}/v2/posters/${e.slug}.jpg`])),
  ];
}
