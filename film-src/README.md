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
