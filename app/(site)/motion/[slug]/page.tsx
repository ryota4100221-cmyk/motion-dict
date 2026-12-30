import type { Metadata } from "next";
import { entryHref, SITE_URL } from "@/lib/site";
import { rows } from "@/lib/siteData";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => rows().map((e) => ({ slug: e.slug }));

// 旧URL /motion/<slug>/ → /entries/<slug>/
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: "動きの伝え方辞典", alternates: { canonical: `${SITE_URL}/entries/${slug}/` } };
}
export default async function Moved({ params }: Props) {
  const { slug } = await params;
  return (
    <main className="s-404">
      <meta httpEquiv="refresh" content={`0; url=${entryHref(slug)}`} />
      <p><a href={entryHref(slug)}>この項目の新しい場所へ移動します</a></p>
    </main>
  );
}
