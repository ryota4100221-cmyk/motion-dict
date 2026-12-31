# DAILY ENTRY GUIDE — 毎朝の辞典項目追加の契約書

毎朝のアニメデモルーティン（クラウドエージェント）が、その日Awwwards系サイトから再現した
アニメーションのうち1つを「動きの伝え方辞典」の正式項目として追加するための手順書。
**このガイドが契約。ここから外れた追加はしない。**

## 0. 前提

- このサイトは営業・SEO資産。項目は「デモの寄せ集め」ではなく「対訳辞典の見出し語」。
- 差別化はTweak-Driven：スライダーを動かすとプロンプトの数値がリアルタイムに変わること。
- mainへの直接push＝即本番公開。**検証（§5）を全部通るまでpushしない。**

## 1. 動きの選定ルール

1. `content/index.ts` の全slugを必ず読み、**既存項目と重複しない動き**を選ぶ。
   「同じ動きの派生」（例: magnetic-hoverの強い版）は重複とみなす。
2. 選定基準（すべて満たすこと）:
   - 汎用性がある（他の案件・サイトでも使い回せる動き）
   - 名前が付けられる（英語圏で通じる呼び名が実在する）
   - 2〜4個の数値パラメータに落とせる（duration / strength / offset など）
   - DOM・CSS・JS・canvas 2D でデモを再現できる（GSAP製・スクロール連動の動きも対象。シェーダー必須のWebGLだけ当面スキップ）
   - 🔴 **そのサイトの主役の動きであること**（2026-12-18〜・末尾「2026-12-18 追加」）
3. その日のサイトに辞典向きの新規の動きが1つもない場合は**追加をスキップしてよい**。
   スキップ時はSlack報告にその旨と理由を書く。無理に水増ししない。

## 2. 触るファイル（5点セット＋2つのindex）

新項目 `example-motion` を追加する場合:

| ファイル | 内容 |
|---|---|
| `content/example-motion.ts` | `MotionEntry` データ（§3） |
| `content/index.ts` | import追加＋`all`配列の**カテゴリ順の位置**（hover→scroll→text→transition→media→ui→loading）に挿入 |
| `demos/ExampleMotion.tsx` | デモ実装（§4） |
| `demos/ExampleMotion.module.css` | デモのスタイル |
| `demos/index.tsx` | `demoRegistry`に `"example-motion": d(() => import("./ExampleMotion"))` を追加（**必ずdynamic登録**。静的importで束ねるとページJSが項目数に比例して太る） |

ページ側（`app/motion/[slug]`・一覧）は登録制で自動反映される。**appディレクトリは触らない。**

## 3. MotionEntry の書き方

型は `lib/types.ts`。検証ルール（`scripts/validate-content.ts`が機械チェック）:

- `promptTemplate` 内の `{{key}}` と `params` の key は**完全一致**（未使用パラメータも、未定義トークンも不可）
- `promptTemplate` に **reduced-motion への言及必須**
- `options` 付きパラメータは `min=0 / max=options.length-1 / step=1`、値はindex
- `default` は min/max の範囲内
- `related` は実在するslugのみ・自分自身は不可
- `vocab` は3項目以上
- `ngExample` / `okExample` は say / why すべて必須
- 🔴 `titleAct`（見出しの演技）と `aliases`（検索の別名 3〜5語）が必須（2026-10-26〜・書き方は末尾の「2026-10-26 追加」）

文体・粒度は既存項目（`content/underline-reveal.ts` が良い見本）に必ず目を通して合わせる:
- `lede`: 1〜2文。「どんな動きか＋何が効くか」。である調。
- `desc`（パラメータ）: 実務の目安を数値で（例:「0.3〜0.5sが自然」）。
- `promptTemplate`: 実装方式（transform使用・リフロー禁止等）まで指定した、そのままAIに渡せる文。
- `ngExample.why`: 曖昧に頼むと何が返ってくるかを具体的に。
- `vocab`: その動きを説明するのに必要な専門用語の対訳。

## 4. デモ実装の規約

- `"use client"`。propsは `{ params: ParamValues }` のみ。
- `components/motion/DemoStage` で必ずラップし、`hint` にPC/スマホの操作方法を書く。
- requestAnimationFrame を使う場合は自前で回さず `lib/raf.ts` に相乗りする。
- CSS Modules（**Tailwind不使用**）。カラーは既存の CSS 変数（`--sumi` / `--ai` / `--line` 等）を使う。
- `prefers-reduced-motion` に必ず対応（既存デモの `useReducedMotion` パターンを踏襲）。
- タッチデバイス対応（hover系は `onTouchStart` でトグル等）。
- 実装前に既存デモを最低1つ全文読み、流儀（構成・命名・コメント量）を合わせる。

## 5. push前の検証（全部必須）

```bash
npm ci
npm run validate   # コンテンツ整合性
npm run lint       # ESLint
npm run build      # 型エラー・ビルド失敗はここで捕まえる
```

**1つでも落ちたらpush禁止。** 直せない場合は追加をスキップし、Slack報告に理由を書く。
（CIはlint+validate＋**静的export build**を回し、成功すると **GitHub Pages** に公開＝`/demo/<slug>` と `/videos/*.mp4`。2026-07-22にNetlify→GitHub Pagesへ移行済み。ローカルでbuildを通さずにpushするとPagesデプロイが失敗する。）

## 6. コミット規約

- ブランチ: `main` に直接push（Ryota承認済みのフル自動運用）
- メッセージ: `entry: <slug> — <nameJa>（YYYY-MM-DD）`
- 本文に出典（観察元サイト名とURL、またはWebSearchベースの場合はその旨）を書く

## 7. 報告

Slack通知には以下を含める:
- 追加した項目名（nameJa / slug）とライブデモURL `https://motion-dict.monakadesign.com/demo/<slug>/`
- 出典サイト
- スキップした場合はその理由

> 辞典本体（motion-dict.monakadesign.com）への掲載は skill の仕事ではなく、`daily.sh` が push後に `scripts/sync-to-framer.mts` で自動実行する（録画→動画push→公開URLの確認）。辞典の項目URL `https://motion-dict.monakadesign.com/entries/<slug>/` は同期完了時に daily.sh が別途Slack通知する。

## 2026-10-24 追加：録画v2と、デモで踏んだ本番の不具合2型

### 録画の台本 `rec/<slug>.json`（6点目のファイル）
一覧のカードと詳細ページは、`/stage/<slug>/`（ステージ全面の裸デモ）を **台本どおりに操作して撮った** ループ動画を使う（`scripts/record-v2.cjs`）。
台本が無いとヒント文から推定した汎用操作になり、見せ場が写らないことが多い。**項目を足す日は台本も書く。**
書式・良い台本の基準は既存の `rec/*.json` を見本にする（`rec/magnetic-hover.json`・`rec/accordion.json`）。要点：
- 3〜7秒で名前どおりの動きがはっきり見える／最初の動きまで0.3秒以内／**始まりと終わりが同じ状態**（開いたら閉じる・スクロールしたら戻す）
- 中身が小さいデモは `"zoom": 1.2〜1.8`。座標は画面比 0〜1。画面の外（<0, >1）は指定しても端で止まる
- 撮ったら `python3 scripts/rec-qa.py public/v2/videos/<slug>.mp4 /tmp/qa.png` で数値とコマ画像を確かめる

### 🔴 デモの書き方の禁止2つ（`npm run validate` が検出して落とす）
1. **素材を `"/demo/..."` で参照しない** → GH Pages（basePath `/motion-dict`）で404。`"/motion-dict/demo/photo-01.jpg"` と書く。
   2026-10-24 に20ファイル以上で画像が出ていなかった。
2. **`@property` で登録するカスタムプロパティはデモ固有の接頭辞を付ける**（例 `--ai-orb-angle`）。
   `@property` は文書全体に効くので、`--angle` のような汎用名は他のデモの同名変数を壊す（barber-pole の縞・moire-drift の傾きが消えていた）。

## 2026-10-26 追加：今のデザインの決まりと、新項目に必ず書く2つの欄

**2026-12-31 の全面刷新で、A・B は作り直した（「紙と活字」の白黒写真・等幅の英字・辞典の英語 Index / Folio / Plate は廃止）。**
見本は、明るい灰の舞台・白い面・黒い字・ライム1点・色のはっきりした写真で、サイト本体と同じ顔にする（2026-12-31 夕方に黒い舞台から変更）。
目で見る道具＝`node scripts/demo-shot.cjs <出力.png> <slug…>`（開発サーバー 8842）。右端に一覧と同じ大きさで出る。**一覧の大きさで何の動きか分かること**が合格の線。

### A. 見た目
- **まず `docs/STAGE_LIGHT.md` を読む（これが見た目の決まりの本体）。** 舞台は `#efefef`・白い面・黒い字・ライムは1か所・太さは 600／500／400・書体は Inter＋Noto Sans JP（`var(--font-sans)`）。
- 黒い舞台を使ってよいのは、暗さが動きの意味そのものの見本だけ（夜空・ネオン・画面の消灯など）。
- 主役の大きさは舞台の 60〜80%。小さければ部品を大きくするか `rec/<slug>.json` の `zoom` を上げる。舞台から切れない・重ならない。
- 本物のコードを見せる見本だけ `var(--font-code)`。
- 写真は `public/demo/photo-01.jpg`〜`photo-18.jpg` だけ（題材は `public/demo/PHOTO_CREDITS.md`）。参照は `"/motion-dict/demo/photo-07.jpg"`。写真が主役なら `data-md-bleed=""` で舞台いっぱいに敷く。同じ章の直前の項目と同じ写真を使わない。

### B. 見本の中の言葉
- **日本語で、本物のサイトやアプリにありそうな言葉**：`メニュー` `閉じる` `カートに入れる` `保存しました` `新着` `3月の予定` `メールアドレス`。その動きを実際に使う場面を1つ決めて、その場面の言葉で揃える。
- 文字そのものが主役の見本（1文字ずつ出る・流れる等）は、短く形のいい日本語（`ことばが、うごく。` `おはよう` `あたらしい朝`）。擬音はそのまま使ってよい。
- 使わない：`Index` `Glossary` `Folio` `Plate` `Colophon` `Section 01` `Lorem` `Hover me` 等の英語の仮文、架空・実在のブランド名、`NO.01` などの飾りの番号。
- 残してよい英語：`GSAP` `CSS` `ease-out` のような技術の名前、`OK`、数値の単位。
- 写真に添える言葉は、写っている物と合わせる。

### C. ポスター
- ポスター（一覧のカード・og:image）は **録画v2 がカーソルを出さない2本目を撮り、そこから「止まって読めるコマ」を選ぶ**（`scripts/record-v2.cjs`→`poster-pick.py`。何もしなくてよい）。
  台本 `rec/<slug>.json` は、その2本目でも見せ場が写るよう**始まりと終わりを同じ状態に**する（§2026-10-24）。
- 一覧の下地（96×54 の縮小画像）と暗いポスターの明るさ補正は、ポスターから **`scripts/poster-derive.py` が作る**（`sync-to-framer.mts` が録画の後に自動で流す）。
  ポスターを手で撮り直したときは `python3 scripts/poster-derive.py <slug> && npx tsx scripts/export-entries-json.mts` を流す（流し忘れは export が警告する）。

- SNSでシェアしたときの画像（`public/v2/og/<slug>.jpg`）は `sync-to-framer.mts` が `scripts/og.cjs` で自動で作る（手作業なし）。ポスターや項目名を後から直した日は `node scripts/og.cjs <slug>` を流す。

- 検索向けのもの（題名・説明・構造化データ・サイトマップ・更新日・場所ごと/感じごとのまとめページ）は、すべて content から自動で作られる（手作業なし）。`lede` の**1文目だけ**がまとめページのカードに出るので、1文目で「どういう動きか」を言い切る。
- 一覧のカード用の小さい絵（`public/v2/thumbs/<slug>.webp`）は `poster-derive.py` がポスターと一緒に作る。

### D. 新しい欄 `titleAct`（見出しの演技）
詳細ページの見出し（h1）と一覧のカード名は、**その項目の動きを文字で演じる**。演技は Framer のコード（`components/site/EntryTitle.tsx` の対応表 `SPEC`）にある**既存の型**から選ぶ。
新しい型は作らない（コードを触らない）。**見出しの文字で演じられる、いちばん近い型**を選び、値の対応を書く。

```ts
titleAct: { act: "scroll-fade-in", map: { distance: "distance", duration: "duration", stagger: "stagger*1000" } },
```
- `act`：型の名前＝**既存項目の slug**（`grep -n '^    "' components/site/EntryTitle.tsx` で一覧。`["C", …]` と書かれた項目は型として選んでも章扉の演技になる）
  か `"C:<章>"`（hover / scroll / text / transition / media / ui / loading。文字に移せる近い型がどうしても無い時だけ。章扉と同じ演技）。
- `map`：**型の値の鍵 → この項目の値の鍵**。型の項目（`content/<act>.ts`）の params の key を左に、自分の params の key を右に書く。
  - 単位が違うときは倍率を付ける：型が ms・自分が s なら `"stagger*1000"`
  - 自分に無い値は数値で固定してよい（`radius: 140`）。書かなかった鍵は、同じ名前の自分の値 → 無ければ型の項目の初期値が使われる
  - 見出しの右上には、型の表示する値（`SPEC` の4つ目）を自分の鍵に戻して出す（固定値の鍵は出ない）
- 選び方：まず**自分の動きの仕組み**（下から順に現れる／横に拭う／回る／弾む／押し込む…）を1語で言い、同じ仕組みの既存項目を探す。
  例：speed-dial（FAB から項目が順に立ち上がる）→ `scroll-fade-in`（語が下から順に浮かぶ・distance / duration / stagger）。
  ホバー中ずっと追う系（magnetic・tilt 等）はポインタを追う型、スクロール量に反応する系はスクロールの型を選ぶ（フラグも型から引き継ぐ）。
- 検査：`npm run validate` が「型が実在する・map の左が型の鍵・右が自分の鍵」を見る。自分の slug は型にできない（新項目は SPEC に無い）。

### E. 新しい欄 `aliases`（検索の別名）
一覧の検索は名前・説明文に加えてこの語でも引く（FV の擬音から来た人が「ぽこぽこ」で探して0件、を作らない）。
```ts
aliases: ["ぽこぽこ", "にょきにょき", "ピョコッ", "FAB", "プラスがバツに"],
```
- **3〜5語**。擬音（ふわっと・ぷるん・シュッ）を2語以上＋俗な言い方（「プラスがバツに」「横から出る」）・略語。`ngExample.say` の口語から拾うと当たる
- ひらがな／カタカナ・小書き・長音のゆれは検索側で畳むので、表記の揺れ違いを並べない。`,` `|` `:` は使えない

## 2026-12-18 追加：主役の動きを選び、出典と並べて通ったものだけ出す

Ryota「あんまりうまくいっていない」（選ぶ動きが小物ばかり／デモが元と似ていない）を受けて、選び方・舞台・関門を変えた。
運用手順と道具は `~/projects/anime-demo/skill/SKILL.md`（STEP 3・4・5・6.5）と `~/projects/anime-demo/tools/`。ここには決まりだけ書く。

### F. 選ぶのは主役の動き
- サイトを全編コマ撮りし、**画面がいちばん動いた場面の上位3つ**からだけ選ぶ（`tools/capture.cjs --survey`→`tools/motion.py survey`）。**4位以下に降りない。**
- 主役が複数の動きの組み合わせなら、**組み合わせとして**新しい見出し語にしてよい（部品が既存項目なら `related` で結ぶ）。
- 作り方（CSS / GSAP / canvas）で候補を絞らない。値はコマから取り、読めれば出荷コードで裏を取る。

### G. 舞台は出典の構図を残す（A〜C の色・写真・言葉の決まりは変えない）
- 出典のコマに合わせるもの3つ：**主役が舞台に占める大きさと位置／主役のまわりにあるものの量／動く範囲**。
- 黒い空の舞台に主役だけを浮かせない。まわりは、線・面・`photo-01〜18`・B の決まりの日本語で**置き直す**（出典の文言・ロゴ・イラストは写さない）。
- 既定値は出典の実測値にする。

### H. push 前の関門（§5 の3本に加えて必須）
- 出典と同じ台本でデモを撮り、**機械**（面積比 0.5〜2.0・時間比 0.6〜1.6・山比 0.4〜2.5）と**独立レビュー**（別プロセス・5観点25点・18点以上かつ1点なし）の両方に通す。
- どちらか落ちたら直して1周だけ。2周目も落ちたら **push せずスキップ**。しきい値とレビューの文面は、通すために変えない。
- 頻度は毎晩 → **週2本（水・日）**。1本に関門2周ぶんの手間を掛けるため。
