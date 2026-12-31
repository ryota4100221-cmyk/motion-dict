// まとめページの骨組み（場所ごと・感じごと）。カードに説明の1文目を添えて、名前を知らなくても読んで選べるようにする。
import type { Row } from "@/lib/siteData";
import { bare, cardSet, entryHref, firstLine, posterOf, videoOf } from "@/lib/site";
import Crumbs from "./Crumbs";
import Top from "./Top";
import Wall from "./Wall";

export type Group = { id: string; name: string; href: string; rows: Row[] };
export default function Hub({ h1, crumb, lead, tips, groups, count }: { h1: string; crumb: string; lead: string; tips: [string, string][]; groups: Group[]; count: number }) {
  let n = 0;
  return (
    <>
      <Top />
      <main className="hub">
        <Crumbs here={crumb} />
        <h1>{h1}<span>{count}種類</span></h1>
        <p className="hub-l">{lead}</p>
        {tips.length ? (
          <section className="hub-t">
            <h2>AIに頼むときに書くこと</h2>
            <dl data-one={tips.length === 1 || undefined}>{tips.map(([a, b]) => <div key={a}>{a ? <dt>{a}</dt> : null}<dd>{b}</dd></div>)}</dl>
          </section>
        ) : null}
        <Wall>
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`g-${g.id}`}>
              <div className="gh"><h2 id={`g-${g.id}`}>{g.name}</h2><span>{g.rows.length}</span><a className="more" href={g.href}>「{g.name}」をすべて見る</a></div>
              <div className="grid">
                {g.rows.map((r) => (
                  <a key={r.slug} className="t t-l" href={entryHref(r.slug)} data-s={r.slug} data-v={videoOf(r.slug)} data-at={r.at} style={{ ...(r.dim ? { "--lift": r.dim } : {}), ...(r.zoom > 1 ? { "--z": r.zoom } : {}) } as React.CSSProperties}>
                    <span className="t-v">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={posterOf(r.slug)} srcSet={r.big ? undefined : cardSet(r.slug)} sizes="(max-width:899px) 94vw, 440px" alt="" width={1440} height={810} loading={n++ < 3 ? "eager" : "lazy"} decoding="async" />
                    </span>
                    <span className="t-n">{bare(r.ja)}</span>
                    <span className="t-f">{r.word}</span>
                    <span className="t-d">{firstLine(r.lede)}</span>
                  </a>
                ))}
              </div>
            </section>
          ))}
        </Wall>
      </main>
    </>
  );
}
