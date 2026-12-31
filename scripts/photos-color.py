# デモ用の写真（public/demo/photo-01〜18.jpg）を作る（2026-12-31）。色のはっきりした、小さく並べても一目で分かる18枚。
# 使い方: python3 scripts/photos-color.py   （出典＝Lorem Picsum 経由の Unsplash 写真。一覧は public/demo/PHOTO_CREDITS.md を自動で書く）
import io, json, os, urllib.request as u
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "demo")
PICK = [(887, "白い集合住宅の壁"), (824, "青空と草の上のパイナップル"), (639, "青空の観覧車"), (798, "白い花びら"), (893, "うねる白い格子の建築"), (655, "水色のワゴン車"),
        (63, "赤い机のコーヒー"), (581, "青い水槽のくらげ"), (855, "黄色い壁と歩く人"), (631, "葉の上の水滴"), (133, "黄色いシャッターと2台の車"), (517, "オレンジの木と青空"),
        (677, "ビルの間の空"), (942, "白い記念碑"), (830, "青くかすむ山並み"), (696, "オレンジのチューリップ"), (152, "紫の花"), (913, "海と島")]
UA = {"User-Agent": "Mozilla/5.0"}
def get(x):
    n, (pid, what) = x
    info = json.load(u.urlopen(u.Request(f"https://picsum.photos/id/{pid}/info", headers=UA)))
    im = Image.open(io.BytesIO(u.urlopen(u.Request(f"https://picsum.photos/id/{pid}/1600/1000", headers=UA)).read())).convert("RGB")
    im.save(os.path.join(OUT, f"photo-{n:02d}.jpg"), quality=80, progressive=True, optimize=True)
    return f"| photo-{n:02d}.jpg | {what} | {info['author']} | {info['url']} | {pid} |"
rows = list(ThreadPoolExecutor(6).map(get, enumerate(PICK, 1)))
open(os.path.join(OUT, "PHOTO_CREDITS.md"), "w").write("# デモ用の写真（public/demo/photo-01〜18.jpg）\n\n2026-12-31 の刷新で総入れ替え（白黒の古書・タイプライターは、サイトの見た目と合わないため）。scripts/photos-color.py で作り直せる。\n\n## ライセンス\nUnsplash License（商用可・クレジット不要）。Lorem Picsum 経由。1600×1000・色はそのまま。\n\n| ファイル | 題材 | 撮影者 | Unsplash | picsum id |\n|---|---|---|---|---|\n" + "\n".join(rows) + "\n")
print(len(rows))
