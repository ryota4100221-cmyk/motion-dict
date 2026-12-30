import type { Metadata } from "next";
import { HeroConsole, HeroTitle } from "@/components/site/HeroLive";
import MotionDictionaryV2 from "@/components/site/MotionDictionaryV2";
import SiteFooterCTA from "@/components/site/SiteFooterCTA";
import { BASE, entryHref, SITE_NAME, SITE_URL } from "@/lib/site";
import { builtOn, rows } from "@/lib/siteData";

const title = "動きの伝え方辞典｜UIモーションをAIに正確に伝える対訳辞典";
const description =
  "「ふわっと」「ぬるっと」を、AIに正確に伝わる指示に。UIモーションを日本語⇄プロンプトで対訳。触れるライブデモとパラメータ連動プロンプトで、実装したい動きを迷わず指定できる。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: { title, description, url: `${SITE_URL}/`, siteName: SITE_NAME, locale: "ja_JP", type: "website", images: [`${SITE_URL}/og-site.png`] },
};

const TICKER = ["Lift hover", "Focus dimming", "Border draw", "Image trail", "Glitch effect", "Text swap hover", "Hover preview", "Hover wave", "Image swap on hover", "Mouse parallax", "Scroll fade-in", "Perspective reveal", "Parallax scrolling", "Velocity skew", "Text scramble", "Underline reveal", "Spotlight hover", "Magnetic hover", "Custom cursor", "Tilt", "Accordion", "Carousel", "Counter", "Crossfade"];

export default function Home() {
  const list = rows();
  const cats = new Set(list.map((e) => e.category)).size;
  const { iso, dot } = builtOn();
  const ld = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: SITE_NAME,
    description,
    url: `${SITE_URL}/`,
    inLanguage: "ja",
    dateModified: iso,
    publisher: { "@type": "Organization", name: "monaka design.", url: "https://monakadesign.com" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <header className="s-top">
        <a href={`${BASE}/`}>Motion dictionary</a>
        <a href="https://monakadesign.com" target="_blank" rel="noopener">monaka design.</a>
      </header>
      <main>
        <section className="s-hero">
          <p className="s-kick">Motion → Words → Prompt</p>
          <HeroTitle />
          <div className="s-row">
            <div className="s-left">
              <p className="s-lead">
                「あの動き」に名前と数値を。<br />
                デモを触ってパラメータを決めれば、<br className="sp" />そのままAIに渡せる<br className="pc" />プロンプトが手に入る、<br className="sp" />デザイナーのための対訳辞典。
              </p>
              <p className="s-made">
                <span>↳ この画面も辞典の項目でできている:</span>
                <a href={entryHref("split-text-reveal")}>分割テキストリビール</a>
                <a href={entryHref("counter")}>/ カウントアップ</a>
                <a href={entryHref("marquee")}>/ 無限マーキー</a>
              </p>
              <div className="s-count">
                <div className="s-num">{list.length}</div>
                <div className="s-unit"><span>Motions</span><span>{cats} categories</span></div>
              </div>
            </div>
            <div className="s-console"><HeroConsole /></div>
          </div>
        </section>
        <div className="s-tick" aria-hidden="true">
          <ul>{[...TICKER, ...TICKER].map((t, i) => <li key={i}>{`·  ${t}    `}</li>)}</ul>
        </div>
        <MotionDictionaryV2 initialEntries={list} />
      </main>
      <SiteFooterCTA count={list.length} updated={dot} />
    </>
  );
}
