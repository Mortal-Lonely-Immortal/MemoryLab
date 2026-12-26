#!/usr/bin/env python3
"""Mechanical QA gate for an exported stepwise diagram.

Checks the storyboard/HTML/GIF artefacts that can be verified without a human
or a vision model. The content/readability review is done separately with
prompts/03_qa.md. Exit code 0 = all blocking checks pass.

Usage:
  python tools/qa_check.py --storyboard examples/lstm-cell/storyboard.json \
      --html dist/lstm-cell-demo.html --gif dist/lstm-cell.gif \
      --poster dist/lstm-cell-final.png --frames-json build/frames/frames.json
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageSequence


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--storyboard", required=True)
    ap.add_argument("--html", required=True)
    ap.add_argument("--gif", required=True)
    ap.add_argument("--poster", required=True)
    ap.add_argument("--frames-json", default="")
    args = ap.parse_args()

    issues: list[str] = []
    facts: dict = {}
    root = Path(__file__).resolve().parent.parent
    story = json.loads(Path(args.storyboard).read_text(encoding="utf-8"))
    html = Path(args.html).read_text(encoding="utf-8")
    gif_path = Path(args.gif)

    # --- storyboard pacing ------------------------------------------------
    steps = story.get("steps") or []
    total = sum(int(s.get("holdMs") or 0) for s in steps)
    facts["steps"] = len(steps)
    facts["duration_ms"] = total
    if not (3 <= len(steps) <= 7):
        issues.append(f"steps={len(steps)} outside 3..7")
    if not (18000 <= total <= 28000):
        issues.append(f"total duration {total}ms outside 18–28s")
    if steps and int(steps[-1].get("holdMs") or 0) < 4500:
        issues.append("final step holdMs < 4500ms")
    for i, s in enumerate(steps):
        hold = int(s.get("holdMs") or 0)
        if not (3500 <= hold <= 5600):
            issues.append(f"step {i + 1} holdMs={hold} outside 3500–5600")
        body = str(s.get("body") or "")
        if len(body) > 95:
            issues.append(f"step {i + 1} body is {len(body)} chars (>95; likely >2 lines)")
        if len(str(s.get("formula") or "")) > 120:
            issues.append(f"step {i + 1} formula is long ({len(str(s.get('formula') or ''))} chars)")

    # --- HTML self-contained / no JS errors recorded ----------------------
    if re.search(r"<script[^>]+src=", html, re.I):
        issues.append("HTML has an external <script src>")
    if re.search(r"<link[^>]+href=[\"']https?://", html, re.I):
        issues.append("HTML has an external stylesheet link")
    if not html.lstrip().lower().startswith("<!doctype html>"):
        issues.append("HTML missing doctype")
    for step in steps:
        if str(step.get("title") or "") and str(step["title"]) not in html:
            issues.append(f"step title missing from built HTML: {step['title']}")

    # --- frames / GIF / poster -------------------------------------------
    fps = None
    if args.frames_json:
        fm = json.loads(Path(args.frames_json).read_text(encoding="utf-8"))
        facts["captured_frames"] = fm.get("frames")
        facts["capture_fps"] = fm.get("fps")
        facts["page_errors"] = fm.get("errors") or []
        fps = float(fm.get("fps") or 10)
        if fm.get("errors"):
            issues.append("page errors during frame capture: " + "; ".join(fm["errors"]))
        if abs(float(fm.get("duration_ms") or 0) - total) > 5:
            issues.append("frames.json duration differs from storyboard duration")
    if not gif_path.exists():
        issues.append("GIF missing")
    else:
        im = Image.open(gif_path)
        n = getattr(im, "n_frames", 1)
        durs = []
        for i in range(n):
            im.seek(i)
            durs.append(int(im.info.get("duration") or 0))
        gif_ms = sum(durs)
        facts["gif"] = {
            "size": list(im.size), "n_frames": n, "loop": im.info.get("loop"),
            "duration_ms": gif_ms, "bytes": gif_path.stat().st_size,
            "min_frame_ms": min(durs) if durs else 0, "max_frame_ms": max(durs) if durs else 0,
        }
        if im.info.get("loop") != 0:
            issues.append("GIF is not set to loop forever (loop != 0)")
        if im.size != (1000, 707):
            issues.append(f"GIF size {im.size} != (1000, 707)")
        if abs(gif_ms - total) > (1000.0 / (fps or 10.0) + 1):
            issues.append(f"GIF duration {gif_ms}ms differs from storyboard {total}ms by more than one frame")
        if gif_path.stat().st_size > 8 * 1024 * 1024:
            issues.append("GIF larger than 8 MB")
        if fps and min(durs) > int(1000 / fps) + 1:
            issues.append("first animation frame is not at captured fps")
    if not Path(args.poster).exists():
        issues.append("poster missing")
    else:
        p = Image.open(args.poster)
        facts["poster"] = {"size": list(p.size), "bytes": Path(args.poster).stat().st_size}
        if p.size != (1000, 707):
            issues.append(f"poster size {p.size} != (1000, 707)")

    facts["blocking_issues"] = issues
    facts["verdict"] = "pass" if not issues else "fail"
    print(json.dumps(facts, ensure_ascii=False, indent=2))
    return 0 if not issues else 1


if __name__ == "__main__":
    raise SystemExit(main())
