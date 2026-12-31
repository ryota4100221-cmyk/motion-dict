#!/bin/bash
# サイトの書き出し。SITE_LIVE=1 なら独自ドメイン（motion-dict.monakadesign.com・直下・検索に出す）、無ければプレビュー（/motion-dict・noindex）
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/dates.mjs
if [ "${SITE_LIVE:-}" = "1" ]; then
  export NEXT_PUBLIC_BASE_PATH=""
  npx next build
  # デモの中は素材を "/motion-dict/demo/..." と書く決まり（validate-content が検査）。直下でも同じパスで読めるように置く
  mkdir -p out/motion-dict && cp -R public/demo out/motion-dict/demo
  printf 'User-agent: *\nAllow: /\n\nSitemap: https://motion-dict.monakadesign.com/sitemap.xml\n' > out/robots.txt
  echo "motion-dict.monakadesign.com" > out/CNAME
  node scripts/indexnow.mjs key out
else
  npx next build
fi
touch out/.nojekyll
