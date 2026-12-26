#!/usr/bin/env python3
"""Build a self-contained interactive stepwise-diagram player.

Usage:
  python tools/build_player.py \
      --storyboard examples/lstm-cell/storyboard.json \
      --diagram examples/lstm-cell/diagram.svg \
      --out dist/lstm-cell-demo.html

No external assets are required at runtime. The SVG is inlined, so the
resulting HTML works from file:// and from an <iframe> inside MemoryLab.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--storyboard", required=True)
    ap.add_argument("--diagram", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--player-dir", default=str(ROOT / "player"))
    args = ap.parse_args()

    storyboard = json.loads(read_text(Path(args.storyboard)))
    svg = read_text(Path(args.diagram)).strip()
    player_dir = Path(args.player_dir)
    template = read_text(player_dir / "template.html")
    css = read_text(player_dir / "player.css")
    js = read_text(player_dir / "player.js")

    # ---- Structural validation gates -------------------------------------
    errors: list[str] = []
    steps = storyboard.get("steps")
    if not isinstance(steps, list) or not steps:
        errors.append("storyboard.steps must be a non-empty list")
        steps = []

    if not svg.startswith("<svg") or not svg.rstrip().endswith("</svg>"):
        errors.append("diagram must be a standalone <svg> document")
    if re.search(r"<script\b", svg, re.I):
        errors.append("diagram must not contain <script>")

    part_ids = re.findall(r'data-part="([^"]+)"', svg)
    duplicates = sorted({x for x in part_ids if part_ids.count(x) > 1})
    if duplicates:
        errors.append("duplicate data-part ids in SVG: " + ", ".join(duplicates))
    known = set(part_ids)
    seen_steps: set[str] = set()
    used_parts: set[str] = set()
    for i, step in enumerate(steps):
        tag = f"steps[{i}]"
        for key in ("id", "badge", "title", "body"):
            if not str(step.get(key) or "").strip():
                errors.append(f"{tag}.{key} is required")
        if step.get("id") in seen_steps:
            errors.append(f"{tag}.id duplicated: {step.get('id')}")
        seen_steps.add(str(step.get("id") or i))
        if not isinstance(step.get("holdMs", 0), (int, float)) or step.get("holdMs", 0) < 1000:
            errors.append(f"{tag}.holdMs must be >= 1000ms")
        for field in ("show", "focus"):
            refs = step.get(field) or []
            if not isinstance(refs, list):
                errors.append(f"{tag}.{field} must be a list")
                continue
            for ref in refs:
                used_parts.add(str(ref))
                if ref not in known:
                    errors.append(f"{tag}.{field} references unknown data-part '{ref}'")
        # Every id may only be revealed once; revealing it later would be a no-op.
        for ref in step.get("show") or []:
            first = next((j for j, s in enumerate(steps) if ref in (s.get("show") or [])), i)
            if first != i:
                errors.append(f"{tag}.show reveals '{ref}' but it was already revealed at step {first}")

    # Every legend row of the form legend-* should be revealed somewhere, and
    # the final step should have all parts visible.
    for pid in sorted(known):
        if pid.startswith("legend-") and pid not in used_parts:
            errors.append(f"legend part '{pid}' is never shown or focused")
    final_shown = set()
    for step in steps:
        final_shown.update(step.get("show") or [])
    # Structural parts (cell, gates, ops) are always visible and only need to
    # be valid focus targets; labels and legend rows must be revealed at some
    # point or they would silently never appear.
    revealable = [p for p in known if p.startswith(("label-", "legend-"))]
    unrevealed = sorted(p for p in revealable if p not in final_shown)
    if unrevealed:
        errors.append("parts never revealed in any step: " + ", ".join(unrevealed))

    if errors:
        print("BUILD BLOCKED — storyboard/SVG validation failed:", file=sys.stderr)
        for e in errors:
            print("  - " + e, file=sys.stderr)
        return 1

    # ---- Inline everything into a standalone document --------------------
    # A literal "</script>" inside JSON would close the script element early.
    story_json = json.dumps(storyboard, ensure_ascii=False).replace("</", "<\\/")
    html = template
    html = html.replace("<!--__TITLE__-->", str(storyboard.get("title") or "动态图解"))
    html = html.replace("/*__CSS__*/", css.strip())
    html = html.replace("<!--__DIAGRAM__-->", svg)
    html = html.replace("/*__STORYBOARD__*/", story_json)
    html = html.replace("/*__JS__*/", js.strip())

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")

    total_ms = sum(max(1000, int(s.get("holdMs") or 0)) for s in steps)
    print(json.dumps({
        "built": str(out),
        "bytes": out.stat().st_size,
        "title": storyboard.get("title"),
        "steps": len(steps),
        "duration_ms": total_ms,
        "svg_parts": sorted(known),
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
