/* ============================================================
   MEMORY LAB · OPENING FILM  (intro-film.js)
   ------------------------------------------------------------
   A short, art-only title screen shown once per browser session
   before the workspace loads. Nothing functional lives here.

   Concept — "MEMENTO / 记忆之器"
     A classical marble bust (Aphrodite, Roman copy of a Praxiteles
     Greek original, scanned by Three D Scans) has its cranial vault
     broken open; the blue brain inside is the only saturated light
     in the frame. A few broken plates and chips hover around the
     break. Around the head, simple concentric orbits are stacked
     vertically — small above, large around the head, medium below —
     drawn as flat 2D line work. The background is a flat 2D colour
     field (a big sun disc, halftone, slashes, blueprint grid) chosen
     to contrast hard with the pale stone. Typography is kept to one
     big wordmark and a few small accents.

   Channels
     · WEBGL   three.js r160: marble bust + procedural blue brain +
               broken plates + studio lighting, lazy-loaded.
     · SVG 2D  concentric orbit groups (up / around / below), beads,
               ticks; 3D canvas is sandwiched between the back and
               front orbit layers so one arc circles in front.
     · CSS 2D  colour field, sun disc, halftone, slashes, waves,
               grain, typography. Theme palettes: black / white.

   Behaviour
     · once per session (sessionStorage: mlIntroFilmSeenV3); ~6-7 s;
       click anywhere / any key / wheel / SKIP / ENTER closes early
     · default: pre-rendered 24 fps photoreal cinema stream; pre-roll = the
       full-frame frame-0 film poster; ?film3d=1 keeps the legacy realtime 3D scene
     · prefers-reduced-motion: never mounts
     · no WebGL / model: the 2D composition still stands
     · ?intro=1 forces, ?intro=0 skips, ?introhold=1 holds for review
     · replayP3Intro() (Settings → REPLAY INTRO) reopens it
   ============================================================ */
(function () {
  'use strict';

  var FILM_ID = 'ml-film';
  var SEEN_KEY = 'mlIntroFilmSeenV3';
  var AUTO_CLOSE_MS = 4400;
  var EXIT_MS = 920;
  // Cinema pre-roll beat: the static intact poster (live CSS colour field +
  // transparent bust) + native title entrance while the stream buffers and the
  // window settles; playback then rolls from frame 0 on the velocity-continuous
  // camera curve. 1.4 s was picked from headed runs: the cold Edge window's
  // one-off ~0.9 s first-frame hitch then lands behind the still poster, and
  // the first playback second runs at 92-95 fps instead of 1-3 frames at 0.9 s.
  // Overridable with ?filmstart=<ms> for review / tuning.
  var CINE_START_DELAY = 1400;

  var BASE = document.baseURI;
  function assetUrl(p) { try { return new URL(p, BASE).href; } catch (e) { return p; } }
  var THREE_URL = assetUrl('vendor/three/three.module.js');
  var GLTF_URL = assetUrl('vendor/three/addons/loaders/GLTFLoader.js');
  var BGU_URL = assetUrl('vendor/three/addons/utils/BufferGeometryUtils.js');
  var MODEL_URL = assetUrl('assets/aphrodite.glb');

  // Opening choreography, seconds from the first frame (poster or live 3D):
  //   0.00 intact bust + dolly-in, title rises
  //   0.95 skull cap detonates (non-linear), brain revealed, camera keeps pushing in
  //   1.55 → slow motion: fragments drift, blue brain takes the frame
  //   4.35 hold; the auto-close timer ends the film at ~4.4 s.
  // In cinema mode the 2D field + transparent bust poster already push along
  // the same camera curve from 0.00 and the 60 fps stream takes over at the
  // matching frame 0.70 s (before the burst); 3D mode still warms WebGL behind
  // the poster and hands over at min(wait, 0.70 s).
  var TIMELINE = { burst: 0.95, slowIn: 1.55, slowFull: 2.10, end: 4.35 };
  var LIVE_HANDOFF_MAX = 0.70;
  var SLOW_RATE = 0.34;
  var POSTER_BUCKETS = { desktop: 0.64, tablet: 0.58, mobile: 0.50 };
  function posterBucket(w, h) {
    var a = w / Math.max(1, h);
    return a < 0.85 ? 'mobile' : (a < 1.32 ? 'tablet' : 'desktop');
  }
  // Cinema mode pre-rolls on the full-frame film poster (frame 0 of the stream,
  // with the film's baked scrim / grain / vignette); the legacy realtime 3D path
  // keeps the small transparent bust poster over the CSS colour field.
  function posterUrl(theme, w, h, full) {
    var b = posterBucket(w, h);
    return full
      ? assetUrl('assets/film/film-' + theme + '-' + b + '-poster.webp') + '?v=' + FILM_ASSET_V
      : assetUrl('assets/film/poster-' + theme + '-' + b + '.webp');
  }

  // The opening is delivered as a pre-rendered cinema stream (the same 3D
  // scene + colour field + orbits + burst rendered offline at 60 fps) with the
  // title, copy and controls kept as native DOM type on top. In a real Edge
  // window a full-screen WebGL canvas layered under the 2D field only reaches
  // ~30-40 fps while the GPU/compositor is cold; a single hardware-decoded
  // video layer plus DOM type holds the display refresh rate once it is rolling.
  // The pre-roll is the live CSS colour field + transparent bust poster pushed
  // on the same camera curve (so the camera is already moving from frame 0);
  // the stream is preloaded and seeked to the hand-off time behind it, then
  // replaces the pre-roll at the matching frame/progress. `?film3d=1` keeps the
  // realtime WebGL version available (and `?filmposter=1` / the capture script
  // use it to produce the stream), so nothing about the choreography is lost.
  var CINE_ANCHOR = POSTER_BUCKETS;
  // Cache-bust the stream files: the 1.0.21 recapture reuses the same
  // filenames, while nginx keeps `assets/` cached for a day. The query string
  // makes a refreshed page fetch the new camera-curve encode immediately.
  var FILM_ASSET_V = '20261217c';
  function cineSrc(theme, bucket) {
    return assetUrl('assets/film/cinema-' + theme + '-' + bucket + '.mp4') + '?v=' + FILM_ASSET_V;
  }
  function film3dMode() {
    try { return new URLSearchParams(location.search).get('film3d') === '1'; } catch (e) { return false; }
  }
  // ?filmt=2.4 freezes the film (or the cinema stream) at a chosen instant for
  // visual review / QA; it implies a hold.
  function filmSeekTime() {
    try {
      var v = new URLSearchParams(location.search).get('filmt');
      if (v === null || v === '') return null;
      var n = parseFloat(v);
      return (isFinite(n) && n >= 0) ? n : null;
    } catch (e) { return null; }
  }

  /* ---------------------------------------------------------- */
  /* Copy — deliberately tiny: one big wordmark + a few accents */
  /* ---------------------------------------------------------- */
  var SKINS = {
    black: {
      kicker: 'KEEP YOUR MEMORY',
      kickerB: '001',
      cn: '留住这一刻，记住它。',
      meta: ['OPENING FILM / 001', 'MEMORY LAB · P5'],
      enter: 'ENTER 进入',
      skip: 'SKIP 跳过'
    },
    white: {
      kicker: 'MEMENTO MORI',
      kickerB: 'P3',
      cn: '记忆不是保存，是每次重新想起。',
      meta: ['OPENING FILM / 001', 'MEMORY LAB · P3'],
      enter: 'ENTER 进入',
      skip: 'SKIP 跳过'
    }
  };

  /* ---------------------------------------------------------- */
  /* Small helpers                                              */
  /* ---------------------------------------------------------- */
  // Camera push curve (root scale around the head pivot). The old piecewise
  // easeInOut/easeOut segments came to a full stop at the burst and again at
  // the slow-motion entry, then lunged (0 → 1.1/s, 0 → 0.31/s) — read as a
  // stop-and-go camera. These cubic Hermite segments share position AND
  // velocity at every join: the push never stops mid-shot: it accelerates
  // gently off the first frame, carries through the burst (0.15/s → ~0.22/s
  // surge), keeps gliding through the slow-motion (≈0.18/s) and settles to
  // rest only as the shot ends at 4.35 s.
  //   t=0.00 s=0.90 v=0.00 | t=0.95 s=1.00 v=0.15 | t=1.55 s=1.12 v=0.18 | t=4.35 s=1.50 v=0
  function cameraHermite(p0, p1, v0, v1, T, t) {
    var u = clamp((t || 0) / T, 0, 1), u2 = u * u, u3 = u2 * u;
    var d = p1 - p0, m0 = v0 * T / d, m1 = v1 * T / d;
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * d * m0 +
           (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * d * m1;
  }
  function cameraScale(t) {
    if (t <= 0) return 0.90;
    if (t < TIMELINE.burst) return cameraHermite(0.90, 1.00, 0, 0.15, TIMELINE.burst, t);
    if (t < TIMELINE.slowIn) return cameraHermite(1.00, 1.12, 0.15, 0.18, TIMELINE.slowIn - TIMELINE.burst, t - TIMELINE.burst);
    return cameraHermite(1.12, 1.50, 0.18, 0, 2.80, t - TIMELINE.slowIn);
  }

  // Map a point in camera space to a screen-space orbit anchor — used to
  // place the SVG rings at the head at any viewport.
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function svg(n) { return Math.round(n * 100) / 100; }

  function prefersReducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }
  function currentTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    return SKINS[t] ? t : 'black';
  }
  function hideLegacyIntro(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.style.display = 'none';
    el.classList.remove('is-on', 'is-out');
    el.setAttribute('aria-hidden', 'true');
  }

  /* ---------------------------------------------------------- */
  /* Camera framing — shared by WebGL and by the 2D orbit projection */
  /* ---------------------------------------------------------- */
  function cameraFor(aspect) {
    var mobile = aspect < 0.85;
    var tablet = aspect >= 0.85 && aspect < 1.32;
    var dist = mobile ? 10.4 : (tablet ? 7.7 : 6.6);
    var fov = 27;
    var lookY = mobile ? -0.22 : 0.48;
    var camY = lookY + 0.47 * (dist / 6.6);
    var targetX = mobile ? 0.5 : (tablet ? 0.58 : 0.64);
    var halfW = Math.tan(fov * Math.PI / 360) * dist * aspect;
    var lookX = -(targetX - 0.5) * 2 * halfW;
    return { fov: fov, dist: dist, camY: camY, lookY: lookY, lookX: lookX, targetX: targetX };
  }

  // World point (statue space) -> screen pixels, matching THREE's projection.
  function projectPoint(P, cam, W, H) {
    var ex = cam.lookX, ey = cam.camY, ez = cam.dist;
    var fx = cam.lookX - ex, fy = cam.lookY - ey, fz = 0 - ez;
    var fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    // right = normalize(cross(forward, up)) with up=(0,1,0)
    var rx = -fz, ry = 0, rz = fx; // cross((fx,fy,fz),(0,1,0)) = (-fz, 0, fx)
    var rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
    // up' = cross(right, forward)
    var ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
    var dx = P[0] - ex, dy = P[1] - ey, dz = P[2] - ez;
    var xv = dx * rx + dy * ry + dz * rz;
    var yv = dx * ux + dy * uy + dz * uz;
    var zv = dx * fx + dy * fy + dz * fz;
    var t = Math.tan(cam.fov * Math.PI / 360);
    var aspect = W / H;
    var nx = xv / (zv * t * aspect);
    var ny = yv / (zv * t);
    return { x: (nx * 0.5 + 0.5) * W, y: (1 - (ny * 0.5 + 0.5)) * H };
  }

  var ORBIT_ANCHOR = [0.04, 1.02, 0.08];
  var ORBIT_WORLD_R = 1.15;
  var HEAD_WORLD = [0.02, 1.06, 0.10];

  // Writes --ml-orb-x / -y / -r (pixels) so CSS can hang the 2D sun,
  // halftone and orbit groups on the head without hard-coded percentages.
  function measureOrbits(el) {
    var W = window.innerWidth, H = window.innerHeight;
    var cam = cameraFor(W / Math.max(1, H));
    var a = projectPoint(ORBIT_ANCHOR, cam, W, H);
    var b = projectPoint([ORBIT_ANCHOR[0] + ORBIT_WORLD_R, ORBIT_ANCHOR[1], ORBIT_ANCHOR[2]], cam, W, H);
    var R = Math.max(80, Math.abs(b.x - a.x));
    el.style.setProperty('--ml-orb-x', a.x.toFixed(1) + 'px');
    el.style.setProperty('--ml-orb-y', a.y.toFixed(1) + 'px');
    el.style.setProperty('--ml-orb-r', R.toFixed(1) + 'px');
    return cam;
  }

  /* ---------------------------------------------------------- */
  /* 2D orbits — concentric groups stacked vertically            */
  /*   .ml-orb--top   small, above-right of the crown            */
  /*   .ml-orb--head  large, around the head / brain             */
  /*   .ml-orb--base  medium, around the bust below              */
  /*   .ml-orb--front one arc + beads crossing IN FRONT          */
  /* ---------------------------------------------------------- */
  function circle(cx, cy, r, cls, extra) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="' + cls + '"' +
      (extra ? ' ' + extra : '') + '/>';
  }
  function arc(cx, cy, r, a0, a1, cls) {
    var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    var large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    return '<path class="' + cls + '" d="M' + svg(x0) + ' ' + svg(y0) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + svg(x1) + ' ' + svg(y1) + '"/>';
  }
  function bead(cx, cy, r, a, cls) {
    return '<circle cx="' + svg(cx + r * Math.cos(a)) + '" cy="' + svg(cy + r * Math.sin(a)) + '" r="' + (r === 0 ? 6 : 5.5) + '" class="' + cls + '"/>';
  }

  function orbitsMarkup(skin) {
    var beadsHead = '';
    if (skin === 'white') {
      beadsHead = '<circle cx="500" cy="100" r="6.5" class="ml-o-bead ml-o-bead--magenta"/>' +
        '<circle cx="140" cy="700" r="5" class="ml-o-bead"/>' +
        '<circle cx="800" cy="880" r="4" class="ml-o-bead ml-o-bead--soft"/>';
    } else {
      beadsHead = '<circle cx="500" cy="100" r="6.5" class="ml-o-bead ml-o-bead--2"/>' +
        '<circle cx="140" cy="700" r="5" class="ml-o-bead"/>' +
        '<circle cx="800" cy="880" r="4" class="ml-o-bead ml-o-bead--soft"/>';
    }

    var headSpin =
      '<g class="ml-orb-spin ml-orb-spin--head">' +
        circle(500, 500, 442, 'ml-o-faint', 'stroke-dasharray="3 11"') +
        beadsHead +
      '</g>';

    var head =
      '<svg class="ml-orb ml-orb--head" viewBox="0 0 1000 1000" aria-hidden="true">' +
        '<g class="ml-orb-draw">' +
          circle(500, 500, 388, 'ml-o-solid ml-o-draw', 'pathLength="1"') +
          circle(500, 500, 324, 'ml-o-thin ml-o-draw', 'pathLength="1"') +
          circle(500, 500, 252, 'ml-o-dash') +
          arc(500, 500, 388, 2.42, 3.36, 'ml-o-accent') +
        '</g>' +
        headSpin +
      '</svg>';

    var topSpin = '<g class="ml-orb-spin ml-orb-spin--top">' +
        circle(500, 500, 396, 'ml-o-faint', 'stroke-dasharray="2 9"') +
        '<circle cx="500" cy="104" r="5" class="ml-o-bead ml-o-bead--2"/>' +
      '</g>';
    var top =
      '<svg class="ml-orb ml-orb--top" viewBox="0 0 1000 1000" aria-hidden="true">' +
        '<g class="ml-orb-draw">' +
          circle(500, 500, 390, 'ml-o-solid ml-o-draw', 'pathLength="1"') +
          circle(500, 500, 300, 'ml-o-thin ml-o-draw', 'pathLength="1"') +
          circle(500, 500, 205, 'ml-o-dash') +
        '</g>' + topSpin +
      '</svg>';

    var baseSpin = '<g class="ml-orb-spin ml-orb-spin--base">' +
        circle(500, 500, 430, 'ml-o-faint', 'stroke-dasharray="2 10"') +
        '<circle cx="500" cy="70" r="5" class="ml-o-bead"/>' +
        '<circle cx="930" cy="500" r="4" class="ml-o-bead ml-o-bead--soft"/>' +
      '</g>';
    var base =
      '<svg class="ml-orb ml-orb--base" viewBox="0 0 1000 1000" aria-hidden="true">' +
        '<g class="ml-orb-draw">' +
          circle(500, 500, 410, 'ml-o-solid ml-o-draw', 'pathLength="1"') +
          circle(500, 500, 330, 'ml-o-thin ml-o-draw', 'pathLength="1"') +
          circle(500, 500, 240, 'ml-o-dash') +
          arc(500, 500, 330, 0.5, 1.5, 'ml-o-accent') +
        '</g>' + baseSpin +
      '</svg>';

    var frontSpin = '<g class="ml-orb-spin ml-orb-spin--front">' +
        '<circle cx="500" cy="76" r="7" class="ml-o-bead ml-o-bead--2"/>' +
        '<circle cx="500" cy="924" r="4" class="ml-o-bead ml-o-bead--soft"/>' +
      '</g>';
    var front =
      '<svg class="ml-orb ml-orb--front" viewBox="0 0 1000 1000" aria-hidden="true">' +
        arc(500, 500, 470, 0.42, 1.18, 'ml-o-front') +
        arc(500, 500, 470, 3.62, 4.12, 'ml-o-front ml-o-front--soft') +
        frontSpin +
      '</svg>';

    return { back: top + head + base, front: front };
  }

  /* ---------------------------------------------------------- */
  /* 2D background art (built in JS so it stays theme-aware)     */
  /* ---------------------------------------------------------- */
  function skyArt(skin) {
    if (skin === 'white') {
      return '' +
        '<svg class="ml-film-waves" viewBox="0 0 1600 420" preserveAspectRatio="none" aria-hidden="true">' +
          '<path d="M-40 190 C 220 140 360 230 600 188 S 920 120 1140 180 S 1440 232 1660 168"/>' +
          '<path d="M-40 250 C 220 206 380 288 620 248 S 930 186 1160 244 S 1450 282 1660 232"/>' +
          '<path d="M-40 308 C 260 268 420 342 700 302 S 1020 248 1260 300 S 1500 330 1660 292"/>' +
        '</svg>';
    }
    return '';
  }

  /* ---------------------------------------------------------- */
  /* Film markup                                                */
  /* ---------------------------------------------------------- */
  function filmHTML(skin) {
    var S = SKINS[skin];
    var orb = orbitsMarkup(skin);
    var meta = S.meta.map(function (m) { return '<span>' + m + '</span>'; }).join('');
    return '' +
      '<div class="ml-film-sky" aria-hidden="true">' +
        '<div class="ml-film-sky-glow"></div>' +
        '<div class="ml-film-sky-grid"></div>' +
        '<div class="ml-film-sky-band"><i></i><i></i><i></i></div>' +
        '<div class="ml-film-disc"><i class="ml-film-disc-ring"></i></div>' +
        '<div class="ml-film-halftone"></div>' +
        '<div class="ml-film-floor"></div>' +
        skyArt(skin) +
        '<div class="ml-film-halo"></div>' +
      '</div>' +
      '<div class="ml-film-orbits" aria-hidden="true">' + orb.back + '</div>' +
      '<div class="ml-film-poster-wrap" aria-hidden="true"><img class="ml-film-poster" alt="" decoding="async"></div>' +
      '<video class="ml-film-cine" aria-hidden="true" muted playsinline preload="auto" tabindex="-1"></video>' +
      '<canvas class="ml-film-canvas" aria-hidden="true"></canvas>' +
      '<div class="ml-film-orbits ml-film-orbits--front" aria-hidden="true">' + orb.front + '</div>' +
      '<div class="ml-film-impact" aria-hidden="true"></div>' +
      '<div class="ml-film-scrim" aria-hidden="true"></div>' +
      '<div class="ml-film-copy">' +
        '<div class="ml-film-kicker"><i></i><span>' + S.kicker + '</span><b>' + S.kickerB + '</b></div>' +
        '<h1 class="ml-film-title">' +
          '<span class="ml-film-line"><span class="ml-film-word">MEMORY</span></span>' +
          '<span class="ml-film-line"><span class="ml-film-word ml-film-word--accent">LAB</span></span>' +
        '</h1>' +
        '<p class="ml-film-cn">' + S.cn + '</p>' +
      '</div>' +
      '<div class="ml-film-meta" aria-hidden="true">' + meta + '</div>' +
      '<button class="ml-film-enter" type="button"><span>' + S.enter + '</span><i></i></button>' +
      '<button class="ml-film-skip" type="button">' + S.skip + '</button>' +
      '<div class="ml-film-frame" aria-hidden="true"></div>' +
      '<div class="ml-film-vignette" aria-hidden="true"></div>' +
      '<div class="ml-film-grain" aria-hidden="true"></div>' +
      '<div class="ml-film-flash" aria-hidden="true"></div>' +
      '<div class="ml-film-curtain" aria-hidden="true"><i></i><i></i></div>';
  }

  /* ---------------------------------------------------------- */
  /* WEBGL — marble bust, blue brain, broken crown              */
  /* ---------------------------------------------------------- */

  var SCENES = {
    black: {
      exposure: 1.1,
      key: [0xfff1e0, 2.6], rim: [0x92b6ff, 2.7], fill: [0x9aa4c0, 0.45],
      brain: { color: 0x2a55ff, emissive: 0x0a24b8, emi: 0.2, glow: 0x4a7dff, light: 2.4 },
      dust: 0
    },
    white: {
      exposure: 1.08,
      key: [0xfff4e6, 2.5], rim: [0x7fe6ff, 2.6], fill: [0xa8c8e8, 0.5],
      brain: { color: 0x2458ff, emissive: 0x0a2bd0, emi: 0.22, glow: 0x53c8ff, light: 2.5 },
      dust: 0
    }
  };

  // deterministic value-noise (used for brain gyri, plates, marble cracks)
  function makeNoise() {
    function hash(x, y, z) {
      var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }
    function sm(t) { return t * t * (3 - 2 * t); }
    function noise(x, y, z) {
      var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      var xf = x - xi, yf = y - yi, zf = z - zi;
      var u = sm(xf), v = sm(yf), w = sm(zf);
      var c000 = hash(xi, yi, zi), c100 = hash(xi + 1, yi, zi);
      var c010 = hash(xi, yi + 1, zi), c110 = hash(xi + 1, yi + 1, zi);
      var c001 = hash(xi, yi, zi + 1), c101 = hash(xi + 1, yi, zi + 1);
      var c011 = hash(xi, yi + 1, zi + 1), c111 = hash(xi + 1, yi + 1, zi + 1);
      var x00 = c000 + (c100 - c000) * u, x10 = c010 + (c110 - c010) * u;
      var x01 = c001 + (c101 - c001) * u, x11 = c011 + (c111 - c011) * u;
      var y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
      return y0 + (y1 - y0) * w;
    }
    function fbm(x, y, z, oct) {
      var s = 0, a = 0.5, f = 1;
      oct = oct || 3;
      for (var i = 0; i < oct; i++) { s += a * noise(x * f, y * f, z * f); a *= 0.5; f *= 2.07; }
      return s;
    }
    function ridge(x, y, z, oct) {
      var s = 0, a = 1, f = 1, norm = 0;
      oct = oct || 2;
      for (var i = 0; i < oct; i++) {
        var v = noise(x * f, y * f, z * f);
        var r = 1 - Math.abs(2 * v - 1);
        s += a * r * r; norm += a; a *= 0.5; f *= 2.1;
      }
      return s / norm;
    }
    return { noise: noise, fbm: fbm, ridge: ridge };
  }
  var N = makeNoise();

  // Yield to the compositor between heavy WebGL setup steps so the pre-roll
  // poster/title keep animating and controls stay responsive even on a cold
  // start. (fallback to a timer when rAF is throttled in a background tab)
  function nextBeat() {
    return new Promise(function (res) {
      var done = false;
      function go() { if (done) return; done = true; res(); }
      try { requestAnimationFrame(function () { setTimeout(go, 0); }); } catch (e) {}
      setTimeout(go, 60);
    });
  }

  var assetsPromise = null;
  function fetchModel() {
    return fetch(MODEL_URL, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('model ' + r.status);
      return r.arrayBuffer();
    });
  }
  function loadAssets() {
    if (assetsPromise) return assetsPromise;
    // the <head> hint may already have started this download; reuse it when available
    var early = window.__mlFilmPreload && window.__mlFilmPreload.model;
    var modelP = early ? early.then(function (buf) { return buf || fetchModel(); }) : fetchModel();
    assetsPromise = Promise.all([
      import(THREE_URL),
      import(GLTF_URL),
      import(BGU_URL),
      modelP
    ]).then(function (res) {
      return { THREE: res[0], GLTFLoader: res[1].GLTFLoader, mergeVertices: res[2].mergeVertices, model: res[3] };
    });
    return assetsPromise;
  }

  function makeEnvTexture(THREE) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#1b1c22'); grad.addColorStop(0.5, '#141518'); grad.addColorStop(1, '#070708');
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
    function soft(x, y, rx, ry, col, a) {
      g.save(); g.translate(x * 1024, y * 512); g.scale(rx * 1024, ry * 512);
      var rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = a; g.fillStyle = rg; g.fillRect(-1, -1, 2, 2); g.restore();
    }
    soft(0.24, 0.26, 0.30, 0.32, '#fff1da', 0.95);
    soft(0.72, 0.34, 0.16, 0.42, '#6fa9ff', 0.85);
    soft(0.55, 0.62, 0.35, 0.18, '#243245', 0.7);
    soft(0.90, 0.20, 0.12, 0.22, '#ffd9b0', 0.35);
    var tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function dotTexture(THREE, stops) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    (stops || [[0, 'rgba(120,170,255,.9)'], [0.35, 'rgba(60,110,255,.45)'], [1, 'rgba(0,0,0,0)']]).forEach(function (s) {
      rg.addColorStop(s[0], s[1]);
    });
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  var MARBLE_FRAGMENT_CHUNK = '#include <color_fragment>\n' +
    'float vn = mlFbm(vObjPos * 1.9 + vec3(3.1, 1.7, 9.2));\n' +
    'float vein = smoothstep(0.54, 0.76, vn);\n' +
    'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.87, 0.85, 0.81), vein * 0.42);\n' +
    'diffuseColor.rgb *= 0.955 + 0.09 * mlFbm(vObjPos * 8.0);';

  function marbleMaterial(THREE, withClip) {
    var mat = new THREE.MeshPhysicalMaterial({
      color: 0xf2ece0,
      roughness: 0.46,
      metalness: 0.0,
      clearcoat: 0.32,
      clearcoatRoughness: 0.36,
      envMapIntensity: 1.0,
      side: THREE.DoubleSide
    });
    mat.onBeforeCompile = function (shader) {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;\nvarying vec3 vObjNrm;');
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position;\nvObjNrm = normal;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;\nvarying vec3 vObjNrm;\n' +
        'float mlHash(vec3 p){ p = fract(p*0.3183099+vec3(.1,.2,.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n' +
        'float mlNoise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(mlHash(i+vec3(0,0,0)),mlHash(i+vec3(1,0,0)),f.x),mix(mlHash(i+vec3(0,1,0)),mlHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(mlHash(i+vec3(0,0,1)),mlHash(i+vec3(1,0,1)),f.x),mix(mlHash(i+vec3(0,1,1)),mlHash(i+vec3(1,1,1)),f.x),f.y),f.z); }\n' +
        'float mlFbm(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*mlNoise(p); a*=0.5; p*=2.03; } return s; }');
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', MARBLE_FRAGMENT_CHUNK);
    };
    return mat;
  }

  // jagged broken-marble slab
  function slabGeo(THREE, rnd, size) {
    var shape = new THREE.Shape();
    var n = 5 + Math.floor(rnd() * 3);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
      var r = size * (0.55 + rnd() * 0.55);
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    var g = new THREE.ExtrudeGeometry(shape, {
      depth: size * (0.3 + rnd() * 0.2), steps: 1,
      bevelEnabled: true, bevelThickness: size * 0.08, bevelSize: size * 0.07, bevelSegments: 1
    });
    g.center();
    g.rotateX(Math.PI / 2);
    var p = g.attributes.position;
    for (var j = 0; j < p.count; j++) {
      p.setY(j, p.getY(j) + (N.noise(p.getX(j) * 11, 2.2, p.getZ(j) * 11) - 0.5) * size * 0.22);
    }
    g.computeVertexNormals();
    return g;
  }

  // procedural blue brain: two hemispheres of ridged gyri (weighted voronoi)
  // + cerebellum + stem. Returns { group, materials, geometries, textures }.
  function buildBrain(THREE, mergeVertices, cfg) {
    var group = new THREE.Group();
    var mats = [], geos = [], texs = [];

    var mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(cfg.color),
      vertexColors: true,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.22,
      emissive: new THREE.Color(cfg.emissive),
      emissiveIntensity: cfg.emi,
      envMapIntensity: 0.85
    });
    mats.push(mat);
    var matPlain = mat.clone();
    matPlain.vertexColors = false;
    mats.push(matPlain);

    function mkRng(seed0) { var s = seed0; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
    function sphereSites(n, seed0) {
      var rnd = mkRng(seed0), out = [];
      for (var i = 0; i < n; i++) {
        var u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, sr = Math.sqrt(1 - u * u);
        out.push({ x: sr * Math.cos(th), y: u, z: sr * Math.sin(th), w: 0.8 + rnd() * 0.45 });
      }
      return out;
    }
    var sites = sphereSites(420, 4217);
    var SITES = sites.length;

    for (var si = 0; si < 2; si++) {
      var side = si === 0 ? -1 : 1;
      var g = new THREE.IcosahedronGeometry(1, 5);
      g.deleteAttribute('normal'); g.deleteAttribute('uv');
      g = mergeVertices(g, 1e-4);
      var p = g.attributes.position;
      var col = new Float32Array(p.count * 3);
      for (var i = 0; i < p.count; i++) {
        var ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i);
        var w1 = N.noise(ux * 2.3 + 3.1 + side, uy * 2.3 + 7.7, uz * 2.3 + 1.3) - 0.5;
        var w2 = N.noise(ux * 2.3 + 13.1, uy * 2.3 + 2.2 + side, uz * 2.3 + 5.4) - 0.5;
        var w3 = N.noise(ux * 2.3 + 21.4, uy * 2.3 + 17.7, uz * 2.3 + 9.9) - 0.5;
        var dx = ux + w1 * 0.34, dy = uy + w2 * 0.34, dz = uz + w3 * 0.34;
        var dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
        var d1 = 9, d2 = 9;
        for (var s = 0; s < SITES; s++) {
          var st = sites[s];
          var dist = Math.hypot(dx - st.x, dy - st.y, dz - st.z) / st.w;
          if (dist < d1) { d2 = d1; d1 = dist; } else if (dist < d2) { d2 = dist; }
        }
        var edge = (d2 - d1 - 0.006) / 0.038;
        edge = edge < 0 ? 0 : (edge > 1 ? 1 : edge);
        edge = edge * edge * (3 - 2 * edge);
        var fine = N.ridge(dx * 6.4 + 5, dy * 6.4 + 9, dz * 6.4 + 2, 2) - 0.42;
        var disp = 1 + 0.16 * (edge - 0.56) * 1.5 + 0.16 * 0.22 * fine;
        var fz = Math.max(0, uz);
        var temporal = 1 + 0.10 * Math.exp(-Math.pow((uy + 0.18) / 0.24, 2));
        var sx = 0.295 * (1 - 0.10 * fz) * temporal, sy = 0.30, sz = 0.43;
        var xr = ux * sx * disp + side * 0.156;
        var yr = uy * sy * disp;
        var zr = uz * sz * disp;
        var wall = 0.009 + 0.007 * N.noise(uy * 6.5 + side * 2.1, uz * 6.5 + 4.3, 7.1);
        var m = side * xr;
        if (m < wall) xr = side * (wall + (m - wall) * 0.06);
        p.setXYZ(i, xr, yr, zr);
        var shade = 0.15 + 0.85 * Math.pow(edge, 0.8);
        col[i * 3] = shade * 0.92; col[i * 3 + 1] = shade * 0.96; col[i * 3 + 2] = shade;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      geos.push(g);
      group.add(new THREE.Mesh(g, mat));
    }

    // cerebellum: two small lobes with horizontal folia
    var csites = sphereSites(54, 991);
    for (var ci = 0; ci < 2; ci++) {
      var cside = ci === 0 ? -1 : 1;
      var cg = new THREE.IcosahedronGeometry(1, 5);
      cg.deleteAttribute('normal'); cg.deleteAttribute('uv');
      cg = mergeVertices(cg, 1e-4);
      var cp = cg.attributes.position;
      for (var k = 0; k < cp.count; k++) {
        var cx = cp.getX(k), cy = cp.getY(k), cz = cp.getZ(k);
        var cdx = cx + (N.noise(cx * 3 + 1, cy * 3 + 5, cz * 3 + 9) - 0.5) * 0.3;
        var cdy = cy + (N.noise(cx * 3 + 7, cy * 3 + 2, cz * 3 + 4) - 0.5) * 0.3;
        var cdz = cz + (N.noise(cx * 3 + 11, cy * 3 + 8, cz * 3 + 6) - 0.5) * 0.3;
        var cdl = Math.hypot(cdx, cdy, cdz); cdx /= cdl; cdy /= cdl; cdz /= cdl;
        var cd1 = 9, cd2 = 9;
        for (var q = 0; q < csites.length; q++) {
          var cst = csites[q];
          var cdist = Math.hypot(cdx - cst.x, cdy - cst.y, cdz - cst.z) / cst.w;
          if (cdist < cd1) { cd2 = cd1; cd1 = cdist; } else if (cdist < cd2) { cd2 = cdist; }
        }
        var cedge = Math.max(0, Math.min(1, (cd2 - cd1 - 0.012) / 0.07));
        cedge = cedge * cedge * (3 - 2 * cedge);
        var fold = Math.sin(cy * 34 + N.noise(cx * 2, cy * 2, cz * 2) * 6) * 0.5 + 0.5;
        var cdisp = 1 + 0.11 * (cedge - 0.55) * 1.4 + 0.035 * (fold - 0.5);
        cp.setXYZ(k, cx * 0.19 * cdisp + cside * 0.12, cy * 0.135 * cdisp - 0.30, cz * 0.17 * cdisp - 0.31);
      }
      cg.computeVertexNormals();
      geos.push(cg);
      group.add(new THREE.Mesh(cg, matPlain));
    }
    var stemGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.34, 14, 1, true);
    geos.push(stemGeo);
    var stem = new THREE.Mesh(stemGeo, matPlain);
    stem.position.set(0, -0.4, -0.18);
    stem.rotation.x = 0.25;
    group.add(stem);

    // glow sprite + point light
    var gtex = dotTexture(THREE);
    texs.push(gtex);
    var glowMat = new THREE.SpriteMaterial({
      map: gtex, color: cfg.glow, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    mats.push(glowMat);
    var glow = new THREE.Sprite(glowMat);
    glow.scale.set(2.6, 2.6, 1);
    glow.position.set(0.02, 1.06, -0.05);
    group.add(glow);

    group.position.set(0.02, 1.02, 0.10);
    group.rotation.x = 0.1;
    group.rotation.z = 0.03;

    return { group: group, mats: mats, geos: geos, texs: texs, glowMat: glowMat, glow: glow };
  }

  async function createScene(mods, canvas, skin, cam, impact) {
    var THREE = mods.THREE, GLTFLoader = mods.GLTFLoader, mergeVertices = mods.mergeVertices;
    var cfg = SCENES[skin] || SCENES.black;
    var impactEl = impact || null;
    // Performance knobs. Defaults are tuned for smoothness on HiDPI GPUs: the
    // 3D layer renders at a saner pixel ratio and steps down automatically if
    // frames still run long. The query overrides are for profiling only.
    var QS = {};
    try {
      var qsp = new URLSearchParams(location.search);
      QS = { q: qsp.get('filmq'), adapt: qsp.get('filmadapt'), aa: qsp.get('filmaa'), lite: qsp.get('filmlite') };
    } catch (e) {}
    var DPR_CAP = 1.25;
    if (QS.q) {
      var fq = parseFloat(QS.q);
      if (fq >= 0.6 && fq <= 3) DPR_CAP = fq;
    } else {
      // HiDPI screens get a lower 3D pixel ratio by default (CSS/text stay
      // native): a slightly softer 3D layer in motion looks far better than a
      // stuttering one; adaptive quality lowers it further if needed.
      var nativeDpr = window.devicePixelRatio || 1;
      DPR_CAP = nativeDpr > 1.4 ? 1.0 : Math.min(nativeDpr, 1.25);
    }
    // Keep the 3D fill cost roughly constant on big desktop windows too: no
    // point shading 5 megapixels for a six-second shot on an integrated GPU.
    // 1.3 MP ≈ 1440×900, even if the CSS window is 1920×1080 or 2560×1440.
    var PIXEL_BUDGET = 1300000;
    var ADAPT = QS.adapt !== '0';
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas, antialias: QS.aa !== '0', alpha: true, powerPreference: 'high-performance',
        // only for the offline poster capture (?filmposter=1): lets us read the
        // transparent framebuffer back as PNG without a compositor round-trip
        preserveDrawingBuffer: /[?&]filmposter=1/.test(location.search)
      });
    } catch (e) { return Promise.reject(e); }
    renderer.setClearAlpha(0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = cfg.exposure;
    renderer.localClippingEnabled = true;

    await nextBeat();

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(cam.fov, 1, 0.1, 80);
    var disposables = { geos: [], mats: [], texs: [], envRT: null, renderer: renderer };

    // environment
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envTex = makeEnvTexture(THREE);
    var envRT = pmrem.fromEquirectangular(envTex);
    scene.environment = envRT.texture;
    disposables.envRT = envRT;
    disposables.texs.push(envTex);
    pmrem.dispose();

    // lights: warm key upper-left, cool rim right/back, low fill
    await nextBeat();
    var key = new THREE.DirectionalLight(cfg.key[0], cfg.key[1]);
    key.position.set(-3.2, 3.4, 4.2);
    scene.add(key);
    var rim = new THREE.DirectionalLight(cfg.rim[0], cfg.rim[1]);
    rim.position.set(4.0, 1.2, -3.0);
    scene.add(rim);
    var fill = new THREE.DirectionalLight(cfg.fill[0], cfg.fill[1]);
    fill.position.set(2.5, -0.5, 4.0);
    scene.add(fill);
    scene.add(new THREE.HemisphereLight(0xcfd6e6, 0x0b0d12, 0.36));

    var root = new THREE.Group();
    scene.add(root);

    return new GLTFLoader().parseAsync(mods.model, '').then(async function (gltf) {
      var mesh = gltf.scene.getObjectByProperty('isMesh', true);
      if (!mesh) throw new Error('no mesh in model');
      var geo = mesh.geometry;
      // bake: upright, facing +Z, turned a touch toward the title on the left
      geo.rotateZ(Math.PI);
      geo.rotateY(Math.PI);
      geo.rotateY(-0.15);
      disposables.geos.push(geo);

      // --- clipping planes: break the cranial vault open ---
      var tri = function (A, B, C) {
        var a = new THREE.Vector3(A[0], A[1], A[2]);
        var b = new THREE.Vector3(B[0], B[1], B[2]);
        var c = new THREE.Vector3(C[0], C[1], C[2]);
        var n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
        if (n.y < 0) n.negate();
        var d = n.dot(a);
        return new THREE.Plane(n.negate(), d);
      };
      var cuts = [
        [[-0.42, 1.10, 0.10], [0.02, 0.94, 0.44], [0.38, 0.92, -0.30]],
        [[0.25, 0.95, 0.35], [0.58, 0.82, 0.12], [0.42, 0.98, -0.28]],
        [[0.28, 0.98, 0.38], [0.46, 0.90, 0.30], [0.36, 1.02, 0.10]]
      ];
      var clipPlanes = cuts.map(function (c) { return tri(c[0], c[1], c[2]); });
      // The cut planes start fully "open" (shifted far above the head) so the
      // first frame shows the statue intact. At the burst they snap down to
      // their cut position and the cranial vault opens in ~0.1 s.
      var CLIP_OPEN = 2.8;
      clipPlanes.forEach(function (p) { p._cut = p.constant; p.constant = p._cut + CLIP_OPEN; });

      var statueMat = marbleMaterial(THREE, true);
      statueMat.clippingPlanes = clipPlanes;
      statueMat.clipShadows = true;
      disposables.mats.push(statueMat);
      var statue = new THREE.Mesh(geo, statueMat);
      root.add(statue);

      await nextBeat();

      // dark cranial cavity behind the brain: any gap reads as depth
      var cavMat = new THREE.MeshBasicMaterial({ color: 0x070c24 });
      disposables.mats.push(cavMat);
      var cavGeo = new THREE.SphereGeometry(0.5, 32, 24);
      disposables.geos.push(cavGeo);
      var cav = new THREE.Mesh(cavGeo, cavMat);
      cav.position.set(0.02, 0.93, 0.02);
      cav.scale.set(0.95, 0.80, 0.85);
      cav.visible = false;
      root.add(cav);

      // blue brain
      var brain = buildBrain(THREE, mergeVertices, cfg.brain);
      root.add(brain.group);
      disposables.geos = disposables.geos.concat(brain.geos);
      disposables.mats = disposables.mats.concat(brain.mats);
      disposables.texs = disposables.texs.concat(brain.texs);

      var brainLight = new THREE.PointLight(cfg.brain.glow, cfg.brain.light, 4.5);
      brainLight.position.set(0.02, 1.15, 0.35);
      root.add(brainLight);
      brainLight.intensity = 0;
      brain.group.visible = false;
      // halo sits on the brain itself, not above the crown
      brain.glow.position.set(0.0, 0.06, -0.08);

      await nextBeat();

      // --- skull-cap chunks: assembled over the vault, then blown apart ---
      var shardMat = marbleMaterial(THREE, false);
      disposables.mats.push(shardMat);
      var seed = 7919;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      var CAP_C = { x: 0.02, y: 0.90, z: 0.06 };
      var capPieces = [];
      var capDefs = [];
      // lower ring (8) hugging the cut, upper crown (5) closing the dome
      for (var cj = 0; cj < 8; cj++) {
        capDefs.push({ a: (cj / 8) * Math.PI * 2 + 0.24 + (rnd() - 0.5) * 0.22, phi: 1.10 + (rnd() - 0.5) * 0.14, size: 0.18 + rnd() * 0.04, ring: 0 });
      }
      for (var ck = 0; ck < 5; ck++) {
        capDefs.push({ a: (ck / 5) * Math.PI * 2 + 0.58 + (rnd() - 0.5) * 0.2, phi: 0.50 + (rnd() - 0.5) * 0.13, size: 0.155 + rnd() * 0.04, ring: 1 });
      }
      capDefs.forEach(function (d) {
        var sinp = Math.sin(d.phi), cosp = Math.cos(d.phi);
        // start: a shard sitting on the dome of the skull, covering the vault
        var start = new THREE.Vector3(
          CAP_C.x + 0.34 * sinp * Math.cos(d.a) * 1.03,
          CAP_C.y + 0.40 * cosp * 1.03,
          CAP_C.z + 0.38 * sinp * Math.sin(d.a) * 1.03
        );
        // end: spinning out to a loose orbit around the exposed brain
        var target = new THREE.Vector3(
          CAP_C.x + Math.cos(d.a) * (0.72 + rnd() * 0.34) + (d.ring ? 0.05 : 0),
          d.ring ? (1.42 + rnd() * 0.36) : (1.02 + rnd() * 0.44),
          CAP_C.z + Math.sin(d.a) * (0.60 + rnd() * 0.34) + 0.08
        );
        var g = slabGeo(THREE, rnd, d.size);
        disposables.geos.push(g);
        var m = new THREE.Mesh(g, shardMat);
        m.position.copy(start);
        m.rotation.set((rnd() - 0.5) * 0.9, -d.a + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.9);
        m.visible = false;
        root.add(m);
        capPieces.push({
          mesh: m, start: start, target: target,
          rot0: [m.rotation.x, m.rotation.y, m.rotation.z],
          spin: [(rnd() - 0.5) * 8.5, (rnd() - 0.5) * 9.5, (rnd() - 0.5) * 8.5],
          slowSpin: [(rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.7],
          delay: rnd() * 0.10,
          dur: 0.82 + rnd() * 0.44,
          arc: 0.06 + rnd() * 0.17,
          drift: [rnd() * 6.28, 0.018 + rnd() * 0.032, rnd() * 6.28],
          dir: { x: Math.cos(d.a), z: Math.sin(d.a) }
        });
      });

      // ---- sizing / camera ----
      var W = 1, H = 1;
      var curCam = cam;
      var dprScale = 1;
      var filmEl = canvas.closest ? canvas.closest('.ml-film') : null;
      // Very large CSS windows also pay for compositing big 2D layers; use the
      // lighter decoration set there from the start.
      var bigWindow = !QS.q && (window.innerWidth * window.innerHeight > 2600000);
      if ((QS.lite === '1' || bigWindow) && filmEl) filmEl.classList.add('is-lite');
      function applyPixelRatio() {
        var base = Math.min(window.devicePixelRatio || 1, DPR_CAP);
        if (!QS.q) base = Math.min(base, Math.sqrt(PIXEL_BUDGET / Math.max(1, W * H)));
        var ratio = Math.max(0.55, base * dprScale);
        renderer.setPixelRatio(ratio);
        renderer.setSize(W, H, false);
      }
      function applyCamera(c) {
        curCam = c;
        camera.fov = c.fov;
        camera.position.set(c.lookX, c.camY, c.dist);
        camera.lookAt(c.lookX, c.lookY, 0);
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
      }
      function resize(c) {
        W = Math.max(1, window.innerWidth);
        H = Math.max(1, window.innerHeight);
        applyPixelRatio();
        applyCamera(c || curCam);
      }
      resize(cam);
      W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();

      // pointer parallax (rotates the whole bust slightly; camera stays fixed
      // so the 2D orbit anchor computed in layout() stays glued to the head)
      var px = 0, py = 0, tx = 0, ty = 0;
      function onPointer(e) {
        tx = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1);
        ty = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1);
      }
      window.addEventListener('pointermove', onPointer, { passive: true });

      var raf = 0, started = false, startAt = 0, frozenT = null, paused = false;
      function onVis() { paused = document.hidden; }
      document.addEventListener('visibilitychange', onVis);

      // pivot = the head / brain anchor used by the 2D orbits; scaling the
      // bust around it makes the push-in read as a camera move while the
      // rings, halo and halftone stay glued to the head.
      var PIVOT = new THREE.Vector3(ORBIT_ANCHOR[0], ORBIT_ANCHOR[1], ORBIT_ANCHOR[2]);
      var lastT = 0;
      function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
      function smoothstep(a, b, x) { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); }
      function easeInOutCubic(x) { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
      function easeOutCubic(x) { x = clamp01(x); return 1 - Math.pow(1 - x, 3); }

      // Smooth time dilation: speed eases from 1× to SLOW_RATE over 655 ms so
      // the explosion visibly decelerates into slow motion instead of hitting
      // a velocity kink at a fixed instant (which read as a stutter).
      function warpTime(t) {
        var a = TIMELINE.slowIn, b = TIMELINE.slowIn + 0.55;
        if (t <= a) return t;
        if (t <= b) {
          var u = (t - a) / (b - a);
          return a + (b - a) * (u - (1 - SLOW_RATE) * (u * u * u - 0.5 * u * u * u * u));
        }
        return a + (b - a) * (1 - (1 - SLOW_RATE) * 0.5) + (t - b) * SLOW_RATE;
      }

      function applyTimeline(t) {
        lastT = t;
        var burstT = t - TIMELINE.burst;
        var slow = smoothstep(TIMELINE.slowIn, TIMELINE.slowFull, t);
        // physics clock: real time through the burst, then eased down to 0.34×
        var warp = warpTime(t);
        var tw = Math.max(0, warp - TIMELINE.burst);

        px += (tx - px) * 0.06;
        py += (ty - py) * 0.06;

        // ---- dolly-in: velocity-continuous Hermite push (see cameraScale):
        // 0.90 → 1.00 at the burst → 1.12 at slow-in → 1.50 at the end. No
        // stop or lunge at the burst / slow-motion joins; a tiny breathing
        // layer only in the slow-motion section.
        var s = cameraScale(t);
        s += 0.006 * Math.sin(t * 0.9) * slow;

        // impact micro-shake — sine terms + a short ramp-in so the camera
        // never pops to a non-zero offset on the frame of the burst.
        var shake = burstT >= 0 ? Math.exp(-burstT / 0.13) * clamp01(burstT / 0.018) : 0;
        var shx = Math.sin(burstT * 62) * 0.022 * shake;
        var shy = Math.sin(burstT * 53) * 0.015 * shake;

        root.scale.setScalar(s);
        root.position.set(
          PIVOT.x * (1 - s) + shx + px * 0.035,
          PIVOT.y * (1 - s) + shy + Math.sin(t * 0.5) * 0.010 - py * 0.02,
          PIVOT.z * (1 - s)
        );
        root.rotation.y = px * 0.075 + Math.sin(t * 0.27) * 0.010 + Math.sin(burstT * 46) * 0.012 * shake;
        root.rotation.x = -0.018 + py * 0.03;
        root.rotation.z = 0.010;

        // ---- cranial vault: intact until the burst, then snaps open ----
        var open = burstT <= 0 ? 0 : easeOutCubic(clamp01(burstT / 0.095));
        for (var ci = 0; ci < clipPlanes.length; ci++) {
          clipPlanes[ci].constant = clipPlanes[ci]._cut + CLIP_OPEN * (1 - open);
        }

        // ---- blue brain + cavity + glow ----
        var showBrain = burstT >= 0;
        brain.group.visible = showBrain;
        cav.visible = showBrain;
        if (showBrain) {
          var reveal = smoothstep(0, 0.32, burstT);
          var slowPulse = Math.sin(warp * 1.25) * 0.5 + 0.5;
          brain.group.scale.setScalar(0.94 + 0.06 * easeOutCubic(reveal) + 0.018 * slowPulse * reveal);
          brain.group.rotation.y = 0.04 + Math.sin(warp * 0.42) * 0.085;
          brain.group.rotation.x = 0.10 + Math.sin(warp * 0.36 + 0.6) * 0.045;
          brain.group.rotation.z = 0.03 + Math.sin(warp * 0.29) * 0.025;
          brain.glowMat.opacity = reveal * (0.34 + 0.22 * slowPulse + 0.06 * Math.sin(warp * 1.7));
          var gs = 2.25 + 0.55 * reveal + 0.18 * slowPulse;
          brain.glow.scale.set(gs, gs, 1);
          brainLight.intensity = cfg.brain.light * (0.10 + 0.85 * reveal) * (0.90 + 0.20 * slowPulse);
          brainLight.position.set(0.02 + Math.sin(warp * 0.55) * 0.26, 1.13 + Math.sin(warp * 0.4) * 0.06, 0.36 + Math.cos(warp * 0.5) * 0.12);
          var emi = cfg.brain.emi * (0.55 + 0.85 * reveal + 0.85 * slow * (0.65 + 0.35 * slowPulse));
          for (var bi = 0; bi < brain.mats.length; bi++) {
            var bm = brain.mats[bi];
            if (bm && bm.emissiveIntensity !== undefined) bm.emissiveIntensity = emi;
          }
          renderer.toneMappingExposure = cfg.exposure + 0.055 * slow * (0.5 + 0.5 * Math.sin(warp * 0.9));
        } else {
          brain.glowMat.opacity = 0;
          brainLight.intensity = 0;
          renderer.toneMappingExposure = cfg.exposure;
        }
        // brief white-hot exposure kick on impact
        if (burstT >= 0) renderer.toneMappingExposure += 0.30 * Math.exp(-burstT / 0.12);

        // DOM impact flash + expanding ring anchored to the head anchor
        if (impactEl) {
          if (burstT >= 0) {
            var fl = Math.exp(-burstT / 0.16);
            var ringU = clamp01(burstT / 0.78);
            var ringE = 1 - Math.pow(1 - ringU, 3);
            impactEl.style.opacity = (0.98 * fl + 0.42 * Math.pow(1 - ringU, 2)).toFixed(3);
            impactEl.style.transform = 'translate(-50%,-50%) scale(' + (0.55 + 1.95 * ringE).toFixed(3) + ')';
          } else {
            impactEl.style.opacity = '0.001';
          }
        }

        // ---- skull-cap chunks: violent launch → deceleration → slow drift ----
        for (var i = 0; i < capPieces.length; i++) {
          var p = capPieces[i];
          p.mesh.visible = burstT >= 0;
          if (burstT < 0) continue;
          var u = clamp01((tw - p.delay) / p.dur);
          // non-linear burst: easeOutQuint / easeOutQuart, staggered delays.
          // Fast initial velocity, strong drag, then a slow post-burst turn.
          var ePos = 1 - Math.pow(1 - u, 4);
          var eKick = 1 - Math.pow(1 - u, 6);
          var eSpin = 1 - Math.pow(1 - u, 3);
          p.mesh.position.copy(p.start).lerp(p.target, ePos);
          p.mesh.position.y += p.arc * Math.sin(Math.PI * ePos);
          p.mesh.position.x += p.dir.x * 0.10 * eKick;
          p.mesh.position.z += p.dir.z * 0.10 * eKick;
          var sd = slow * (0.35 + 0.65 * u);
          p.mesh.position.x += Math.sin(warp * 0.52 + p.drift[0]) * p.drift[1] * sd;
          p.mesh.position.y += Math.cos(warp * 0.46 + p.drift[2]) * p.drift[1] * 0.7 * sd;
          p.mesh.position.z += Math.sin(warp * 0.44 + p.drift[0] * 1.7) * p.drift[1] * 0.6 * sd;
          p.mesh.rotation.x = p.rot0[0] + p.spin[0] * eSpin + warp * p.slowSpin[0] * 0.35 * slow;
          p.mesh.rotation.y = p.rot0[1] + p.spin[1] * eSpin + warp * p.slowSpin[1] * 0.35 * slow;
          p.mesh.rotation.z = p.rot0[2] + p.spin[2] * eSpin + warp * p.slowSpin[2] * 0.35 * slow;
        }
      }

      // Adaptive quality: only react to *sustained* slowness (median of a
      // window) and never during the first frames / hand-off, so an isolated
      // GC or first-use blip never triggers a costly resolution change.
      var perfSamples = [], perfLast = 0, perfLite = !!(filmEl && filmEl.classList.contains('is-lite'));
      function resetPerf() { perfSamples.length = 0; perfLast = 0; }
      function tuneQuality(now) {
        if (!ADAPT || frozenT !== null || !started) { resetPerf(); return; }
        if (document.visibilityState !== 'visible') { resetPerf(); return; }
        var dt = perfLast ? now - perfLast : 0;
        perfLast = now;
        if (!dt || dt > 120 || lastT < 0.40) return;
        perfSamples.push(dt);
        if (perfSamples.length < 18) return;
        var s = perfSamples.slice().sort(function (a, b) { return a - b; });
        var med = s[s.length >> 1];
        perfSamples.length = 0;
        if (med > 23) {
          if (dprScale > 0.58) {
            dprScale = Math.max(0.56, dprScale * 0.82);
            applyPixelRatio();
          } else if (!perfLite && filmEl) {
            perfLite = true;
            filmEl.classList.add('is-lite');
          }
        }
      }

      function frame(now) {
        if (!paused) {
          var t = frozenT !== null ? frozenT : (started ? Math.max(0, (now - startAt) / 1000) : 0);
          applyTimeline(t);
          renderer.render(scene, camera);
          tuneQuality(now);
        } else {
          perfLast = 0;
        }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      // Warm every shader and buffer behind the poster: draw one full explosion
      // frame, then reset to the intact first frame. The poster covers this
      // moment, so neither the hand-off nor the burst hits a first-use compile
      // or texture-upload hitch.
      await nextBeat();
      try { applyTimeline(1.20); renderer.render(scene, camera); } catch (e) {}
      try { applyTimeline(0); renderer.render(scene, camera); } catch (e) {}

      return {
        resize: function (c) { resize(c); },
        begin: function () { started = true; startAt = performance.now(); frozenT = null; resetPerf(); },
        beginAt: function (t) { started = true; startAt = performance.now() - Math.max(0, t) * 1000; frozenT = null; resetPerf(); },
        renderAt: function (t) { applyTimeline(t); renderer.render(scene, camera); },
        setTime: function (t) { frozenT = t; started = false; },
        resume: function () { frozenT = null; if (!started) { started = true; startAt = performance.now(); } resetPerf(); },
        // small read-only probe for the QA scripts: intact → burst → slow-mo
        state: function () {
          var caps = 0;
          for (var i = 0; i < capPieces.length; i++) if (capPieces[i].mesh.visible) caps++;
          return {
            t: lastT,
            brain: brain.group.visible,
            caps: caps,
            clipOpen: Math.round((clipPlanes[0].constant - clipPlanes[0]._cut) * 100) / 100,
            scale: Math.round(root.scale.x * 1000) / 1000,
            exposure: Math.round(renderer.toneMappingExposure * 100) / 100,
            dpr: Math.round(renderer.getPixelRatio() * 100) / 100,
            lite: perfLite
          };
        },
        dispose: function () {
          cancelAnimationFrame(raf);
          window.removeEventListener('pointermove', onPointer);
          document.removeEventListener('visibilitychange', onVis);
          disposables.geos.forEach(function (g) { try { g.dispose(); } catch (e) {} });
          disposables.mats.forEach(function (m) { try { m.dispose(); } catch (e) {} });
          disposables.texs.forEach(function (t) { try { t.dispose(); } catch (e) {} });
          if (disposables.envRT) { try { disposables.envRT.dispose(); } catch (e) {} }
          try { renderer.dispose(); } catch (e) {}
          try { if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (e) {}
        }
      };
    });
  }

  /* ---------------------------------------------------------- */
  /* Film lifecycle                                             */
  /* ---------------------------------------------------------- */
  var film = null;
  var scene3d = null;
  var autoTimer = 0;
  var closing = false;
  var prevOverflow = '';
  var prevPadding = '';
  var prevFocus = null;
  var lastCam = null;
  var resizeRaf = 0;
  var readyResolve = null;
  var readyPromise = new Promise(function (r) { readyResolve = r; });
  var lastHandoff = null;
  var lastCine = null;

  function markSeen() {
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
  }
  function lockPage() {
    prevOverflow = document.documentElement.style.overflow;
    prevPadding = document.body.style.paddingRight;
    document.documentElement.style.overflow = 'hidden';
    var gap = window.innerWidth - document.documentElement.clientWidth;
    if (gap > 0) document.body.style.paddingRight = gap + 'px';
    document.documentElement.classList.add('ml-film-open');
  }
  function unlockPage() {
    document.documentElement.style.overflow = prevOverflow;
    document.body.style.paddingRight = prevPadding;
    document.documentElement.classList.remove('ml-film-open');
  }

  function relayout() {
    if (!film) return;
    lastCam = measureOrbits(film);
    if (scene3d) scene3d.resize(lastCam);
  }
  function onResize() {
    if (!film || resizeRaf) return;
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = 0;
      if (film && film.classList.contains('is-video')) {
        // Before the hand-off the poster still needs the head anchor + its
        // own image locked to the new viewport; once the stream is visible the
        // composition is baked into the video, so only its anchor is updated.
        if (!film.classList.contains('is-playing')) { relayout(); updatePoster(film); }
        positionCine(film);
        return;
      }
      relayout();
      // If the poster is still carrying the first frame (pre-roll or the
      // 2D fallback), keep it locked to the head anchor for the new aspect.
      if (film && !(film.classList.contains('is-live') && film.classList.contains('is-3d'))) updatePoster(film);
    });
  }

  function onKey(e) {
    if (e.key === 'Tab') {
      var btns = [film.querySelector('.ml-film-enter'), film.querySelector('.ml-film-skip')].filter(Boolean);
      if (btns.length) {
        e.preventDefault();
        var i = btns.indexOf(document.activeElement);
        var dir = e.shiftKey ? -1 : 1;
        btns[(i + dir + btns.length) % btns.length].focus();
      }
      return;
    }
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt') return;
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    close();
  }
  function onScroll() { close(); }

  // The workspace sometimes auto-focuses a field while the film is up.
  // Keep keyboard focus on the film, but remember what the page wanted so
  // it can be restored when the film closes.
  function onFocusIn(e) {
    if (!film || !e.target || film.contains(e.target)) return;
    if (e.target !== document.body) prevFocus = e.target;
    var enter = film.querySelector('.ml-film-enter');
    if (enter) { try { enter.focus({ preventScroll: true }); } catch (err) {} }
  }

  function shouldAutoShow() {
    var forced = '';
    try { forced = new URLSearchParams(location.search).get('intro') || ''; } catch (e) {}
    if (forced === '0') return false;
    if (forced === '1') return true;
    if (prefersReducedMotion()) return false;
    try { if (sessionStorage.getItem(SEEN_KEY) === '1') return false; } catch (e) {}
    return true;
  }
  // ?introhold=1 keeps the film up indefinitely for design review.
  function holdOpen() {
    try { return new URLSearchParams(location.search).get('introhold') === '1'; } catch (e) { return false; }
  }

  // ?filmposter=1 freezes the intact first frame for poster capture.
  function posterMode() {
    try { return new URLSearchParams(location.search).get('filmposter') === '1'; } catch (e) { return false; }
  }
  function updatePoster(el) {
    if (!el) return;
    var img = el.querySelector('.ml-film-poster');
    if (!img) return;
    var theme = currentTheme();
    var W = window.innerWidth, H = Math.max(1, window.innerHeight);
    var b = posterBucket(W, H);
    var tx = POSTER_BUCKETS[b] * 100;
    var url = posterUrl(theme, W, H, el.classList.contains('is-video'));
    if (img.getAttribute('data-src') !== url) { img.setAttribute('data-src', url); img.src = url; }
    img.style.left = tx + 'vw';
    img.style.transform = 'translateX(-' + tx + '%)';
  }

  /* ---------------------------------------------------------- */
  /* Cinema stream (default): pre-rendered 24 fps film + DOM type */
  /* ---------------------------------------------------------- */
  function positionCine(el) {
    if (!el) return;
    var b = el.getAttribute('data-cine-bucket') || posterBucket(window.innerWidth, window.innerHeight);
    var tx = CINE_ANCHOR[b] * 100;
    var layers = el.querySelectorAll('.ml-film-cine');
    for (var i = 0; i < layers.length; i++) {
      layers[i].style.left = tx + 'vw';
      layers[i].style.transform = 'translateX(-' + tx + '%)';
    }
  }

  function updateCine(el, theme) {
    var b = posterBucket(window.innerWidth, Math.max(1, window.innerHeight));
    el.setAttribute('data-cine-bucket', b);
    positionCine(el);
    return b;
  }

  function startCine(el, theme, showAt) {
    var video = el.querySelector('.ml-film-cine');
    var b = el.getAttribute('data-cine-bucket') || updateCine(el, theme);
    var seekT = filmSeekTime();
    var info = { bucket: b, seek: seekT, playing: false, ended: false, failed: false, src: cineSrc(theme, b) };
    lastCine = info;
    lastHandoff = null;
    var fbTimer = 0;
    function resolveReady() { if (readyResolve) { try { readyResolve(); } catch (e) {} } }
    // The stream starts at frame 0; the CSS colour field + transparent bust
    // poster have shown that same frame during the short pre-roll and dissolve
    // out on top of it (0.24 s) while the camera starts from rest on the new
    // velocity-continuous curve. Auto-close is timed from first playback so a
    // slow decoder never cuts the choreography short.
    function setPlaying() {
      if (info.playing || !film || film !== el || closing) return;
      info.playing = true;
      window.clearTimeout(fbTimer);
      el.classList.add('is-playing');
      resolveReady();
      if (seekT === null && !holdOpen()) {
        window.clearTimeout(autoTimer);
        autoTimer = window.setTimeout(function () { close(); }, AUTO_CLOSE_MS);
      }
    }
    function fallback() {
      if (!film || film !== el || closing || info.failed) return;
      info.failed = true;
      watchStopped = true;
      el.classList.remove('is-armed');
      // Poster + live 2D field + type + controls remain usable; close soon.
      if (!info.playing && !holdOpen() && seekT === null) {
        var elapsed = Math.max(0, performance.now() - showAt);
        window.clearTimeout(autoTimer);
        autoTimer = window.setTimeout(function () { close(); }, Math.max(700, 4600 - elapsed));
      }
      resolveReady();
    }
    if (!video) { fallback(); return; }
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');
    video.preload = 'auto';
    try { video.disablePictureInPicture = true; } catch (e) {}
    video.addEventListener('playing', function () {
      if (seekT === null) setPlaying();
    });
    video.addEventListener('ended', function () {
      info.ended = true;
      if (seekT !== null || holdOpen()) return;
      if (!closing) { window.clearTimeout(autoTimer); autoTimer = window.setTimeout(function () { close(); }, 120); }
    });
    video.addEventListener('error', function () { fallback(); });
    video.src = info.src;

    // Short pre-roll beat: the intact statue (CSS 2D field + bust poster) and
    // the native title are on screen while the stream buffers and the window /
    // compositor settles; then playback rolls from frame 0 on the smooth camera
    // curve. ?filmstart=<ms> overrides the beat for review / tuning.
    var delayMs = CINE_START_DELAY;
    try {
      var fsv = new URLSearchParams(location.search).get('filmstart');
      if (fsv !== null && fsv !== '') {
        var fn = parseFloat(fsv);
        if (isFinite(fn) && fn >= 0) delayMs = Math.min(4000, fn);
      }
    } catch (e) {}

    if (seekT !== null) {
      // Review / QA mode: hold the stream at a chosen instant. Wait until the
      // decoder has actually produced the seeked frame before revealing it.
      var seekTo = function () {
        if (!film || film !== el || closing) return;
        var dur = (isFinite(video.duration) && video.duration > 0) ? video.duration : 4.65;
        try { video.pause(); } catch (e) {}
        try { video.currentTime = Math.min(seekT, Math.max(0, dur - 0.02)); } catch (e) {}
      };
      video.addEventListener('seeked', function () {
        if (seekT !== null && !info.playing) setPlaying();
      });
      if (video.readyState >= 1) seekTo(); else video.addEventListener('loadedmetadata', seekTo, { once: true });
      fbTimer = window.setTimeout(function () { if (!info.playing) fallback(); }, 2600);
      return;
    }

    var playRequested = false;
    var armed = false;
    var watchStopped = false;
    function startPlayback() {
      if (playRequested || !film || film !== el || closing || info.playing) return;
      if (video.readyState < 2 && !video.error) { video.addEventListener('canplay', startPlayback, { once: true }); return; }
      playRequested = true;
      var p = null;
      try { p = video.play(); } catch (e) { p = null; }
      if (p && p.catch) p.catch(function () { /* autoplay blocked: fallback timer keeps poster + type */ });
    }
    // Pre-roll watch: the beat is at least delayMs, but if the window is still
    // in its one-off cold-start hitch (rAF gap >90 ms) we let that pass and wait
    // for calm frames. Then arm the hand-off: swap the pre-roll layers for the
    // paused frame-0 video under the still poster (`.is-armed`), give the layer
    // swap two frames to settle, and only then start playback. The poster then
    // dissolves on `.is-playing`. In a warm window this is just the 1.4 s beat;
    // a cold window holds the intact poster + title a little longer instead of
    // freezing the first second of the shot.
    var minPlayAt = showAt + Math.max(0, delayMs);
    var playAt = minPlayAt;
    var lastRaf = performance.now();
    function armAndPlay() {
      if (watchStopped || armed || playRequested || !film || film !== el || closing || info.failed) return;
      if (video.readyState < 2 && !video.error) {
        video.addEventListener('canplay', armAndPlay, { once: true });
        return;
      }
      armed = true;
      el.classList.add('is-armed');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (film !== el || closing || info.failed) return;
          startPlayback();
        });
      });
    }
    function watch(now) {
      if (watchStopped || armed || !film || film !== el || closing || info.playing || info.failed) return;
      var gap = now - lastRaf;
      lastRaf = now;
      if (gap > 90) playAt = Math.max(playAt, now + 300);
      if (now >= playAt) { armAndPlay(); return; }
      requestAnimationFrame(watch);
    }
    requestAnimationFrame(watch);
    fbTimer = window.setTimeout(function () { if (!info.playing) fallback(); }, delayMs + 3600);
    window.setTimeout(function () { if (!info.playing && !info.failed && film === el && !closing) fallback(); }, delayMs + 4400);
  }

  function show(opts) {
    opts = opts || {};
    if (film) return;
    if (prefersReducedMotion()) return;
    var theme = currentTheme();
    var useCine = !film3dMode() && !posterMode();
    var el = document.createElement('div');
    el.id = FILM_ID;
    el.className = 'ml-film' + (useCine ? ' is-video' : '');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Memory Lab opening film 开场影像');
    el.innerHTML = filmHTML(theme);
    document.body.appendChild(el);
    film = el;
    closing = false;
    lastHandoff = null;
    lastCine = null;
    prevFocus = document.activeElement;
    markSeen();
    lockPage();

    // lay the 2D sun / halftone / orbits out around the head before first paint
    lastCam = measureOrbits(el);
    updatePoster(el);
    if (useCine) updateCine(el, theme);

    var skip = el.querySelector('.ml-film-skip');
    var enter = el.querySelector('.ml-film-enter');
    function onButton(e) { e.stopPropagation(); close(); }
    if (skip) skip.addEventListener('click', onButton);
    if (enter) enter.addEventListener('click', onButton);
    el.addEventListener('pointerdown', function () { close(); });
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('focusin', onFocusIn);

    // From the very first paint the colour field is composed, the intact-bust
    // poster is on screen and the title / orbits / dolly-in are already moving.
    // WebGL warms up behind that; when the live scene is ready we hand over at
    // the matching camera progress (never past the burst) and continue into the
    // detonation, so the statue is visible immediately and no second is wasted.
    void el.offsetWidth;
    el.classList.add('is-preroll');
    el.classList.add('is-live');
    var showAt = performance.now();
    if (enter) { try { enter.focus({ preventScroll: true }); } catch (e) {} }
    // Default: the pre-rendered cinema stream (art) + native DOM type on top.
    // ?film3d=1 or ?filmposter=1 takes the realtime WebGL route below instead.
    if (useCine) { startCine(el, theme, showAt); return; }

    // 3D path: drive the transparent bust poster on the same camera curve the
    // live scene hands over to (the old CSS push was tuned to the old stop-go
    // curve). The cinema path keeps its poster still during the pre-roll and
    // dissolves it into the stream starting at frame 0.
    var posterWrap3 = el.querySelector('.ml-film-poster-wrap');
    if (posterWrap3 && !posterMode()) {
      posterWrap3.style.animation = 'none';
      posterWrap3.style.opacity = '1';
      (function push3(now) {
        if (!film || film !== el || closing || settled) return;
        var t = Math.min(LIVE_HANDOFF_MAX, Math.max(0, (now - showAt) / 1000));
        posterWrap3.style.transform = 'scale(' + (cameraScale(t) / 0.90).toFixed(5) + ')';
        requestAnimationFrame(push3);
      })(showAt);
    }

    var settled = false;
    function settle(ctrl, is3d) {
      if (settled) { if (ctrl) { try { ctrl.dispose(); } catch (e) {} } return; }
      if (!film || film !== el || closing) { if (ctrl) { try { ctrl.dispose(); } catch (e) {} } return; }
      settled = true;
      var frozen = posterMode();
      var elapsedMs = Math.max(0, performance.now() - showAt);
      if (ctrl) scene3d = ctrl;
      var isLive = !!(is3d && ctrl);
      if (isLive) {
        if (frozen) {
          ctrl.renderAt(0);
          el.classList.add('is-3d');
          ctrl.setTime(0);
        } else {
          var tStart = Math.min(elapsedMs / 1000, LIVE_HANDOFF_MAX);
          lastHandoff = tStart;
          // exact frame at the hand-off first, then reveal the canvas on it
          ctrl.renderAt(tStart);
          el.classList.add('is-3d');
          ctrl.beginAt(tStart);
        }
      }
      if (!holdOpen() && !frozen) {
        window.clearTimeout(autoTimer);
        // A live scene gets the full choreography; if WebGL took a long time to
        // warm up, trim the slow-motion hold a little so the whole opening
        // still lands in "a few seconds". A 2D fallback just keeps the
        // remaining seconds of the opening before closing.
        var liveMs = AUTO_CLOSE_MS;
        if (isLive && elapsedMs > 1500) liveMs = Math.max(3400, AUTO_CLOSE_MS - Math.round((elapsedMs - 1500) * 0.35));
        var wait = isLive ? liveMs : Math.max(700, AUTO_CLOSE_MS - elapsedMs);
        autoTimer = window.setTimeout(function () { close(); }, wait);
      }
      if (readyResolve) { try { readyResolve(); } catch (e) {} }
    }

    // Let the poster + title + orbits frame reach the compositor first, then
    // warm up three.js on the next beat; this keeps the first visible frame
    // the intact statue even on a cold WebGL start.
    var warmStarted = false;
    function startWarmup() {
      if (warmStarted || !film || film !== el || closing) return;
      warmStarted = true;
      loadAssets().then(function (mods) {
        if (!film || film !== el || closing) return null;
        return createScene(mods, el.querySelector('.ml-film-canvas'), theme, lastCam || cameraFor(window.innerWidth / window.innerHeight), el.querySelector('.ml-film-impact'));
      }).then(function (ctrl) {
        if (!ctrl) { settle(null, false); return; }
        settle(ctrl, true);
      }).catch(function () {
        /* 2D-only fallback: the poster, orbits, type and colour field stand alone */
        settle(null, false);
      });
      // Safety net: never leave the opening hanging if the scene build stalls.
      window.setTimeout(function () {
        if (!settled && film === el && !closing) settle(null, false);
      }, 6000);
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { window.setTimeout(startWarmup, 30); });
    });
    window.setTimeout(startWarmup, 450);
  }

  function close(instant) {
    if (!film || closing) return;
    closing = true;
    window.clearTimeout(autoTimer);
    var el = film;
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (instant || reduce) { cleanup(); return; }
    el.classList.add('is-out');
    // Cinema mode exits with a root cross-fade (no 0.9 s curtain), so it can
    // release the page a little sooner.
    window.setTimeout(cleanup, el.classList.contains('is-video') ? 700 : EXIT_MS);

    function cleanup() {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('focusin', onFocusIn);
      if (resizeRaf) { cancelAnimationFrame(resizeRaf); resizeRaf = 0; }
      var vid = el.querySelector('.ml-film-cine');
      if (vid) { try { vid.pause(); vid.removeAttribute('src'); if (vid.load) vid.load(); } catch (e) {} }
      if (el.parentNode) el.parentNode.removeChild(el);
      if (scene3d) { try { scene3d.dispose(); } catch (e) {} scene3d = null; }
      unlockPage();
      film = null;
      closing = false;
      lastCine = null;
      if (prevFocus && prevFocus !== document.body && prevFocus.isConnected && prevFocus.focus) {
        try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
      }
      prevFocus = null;
    }
  }

  /* ---------------------------------------------------------- */
  /* Boot                                                       */
  /* ---------------------------------------------------------- */
  function boot() {
    // The old P3/P5 opening films are retired in favour of this one, but
    // their entry points stay live so the Settings replay button and old
    // theme hooks keep working.
    hideLegacyIntro('p3-intro');
    hideLegacyIntro('p5-intro');
    try { if (typeof window.clearThemeIntroTimer === 'function') window.clearThemeIntroTimer(); } catch (e) {}

    var replay = function () { show({ force: true }); };
    window.showP3Intro = replay;
    window.showP5Intro = replay;
    window.showThemeIntro = replay;
    window.initThemeIntro = replay;
    window.replayP3Intro = replay;
    window.__mlFilm = {
      show: function () { show({ force: true }); },
      close: close,
      open: function () { return !!film; },
      ready: readyPromise,
      setTime: function (t) { if (scene3d && scene3d.setTime) scene3d.setTime(t); },
      state: function () {
        if (!film) return null;
        if (film.classList.contains('is-video')) {
          var v = film.querySelector('.ml-film-cine');
          var qi = lastCine || {};
          return {
            mode: 'video',
            bucket: film.getAttribute('data-cine-bucket') || qi.bucket || null,
            t: v ? Math.round(v.currentTime * 1000) / 1000 : 0,
            playing: !!(v && !v.paused && !v.ended && !qi.failed && v.readyState >= 2),
            paused: v ? v.paused : true,
            ended: v ? v.ended : false,
            readyState: v ? v.readyState : -1,
            error: v && v.error ? v.error.code : 0,
            failed: !!qi.failed,
            seek: qi.seek === undefined ? null : qi.seek,
            preroll: !film.classList.contains('is-playing'),
            src: qi.src || '',
            poster: !!film.querySelector('.ml-film-poster')
          };
        }
        var s = (scene3d && scene3d.state) ? scene3d.state() : null;
        if (s) s.mode = '3d';
        return s;
      },
      mode: function () { return film ? (film.classList.contains('is-video') ? 'video' : '3d') : null; },
      handoff: function () { return lastHandoff; },
      posterMode: posterMode
    };

    if (shouldAutoShow()) show();
  }

  try { boot(); } catch (e) {
    // Never let the artwork break the app: restore the legacy opening if
    // anything in the film setup goes wrong.
    try {
      var p3 = document.getElementById('p3-intro');
      var p5 = document.getElementById('p5-intro');
      if (p3) p3.style.display = '';
      if (p5) p5.style.display = '';
    } catch (e2) {}
    try { if (window.console && console.warn) console.warn('opening film failed, falling back', e); } catch (e3) {}
  }
})();

