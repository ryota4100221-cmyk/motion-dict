#!/usr/bin/env python3
# 一覧（components/dict/Dictionary.tsx）がポスターから使う値を、ポスターそのものから作る（2026-10-26）。
#   lqip ＝ ポスターを 96×54（LANCZOS）に縮めた WebP（quality 35）の base64。本画像が来るまで .ph の下地に敷く
#   dim  ＝ 暗すぎるポスターの明るさ補正。平均輝度（L）< 20 のとき min(1.9, 205 / p99)。1.0 以下（補正なし）は 0
#           lqip にも同じ補正を焼き込む（下地と本画像の明るさをそろえる）
# 規則は今までの定数（PF_LQIP / PF_DIM・196件）と同じ。照合（2026-10-26）：dim は 197/197 一致、
# lqip は画素の平均差 2.2/255（p90 3.6・最大 7.0。定数は前のエンコーダ設定で作られていて、バイト列は一致しない）
#
# 使い方: python3 scripts/poster-derive.py [slug ...]   （無指定で public/v2/posters/*.jpg 全件）
# 出力:   public/v2/derived/<slug>.json  {"lqip": "...", "dim": 1.9, "poster": "<sha1 12桁>"}
#         poster は元にしたポスターのハッシュ。export-entries-json がポスターと食い違っていたら警告する
#         （ポスターを撮り直したのにこれを流し忘れると、下地だけ古い絵になる）
import base64, hashlib, io, json, os, sys
import subprocess
from concurrent.futures import ThreadPoolExecutor

from PIL import Image
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "v2")
POST = os.path.join(ROOT, "posters")
OUT = os.path.join(ROOT, "derived")
os.makedirs(OUT, exist_ok=True)
THUMB = os.path.join(ROOT, "thumbs")  # 一覧のカード用の小さい絵（720×405 WebP）。カードは大きくても幅350pxほど
os.makedirs(THUMB, exist_ok=True)


def framing(slug):
    """一覧で絵をどこまで寄せられるか（2026-12-31）。録画から24コマを取り、3コマ以上で地と違った所の広がりを測る（地＝四隅の明るさ。白い面 #fff も数える）。
    zoom＝中心から寄せる倍率（1〜1.4）／ink＝明るい所の割合（仲間の大きな1枚を選ぶのに使う）"""
    W, H = 240, 135
    v = os.path.join(ROOT, "videos", slug + ".mp4")
    n = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", v], capture_output=True, text=True).stdout or 0)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-threads", "1", "-i", v, "-vf", f"fps={24 / max(n, 0.5):.4f},scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    f = np.frombuffer(raw, dtype=np.uint8)
    f = f[: len(f) // (W * H) * (W * H)].reshape(-1, H, W)
    if not len(f):
        return 1.0, 0.0
    # 地の明るさ＝四隅の中央値（明るい舞台 #efefef と、黒を残した見本の両方で測れる）
    c = np.concatenate([f[:, :6, :6].ravel(), f[:, :6, -6:].ravel(), f[:, -6:, :6].ravel(), f[:, -6:, -6:].ravel()])
    on = (np.abs(f.astype(np.int16) - int(np.median(c))) > 9).sum(0) >= min(3, len(f))
    ys, xs = np.nonzero(on)
    if not len(xs):
        return 1.0, 0.0
    ex = max(abs(xs.min() - W / 2), abs(xs.max() + 1 - W / 2)) / (W / 2)
    ey = max(abs(ys.min() - H / 2), abs(ys.max() + 1 - H / 2)) / (H / 2)
    return round(float(min(1.4, max(1.0, 0.86 / max(ex, ey)))), 2), round(float(on.mean()), 3)


def derive(slug):
    p = os.path.join(POST, slug + ".jpg")
    raw = open(p, "rb").read()
    src = Image.open(io.BytesIO(raw)).convert("RGB")
    src.resize((720, 405), Image.LANCZOS).save(os.path.join(THUMB, slug + ".webp"), "WEBP", quality=78, method=6)
    lum = np.asarray(src.convert("L"), dtype=np.float32)
    mean, p99 = float(lum.mean()), float(np.percentile(lum, 99))
    dim = 0.0
    if mean < 20:
        v = min(1.9, 205 / max(p99, 1.0))
        # 色のある所（ライムなど）まで白飛びさせると黄色に転ぶ。いちばん強い色が保てる所で止める
        a = np.asarray(src, dtype=np.float32)
        vivid = a.max(2)[(a.max(2) - a.min(2) > 90) & (a.max(2) > 150)]
        if vivid.size > 60:
            v = min(v, 280 / float(np.percentile(vivid, 90)))
        dim = round(v, 2) if v > 1.0 else 0.0
    sm = src.resize((96, 54), Image.LANCZOS)
    if dim:
        sm = Image.fromarray(np.clip(np.asarray(sm, dtype=np.float32) * dim, 0, 255).round().astype(np.uint8))
    buf = io.BytesIO()
    sm.save(buf, "WEBP", quality=35)
    d = {"lqip": base64.b64encode(buf.getvalue()).decode(), "dim": dim, "poster": hashlib.sha1(raw).hexdigest()[:12]}
    d["zoom"], d["ink"] = framing(slug)
    json.dump(d, open(os.path.join(OUT, slug + ".json"), "w"))
    return d


slugs = sys.argv[1:] or sorted(f[:-4] for f in os.listdir(POST) if f.endswith(".jpg"))
bad = 0
def attempt(s):
    try:
        return derive(s)
    except Exception as e:
        return e


with ThreadPoolExecutor(4) as pool:
    results = list(pool.map(attempt, slugs))
for s, d in zip(slugs, results):
    try:
        if isinstance(d, Exception):
            raise d
        print(f"[derive] {s}: dim={d['dim']} lqip={len(d['lqip'])}字 zoom={d['zoom']} ink={d['ink']}")
    except Exception as e:  # ポスターが無い等。毎朝の流れでは非致命（一覧は下地なしで出る）
        bad += 1
        print(f"[derive] {s}: FAIL {e}", file=sys.stderr)
print(f"[derive] {len(slugs) - bad}/{len(slugs)} -> public/v2/derived/")
sys.exit(1 if bad else 0)
