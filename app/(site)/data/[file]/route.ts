// 一覧の上に見開きで開くときに読む、項目1件ぶんのデータ（/data/<slug>.json）
import { full, rows } from "@/lib/siteData";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => rows().map((r) => ({ file: `${r.slug}.json` }));
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return Response.json(full((await params).file.replace(/\.json$/, "")));
}
