import type { NextConfig } from "next";

// GitHub Pages 向けの静的書き出し。
//   プレビュー（github.io/motion-dict/）… NEXT_PUBLIC_BASE_PATH 無し → "/motion-dict"
//   独自ドメイン（motion-dict.monakadesign.com）… NEXT_PUBLIC_BASE_PATH="" ＋ SITE_LIVE=1
const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "/motion-dict",
  trailingSlash: true,
  images: { unoptimized: true },
  // ルートレイアウトが2つ（辞典の画面／裸のデモ）あるため、404は単独のページで持つ
  experimental: { globalNotFound: true },
};

export default nextConfig;
