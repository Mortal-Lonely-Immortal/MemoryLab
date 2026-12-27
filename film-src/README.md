# film-src — offline cinematic renderer (build-time only)

Not shipped with the app. This directory renders the default opening film:

* `index.html` + `film.js` — scene, procedural materials, planar-reflection water,
  DoF / 3-subframe motion blur / god rays / bloom / grain grade (three.js r160 from
  `p5/vendor/three`, not bundled here).
* Served locally with `.tmp/pw/serve-film.js` (repo root on :8098).
* Stills: `node .tmp/pw/film-shot.js --theme=black --bucket=desktop --w=1920 --h=1080 --quality=high --t=0.55,1.1,3.25 --subframes=3 --out=.tmp/film-stills/rN.jpg`
* Low-res previs: `node .tmp/pw/film-previs.js` → `.tmp/film-previs/frames` + contact sheet.
* Final frames: `node .tmp/pw/film-render.js --theme=black --bucket=desktop` etc. (six variants:
  black/white × desktop 1920×1080 / tablet 1424×1080 / mobile 1018×1200), then encode with
  `ffmpeg -framerate 24 -i frames/%04d.jpg -c:v libx264 -preset slow -crf 24 -tune film
  -pix_fmt yuv420p -profile:v high -level 4.1 -movflags +faststart -g 48 -bf 2
  -x264-params scenecut=0:ref=4 -an` → `p5/assets/film/cinema-{theme}-{bucket}.mp4`;
  posters are frame 0000 as WebP q86 → `p5/assets/film/film-{theme}-{bucket}-poster.webp`.
* Debug query flags on `index.html`: `nofx`, `depth`, `dbg=bloom|bright|rays|acc`,
  `norings`, `noorb`, `nodust`, `noshards`, `nobrain`, `norays`, `nobloom`, `nodof`,
  `norim`, `nochips`, `nocap` (1.0.21 debris groups).
* Review trail: `.tmp/film-review/r1..r3` (3 stills / round), `.tmp/film-stills/r4-*`,
  `.tmp/film-previs/contact.jpg`; rounds and verdicts are recorded in `DESIGN.md`
  under “开场影像 · Opening Film (1.0.20)”. Final blind-review realism score: 5/10
  (round 1: 2.5, round 2: 4.0) — usable as a cinematic concept title, not yet
  live-action-grade; the concrete remaining gaps are listed there.

## 1.0.21 look (current)
- Brain: **pure blue**, no red/pink tissue, vessels, blood or meninges/falx; dense
  gyri at 4,600 Voronoi sites (detail 6, ~41k verts/hemisphere), deep navy sulci ->
  ultramarine -> cobalt ridges; blue-tinted speculars, cool impact light, blue
  point light, fine blue cloud/striation/pore/wet micro-texture.
- Marble: directional chisel/rasp strokes (colour band + roughness + normal, strong
  on hair/shoulders/drapery/base, light on face/crown), grey-brown veins + honey
  clouds, pale fresh **spalls/chips with dark broken rims** kept off the head, dust on
  up-facing surfaces + AO crevices.
- Waterline: near-straight at the mirror plane (`wl = -0.640 +/- 0.006`), wet film
  band above it (darker, cooler, glossier, vertical drips + contact lip), brighter
  planar reflection, meniscus glow + local bend, capillary rings, burst rings.
- Static rim shards are disabled (`rimMeshes` `visible=false`): in the slow-mo they
  projected as pale flakes over the blue brain; the torn marble edge plus flying cap
  pieces/chips carries the break.
- Final render: 112 frames @24 fps, 3 subframes, `-crf 24 -tune film -g 48 -bf 2
  -x264-params scenecut=0:ref=4`; posters from frame 0 q86; asset cache `?v=20261217b`.
- Verification for 1.0.21: 1920x1080 stills at 0.55 s / 3.25 s, 1280 black/white,
  1018x1200 mobile; QA 37/37, qa3d 26/26, qa-theme 42/42, qa-music 44/44, deployed
  (8080 Docker) three themes; not re-reviewed blind (user-directed style change;
  1.0.20 blind verdict was 5/10 CG concept-title tier).

## 1.0.22 look (current; reference-driven)
- Brain mesh: `detail 56` -> ~32.5k verts/hemisphere (~65k total). NOTE: three's
  `IcosahedronGeometry`/`PolyhedronGeometry` detail is edge divisions, merged verts
  ~ `10*(detail+1)^2 + 2`; the old `detail 6/7` was only ~490/640 verts/hemisphere
  (the reason folds looked like smooth blobs). `?brainview=1` renders a review-only
  side close-up (not used in the film path).
- Gyri: domain-warped iso-ridges of value noise (`f=5.4/9.6/14.0`, `|2n-1|` ridges,
  warp `0.56`), deep narrow sulci, vertex-color height; anatomical massing: tapered
  frontal pole, fuller parietal/occipital, temporal lobes + Sylvian groove, wider
  longitudinal fissure, larger cerebellum with 46-freq folia; brain group moved up
  0.05 / forward 0.02 so more folds + fissure show through the torn crown.
- Material: deep cobalt wet lacquer/glass — deep indigo -> royal -> electric cobalt,
  `metalness 0.38`, `clearcoat 1.0 / 0.085`, `envMapIntensity 1.36`, blue specular
  tint; fragment adds an analytic fixed-key wet highlight (`pow(nh,34/8/2.5)`,
  blue-white) for reference-like streaks; micro cloud/striation/crease/pores;
  pure blue, no vessels/blood/membranes.
- Post: CA lowered to `0.00035` black / `0.00050` white and halo softened
  (`#ffc09a`) to avoid red/magenta fringing on dense blue glints.
- Unchanged vs 1.0.21: camera/timeline, 24 fps x 112, 3-subframe motion blur, DoF,
  marble chisel/spalls/dust, wet film/meniscus/reflection.
- 1.0.22 verification: 1080p stills 1.10/3.25 s, 1280 black/white, brainview side
  crop, 1018x1200 black/white mobile; QA 37/37, qa3d 26/26, qa-theme 42/42,
  qa-music 44/44, deployed three themes; no new blind round (reference-directed).

## 1.0.24 look (current; user direction)
- **Brain = same marble as the bust.** `marbleMat('brain')` reuses LOOK.marble palette,
  veining/clouds, chisel marks, pores, dust, a few chips and the same physical response;
  vertex colour drives fold patina (sulci darkened to 0.34 + settled dust), no blue,
  no glaze/metal/analytic highlight, no blue lights/emissive. Inner fill light warm
  0.36, impact flash warm, halo restored. Geometry unchanged from 1.0.22 (65k verts)
  except scaled ~6% smaller and seated lower/forward.
- **Intact complete head:** `buildHairCrown(scanGeo)` takes the scan's own crown above
  a wavy hairline, offsets along normals and sculpts a classical updo (centre part,
  ~6 wavy front-to-back locks, fine strand grooves, crown swell, faded blend into the
  temple/nape curls), using `marbleMat('hair')`. Visible pre-burst; hidden at burst.
  `?nohair=1` compares without it.
- **Crack:** 13 top chunks now `[marbleMat('statue'), freshStoneMat()]` (marble outside,
  rough fresh stone inside), 0.036-0.052 thick, start upright on the dome; 7 stone
  chips. Tear line: base 0.876, +0.032 sides, +0.100 back -> brow-open, back/side
  skull rim stays high and cradles the brain.
- **Brain size/position:** sx .282/sy .300/sz .430 (was .300/.315/.448), x offset
  .186, group y .985 z .085 (was 1.00/.095), final scale ~0.99 (was 1.015), focus
  (0.035, 1.12, 0.30).
- Unchanged: camera/timeline, 24 fps x 112, 3-subframe blur, DoF, god rays, marble
  bust, wet film/meniscus, pre-roll and legacy `?film3d=1`; 1.0.23 features untouched.
- Verification 1.0.24: 1280 black 0.55/1.10/3.25 s, 1080 key frames, white desktop/
  mobile, black mobile, `?brainview=1`; QA 37/37, qa3d 26/26, qa-theme 42/42,
  qa-music 44/44, deployed 8080 three themes, 18082 live 0 errors / auto-close 5.10 s.
  No new blind round (user-directed); 1.0.20 blind baseline (5/10) still recorded.

## 1.0.25 look (current)
- **Pale-blue marble brain**: `LOOK.brainMarble` (black base #acd2f4 / vein #6388ab /
  grime #456380 / dust #d4e7f6; white #afd4f5 / #6689aa / #48627d / #d9eaf8) through
  the same `marbleMat('brain')` (veins, tool marks, pores, dust, few chips, clearcoat
  0.18 / roughness .46 / env .55; emissive 0, metalness 0, no blue glaze/glow).
  Inner fill light cool-white 0.50, impact flash cool-neutral.
- **Brain modeling**: detail 72 (≈53k verts/hemisphere, ≈106k total); gyri frequencies
  4.4 / 7.8 / 12.6 (was 5.4 / 9.6 / 14), rounder powers, weights .62/.27/.11, plus
  2.6-freq bigFold, a shallow central sulcus across each crown, relief ~0.055 world;
  cerebellum detail 32, 72 sites, 58-freq folia. Size/position kept from 1.0.24.
- **Hair crown**: 8.2-freq thinner locks, 3-level strand grooves, fine noise; added a
  classical coiled topknot/bun (64x40 sphere, spiral coils, same hair marble) behind
  the crown; hidden with the crown at the burst.
- **Chunks/rim**: 13 chunks thickened to 0.040–0.062 (ring 0.038–0.058), 6x28 grid,
  slightly smaller arcs; 7 chips 3x14 thicker; 7+3 marble/fresh-stone rim shards
  re-enabled at sides/back only (`?norim=1` off).
- Verified: black 0.55/1.10/3.25, white 3.25, black mobile, 1080 key frames; QA
  37/37, qa3d 26/26, qa-theme 42/42, qa-music 44/44, deployed 8080 (film OK; old
  Docker backend still 404s the unrelated 1.0.23 heatmap endpoint), 18082 live 0
  errors, auto-close ~5.1 s. No new blind round.
