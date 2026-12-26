#!/usr/bin/env python3
"""Assemble captured PNG frames into an optimised looping GIF + final poster.

Requires Pillow (python -m pip install pillow). Reads build/frames/frames.json
written by capture_frames.js so the GIF timing matches the captured fps.

Usage:
  python tools/encode_gif.py --frames build/frames --out dist/lstm-cell.gif \
      --poster dist/lstm-cell-final.png [--colors 128]
"""
from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

from PIL import Image


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--poster", default="")
    ap.add_argument("--colors", type=int, default=128)
    args = ap.parse_args()

    src = Path(args.frames)
    meta = json.loads((src / "frames.json").read_text(encoding="utf-8"))
    fps = float(meta["fps"])
    frame_ms = int(round(1000.0 / fps))
    files = sorted(src.glob("f*.png"))
    if not files:
        raise SystemExit("no frames found in " + str(src))
    if len(files) != int(meta["frames"]):
        raise SystemExit(f"frame count mismatch: {len(files)} files vs {meta['frames']} recorded")

    # Build one shared palette from a contact sheet of key frames, so the flat
    # background / mint cell / gate colours do not flicker between frames.
    picks = [files[0], files[len(files) // 4], files[len(files) // 2], files[(3 * len(files)) // 4], files[-1]]
    thumbs = []
    for f in picks:
        im = Image.open(f).convert("RGB")
        im.thumbnail((250, 180), Image.Resampling.LANCZOS)
        thumbs.append(im)
    sheet = Image.new("RGB", (250 * len(thumbs), 180), "#ffffff")
    for i, im in enumerate(thumbs):
        sheet.paste(im, (i * 250, 0))
    palette = sheet.quantize(colors=max(16, args.colors - 1), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)

    frames = []
    for f in files:
        im = Image.open(f).convert("RGB")
        q = im.quantize(palette=palette, dither=Image.Dither.NONE)
        frames.append(q)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        out,
        format="GIF",
        save_all=True,
        append_images=frames[1:],
        duration=frame_ms,
        loop=0,
        optimize=True,
        disposal=2,
    )
    if args.poster:
        poster = Path(args.poster)
        poster.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(files[-1], poster)
    print(json.dumps({
        "gif": str(out), "bytes": out.stat().st_size, "frames": len(frames),
        "fps": fps, "frame_ms": frame_ms, "loop": 0, "colors": args.colors,
        "poster": args.poster or None,
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
