/* ============================================================
   MEMENTO — offline film renderer (film-src, build-time only)
   A photoreal-leaning re-staging of the opening film: a marble
   Aphrodite bust half-emerging from black mirror water in a
   hazy stone chamber, thin skull-cap plates breaking open to
   reveal a wet bioluminescent brain. Rendered offline in three.js
   with planar reflection, physical glass, DoF, motion-blur
   subframe accumulation, volumetric rays, bloom/halation, grain.
   Not shipped to the app; final output = cinema-*.mp4 + stills.
   ============================================================ */
import * as THREE from '/p5/vendor/three/three.module.js';
import { GLTFLoader } from '/p5/vendor/three/addons/loaders/GLTFLoader.js';
import { mergeVertices } from '/p5/vendor/three/addons/utils/BufferGeometryUtils.js';

const QS = new URLSearchParams(location.search);
const THEME = QS.get('theme') || 'black';
const BUCKET = QS.get('bucket') || 'desktop';
const QUALITY = QS.get('quality') || 'high';
const W = parseInt(QS.get('w') || '1920', 10);
const H = parseInt(QS.get('h') || '1080', 10);
const IS_MOBILE = BUCKET === 'mobile';
const IS_TABLET = BUCKET === 'tablet';
const LOW = QUALITY === 'previs' || QUALITY === 'low';
const DEBUG = { nofx: QS.has('nofx'), depth: QS.has('depth'), norings: QS.has('norings'), noorb: QS.has('noorb'), nodust: QS.has('nodust'), norays: QS.has('norays'), nobloom: QS.has('nobloom'), nodof: QS.has('nodof'), noshards: QS.has('noshards'), nobrain: QS.has('nobrain'), norim: QS.has('norim'), nochips: QS.has('nochips'), nocap: QS.has('nocap'), brainview: QS.has('brainview'), nohair: QS.has('nohair'), dbg: QS.get('dbg') || '' };
const MIRROR_Y = -0.64;
const TIMELINE = { burst: 0.95, slowIn: 1.55, slowFull: 2.10, end: 4.35 };
const SLOW_RATE = 0.34;
const FPS = 24;
const DURATION = 112 / FPS;

const canvas = document.getElementById('c');
canvas.width = W; canvas.height = H;

/* ------------------------------------------------------------ */
/* Looks                                                         */
/* ------------------------------------------------------------ */
const LOOKS = {
  black: {
    exposure: 0.98,
    fog: 0x0c0a08, fogDensity: 0.048,
    bg: 0x060505,
    sunA: '#ff3a18', sunB: '#ff8238', sunHot: '#ffe2bc', sunHdr: 1.5, sunRadius: 1.0, sunPos: [2.55, 1.95, -4.35],
    windowWarm: [0.4, 0.24, 0.12], windowCool: [0.06, 0.18, 0.42],
    key: { color: '#ffe7cc', intensity: 3.5, pos: [-4.8, 4.6, 1.75] },
    rim: { color: '#c9c8c4', intensity: 1.25, pos: [4.4, 2.6, -2.4] },
    fill: { color: '#c0bdb6', intensity: 0.58, pos: [3.0, 0.5, 4.2] },
    hemi: { sky: '#3c3834', ground: '#070606', intensity: 0.25 },
    redLight: { color: '#ff9668', intensity: 11, pos: [2.6, 1.9, -2.9] },
    brain: { color: '#acd2f4', glow: '#cfe6ff', light: 0.50, emissive: 0.0 },
    brainMarble: { base: '#acd2f4', vein: '#6388ab', grime: '#456380', dust: '#d4e7f6' },
    marble: { base: '#dcd6c7', vein: '#6c6254', grime: '#5a5246', dust: '#b9b3a6' },
    boneOuter: { base: '#e4dcc8', stain: '#c9b998', crack: '#7c6c55' },
    boneInner: { base: '#9c8068', stain: '#b39674', pore: '#5a4636' },
    floor: { base: '#070606', reflTint: '#d9cfbf', fog: '#100c0a' },
    brass: '#7e6742',
    scrimLeft: 0.46, scrimBottom: 0.22,
    grain: 0.066, vignette: 0.35, ca: 0.00035,
    tint: [1.0, 0.992, 0.965], lift: [0.024, 0.020, 0.018], contrast: 1.0, sat: 0.94,
    shadowTint: [-0.002, 0.002, 0.008], hiTint: [0.018, 0.008, -0.006],
    halo: '#ff9a5a',
  },
  white: {
    exposure: 0.99,
    fog: 0x0a1115, fogDensity: 0.048,
    bg: 0x050809,
    sunA: '#2b7bd6', sunB: '#5aa9e0', sunHot: '#e8f2f8', sunHdr: 1.35, sunRadius: 1.0, sunPos: [2.55, 1.95, -4.35],
    windowWarm: [0.4, 0.36, 0.28], windowCool: [0.06, 0.24, 0.55],
    key: { color: '#f4f2ec', intensity: 3.15, pos: [-4.6, 4.5, 1.9] },
    rim: { color: '#c6c6c2', intensity: 1.15, pos: [4.4, 2.6, -2.4] },
    fill: { color: '#c0beb8', intensity: 0.58, pos: [3.0, 0.5, 4.2] },
    hemi: { sky: '#37464c', ground: '#070a0b', intensity: 0.26 },
    redLight: { color: '#7fb6d6', intensity: 10, pos: [2.6, 1.9, -2.9] },
    brain: { color: '#afd4f5', glow: '#d8ebff', light: 0.48, emissive: 0.0 },
    brainMarble: { base: '#afd4f5', vein: '#6689aa', grime: '#48627d', dust: '#d9eaf8' },
    marble: { base: '#e2dfd6', vein: '#77746e', grime: '#575853', dust: '#c6c4ba' },
    boneOuter: { base: '#e8e3d5', stain: '#c6bca4', crack: '#776d5b' },
    boneInner: { base: '#9e8470', stain: '#b39c80', pore: '#5c4c3d' },
    floor: { base: '#070909', reflTint: '#c8d6da', fog: '#0c1215' },
    brass: '#7e6c4a',
    scrimLeft: 0.44, scrimBottom: 0.26,
    grain: 0.058, vignette: 0.36, ca: 0.00050,
    tint: [0.985, 1.0, 1.03], lift: [0.016, 0.019, 0.022], contrast: 1.0, sat: 0.96,
    shadowTint: [-0.004, 0.0, 0.010], hiTint: [0.004, 0.014, 0.022],
    halo: '#8fd8ff',
  },
};
const LOOK = LOOKS[THEME] || LOOKS.black;
const uFilmOpen = { value: 0 };

/* ------------------------------------------------------------ */
/* Small math / shader helpers                                   */
/* ------------------------------------------------------------ */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp01(x), 3);

const NOISE_GLSL = `
float mlHash(vec3 p){ p = fract(p*0.3183099 + vec3(.1,.2,.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float mlNoise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(mlHash(i+vec3(0,0,0)),mlHash(i+vec3(1,0,0)),f.x),mix(mlHash(i+vec3(0,1,0)),mlHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(mlHash(i+vec3(0,0,1)),mlHash(i+vec3(1,0,1)),f.x),mix(mlHash(i+vec3(0,1,1)),mlHash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float mlFbm(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*mlNoise(p); a*=0.5; p*=2.03; } return s; }
float mlFbm3(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<3;i++){ s+=a*mlNoise(p); a*=0.5; p*=2.07; } return s; }
`;

// JS deterministic value noise (brain, shards, dust seeds)
function makeNoise() {
  function hash(x, y, z) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function sm(t) { return t * t * (3 - 2 * t); }
  function noise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = sm(xf), v = sm(yf), w = sm(zf);
    const c000 = hash(xi, yi, zi), c100 = hash(xi + 1, yi, zi), c010 = hash(xi, yi + 1, zi), c110 = hash(xi + 1, yi + 1, zi);
    const c001 = hash(xi, yi, zi + 1), c101 = hash(xi + 1, yi, zi + 1), c011 = hash(xi, yi + 1, zi + 1), c111 = hash(xi + 1, yi + 1, zi + 1);
    const x00 = c000 + (c100 - c000) * u, x10 = c010 + (c110 - c010) * u, x01 = c001 + (c101 - c001) * u, x11 = c011 + (c111 - c011) * u;
    const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
    return y0 + (y1 - y0) * w;
  }
  function fbm(x, y, z, oct = 3) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f, z * f); a *= 0.5; f *= 2.07; } return s; }
  function ridge(x, y, z, oct = 2) { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { const v = noise(x * f, y * f, z * f); const r = 1 - Math.abs(2 * v - 1); s += a * r * r; n += a; a *= 0.5; f *= 2.1; } return s / n; }
  return { noise, fbm, ridge };
}
const N = makeNoise();
function mkRng(seed0) { let s = seed0; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const rnd = mkRng(9137);

/* ------------------------------------------------------------ */
/* WebGL renderer + targets                                      */
/* ------------------------------------------------------------ */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.autoClear = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 1);
renderer.localClippingEnabled = true;

function makeRT(w, h, opts = {}) {
  const rt = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h)), {
    type: opts.half === false ? THREE.UnsignedByteType : THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: opts.depth !== false, stencilBuffer: false,
  });
  if (opts.depthTex) {
    rt.depthTexture = new THREE.DepthTexture(Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h)));
    rt.depthTexture.format = THREE.DepthFormat;
    rt.depthTexture.type = THREE.UnsignedIntType;
    rt.depthTexture.minFilter = THREE.NearestFilter;
    rt.depthTexture.magFilter = THREE.NearestFilter;
  }
  return rt;
}

const mirrorScale = LOW ? 0.34 : 0.5;
const sceneRT = makeRT(W, H, { depthTex: true });
const mirrorRT = makeRT(W * mirrorScale, H * mirrorScale, { depth: true });
const bloomW = Math.max(2, Math.floor(W / 4)), bloomH = Math.max(2, Math.floor(H / 4));
const brightRT = makeRT(W / 2, H / 2, { depth: false });
const rayRT = makeRT(W / 2, H / 2, { depth: false });
const bloomA = makeRT(bloomW, bloomH, { depth: false });
const bloomB = makeRT(bloomW, bloomH, { depth: false });
const compRT = makeRT(W, H, { depth: false });
const fullRT = makeRT(W, H, { depth: false });

/* ------------------------------------------------------------ */
/* Fullscreen quad pipeline                                      */
/* ------------------------------------------------------------ */
const fsScene = new THREE.Scene();
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
fsMesh.frustumCulled = false;
fsScene.add(fsMesh);
function fsPass(mat, target) {
  fsMesh.material = mat;
  renderer.setRenderTarget(target || null);
  renderer.clear();
  renderer.render(fsScene, fsCam);
}
const FS_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const brightMat = new THREE.ShaderMaterial({
  uniforms: { tAcc: { value: null }, tDepth: { value: null }, uTexel: { value: new THREE.Vector2(1 / (W / 2), 1 / (H / 2)) }, uThreshold: { value: 1.05 }, uKnee: { value: 0.7 }, uNear: { value: 0.1 }, uFar: { value: 40 }, uRayMin: { value: 7.2 }, uRayMax: { value: 10.0 } },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tAcc, tDepth; uniform vec2 uTexel; uniform float uThreshold, uKnee, uNear, uFar, uRayMin, uRayMax;
    float linD(float d){ float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
    void main(){
      vec3 c = vec3(0.0);
      c += texture2D(tAcc, vUv + uTexel * vec2(-0.5,-0.5)).rgb;
      c += texture2D(tAcc, vUv + uTexel * vec2( 0.5,-0.5)).rgb;
      c += texture2D(tAcc, vUv + uTexel * vec2(-0.5, 0.5)).rgb;
      c += texture2D(tAcc, vUv + uTexel * vec2( 0.5, 0.5)).rgb;
      c *= 0.25;
      float l = max(c.r, max(c.g, c.b));
      float w = smoothstep(uThreshold, uThreshold + uKnee, l);
      // only far, luminous background sources (sun / window slits) feed god rays + bloom;
      // near explosion highlights would otherwise smear across the frame.
      float d = linD(texture2D(tDepth, vUv).x);
      w *= smoothstep(uRayMin, uRayMax, d);
      gl_FragColor = vec4(c * w, 1.0);
    }`,
});
const rayMat = new THREE.ShaderMaterial({
  uniforms: { tBright: { value: null }, uSun: { value: new THREE.Vector2(0.7, 0.25) } },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tBright; uniform vec2 uSun;
    float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec2 dir = uSun - vUv;
      vec2 st = dir / 32.0;
      vec2 uv = vUv + st * (h12(gl_FragCoord.xy) - 0.5);
      vec3 acc = vec3(0.0); float w = 1.0; float ws = 0.0;
      for(int i=0;i<32;i++){
        acc += texture2D(tBright, uv).rgb * w;
        ws += w; w *= 0.955; uv += st * 0.97;
      }
      gl_FragColor = vec4(acc / ws, 1.0);
    }`,
});
const blurMat = new THREE.ShaderMaterial({
  uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2(1, 0) }, uTexel: { value: new THREE.Vector2(1 / bloomW, 1 / bloomH) } },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `
    varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uDir, uTexel;
    void main(){
      vec2 d = uDir * uTexel;
      vec3 c = texture2D(tSrc, vUv).rgb * 0.227027;
      c += (texture2D(tSrc, vUv + d * 1.384615).rgb + texture2D(tSrc, vUv - d * 1.384615).rgb) * 0.316216;
      c += (texture2D(tSrc, vUv + d * 3.230769).rgb + texture2D(tSrc, vUv - d * 3.230769).rgb) * 0.070270;
      gl_FragColor = vec4(c, 1.0);
    }`,
});
const dofMat = new THREE.ShaderMaterial({
  uniforms: {
    tAcc: { value: null }, tDepth: { value: null }, tBloom: { value: null }, tRays: { value: null },
    uRes: { value: new THREE.Vector2(W, H) }, uNear: { value: 0.1 }, uFar: { value: 40 },
    uFocus: { value: 6.0 }, uDofGain: { value: 1.6 }, uMaxCoc: { value: LOW ? 7.0 : 11.0 },
    uBloom: { value: 0.24 }, uRays: { value: 0.085 },
  },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tAcc, tDepth, tBloom, tRays;
    uniform vec2 uRes; uniform float uNear, uFar, uFocus, uDofGain, uMaxCoc, uBloom, uRays;
    float linDepth(float d){ float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
    void main(){
      vec2 uv = vUv;
      float d = linDepth(texture2D(tDepth, uv).x);
      float coc = clamp(abs(d - uFocus) / max(d, 0.05) * uDofGain, 0.0, 1.0);
      float r = coc * uMaxCoc;
      vec3 col = texture2D(tAcc, uv).rgb;
      if (r > 0.65) {
        vec3 sum = col; float ws = 1.0;
        for (int i = 0; i < 20; i++) {
          float fi = float(i);
          float a = fi * 2.39996323;
          float rr = sqrt((fi + 0.5) / 20.0) * r;
          vec2 off = vec2(cos(a), sin(a)) * rr / uRes;
          vec3 s = texture2D(tAcc, uv + off).rgb;
          float sd = linDepth(texture2D(tDepth, uv + off).x);
          float sw = 1.0 + 0.6 * smoothstep(0.35 * uFocus, 1.6 * uFocus, sd);
          sum += s * sw; ws += sw;
        }
        col = sum / ws;
      }
      col += texture2D(tBloom, uv).rgb * uBloom;
      col += texture2D(tRays, uv).rgb * uRays;
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const gradeMat = new THREE.ShaderMaterial({
  uniforms: {
    tComp: { value: null }, uRes: { value: new THREE.Vector2(W, H) },
    uExposure: { value: LOOK.exposure }, uSeed: { value: 0.0 },
    uScrimL: { value: LOOK.scrimLeft }, uScrimB: { value: LOOK.scrimBottom },
    uVignette: { value: LOOK.vignette }, uGrain: { value: LOOK.grain }, uCA: { value: LOOK.ca },
    uTint: { value: new THREE.Vector3(...LOOK.tint) }, uLift: { value: new THREE.Vector3(...LOOK.lift) },
    uContrast: { value: LOOK.contrast }, uSat: { value: LOOK.sat },
    uShadowTint: { value: new THREE.Vector3(...LOOK.shadowTint) }, uHiTint: { value: new THREE.Vector3(...LOOK.hiTint) },
  },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tComp; uniform vec2 uRes;
    uniform float uExposure, uSeed, uScrimL, uScrimB, uVignette, uGrain, uCA, uContrast, uSat;
    uniform vec3 uTint, uLift, uShadowTint, uHiTint;
    vec3 aces(vec3 x){
      const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
    float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec2 uv = vUv; vec2 cc = uv - 0.5;
      float r2 = dot(cc, cc);
      vec3 col;
      col.r = texture2D(tComp, uv + cc * r2 * uCA).r;
      col.g = texture2D(tComp, uv).g;
      col.b = texture2D(tComp, uv - cc * r2 * uCA).b;
      col = aces(col * uExposure);
      col = srgb(col);
      col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, uSat);
      col *= uTint;
      col = (col - 0.5) * uContrast + 0.5;
      float lum = dot(clamp(col, 0.0, 1.0), vec3(0.299, 0.587, 0.114));
      col += uShadowTint * (1.0 - smoothstep(0.0, 0.42, lum));
      col += uHiTint * smoothstep(0.55, 1.0, lum);
      col = col * (1.0 - uLift) + uLift;
      // cinematic title scrim: dark left column + bottom edge (theme overlays sit there)
      float sL = smoothstep(0.60, 0.04, uv.x);
      float sB = smoothstep(0.76, 1.0, uv.y);
      float scrim = clamp(uScrimL * sL + uScrimB * sB, 0.0, 0.86);
      col *= 1.0 - scrim;
      // vignette
      float vg = smoothstep(0.92, 0.28, length(cc * vec2(1.0, 1.02)));
      col *= mix(1.0 - uVignette, 1.0, vg);
      // fine film grain + very subtle low-freq channel breathe
      vec2 gp = uv * uRes;
      float g1 = hash12(gp + fract(uSeed * 0.137) * 91.7) - 0.5;
      float g2 = hash12(gp * 0.5 + 13.7 + fract(uSeed * 0.291) * 37.1) - 0.5;
      float gl = dot(col, vec3(0.299, 0.587, 0.114));
      col += (g1 * 0.72 + g2 * 0.28) * uGrain * (0.45 + 0.8 * (1.0 - gl));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`,
});
const depthVisMat = new THREE.ShaderMaterial({
  uniforms: { tDepth: { value: null }, uNear: { value: 0.1 }, uFar: { value: 40 } },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDepth; uniform float uNear, uFar;
    void main(){ float d = texture2D(tDepth, vUv).x; float z = (2.0*uNear*uFar)/(uFar+uNear - (d*2.0-1.0)*(uFar-uNear)); float g = clamp((z-2.0)/8.0, 0.0, 1.0); gl_FragColor = vec4(vec3(g), 1.0); }`,
});
const dbgViewMat = new THREE.ShaderMaterial({
  uniforms: { tSrc: { value: null }, uScale: { value: 1.0 } },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc; uniform float uScale; void main(){ vec3 c = texture2D(tSrc, vUv).rgb * uScale; c = c / (1.0 + c); gl_FragColor = vec4(pow(c, vec3(0.4545)), 1.0); }`,
});
const accumMat = new THREE.ShaderMaterial({
  uniforms: { tPrev: { value: null }, tScene: { value: null }, uMix: { value: 1 } },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tPrev, tScene; uniform float uMix; void main(){ vec4 a = texture2D(tPrev, vUv); vec3 b = texture2D(tScene, vUv).rgb; gl_FragColor = vec4(mix(a.rgb, b, uMix), 1.0); }`,
});

/* ------------------------------------------------------------ */
/* Scene basics                                                  */
/* ------------------------------------------------------------ */
const scene = new THREE.Scene();
scene.background = new THREE.Color(LOOK.bg);
scene.fog = new THREE.FogExp2(new THREE.Color(LOOK.fog), LOOK.fogDensity);
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 40);
camera.position.set(0, 1, 6);

// environment map (soft room with warm window + cool strip + red/cyan glow)
function makeEnv() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, THEME === 'black' ? '#141110' : '#11181c');
  grad.addColorStop(0.5, THEME === 'black' ? '#0d0a09' : '#0c1216');
  grad.addColorStop(1, '#040404');
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
  function blob(x, y, rx, ry, col, a) {
    g.save(); g.translate(x * 1024, y * 512); g.scale(rx * 1024, ry * 512);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a; g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
  }
  blob(0.22, 0.30, 0.12, 0.26, THEME === 'black' ? '#ffe1b8' : '#eef4ff', 0.95);
  blob(0.45, 0.24, 0.24, 0.13, THEME === 'black' ? '#ff7a3a' : '#4ac4ff', 0.62);
  blob(0.80, 0.34, 0.10, 0.28, THEME === 'black' ? '#5c86ff' : '#59d8ff', 0.62);
  blob(0.55, 0.78, 0.55, 0.22, THEME === 'black' ? '#1a1410' : '#101a1e', 0.8);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(tex);
  pmrem.dispose();
  return envRT.texture;
}
scene.environment = makeEnv();

// lights
function addDir(cfg, shadow) {
  const l = new THREE.DirectionalLight(new THREE.Color(cfg.color), cfg.intensity);
  l.position.set(...cfg.pos);
  if (shadow) {
    l.castShadow = true;
    l.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
    const sc = l.shadow.camera;
    sc.left = -2.6; sc.right = 2.6; sc.top = 2.8; sc.bottom = -2.4; sc.near = 0.5; sc.far = 16;
    l.shadow.bias = -0.0006; l.shadow.normalBias = 0.018; l.shadow.radius = 3.0;
  }
  l.target.position.set(0.02, 0.55, 0.0);
  scene.add(l.target); scene.add(l);
  return l;
}
const keyLight = addDir(LOOK.key, true);
const rimLight = addDir(LOOK.rim, false);
const fillLight = addDir(LOOK.fill, false);
scene.add(new THREE.HemisphereLight(new THREE.Color(LOOK.hemi.sky), new THREE.Color(LOOK.hemi.ground), LOOK.hemi.intensity));
const redLight = new THREE.PointLight(new THREE.Color(LOOK.redLight.color), LOOK.redLight.intensity, 14, 2);
redLight.position.set(...LOOK.redLight.pos);
scene.add(redLight);
const brainLight = new THREE.PointLight(new THREE.Color(LOOK.brain.glow), 0, 5.5, 2);
brainLight.position.set(0.02, 1.12, 0.36);
scene.add(brainLight);
const impactLight = new THREE.PointLight(new THREE.Color(THEME === 'black' ? '#e8efff' : '#eaf5ff'), 0, 6, 2);
impactLight.position.set(0.02, 1.08, 0.35);
scene.add(impactLight);

/* ------------------------------------------------------------ */
/* Materials                                                     */
/* ------------------------------------------------------------ */
function marbleMat(kind = 'statue') {
  const isBrain = kind === 'brain', isHair = kind === 'hair';
  // aged carved marble: pale warm stone with grey-brown cloud veining, chisel / rasp
  // tool strokes, sparse fresh-pale chips with dark rims, crevice dust and a wet film
  // above the waterline (darker, glossier, drips) — scrim/grade does the rest.
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.40, metalness: 0.0, clearcoat: 0.18, clearcoatRoughness: 0.46, envMapIntensity: 0.55, side: THREE.DoubleSide, vertexColors: isBrain });
  const C = (hex) => new THREE.Color(hex);
  const pal = (isBrain && LOOK.brainMarble) ? LOOK.brainMarble : LOOK.marble;
  const uBase = C(pal.base), uVein = C(pal.vein), uGrime = C(pal.grime), uDust = C(pal.dust);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uMBase = { value: uBase }; sh.uniforms.uMVein = { value: uVein }; sh.uniforms.uMGrime = { value: uGrime }; sh.uniforms.uMDust = { value: uDust };
    sh.uniforms.uOpen = uFilmOpen;
    sh.uniforms.uBrain = { value: isBrain ? 1 : 0 };
    sh.uniforms.uHair = { value: isHair ? 1 : 0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying vec3 vObjNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vObjPos = position; vObjNrm = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying vec3 vObjNrm;\nuniform vec3 uMBase, uMVein, uMGrime, uMDust; uniform float uOpen, uBrain, uHair;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 mp = vObjPos;
        // waterline: near straight at the mirror plane with only a small capillary wobble;
        // the wet film / meniscus does the work, not a torn-paper edge.
        float wl = -0.640 + 0.006 * (mlFbm(vec3(mp.x * 8.0, 3.0, mp.z * 8.0)) - 0.5) * 2.0 + 0.002 * sin(mp.x * 21.0 + mp.z * 15.0);
        if (mp.y < wl) discard;
        // ragged fracture once the vault opens: tears through hairline, diadem and brow
        if (uOpen > 0.03) {
          float f1 = mlFbm(mp * 6.2 + vec3(2.0, 5.0, 1.0));
          float f2 = mlFbm(mp * 17.0 + vec3(7.0, 1.0, 3.0));
          // cradled opening: lower at the brow, higher at sides/back so the remaining skull
          // rim hugs the brain instead of looking like an egg-cup
          float tear = 0.876 + 0.108 * (f1 - 0.5) + 0.050 * (f2 - 0.5);
          tear += 0.100 * smoothstep(0.16, -0.28, mp.z) + 0.032 * smoothstep(0.20, 0.42, abs(mp.x));
          if (mp.y > tear) discard;
        }
        // head/face mask: chisel marks, dust and chips stay off the polished face & crown;
        // they live on hair curls, shoulders, drapery and base instead.
        float mHeadMask = smoothstep(0.60, 0.72, mp.y);
        float mFace = mHeadMask * smoothstep(0.28, 0.55, mp.z) * (1.0 - smoothstep(0.34, 0.48, abs(mp.x - 0.03)));
        if (uHair > 0.5) mFace = 0.0; // hair: carved tool marks & dust everywhere
        float notFace = 1.0 - 0.985 * mFace;
        float notChip = (1.0 - 0.99 * mHeadMask) * (1.0 - 0.97 * uHair) * (1.0 - 0.74 * uBrain);
        // ---------- marble veining / cloud ----------
        float mCloud = mlFbm(mp * 1.15 + vec3(4.1, 2.2, 8.3));
        float mVeinW = mlFbm(mp * 2.2 + vec3(0.3, 2.0, 1.1));
        float mVeinA = smoothstep(0.49, 0.61, mlFbm(mp * 3.1 + vec3(mVeinW * 2.6, 1.7, 3.1)));
        float mVeinB = smoothstep(0.55, 0.66, mlFbm(mp * 7.5 + vec3(mVeinW * 3.2, 5.0, 1.3)));
        float mVeinMask = smoothstep(0.30, 0.68, mlFbm(mp * 1.05 + vec3(8.0, 1.3, 2.2)));
        float mVein = clamp((mVeinA * 0.95 + mVeinB * 0.6) * mVeinMask, 0.0, 1.0);
        float mFrac = smoothstep(0.90, 1.06, mp.y);
        float mFracLine = smoothstep(0.72, 0.90, 1.0 - abs(2.0 * mlFbm(mp * 4.8 + vec3(7.0, 2.0, 3.0)) - 1.0));
        float mFine = mlFbm(mp * 16.0 + vec3(2.0, 6.0, 3.0));
        // ---------- chisel / rasp tool marks (directional short strokes) ----------
        float mToolA = mlNoise(vec3(mp.x * 34.0 + mp.z * 19.0, mp.y * 70.0, mp.z * 31.0 - mp.x * 11.0));
        float mToolB = mlNoise(vec3(mp.x * 63.0 + mp.z * 23.0 + 3.0, mp.y * 29.0, mp.z * 57.0 - mp.x * 17.0 + 5.0));
        float mToolC = mlNoise(vec3(mp.x * 15.0 + mp.z * 9.0 + 2.0, mp.y * 36.0, mp.z * 13.0 - mp.x * 5.0 + 4.0));
        float mTool = mToolA * 0.52 + mToolB * 0.28 + mToolC * 0.20;
        float mToolAmt = mix(1.0, 0.26, mFace);
        float mGroove = smoothstep(0.26, 0.47, mToolA) * (1.0 - smoothstep(0.53, 0.74, mToolA));
        float mPores = smoothstep(0.80, 0.95, mlFbm(mp * 52.0 + vec3(3.0, 7.0, 1.0)));
        // ---------- chips / spalls: fresh pale stone with a dark broken rim ----------
        float chipSeed = mlFbm(mp * 7.0 + vec3(11.0, 4.0, 7.0)) + 0.50 * (mlFbm(mp * 17.0 + vec3(2.0, 7.0, 5.0)) - 0.5);
        float chip = smoothstep(0.735, 0.765, chipSeed);
        float chipRim = smoothstep(0.703, 0.737, chipSeed) * (1.0 - smoothstep(0.735, 0.769, chipSeed));
        float edgeBias = 1.0 + 0.9 * smoothstep(-0.36, -0.58, mp.y);
        float chipAmt = clamp(chip * notChip * edgeBias, 0.0, 1.0);
        float chipRimAmt = clamp(chipRim * notChip * edgeBias, 0.0, 1.0);
        // ---------- dust accumulation (up-facing surfaces + crevices via AO below) ----------
        float mDustN = mlFbm(mp * 5.2 + vec3(2.0, 4.0, 1.0));
        float mDust = smoothstep(0.36, 0.86, mDustN) * smoothstep(0.08, 0.86, clamp(vObjNrm.y, 0.0, 1.0) * 0.88 + 0.34 * (mlFbm(mp * 2.4 + vec3(7.0, 1.0, 4.0)) - 0.35)) * (1.0 - 0.86 * mFace);
        // ---------- wet film above the waterline + drips + contact lip ----------
        float wetLine = -0.470 + 0.055 * (mlFbm(vec3(mp.x * 4.8, 2.0, mp.z * 4.8) + 1.0) - 0.5) * 2.0 + 0.012 * sin(mp.x * 17.0 + mp.z * 13.0);
        float mWet = 1.0 - smoothstep(wetLine - 0.040, wetLine, mp.y);
        float mDrip = smoothstep(0.56, 0.84, mlFbm(vec3(mp.x * 11.0, mp.y * 0.85, mp.z * 11.0) + 4.0)) * (1.0 - mWet) * smoothstep(-0.08, -0.46, mp.y);
        float mLip = 1.0 - smoothstep(0.0, 0.026, mp.y - wl);
        float wetGloss = clamp(mWet + 0.80 * mDrip + 0.45 * mLip, 0.0, 1.0);
        // ---------- stone structure ----------
        float mAO = 0.64 + 0.32 * clamp(vObjNrm.y * 0.5 + 0.5, 0.0, 1.0) + 0.18 * (mlFbm(mp * 6.5 + vec3(3.0, 1.0, 8.0)) - 0.5);
        float mAOc = clamp(mAO, 0.42, 1.08);
        vec3 mCol = uMBase * (0.88 + 0.20 * mCloud);
        // warm ochre / honey mineral clouds typical of aged marble
        float mOchre = smoothstep(0.50, 0.86, mlFbm(mp * 1.7 + vec3(9.0, 2.0, 5.0)));
        mCol = mix(mCol, uMBase * vec3(1.08, 0.985, 0.80), mOchre * 0.42);
        mCol = mix(mCol, uMVein, mVein * 0.52);
        mCol = mix(mCol, uMVein * 0.62, mFrac * mFracLine * 0.55);
        mCol *= 0.90 + 0.16 * (mTool - 0.5) * mToolAmt;
        mCol *= 1.0 - 0.15 * mGroove * mToolAmt;
        float mGrime = smoothstep(0.44, 0.84, mlFbm(mp * 2.3 + vec3(1.0, 9.0, 2.0)) + 0.34 * (1.0 - clamp(vObjNrm.y, 0.0, 1.0)));
        mCol = mix(mCol, uMGrime, mGrime * 0.28);
        mCol *= 1.0 - 0.08 * mPores * (0.35 + 0.65 * notFace);
        mCol *= 0.93 + 0.08 * mFine;
        mCol *= mAOc;
        // carved-stone brain: same marble, with deeper patina + settled dust in the sulci
        // (gv comes from the brain's fold vertex colour; 1 = ridge, 0 = sulcus)
        float gv = 1.0;
        #ifdef USE_COLOR
          gv = clamp(vColor.r, 0.0, 1.0);
        #endif
        float foldShade = mix(0.34, 1.0, smoothstep(0.03, 0.92, gv));
        mCol *= mix(1.0, foldShade, uBrain);
        float sulDust = (1.0 - smoothstep(0.12, 0.72, gv)) * uBrain;
        mCol = mix(mCol, uMDust * 0.76, clamp(sulDust * (0.42 + 0.40 * mDustN), 0.0, 0.82));
        mCol *= 1.0 - uHair * 0.10 * smoothstep(0.35, 0.85, mlFbm(mp * 14.0 + vec3(2.0, 8.0, 3.0)));
        // dust in curl/crease cavities + on top surfaces
        mCol = mix(mCol, uMDust, clamp(mDust * 0.42, 0.0, 1.0));
        mCol = mix(mCol, uMDust * 0.85, clamp((0.95 - mAOc) * 1.7, 0.0, 1.0) * 0.36);
        // chips: dark broken rim, fresh paler stone inside
        mCol = mix(mCol, uMGrime * 0.45, chipRimAmt * 0.92);
        mCol = mix(mCol, uMBase * 1.36 + vec3(0.035, 0.030, 0.020), chipAmt * 0.90);
        // wet film / drips / contact lip: darker, cooler stone
        mCol = mix(mCol, uMGrime * 0.55, mDrip * 0.55);
        mCol = mix(mCol, vec3(0.040, 0.043, 0.040), mWet * 0.72 + mLip * 0.25);
        mCol *= 1.0 - 0.32 * mWet;
        diffuseColor.rgb *= mCol;
        if (!gl_FrontFacing) {
          // broken interior of the skull: dark, porous bone/cavity
          float bt = mlFbm(mp * 34.0 + vec3(3.0, 1.0, 8.0));
          diffuseColor.rgb = mix(vec3(0.055, 0.026, 0.017), vec3(0.19, 0.105, 0.062), bt);
        }
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float mRgh = 0.36 + 0.16 * mlFbm(mp * 2.8 + vec3(2.0, 1.0, 5.0)) + 0.16 * mVein + 0.20 * mPores + 0.20 * mGrime + 0.22 * mDust + 0.12 * mFrac + 0.18 * (mTool - 0.5) * mToolAmt + 0.30 * chipAmt + 0.22 * chipRimAmt + 0.16 * mDrip + uBrain * 0.20 * (1.0 - gv) + uHair * 0.05;
        mRgh *= 1.0 - 0.78 * wetGloss;
        roughnessFactor = gl_FrontFacing ? clamp(mRgh, 0.05, 0.96) : 0.95;
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float mBump = mlFbm(mp * 19.0 + vec3(2.0, 5.0, 3.0)) * 0.62 + mlFbm(mp * 43.0 + vec3(4.0, 1.0, 6.0)) * 0.22;
        vec2 mBumpD = vec2(dFdx(mBump), dFdy(mBump));
        vec2 mToolD = vec2(dFdx(mToolA), dFdy(mToolA));
        float mChipH = chipAmt + 0.45 * chipRimAmt + 0.22 * mGroove * mToolAmt;
        normal = normalize(normal + vec3(mBumpD * 0.20 + mToolD * (0.46 * mToolAmt) - vec2(dFdx(mChipH), dFdy(mChipH)) * 0.46, 0.0));
      `);
  };
  return mat;
}

function freshStoneMat() {
  // freshly broken marble interior: pale, dry, granular, matte — no polishing, no veins
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#c9bfab'), roughness: 0.9, metalness: 0.0 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vSp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSp;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float sf = mlFbm(vSp * 38.0 + vec3(2.0, 5.0, 1.0));
        float sg = mlFbm(vSp * 6.5 + vec3(4.0, 1.0, 6.0));
        diffuseColor.rgb *= 0.72 + 0.34 * sg + 0.26 * sf;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.25, 0.19), smoothstep(0.58, 0.86, sg) * 0.40);
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(0.80 + 0.16 * mlFbm(vSp * 20.0 + vec3(1.0, 6.0, 2.0)), 0.65, 0.98);
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float sh = mlFbm(vSp * 46.0 + vec3(1.0, 3.0, 2.0)) + 0.5 * mlFbm(vSp * 95.0 + vec3(5.0, 2.0, 8.0));
        normal = normalize(normal + vec3(vec2(dFdx(sh), dFdy(sh)) * 0.7, 0.0));
      `);
  };
  return mat;
}

function boneMat(inner) {
  const pal = inner ? LOOK.boneInner : LOOK.boneOuter;
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: inner ? 0.9 : 0.56, metalness: 0.0,
    clearcoat: inner ? 0.0 : 0.03, clearcoatRoughness: 0.7, envMapIntensity: inner ? 0.25 : 0.4,
    side: THREE.DoubleSide,
  });
  const C = (hex) => new THREE.Color(hex);
  const uBase = C(pal.base), uAlt = C(pal.stain || pal.pore), uDark = C(pal.crack || pal.pore);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uBBase = { value: uBase }; sh.uniforms.uBAlt = { value: uAlt }; sh.uniforms.uBDark = { value: uDark };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying vec3 vObjNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vObjPos = position; vObjNrm = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying vec3 vObjNrm;\nuniform vec3 uBBase, uBAlt, uBDark;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bp = vObjPos;
        float bStain = mlFbm(bp * 11.0 + vec3(2.0, 5.0, 1.0));
        float bFine = mlFbm(bp * 30.0 + vec3(4.0, 1.0, 7.0));
        float bBand = mlFbm(vec3(bp.x * 7.0, bp.y * 2.2, bp.z * 7.0) + 3.0);
        float bCrack = smoothstep(0.78, 0.92, 1.0 - abs(2.0 * mlFbm(bp * 13.0 + vec3(1.0, 8.0, 3.0)) - 1.0));
        vec3 bCol = uBBase;
        ${inner ? `
        float bPore = smoothstep(0.50, 0.78, mlFbm(bp * 44.0 + vec3(3.0, 2.0, 9.0)));
        float bCell = mlFbm(bp * 18.0 + vec3(5.0, 1.0, 4.0));
        bCol = mix(uBBase, uBAlt, 0.22 + 0.30 * bStain);
        bCol = mix(bCol, uBDark, bPore * 0.62);
        bCol *= 0.80 + 0.42 * bCell + 0.18 * bFine;
        ` : `
        bCol = uBBase * (0.94 + 0.10 * bBand);
        bCol = mix(bCol, uBAlt, smoothstep(0.50, 0.88, bStain) * 0.20);
        bCol = mix(bCol, uBDark, bCrack * 0.34);
        bCol *= 0.95 + 0.08 * bFine;
        `}
        diffuseColor.rgb *= bCol;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + ${inner ? '0.08 * bFine - 0.12 * bStain' : '0.16 * bStain + 0.2 * bCrack + 0.1 * bFine'}, 0.14, 0.98);
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float bH = mlFbm(bp * 46.0 + vec3(1.0, 3.0, 5.0)) + 0.5 * mlFbm(bp * 90.0 + vec3(7.0, 2.0, 1.0));
        normal = normalize(normal + vec3(vec2(dFdx(bH), dFdy(bH)) * ${inner ? '0.55' : '0.3'}, 0.0));
      `);
  };
  return mat;
}

function brainMat(cfg) {
  // Reference-driven: deep cobalt wet-gloss brain — dark navy sulci, royal-blue flanks,
  // almost chrome / lacquered ridges with hard pale-blue speculars. Pure blue, no red,
  // no vessels / blood / membranes. Fine micro-striations & creases break up the gloss.
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.19, metalness: 0.38,
    clearcoat: 1.0, clearcoatRoughness: 0.085, emissive: new THREE.Color(cfg.emissive), emissiveIntensity: 0.2,
    envMapIntensity: 1.36, specularIntensity: 1.0, specularColor: new THREE.Color('#a9c4ff'),
  });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vObjPos = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vObjPos;
        float gv = clamp(vColor.r, 0.0, 1.0);
        // deep cobalt family only: near-black indigo sulci -> royal blue -> electric cobalt ridges
        vec3 deep  = vec3(0.0014, 0.0055, 0.058);
        vec3 mid   = vec3(0.0060, 0.034, 0.430);
        vec3 ridge = vec3(0.0210, 0.125, 1.020);
        vec3 tissue = mix(deep, mid, smoothstep(0.03, 0.52, gv));
        tissue = mix(tissue, ridge, smoothstep(0.52, 1.0, gv));
        // fine blue-lacquer micro-texture: cloud, stretched grain, crease streaks, pores
        float vn = mlFbm(q * 11.0 + vec3(2.0, 5.0, 7.0));
        float stri = mlFbm(vec3(q.x * 15.0 + q.z * 6.0, q.y * 34.0, q.z * 15.0 - q.x * 5.0) + 4.0);
        float fine = mlFbm(q * 52.0 + vec3(1.0, 3.0, 2.0));
        float streak = 1.0 - abs(2.0 * mlFbm(vec3(q.x * 9.0 + q.y * 3.0, q.y * 27.0, q.z * 9.0) + 7.0) - 1.0);
        float crease = smoothstep(0.64, 0.84, mlFbm(vec3(q.x * 30.0 + q.z * 12.0, q.y * 58.0, q.z * 26.0 - q.x * 9.0) + 3.0));
        vec3 tintB = mix(vec3(0.004, 0.022, 0.26), vec3(0.028, 0.13, 1.0), smoothstep(0.2, 0.95, streak));
        tissue *= 0.70 + 0.34 * vn + 0.18 * stri + 0.10 * fine;
        tissue = mix(tissue, tintB, 0.18 * smoothstep(0.55, 0.9, streak) * smoothstep(0.2, 0.8, gv));
        tissue *= 1.0 - 0.38 * crease * smoothstep(0.35, 0.9, gv);
        diffuseColor.rgb *= tissue;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float pores = smoothstep(0.64, 0.9, mlFbm(q * 60.0 + vec3(3.0, 2.0, 9.0)));
        // glossy lacquer: hard highlights on ridges, slightly rougher in sulci & creases
        float bRough = 0.15 + 0.11 * mlFbm(q * 8.0 + vec3(3.0, 1.0, 6.0)) + 0.10 * stri + 0.22 * (1.0 - smoothstep(0.15, 0.9, vColor.r)) + 0.10 * pores + 0.16 * crease;
        roughnessFactor = clamp(bRough, 0.07, 0.62);
      `)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float sul = 1.0 - clamp(vColor.r, 0.0, 1.0);
        float pulse = 0.76 + 0.34 * mlFbm(q * 5.0 + vec3(1.0, 4.0, 2.0));
        // deep blue inner glow on the folds; sulci stay dark so the gloss carries the form
        float glow = 0.20 + 0.90 * smoothstep(0.08, 0.95, vColor.r) + 0.26 * sul * sul;
        // hard cool-white wet-lacquer highlights from a fixed upper-left-front key (reference look):
        // broad blue sheen + tight white-blue glints riding the ridge normals
        vec3 Vv = normalize(vViewPosition);
        vec3 Lw = normalize(vec3(-0.52, 0.70, 0.49));
        vec3 Lv = normalize((viewMatrix * vec4(Lw, 0.0)).xyz);
        vec3 Hv = normalize(Lv + Vv);
        float nh = max(dot(normal, Hv), 0.0);
        float ridgeMask = 0.30 + 0.70 * smoothstep(0.15, 0.95, vColor.r);
        vec3 wetSpec = vec3(0.58, 0.76, 1.0) * (pow(nh, 34.0) * 0.95 + pow(nh, 8.0) * 0.42 + pow(nh, 2.5) * 0.10) * ridgeMask;
        totalEmissiveRadiance = totalEmissiveRadiance * glow * pulse + wetSpec;
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float nH = mlFbm(q * 44.0 + vec3(2.0, 7.0, 1.0)) + 0.5 * mlFbm(q * 96.0 + vec3(5.0, 1.0, 3.0)) + 0.40 * mlFbm(q * 168.0 + vec3(8.0, 2.0, 4.0));
        normal = normalize(normal + vec3(vec2(dFdx(nH), dFdy(nH)) * 0.30, 0.0));
      `);
  };
  return mat;
}

function makeBrassMat() {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(LOOK.brass), metalness: 0.88, roughness: 0.36, envMapIntensity: 1.1 });
}

/* ------------------------------------------------------------ */
/* Geometry: thin skull-cap plates, chips, rim                   */
/* ------------------------------------------------------------ */
const CAP_C = new THREE.Vector3(0.05, 0.82, 0.11);
const CAP_R = new THREE.Vector3(0.50, 0.48, 0.55); // ellipsoid fitted to the scanned cranium

function domePoint(dir) {
  return new THREE.Vector3(CAP_C.x + CAP_R.x * dir.x, CAP_C.y + CAP_R.y * dir.y, CAP_C.z + CAP_R.z * dir.z);
}
function domeNormal(dir) {
  return new THREE.Vector3(dir.x / CAP_R.x, dir.y / CAP_R.y, dir.z / CAP_R.z).normalize();
}
function domeDir(a, phi) {
  const sp = Math.sin(phi), cp = Math.cos(phi);
  return new THREE.Vector3(sp * Math.cos(a), cp, sp * Math.sin(a)).normalize();
}

// Build one thin curved skull-bone plate (local coords centred on its dome point).
// Top sheet = outer table (material 0); bottom sheet + fracture walls = diploë/edge (material 1).
function makePlate(centerDir, arc, thickness, seed, radial = 4, seg = 18) {
  const p0 = domePoint(centerDir);
  const n0 = domeNormal(centerDir);
  const e1 = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), centerDir).normalize();
  if (e1.lengthSq() < 0.01) e1.set(1, 0, 0);
  const e2 = new THREE.Vector3().crossVectors(centerDir, e1).normalize();
  const rng = mkRng(seed);
  const ph = [rng() * 6.28, rng() * 6.28, rng() * 6.28, rng() * 6.28];
  const bR = (th) => {
    let r = 0.70 + 0.17 * Math.sin(th * 2 + ph[0]) + 0.14 * Math.sin(th * 3 + ph[1]) + 0.11 * Math.sin(th * 5 + ph[2]) + 0.07 * Math.sin(th * 8 + ph[3]) + 0.05 * Math.sin(th * 13 + ph[1] * 2);
    r += 0.13 * (N.noise(Math.cos(th) * 3.0 + ph[3], Math.sin(th) * 3.0 + seed * 0.013, 1.7) - 0.5) * 2;
    return arc * Math.max(0.46, r);
  };
  const P = (th, rr) => {
    const R = bR(th) * rr;
    const dir = centerDir.clone().addScaledVector(e1, Math.cos(th) * R).addScaledVector(e2, Math.sin(th) * R).normalize();
    return domePoint(dir);
  };
  const D = (th, rr) => {
    const R = bR(th) * rr;
    return centerDir.clone().addScaledVector(e1, Math.cos(th) * R).addScaledVector(e2, Math.sin(th) * R).normalize();
  };
  const pos = [], nrm = [];
  const tri = (a, b, c, na, nb, nc) => { pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); nrm.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z); };
  const sub = new THREE.Vector3();
  const topV = [];
  for (let i = 0; i <= radial; i++) {
    topV.push([]);
    for (let j = 0; j < seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      const rr = i === 0 ? 0 : Math.pow(i / radial, 0.92);
      let p = i === 0 ? p0.clone() : P(th, rr);
      p = p.clone().sub(p0);
      if (i > 0) p.addScaledVector(n0, (N.noise(Math.cos(th) * 4 + seed, Math.sin(th) * 4, rr * 3) - 0.5) * 0.007 + (i === radial ? (N.noise(Math.cos(th) * 9 + seed, Math.sin(th) * 9, 2.0) - 0.5) * 0.014 : 0.0));
      topV[i].push(p);
    }
  }
  const topN = (i, j) => {
    const th = (j / seg) * Math.PI * 2;
    const rr = i === 0 ? 0 : Math.pow(i / radial, 0.92);
    return domeNormal(D(th, rr));
  };
  // top sheet
  for (let j = 0; j < seg; j++) {
    const j2 = (j + 1) % seg;
    tri(topV[0][0], topV[1][j], topV[1][j2], n0, topN(1, j), topN(1, j2));
    for (let i = 1; i < radial; i++) {
      tri(topV[i][j], topV[i + 1][j], topV[i + 1][j2], topN(i, j), topN(i + 1, j), topN(i + 1, j2));
      tri(topV[i][j], topV[i + 1][j2], topV[i][j2], topN(i, j), topN(i + 1, j2), topN(i, j2));
    }
  }
  const topCount = pos.length / 3;
  // bottom sheet (inward offset by thickness, variable)
  const botV = topV.map((ring, i) => ring.map((p, j) => {
    const th = (j / seg) * Math.PI * 2;
    const rr = i === 0 ? 0 : Math.pow(i / radial, 0.92);
    const nn = domeNormal(D(th, rr));
    const thk = thickness * (0.82 + 0.36 * N.noise(Math.cos(th) * 3 + seed * 0.3, Math.sin(th) * 3, i * 0.7));
    return p.clone().addScaledVector(nn, -thk);
  }));
  for (let j = 0; j < seg; j++) {
    const j2 = (j + 1) % seg;
    tri(botV[0][0], botV[1][j2], botV[1][j], n0.clone().negate(), topN(1, j2).negate(), topN(1, j).negate());
    for (let i = 1; i < radial; i++) {
      tri(botV[i][j], botV[i + 1][j2], botV[i + 1][j], topN(i, j).negate(), topN(i + 1, j2).negate(), topN(i + 1, j).negate());
      tri(botV[i][j], botV[i][j2], botV[i + 1][j2], topN(i, j).negate(), topN(i, j2).negate(), topN(i + 1, j2).negate());
    }
  }
  const innerCount = pos.length / 3 - topCount;
  // fracture walls (jagged: top boundary slightly proud, bottom eroded)
  const wallStart = pos.length / 3;
  for (let j = 0; j < seg; j++) {
    const j2 = (j + 1) % seg;
    const a = topV[radial][j], b = topV[radial][j2], c = botV[radial][j], d = botV[radial][j2];
    const nA = a.clone().sub(p0).normalize(), nB = b.clone().sub(p0).normalize(), nC = c.clone().sub(p0).normalize(), nD = d.clone().sub(p0).normalize();
    tri(a, c, d, nA, nC, nD);
    tri(a, d, b, nA, nD, nB);
  }
  const wallCount = pos.length / 3 - wallStart;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.addGroup(0, topCount, 0);
  g.addGroup(topCount, innerCount + wallCount, 1);
  g.userData.center = p0;
  return g;
}

// continuous jagged bone collar around the opened vault: covers the clip edge
// with a thin, uneven skull rim (outer table + diploë inside / on the broken edge).
function makeRimBand() {
  const M = 96, K = 3;
  const rows = [];
  for (let j = 0; j < M; j++) {
    const th = (j / M) * Math.PI * 2;
    const n1 = N.noise(Math.cos(th) * 2.4 + 3, Math.sin(th) * 2.4 + 5, 1.2);
    const n2 = N.noise(Math.cos(th) * 4.1 + 8, Math.sin(th) * 4.1 + 1, 4.2);
    const phiTop = 0.835 + 0.085 * n1 + 0.030 * Math.sin(th * 7 + 1.0);
    const phiBot = 1.155 + 0.065 * n2;
    rows.push([]);
    for (let i = 0; i <= K; i++) {
      const phi = phiTop + (phiBot - phiTop) * (i / K);
      const dir = domeDir(th, phi);
      rows[j].push({ p: domePoint(dir), n: domeNormal(dir) });
    }
  }
  const pos = [], nrm = [];
  const tri = (a, b, c, na, nb, nc) => { pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); nrm.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z); };
  const off = (q, d) => q.p.clone().addScaledVector(q.n, d);
  // outer skin
  for (let j = 0; j < M; j++) {
    const j2 = (j + 1) % M;
    for (let i = 0; i < K; i++) {
      const a = rows[j][i], b = rows[j][i + 1], c = rows[j2][i], d = rows[j2][i + 1];
      const pa = off(a, 0.012), pb = off(b, 0.012), pc = off(c, 0.012), pd = off(d, 0.012);
      tri(pa, pb, pc, a.n, b.n, c.n);
      tri(pc, pb, pd, c.n, b.n, d.n);
    }
  }
  const outerCount = pos.length / 3;
  // inner skin (inward)
  for (let j = 0; j < M; j++) {
    const j2 = (j + 1) % M;
    for (let i = 0; i < K; i++) {
      const a = rows[j][i], b = rows[j][i + 1], c = rows[j2][i], d = rows[j2][i + 1];
      const pa = off(a, -0.012), pb = off(b, -0.012), pc = off(c, -0.012), pd = off(d, -0.012);
      tri(pa, pc, pb, a.n.clone().negate(), c.n.clone().negate(), b.n.clone().negate());
      tri(pc, pd, pb, c.n.clone().negate(), d.n.clone().negate(), b.n.clone().negate());
    }
  }
  // top & bottom broken edges (jagged walls)
  for (let j = 0; j < M; j++) {
    const j2 = (j + 1) % M;
    for (const i of [0, K]) {
      const a = rows[j][i], b = rows[j2][i];
      const aO = off(a, 0.012), bO = off(b, 0.012), aI = off(a, -0.012), bI = off(b, -0.012);
      const nn = new THREE.Vector3().subVectors(bO, aO).cross(new THREE.Vector3().subVectors(aI, aO)).normalize();
      if (i === K) nn.negate();
      tri(aO, bO, aI, nn, nn, nn);
      tri(bO, bI, aI, nn, nn, nn);
    }
  }
  const innerCount = pos.length / 3 - outerCount;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.addGroup(0, outerCount, 0);
  g.addGroup(outerCount, innerCount, 1);
  return g;
}

/* ------------------------------------------------------------ */
/* Brain (two hemispheres, gyri/sulci, cerebellum, stem)         */
/* ------------------------------------------------------------ */
function buildBrain(cfg, detail) {
  const group = new THREE.Group();
  // carved from the same marble as the bust: no blue, no glaze, no glow
  const mat = marbleMat('brain');
  const matPlain = marbleMat('brain');
  const geos = [];
  function sphereSites(n, seed0) {
    const rr = mkRng(seed0), out = [];
    for (let i = 0; i < n; i++) {
      const u = rr() * 2 - 1, th = rr() * Math.PI * 2, sr = Math.sqrt(1 - u * u);
      out.push({ x: sr * Math.cos(th), y: u, z: sr * Math.sin(th), w: 0.78 + rr() * 0.5 });
    }
    return out;
  }
  for (let si = 0; si < 2; si++) {
    const side = si === 0 ? -1 : 1;
    let g = new THREE.IcosahedronGeometry(1, detail);
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    g = mergeVertices(g, 1e-4);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i);
      // Winding gyri as iso-ridges of domain-warped noise: rounded raised worms
      // separated by narrow deep sulci (continuous ridge network, unlike cell blobs).
      // Resolution-friendly: smooth fields, no per-vertex nearest-site search.
      const wx = N.noise(ux * 1.8 + 7.0, uy * 1.8 + 2.0, uz * 1.8 + 5.0) - 0.5;
      const wy = N.noise(ux * 1.8 + 1.0, uy * 1.8 + 9.0, uz * 1.8 + 3.0) - 0.5;
      const wz = N.noise(ux * 1.8 + 4.0, uy * 1.8 + 6.0, uz * 1.8 + 8.0) - 0.5;
      const px = ux + wx * 0.50, py = uy + wy * 0.50, pz = uz + wz * 0.50;
      const n1 = N.noise(px * 4.4 + 3.0, py * 4.4 + 1.0, pz * 4.4 + 6.0);
      const n2 = N.noise(px * 7.8 + 9.0, py * 7.8 + 5.0, pz * 7.8 + 2.0);
      const n3 = N.noise(px * 12.6 + 2.0, py * 12.6 + 8.0, pz * 12.6 + 4.0);
      // remap value-noise to full 0..1, then iso-ridges: broad rounded gyri, narrow dark sulci
      const g1 = clamp01(1 - Math.abs(3.9 * (n1 - 0.5)));
      const g2 = clamp01(1 - Math.abs(4.1 * (n2 - 0.5)));
      const g3 = clamp01(1 - Math.abs(4.0 * (n3 - 0.5)));
      const gy1 = Math.pow(g1, 0.68), gy2 = Math.pow(g2, 0.84), gy3 = Math.pow(g3, 1.00);
      // big lobes + finer secondary/tertiary folds: less coral, more carved anatomical gyri
      const bigFold = N.noise(px * 2.6 + 11.0, py * 2.6 + 4.0, pz * 2.6 + 7.0) - 0.5;
      let foldH = 0.62 * gy1 + 0.27 * gy2 + 0.11 * gy3;
      // shallow central sulcus running across each hemisphere's crown
      const csul = Math.exp(-Math.pow((uz - 0.10 - 0.20 * Math.abs(ux)) / 0.085, 2)) * smoothstep(0.04, 0.28, Math.abs(ux)) * smoothstep(0.12, 0.42, uy);
      foldH *= 1.0 - 0.40 * csul;
      const micro = N.noise(px * 46.0 + 6.0, py * 46.0 + 3.0, pz * 46.0 + 8.0) - 0.5;
      const sulcus = 1 - foldH;
      const disp = 1 + 0.105 * (foldH - 0.45) + 0.032 * bigFold + 0.009 * micro - 0.062 * sulcus * sulcus * sulcus;
      // anatomical massing: tapered frontal pole, fuller parietal/occipital, temporal lobes
      // bulging low at the sides, shallow Sylvian groove above them
      const front = smoothstep(0.18, 0.95, uz);
      const back = smoothstep(0.15, 0.95, -uz);
      const tl = Math.exp(-Math.pow((uy + 0.24) / 0.22, 2)) * smoothstep(-0.55, 0.15, uz) * (1 - smoothstep(0.40, 0.72, uz));
      const sylv = Math.exp(-Math.pow((uy + 0.055 + 0.10 * uz) / 0.060, 2)) * smoothstep(0.0, 0.35, uz) * (1 - smoothstep(0.55, 0.85, uz));
      const sx = 0.282 * (1 - 0.15 * front) * (1 - 0.06 * back) * (1 + 0.06 * tl);
      const sy = 0.300 * (1 - 0.07 * front) * (1 - 0.03 * back);
      const sz = 0.430 * (1 - 0.04 * back);
      let xr = ux * sx * disp + side * 0.186 + side * 0.050 * tl * clamp01(Math.abs(ux) * 1.2);
      let yr = uy * sy * disp - 0.030 * tl * clamp01(1 - Math.abs(ux) * 0.5);
      let zr = uz * sz * disp + 0.020 * tl * smoothstep(-0.2, 0.5, uz);
      xr -= side * 0.048 * sylv * clamp01(Math.abs(ux) * 1.3);
      const wall = 0.030 + 0.014 * N.noise(uy * 6.5 + side * 2.1, uz * 6.5 + 4.3, 7.1);
      const m = side * xr;
      if (m < wall) xr = side * (wall + (m - wall) * 0.06);
      p.setXYZ(i, xr, yr, zr);
      const shade = 0.025 + 0.975 * Math.pow(Math.max(0, Math.min(1, foldH * 1.36)), 1.28);
      col[i * 3] = shade; col[i * 3 + 1] = shade; col[i * 3 + 2] = shade;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    geos.push(g);
    group.add(new THREE.Mesh(g, mat));
  }
  // cerebellum
  const csites = sphereSites(72, 991);
  for (let ci = 0; ci < 2; ci++) {
    const cside = ci === 0 ? -1 : 1;
    let cg = new THREE.IcosahedronGeometry(1, Math.max(3, Math.min(32, detail - 38)));
    cg.deleteAttribute('normal'); cg.deleteAttribute('uv');
    cg = mergeVertices(cg, 1e-4);
    const cp = cg.attributes.position;
    const ccol = new Float32Array(cp.count * 3);
    for (let k = 0; k < cp.count; k++) {
      const cx = cp.getX(k), cy = cp.getY(k), cz = cp.getZ(k);
      const cdx = cx + (N.noise(cx * 3 + 1, cy * 3 + 5, cz * 3 + 9) - 0.5) * 0.3;
      const cdy = cy + (N.noise(cx * 3 + 7, cy * 3 + 2, cz * 3 + 4) - 0.5) * 0.3;
      const cdz = cz + (N.noise(cx * 3 + 11, cy * 3 + 8, cz * 3 + 6) - 0.5) * 0.3;
      const cdl = Math.hypot(cdx, cdy, cdz);
      let cd1 = 9, cd2 = 9;
      for (let q = 0; q < csites.length; q++) {
        const cst = csites[q];
        const cdist = Math.hypot(cdx / cdl - cst.x, cdy / cdl - cst.y, cdz / cdl - cst.z) / cst.w;
        if (cdist < cd1) { cd2 = cd1; cd1 = cdist; } else if (cdist < cd2) { cd2 = cdist; }
      }
      let cedge = Math.max(0, Math.min(1, (cd2 - cd1 - 0.012) / 0.07));
      cedge = cedge * cedge * (3 - 2 * cedge);
      const fold = Math.sin(cy * 58 + N.noise(cx * 2.8, cy * 2.8, cz * 2.8) * 6 + cx * 7) * 0.5 + 0.5;
      const cdisp = 1 + 0.12 * (cedge - 0.55) * 1.5 + 0.060 * (fold - 0.5);
      cp.setXYZ(k, cx * 0.192 * cdisp + cside * 0.124, cy * 0.135 * cdisp - 0.315, cz * 0.174 * cdisp - 0.300);
      const sh = 0.15 + 0.85 * fold;
      ccol[k * 3] = sh; ccol[k * 3 + 1] = sh; ccol[k * 3 + 2] = sh;
    }
    cg.setAttribute('color', new THREE.BufferAttribute(ccol, 3));
    cg.computeVertexNormals();
    geos.push(cg);
    group.add(new THREE.Mesh(cg, matPlain));
  }
  // stem + meninges/cavity pad
  let stemG = new THREE.CylinderGeometry(0.05, 0.075, 0.34, 16, 1, false);
  stemG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(stemG.attributes.position.count * 3).fill(0.22), 3));
  geos.push(stemG);
  const stem = new THREE.Mesh(stemG, matPlain);
  stem.position.set(0, -0.42, -0.18); stem.rotation.x = 0.25;
  group.add(stem);

  group.position.set(0.035, 0.985, 0.085);
  group.rotation.x = 0.11;
  group.rotation.z = 0.03;
  return { group, mats: [mat, matPlain], geos, baseMat: mat };
}

/* ------------------------------------------------------------ */
/* Intact hair crown: a carved marble hair shell over the smooth   */
/* crown of the scanned head, so the bust reads complete before    */
/* the vault cracks; it is removed at the burst (fragments fly).   */
/* ------------------------------------------------------------ */
function buildHairCrown(srcGeo) {
  let src = srcGeo;
  if (!src.index) src = mergeVertices(src, 1e-4);
  const pos = src.attributes.position, nrm = src.attributes.normal, idx = src.index;
  const n = pos.count;
  // wavy hairline: high on the forehead, dropping into the existing temple / nape curls
  function hairW(x, y, z) {
    const front = smoothstep(0.08, 0.32, z);
    const y0 = 0.895 + 0.088 * front + 0.018 * Math.sin(x * 21.0 + z * 12.0) + 0.011 * Math.sin(z * 23.0 + x * 8.0);
    return smoothstep(y0, y0 + 0.085, y);
  }
  const wArr = new Float32Array(n);
  for (let i = 0; i < n; i++) wArr[i] = hairW(pos.getX(i), pos.getY(i), pos.getZ(i));
  const used = new Uint8Array(n);
  for (let f = 0; f < idx.count; f += 3) {
    const a = idx.getX(f), b = idx.getX(f + 1), c = idx.getX(f + 2);
    if (wArr[a] > 0.02 && wArr[b] > 0.02 && wArr[c] > 0.02) { used[a] = 1; used[b] = 1; used[c] = 1; }
  }
  const map = new Int32Array(n).fill(-1);
  const np = [], nn = [];
  for (let i = 0; i < n; i++) if (used[i]) {
    map[i] = np.length / 3;
    np.push(pos.getX(i), pos.getY(i), pos.getZ(i));
    nn.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
  }
  const ni = [];
  for (let f = 0; f < idx.count; f += 3) {
    const a = idx.getX(f), b = idx.getX(f + 1), c = idx.getX(f + 2);
    if (used[a] && used[b] && used[c]) ni.push(map[a], map[b], map[c]);
  }
  // sculpt the hair: centre part, wavy front-to-back locks, fine strand grooves, chisel noise
  const cx = 0.035, nv = np.length / 3;
  for (let i = 0; i < nv; i++) {
    const x0 = np[i * 3], y0 = np[i * 3 + 1], z0 = np[i * 3 + 2];
    const w = hairW(x0, y0, z0);
    if (w < 0.004) continue;
    const u = (x0 - cx) / 0.40;
    const part = Math.exp(-Math.pow((x0 - cx) / 0.034, 2));
    const wav = 0.95 * Math.sin(z0 * 8.2 + y0 * 3.2 + 0.4) + 0.36 * Math.sin(z0 * 16.0 - u * 2.1 + 1.3);
    const ph = u * 8.2 + wav * 0.80;
    const lock = Math.pow(0.5 + 0.5 * Math.cos(ph * Math.PI), 0.74);
    const strand = 0.5 + 0.5 * Math.cos(ph * Math.PI * 3.1 + 0.9 * Math.sin(z0 * 11.0 + u * 2.0) + 1.0);
    const strand2 = 0.5 + 0.5 * Math.cos(ph * Math.PI * 7.0 + 0.5 * Math.sin(z0 * 24.0 + u * 3.0) + 0.7);
    const nz = N.noise(x0 * 23.0 + 4.0, y0 * 23.0 + 9.0, z0 * 23.0 + 3.0) - 0.5;
    // a fuller roll at the crown, swept back toward the nape
    const swell = 0.014 * Math.exp(-Math.pow((z0 + 0.05) / 0.26, 2)) * smoothstep(1.04, 1.22, y0);
    let h = 0.010 + 0.024 * (lock - 0.55) + 0.008 * (strand - 0.5) + 0.0035 * (strand2 - 0.5) + 0.003 * nz + swell;
    h *= 1.0 - 0.88 * part;
    h = 0.0022 + w * (h + 0.010);
    np[i * 3] = x0 + nn[i * 3] * h;
    np[i * 3 + 1] = y0 + nn[i * 3 + 1] * h;
    np[i * 3 + 2] = z0 + nn[i * 3 + 2] * h;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(np, 3));
  g.setIndex(ni);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, marbleMat('hair'));
  m.castShadow = false; m.receiveShadow = true;
  const grp = new THREE.Group();
  grp.add(m);
  // classical topknot / chignon: coiled stone bun tucked at the back-top of the crown
  const bunG = new THREE.SphereGeometry(1, 64, 40);
  const bp = bunG.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const bx = bp.getX(i), by = bp.getY(i), bz = bp.getZ(i);
    const th = Math.atan2(bz, bx), la = Math.acos(Math.max(-1, Math.min(1, by)));
    const coil = 0.5 + 0.5 * Math.cos(th * 3.0 + la * 9.0 + 0.5 * Math.sin(th * 2.0));
    const fine = 0.5 + 0.5 * Math.cos(th * 9.0 + la * 16.0 + 0.4);
    const nn = N.noise(bx * 5.0 + 2.0, by * 5.0 + 7.0, bz * 5.0 + 1.0) - 0.5;
    const hh = 1 + 0.10 * (coil - 0.5) + 0.045 * (fine - 0.5) + 0.045 * nn;
    bp.setXYZ(i, bx * hh * 0.138, by * hh * 0.098, bz * hh * 0.150);
  }
  bunG.computeVertexNormals();
  const bun = new THREE.Mesh(bunG, marbleMat('hair'));
  bun.castShadow = false; bun.receiveShadow = true;
  bun.position.set(0.045, 1.248, -0.21);
  bun.rotation.x = 0.16;
  grp.add(bun);
  return grp;
}

/* ------------------------------------------------------------ */
/* Build scene contents (async: GLB load)                        */
/* ------------------------------------------------------------ */
let statue, statueMat, brain, brainGroup, brainGlow = 0, cutConst = [], hairCrown = null;
let capPieces = [], capMeshes = [], rimMeshes = [], rimBand = null, cavity;
let mirrorCam, floorMesh, floorMat, sunMesh, sunHalo, windowWarm, windowCool, wallMesh, orbMesh, dustPoints, burstPoints, shaftMats = [], stoneArch = null;
let ringGroup, brassMat, boneOuterMat, boneInnerMat;
let sunWorld = new THREE.Vector3(...LOOK.sunPos);


function makeDust() {
  const rand = mkRng(3301);
  const AMB = LOW ? 300 : 600, BUR = LOW ? 140 : 260;
  const total = AMB + BUR;
  const base = new Float32Array(total * 3), dir = new Float32Array(total * 3), seed = new Float32Array(total), size = new Float32Array(total), speed = new Float32Array(total), kind = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const amb = i < AMB;
    seed[i] = rand();
    if (amb) {
      base[i * 3] = -3.2 + rand() * 5.8;
      base[i * 3 + 1] = -0.05 + rand() * 2.9;
      base[i * 3 + 2] = -3.2 + rand() * 3.4;
      size[i] = 0.009 + rand() * 0.026;
      speed[i] = 0.04 + rand() * 0.12;
      kind[i] = 0;
    } else {
      const a = rand() * Math.PI * 2, ph = rand() * 1.5, r = 0.55 + rand() * 0.35;
      base[i * 3] = 0.02; base[i * 3 + 1] = 1.02; base[i * 3 + 2] = 0.08;
      dir[i * 3] = Math.cos(a) * Math.sin(ph + 0.5) * r;
      dir[i * 3 + 1] = 0.25 + rand() * 0.75;
      dir[i * 3 + 2] = Math.sin(a) * Math.sin(ph + 0.5) * r * 0.8 + 0.25;
      size[i] = 0.012 + rand() * 0.036;
      speed[i] = 0.55 + rand() * 1.7;
      kind[i] = 1;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(base, 3));
  g.setAttribute('aDir', new THREE.Float32BufferAttribute(dir, 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
  g.setAttribute('aSpeed', new THREE.Float32BufferAttribute(speed, 1));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uBurstT: { value: -1 }, uOrigin: { value: new THREE.Vector3(0.02, 1.04, 0.08) },
      uWarm: { value: new THREE.Color(THEME === 'black' ? '#d8d0c2' : '#e2e8ee') }, uCool: { value: new THREE.Color(THEME === 'black' ? '#aeb6c0' : '#a8c2cc') },
      uCount: { value: total }, uPixel: { value: H / 1080 },
    },
    vertexShader: `
      attribute vec3 aDir; attribute float aSeed, aSize, aSpeed, aKind;
      uniform float uTime, uBurstT, uCount, uPixel; uniform vec3 uOrigin;
      varying float vAlpha, vKind, vSeed; varying float vSize;
      void main(){
        vec3 p = position;
        float bt = max(0.0, uBurstT);
        if (aKind > 0.5) {
          float u = clamp(bt / 1.25, 0.0, 1.0);
          float e = 1.0 - pow(1.0 - u, 3.0);
          p = uOrigin + aDir * (aSpeed * e) + vec3(0.0, -0.16 * e * e, 0.0);
          p += vec3(sin(uTime * 0.8 + aSeed * 20.0), cos(uTime * 0.6 + aSeed * 14.0), sin(uTime * 0.7 + aSeed * 11.0)) * 0.055 * bt;
          vAlpha = 0.72 * step(0.0, uBurstT) * clamp(1.0 - bt / 2.4, 0.0, 1.0) * (0.32 + 0.58 * aSeed);
        } else {
          p += vec3(sin(uTime * 0.21 + aSeed * 20.0), sin(uTime * 0.17 + aSeed * 13.0) * 0.55, cos(uTime * 0.19 + aSeed * 9.0)) * vec3(0.22, 0.12, 0.16) * (0.5 + aSeed);
          vAlpha = 0.06 + 0.09 * aSeed;
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float sz = aSize * (aKind > 0.5 ? 1.15 : 1.0) * 190.0 * uPixel / max(0.2, -mv.z);
        gl_PointSize = clamp(sz, 0.8, 34.0);
        vKind = aKind; vSeed = aSeed;
      }`,
    fragmentShader: `
      varying float vAlpha, vKind, vSeed; uniform vec3 uWarm, uCool;
      void main(){
        vec2 q = gl_PointCoord - 0.5;
        float r = length(q) * 2.0;
        if (r > 1.0) discard;
        float a = pow(1.0 - r, 2.2) * vAlpha;
        vec3 c = mix(uCool, uWarm, smoothstep(0.25, 0.85, vSeed));
        gl_FragColor = vec4(c * a * 0.72, 1.0);
      }`,
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}

async function build() {
  boneOuterMat = boneMat(false);
  boneInnerMat = boneMat(true);
  brassMat = makeBrassMat();

  /* ---- bust ---- */
  const buf = await (await fetch('/p5/assets/aphrodite.glb')).arrayBuffer();
  const gltf = await new GLTFLoader().parseAsync(buf, '');
  let mesh = gltf.scene.getObjectByProperty('isMesh', true);
  const geo = mesh.geometry;
  geo.rotateZ(Math.PI); geo.rotateY(Math.PI); geo.rotateY(-0.15);

  // cut planes: open the cranial vault + trim below the mirror plane
  // crown fracture: three slightly tilted planes keep the face intact and take off
  // the upper vault (cut y ≈ 1.0–1.16 around the skull), asymmetric like a real break.
  function cutPlane(nx, ny, nz, d) {
    const n = new THREE.Vector3(nx, ny, nz).normalize();
    return new THREE.Plane(n.clone().negate(), d / Math.sqrt(nx * nx + ny * ny + nz * nz));
  }
  const clipPlanes = [
    cutPlane(0.05, 0.99, 0.12, 1.075),
    cutPlane(0.16, 0.985, 0.0, 1.075),
    cutPlane(-0.12, 0.99, 0.10, 1.09),
  ];
  cutConst = clipPlanes.map((p) => p.constant);
  clipPlanes.forEach((p) => { p.constant = p.constant + 2.8; });
  const lowerClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MIRROR_Y + 0.004); // keep y > MIRROR_Y
  const allClips = clipPlanes.concat([lowerClip]);
  statueMat = marbleMat();
  statueMat.clippingPlanes = allClips;
  statueMat.clipShadows = true;
  statue = new THREE.Mesh(geo, statueMat);
  statue.castShadow = true; statue.receiveShadow = true;
  scene.add(statue);
  // intact, complete hair crown over the smooth scan crown (removed when the vault cracks)
  hairCrown = buildHairCrown(geo);
  scene.add(hairCrown);

  // cavity / dark interior + wet membrane ring
  cavity = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), new THREE.MeshStandardMaterial({ color: 0x120908, roughness: 0.7, metalness: 0, side: THREE.BackSide }));
  cavity.position.set(0.02, 0.95, 0.03); cavity.scale.set(0.95, 0.82, 0.86); cavity.visible = false;
  scene.add(cavity);

  /* ---- brain ---- */
  brain = buildBrain(LOOK.brain, 72);
  brainGroup = brain.group;
  brainGroup.visible = false;
  scene.add(brainGroup);

  /* ---- marble skull-cap chunks + chips (same stone as the bust) ---- */
  const capOuterMat = marbleMat('statue');
  const capInnerMat = freshStoneMat();
  const capDefs = [];
  for (let j = 0; j < 8; j++) capDefs.push({ a: (j / 8) * Math.PI * 2 + 0.24 + (rnd() - 0.5) * 0.22, phi: 1.05 + (rnd() - 0.5) * 0.11, arc: 0.245 + rnd() * 0.060, th: 0.040 + rnd() * 0.022, ring: 0 });
  for (let k = 0; k < 5; k++) capDefs.push({ a: (k / 5) * Math.PI * 2 + 0.58 + (rnd() - 0.5) * 0.20, phi: 0.46 + (rnd() - 0.5) * 0.12, arc: 0.265 + rnd() * 0.060, th: 0.038 + rnd() * 0.020, ring: 1 });
  const capRoot = new THREE.Group(); scene.add(capRoot);
  capDefs.forEach((d, idx) => {
    const dir = domeDir(d.a, d.phi);
    const g = makePlate(dir, d.arc, d.th, 100 + idx, 6, 28);
    const center = g.userData.center;
    const m = new THREE.Mesh(g, [capOuterMat, capInnerMat]);
    m.castShadow = false; m.receiveShadow = true;
    m.position.copy(center);
    m.rotation.set(0, 0, 0);
    m.visible = false;
    capRoot.add(m);
    // flight target: loose orbit around the opened head, drifting outward & up
    const out = 0.98 + rnd() * 0.42;
    const target = new THREE.Vector3(
      CAP_C.x + Math.cos(d.a) * out + (rnd() - 0.5) * 0.18,
      (d.ring ? 1.84 : 1.46) + rnd() * 0.24,
      CAP_C.z + Math.sin(d.a) * out * 0.86 + 0.06 + (rnd() - 0.5) * 0.24,
    );
    capPieces.push({
      mesh: m, start: center.clone(), target,
      rot0: [m.rotation.x, m.rotation.y, m.rotation.z],
      spin: [(rnd() - 0.5) * 5.2, (rnd() - 0.5) * 6.4, (rnd() - 0.5) * 5.0],
      slowSpin: [(rnd() - 0.5) * 0.42, (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.42],
      delay: rnd() * 0.05, dur: 0.78 + rnd() * 0.36, arc: 0.07 + rnd() * 0.15,
      drift: [rnd() * 6.28, 0.016 + rnd() * 0.03, rnd() * 6.28],
      dir: { x: Math.cos(d.a), z: Math.sin(d.a) },
      ring: d.ring,
    });
    capMeshes.push(m);
  });
  // small bone chips (thin flakes + a few shards)
  for (let c = 0; c < 7; c++) {
    const a = rnd() * Math.PI * 2, phi = 0.95 + rnd() * 0.30;
    const dir = domeDir(a, phi);
    const arc = 0.07 + rnd() * 0.075;
    const g = makePlate(dir, arc, 0.016 + rnd() * 0.014, 500 + c, 3, 14);
    const center = g.userData.center;
    const m = new THREE.Mesh(g, [capOuterMat, capInnerMat]);
    m.castShadow = false;
    m.position.copy(center);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    m.visible = false;
    capRoot.add(m);
    const out = 0.86 + rnd() * 0.50;
    const target = new THREE.Vector3(
      CAP_C.x + Math.cos(a) * out, 1.48 + rnd() * 0.34, CAP_C.z + Math.sin(a) * out * 0.8 + 0.10,
    );
    capPieces.push({
      mesh: m, start: center.clone(), target,
      rot0: [m.rotation.x, m.rotation.y, m.rotation.z],
      spin: [(rnd() - 0.5) * 9, (rnd() - 0.5) * 10, (rnd() - 0.5) * 9],
      slowSpin: [(rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.8],
      delay: rnd() * 0.06, dur: 0.72 + rnd() * 0.5, arc: 0.05 + rnd() * 0.16,
      drift: [rnd() * 6.28, 0.025 + rnd() * 0.04, rnd() * 6.28],
      dir: { x: Math.cos(a), z: Math.sin(a) }, ring: 0, chip: true,
    });
    capMeshes.push(m);
  }

  // (the old continuous collar read as a smooth hat-brim; replaced by many
  // overlapping jagged shards of broken rim that leave real gaps and thin edges)
  rimBand = null;

  // torn bone rim: irregular thin shards left clinging around the opening, at
  // varying height/tilt, so the cut reads as a broken thin skull edge.
  for (let r = 0; r < 7; r++) {
    const a = Math.PI * 0.5 + 1.05 + (r / 7) * (Math.PI * 2 - 2.10) + (rnd() - 0.5) * 0.18;
    const phi = 1.245 + (rnd() - 0.5) * 0.13;
    const dir = domeDir(a, phi);
    const g = makePlate(dir, 0.06 + rnd() * 0.10, 0.010 + rnd() * 0.009, 900 + r, 3, 12);
    const m = new THREE.Mesh(g, [capOuterMat, capInnerMat]);
    m.castShadow = false; m.receiveShadow = true;
    m.position.copy(g.userData.center).addScaledVector(domeNormal(dir), 0.010 + rnd() * 0.012);
    m.rotation.set((rnd() - 0.5) * 1.1, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.9);
    m.visible = false;
    capRoot.add(m);
    rimMeshes.push(m);
  }
  // ragged rim shards scattered along the torn edge — some hang over the forehead
  // and hairline, so the opening looks ripped through stone, not a neat headband.
  for (let r = 0; r < 3; r++) {
    const a = Math.PI * 0.5 + 1.35 + (r / 3) * (Math.PI * 2 - 2.70) + (rnd() - 0.5) * 0.24;
    const phi = 1.235 + rnd() * 0.13;
    const dir = domeDir(a, phi);
    const g = makePlate(dir, 0.06 + rnd() * 0.10, 0.009 + rnd() * 0.008, 1400 + r, 3, 12);
    const m = new THREE.Mesh(g, [capOuterMat, capInnerMat]);
    m.castShadow = false; m.receiveShadow = true;
    m.position.copy(g.userData.center).addScaledVector(domeNormal(dir), 0.012 + rnd() * 0.016);
    m.rotation.set((rnd() - 0.5) * 1.2, (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 1.1);
    m.visible = false;
    capRoot.add(m);
    rimMeshes.push(m);
  }

  /* ---- mirror floor (planar reflection) + torn bone rim ---- */
  floorMat = new THREE.ShaderMaterial({
    uniforms: {
      tRefl: { value: mirrorRT.texture }, uTexMat: { value: new THREE.Matrix4() },
      uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uFogColor: { value: new THREE.Color(LOOK.floor.fog) }, uFogDensity: { value: LOOK.fogDensity },
      uBase: { value: new THREE.Color(LOOK.floor.base) }, uTint: { value: new THREE.Color(LOOK.floor.reflTint) },
      uWarm: { value: new THREE.Color(THEME === 'black' ? '#ffd4a4' : '#d2ecff') },
    },
    vertexShader: `
      varying vec3 vW; uniform mat4 uTexMat;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      varying vec3 vW; uniform sampler2D tRefl; uniform mat4 uTexMat; uniform float uTime, uFogDensity;
      uniform vec3 uCam, uFogColor, uBase, uTint, uWarm;
      ${NOISE_GLSL}
      void main(){
        vec2 xz = vW.xz;
        float r1 = mlFbm3(vec3(xz * 1.35, uTime * 0.05));
        float r2 = mlFbm3(vec3(xz * 3.4 + 4.0, uTime * 0.08));
        float r3 = mlFbm3(vec3(xz * 8.0 + 9.0, uTime * 0.11));
        float cd = length(xz - vec2(0.04, 0.08));
        vec2 rdir = normalize(xz - vec2(0.04, 0.08) + vec2(1e-4));
        float ang = atan(xz.y - 0.08, xz.x - 0.04);
        float bt = max(0.0, uTime - 0.95);
        // still black water: slow film ripple + capillary ripple hugging the chest + burst rings
        vec2 rip = vec2(r2 - 0.5, r3 - 0.5) * 0.0028 + vec2(r1 - 0.5) * 0.0014;
        float ringD = cd - 0.42 - bt * 0.34;
        float rings = sin(ringD * 30.0 - bt * 2.0) * exp(-abs(ringD) * 2.4) * (0.35 + 0.65 * exp(-bt * 0.42)) * smoothstep(0.0, 0.10, bt);
        float slowR = sin((cd - 0.46) * 58.0 - uTime * 2.4) * exp(-abs(cd - 0.46) * 9.0) * 0.80;
        float cap = sin((cd - 0.46) * 96.0 - uTime * 3.2 + 1.2 * sin(ang * 5.0)) * exp(-abs(cd - 0.46) * 16.0) * 0.65;
        rip += rdir * (rings * 0.0058 + slowR * 0.0042 + cap * 0.0028);
        vec4 rp = uTexMat * vec4(vW, 1.0);
        vec2 ruv = rp.xy / max(rp.w, 1e-4) + rip;
        // bright wet meniscus hugging the chest contour: stronger reflection glint + local bend
        float men = smoothstep(0.088, 0.0, abs(cd - 0.455 + 0.020 * sin(ang * 7.0)));
        ruv += rdir * men * 0.0045 * sin(cd * 70.0 - uTime * 2.8);
        // wet mirror: sharp reflection, just a whisper of wet blur
        vec3 refl = texture2D(tRefl, ruv).rgb * 0.84;
        refl += texture2D(tRefl, ruv + vec2(0.00028, 0.00012)).rgb * 0.06;
        refl += texture2D(tRefl, ruv - vec2(0.00028, 0.00012)).rgb * 0.06;
        refl += texture2D(tRefl, ruv + vec2(0.00010, -0.00035)).rgb * 0.02;
        refl += texture2D(tRefl, ruv - vec2(0.00010, -0.00035)).rgb * 0.02;
        refl *= uTint;
        vec3 V = normalize(uCam - vW);
        float fres = 0.09 + 0.91 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.05);
        vec3 base = uBase;
        float grain = mlFbm(vec3(xz * 5.0 + 2.0, 0.7));
        float scratch = smoothstep(0.915, 0.97, 1.0 - abs(2.0 * mlFbm(vec3(xz.x * 1.4, xz.y * 34.0, 2.0)) - 1.0)) * smoothstep(0.35, 0.7, r1);
        base *= 0.65 + 0.8 * grain;
        vec3 col = base * (1.0 - fres) + refl * fres * 1.26;
        col += uWarm * scratch * 0.045 * (0.4 + fres);
        // water lip + capillary glints + burst rings catching the key/back light
        col += uWarm * men * 0.21 * (0.35 + 0.65 * fres);
        col += uWarm * max(slowR + cap * 0.6, 0.0) * 0.075 * (0.35 + fres);
        col += uWarm * max(rings, 0.0) * 0.085 * (0.35 + fres);
        // soft contact occlusion right where the chest enters the water
        col *= mix(0.93, 1.0, smoothstep(0.08, 0.62, cd));
        float dist = length(uCam - vW);
        col = mix(col, uFogColor, 1.0 - exp(-uFogDensity * dist * 0.34));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(48, 48, 1, 1), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, MIRROR_Y, 0);
  scene.add(floorMesh);
  mirrorCam = new THREE.PerspectiveCamera(30, W / H, 0.1, 40);

  /* ---- background wall + practical window strips + moon/sun ---- */
  const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(THEME === 'black' ? '#191512' : '#12191c'), roughness: 0.97, metalness: 0.0 });
  wallMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wf = mlFbm(vW * 1.4 + vec3(2.0, 5.0, 1.0));
        float wf2 = mlFbm(vW * 5.0 + vec3(1.0, 8.0, 3.0));
        diffuseColor.rgb *= 0.55 + 0.85 * wf + 0.22 * wf2;
      `);
  };
  wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), wallMat);
  wallMesh.position.set(0, 2.4, -5.6); wallMesh.receiveShadow = false;
  scene.add(wallMesh);
  // faint architectural pilasters / arch silhouettes
  const pilMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(THEME === 'black' ? '#0d0b09' : '#0b1114'), roughness: 0.92 });
  // (pilasters removed: the hazy wall + window slits read cleaner behind the bust)
  function lightStrip(x, y, z, w, h, rgb) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uCol: { value: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform vec3 uCol; ${NOISE_GLSL}
        void main(){
          float ex = smoothstep(0.0, 0.38, vUv.x) * smoothstep(1.0, 0.62, vUv.x);
          float ey = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
          float n = 0.72 + 0.4 * mlFbm(vec3(vUv * vec2(3.0, 8.0), 2.0));
          gl_FragColor = vec4(uCol * ex * ey * n * 1.9, 1.0);
        }`,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); scene.add(m); return m;
  }
  windowWarm = null; windowCool = null;
  // weathered stone architecture behind the haze: an echoing oculus ring around
  // the sun, heavy columns and a lintel — all far out of focus, dark, warm-rimmed.
  const stoneMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(THEME === 'black' ? '#1a1512' : '#141b1e'), roughness: 0.9, metalness: 0.0 });
  const archGrp = new THREE.Group();
  const oc = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.22, 14, 72), stoneMat);
  oc.position.set(sunWorld.x, sunWorld.y, -4.64); oc.scale.set(1.0, 1.06, 1.0); archGrp.add(oc);
  const oc2 = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.14, 10, 56), stoneMat);
  oc2.position.set(sunWorld.x, sunWorld.y, -4.72); oc2.scale.set(1.0, 1.08, 1.0); archGrp.add(oc2);
  for (const [x, w, h] of [[-3.3, 0.62, 8.5], [-3.95, 0.34, 8.5], [4.55, 0.55, 8.5], [5.2, 0.3, 8.5]]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.55), stoneMat);
    col.position.set(x, 2.3, -4.7); archGrp.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.5, 0.7), stoneMat);
  lintel.position.set(0.6, 4.15, -4.7); archGrp.add(lintel);
  scene.add(archGrp); stoneArch = archGrp;
  // drifting volumetric haze shafts from the off-frame warm window (left, high)
  function addShaft(pos, rotZ, w, h, rgb, op, seed) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uCol: { value: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]) }, uOp: { value: op }, uTime: { value: 0 }, uSeed: { value: seed } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform vec3 uCol; uniform float uOp, uTime, uSeed; ${NOISE_GLSL}
        void main(){
          float beam = exp(-pow((vUv.y - 0.5) * 2.0 / 0.56, 2.0));
          float along = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.58, vUv.x);
          float n = 0.48 + 0.80 * mlFbm(vec3(vUv * vec2(2.2, 3.4) + uSeed, uTime * 0.045 + uSeed));
          float n2 = mlFbm(vec3(vUv * vec2(5.0, 6.0) + uSeed * 2.0, uTime * 0.03 + 2.0));
          gl_FragColor = vec4(uCol * beam * along * n * (0.6 + 0.7 * n2) * uOp, 1.0);
        }`,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos); m.rotation.z = rotZ; scene.add(m); shaftMats.push(mat); return m;
  }
  addShaft([-1.9, 2.5, -3.2], -0.50, 8.5, 1.5, [1.0, 0.56, 0.30], 0.10, 1.3);
  addShaft([0.1, 2.1, -2.7], -0.42, 7.5, 0.9, [1.0, 0.60, 0.34], 0.055, 4.1);
  addShaft([-2.8, 1.4, -2.3], -0.62, 6.5, 0.8, [1.0, 0.62, 0.36], 0.04, 7.7);
  // moon / sun disc: mottled luminous HDR disc + halo
  function sunMaterial(hdr, radius, halo) {
    return new THREE.ShaderMaterial({
      uniforms: { uA: { value: new THREE.Color(LOOK.sunA) }, uB: { value: new THREE.Color(LOOK.sunB) }, uHot: { value: new THREE.Color(LOOK.sunHot) }, uHdr: { value: hdr }, uTime: { value: 0 }, uHalo: { value: halo ? 1 : 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vUv; uniform vec3 uA, uB, uHot; uniform float uHdr, uTime, uHalo; ${NOISE_GLSL}
        void main(){
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          float ang = atan(p.y, p.x);
          float edge = 1.0 - 0.055 * mlNoise(vec3(cos(ang) * 2.6 + 1.0, sin(ang) * 2.6 + 3.0, uTime * 0.02)) - 0.025 * sin(ang * 5.0 + 1.2);
          float rr = r / clamp(edge, 0.86, 1.05);
          if (rr > 1.0) discard;
          float n = mlFbm(vec3(p * 3.4 + 2.0, uTime * 0.03));
          float n2 = mlFbm(vec3(p * 8.0 + 5.0, 1.0 + uTime * 0.02));
          float cloud = mlFbm(vec3(p * 1.9 + vec2(7.0, 3.0), 3.0 + uTime * 0.015));
          float rim = smoothstep(1.0, 0.80, rr);
          float core = smoothstep(0.62, 0.0, rr);
          vec3 col = mix(uA, uB, smoothstep(0.15, 0.9, rr * 0.75 + n * 0.55));
          col = mix(col, uHot, core * 0.42);
          float mott = 0.48 + 0.68 * n + 0.26 * n2 + 0.30 * (cloud - 0.5);
          if (uHalo > 0.5) {
            float a = pow(1.0 - rr, 3.0) * 0.42;
            gl_FragColor = vec4(col * uHdr * mott * a, 1.0);
          } else {
            gl_FragColor = vec4(col * uHdr * mott * rim * (0.55 + 0.5 * core), rim);
          }
        }`,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    });
  }
  sunMesh = new THREE.Mesh(new THREE.PlaneGeometry(LOOK.sunRadius * 2, LOOK.sunRadius * 2), sunMaterial(LOOK.sunHdr, LOOK.sunRadius, false));
  sunMesh.position.copy(sunWorld);
  scene.add(sunMesh);
  sunHalo = new THREE.Mesh(new THREE.PlaneGeometry(LOOK.sunRadius * 5.2, LOOK.sunRadius * 5.2), sunMaterial(LOOK.sunHdr * 0.24, LOOK.sunRadius, true));
  sunHalo.position.set(sunWorld.x, sunWorld.y, sunWorld.z - 0.02);
  scene.add(sunHalo);

  /* ---- brass orbit rings (physical echo of the old orbit motif) ---- */
  ringGroup = new THREE.Group();
  // worn, broken armillary arcs (not perfect magic circles): segments with gaps,
  // uneven section, dents, tarnish — some pass behind the head, some in front.
  function deformTorus(g, R, r, seed) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const u = Math.atan2(y, x);
      const rad = Math.hypot(x, y);
      const rho = rad - R;
      const v = Math.atan2(z, rho);
      const rr = r * (0.72 + 0.34 * Math.sin(u * 9 + seed) + 0.22 * Math.sin(u * 17 + seed * 2.3));
      const RR = R * (1 + 0.008 * Math.sin(u * 5 + seed * 1.7) + 0.004 * Math.sin(u * 11 + seed));
      const nrad = RR + rr * Math.cos(v);
      p.setXYZ(i, nrad * Math.cos(u), nrad * Math.sin(u), rr * Math.sin(v) + 0.018 * Math.sin(u * 4 + seed * 1.1));
    }
    g.computeVertexNormals();
    return g;
  }
  const ringDefs = [
    { r: 1.64, tube: 0.0095, arc: 4.95, pos: [0.03, 1.02, -0.14], rot: [0.30, 0.14, 0.70], seed: 11 },
    { r: 1.24, tube: 0.0078, arc: 3.75, pos: [0.03, 1.10, -0.28], rot: [0.44, -0.52, 2.45], seed: 23 },
    { r: 2.02, tube: 0.0120, arc: 4.25, pos: [0.03, 0.74, -0.40], rot: [0.10, 0.52, 3.35], seed: 37 },
  ];
  for (const d of ringDefs) {
    const g = deformTorus(new THREE.TorusGeometry(d.r, d.tube, LOW ? 6 : 8, LOW ? 80 : 160, d.arc), d.r, d.tube, d.seed);
    const m = new THREE.Mesh(g, brassMat);
    m.position.set(...d.pos); m.rotation.set(...d.rot);
    ringGroup.add(m);
  }
  ringGroup.visible = false;
  scene.add(ringGroup);

  /* ---- foreground: glass orb + small floor debris ---- */
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(THEME === 'black' ? '#0e0d0c' : '#0c1114'), roughness: 0.035, metalness: 0.0, transmission: 0.0,
    envMapIntensity: 2.0, clearcoat: 1.0, clearcoatRoughness: 0.025, ior: 1.52, specularIntensity: 1.0,
  });
  orbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.135, 48, 36), glassMat);
  orbMesh.position.set(-0.34, MIRROR_Y + 0.134, 2.52);
  orbMesh.castShadow = false;
  orbMesh.visible = false;
  scene.add(orbMesh);
  // little brass dish/ring under the orb + debris on the mirror
  const saucer = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.011, 8, 48), brassMat);
  saucer.rotation.x = Math.PI / 2; saucer.position.set(-0.34, MIRROR_Y + 0.010, 2.52); saucer.visible = false;
  /* ---- dust ---- */
  dustPoints = makeDust();
  dustPoints.visible = !DEBUG.nodust;
  scene.add(dustPoints);

  // camera aspect + initial projection
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  updateCamera(0);
  updateWorld(0);
  renderer.compile ? null : null;
  window.__film.ready = true;
}

/* ------------------------------------------------------------ */
/* Timeline                                                      */
/* ------------------------------------------------------------ */
function cameraParams() {
  if (IS_MOBILE) return { fov: 32, targetX: 0.50, dist0: 8.6, dist1: 7.1, lookY0: -0.05, lookY1: 0.34, camH0: 0.56, camH1: 0.44 };
  if (IS_TABLET) return { fov: 30, targetX: 0.58, dist0: 7.4, dist1: 5.6, lookY0: 0.38, lookY1: 0.66, camH0: 0.55, camH1: 0.42 };
  return { fov: 30, targetX: 0.64, dist0: 5.9, dist1: 4.5, lookY0: 0.32, lookY1: 0.64, camH0: 0.55, camH1: 0.42 };
}
const CAM = cameraParams();
function smoothCamU(t) {
  // one restrained, velocity-continuous push across the whole shot
  const u = clamp01(t / TIMELINE.end);
  return u * u * u * (u * (u * 6 - 15) + 10); // smootherstep
}
let curCamState = { focus: 6, sunUv: new THREE.Vector2(0.7, 0.25) };
function updateCamera(t) {
  const u = smoothCamU(t);
  const dist = CAM.dist0 + (CAM.dist1 - CAM.dist0) * u;
  const lookY = CAM.lookY0 + (CAM.lookY1 - CAM.lookY0) * u;
  const camH = CAM.camH0 + (CAM.camH1 - CAM.camH0) * u;
  const aspect = W / H;
  const halfW = Math.tan(CAM.fov * Math.PI / 360) * dist * aspect;
  const lookX = -(CAM.targetX - 0.5) * 2 * halfW;
  const arc = (-0.12 + 0.16 * u);
  camera.fov = CAM.fov;
  camera.position.set(lookX + arc, lookY + camH, dist);
  camera.lookAt(lookX, lookY, 0);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  curCamState.dist = dist; curCamState.lookY = lookY;
}

function warpTime(t) {
  const a = TIMELINE.slowIn, b = TIMELINE.slowIn + 0.55;
  if (t <= a) return t;
  if (t <= b) { const u = (t - a) / (b - a); return a + (b - a) * (u - (1 - SLOW_RATE) * (u * u * u - 0.5 * u * u * u * u)); }
  return a + (b - a) * (1 - (1 - SLOW_RATE) * 0.5) + (t - b) * SLOW_RATE;
}

function updateWorld(t) {
  const burstT = t - TIMELINE.burst;
  const slow = smoothstep(TIMELINE.slowIn, TIMELINE.slowFull, t);
  const warp = warpTime(t);
  const tw = Math.max(0, warp - TIMELINE.burst);
  const shake = burstT >= 0 ? Math.exp(-burstT / 0.15) * clamp01(burstT / 0.02) : 0;

  // camera breathing + tiny impact shake (restrained)
  updateCamera(t);
  camera.position.x += Math.sin(burstT * 43) * 0.007 * shake;
  camera.position.y += Math.cos(burstT * 37) * 0.005 * shake;
  camera.lookAt(
    -(CAM.targetX - 0.5) * 2 * Math.tan(CAM.fov * Math.PI / 360) * (curCamState.dist || CAM.dist0) * (W / H),
    curCamState.lookY + Math.sin(burstT * 31) * 0.004 * shake,
    0.0,
  );
  camera.updateMatrixWorld();

  if (DEBUG.brainview) {
    // review-only side close-up of the brain (reference comparison); never used in the film
    camera.position.set(2.30, 1.40, 1.46);
    camera.fov = 30; camera.updateProjectionMatrix();
    camera.lookAt(0.04, 1.03, 0.10);
    camera.updateMatrixWorld();
  }

  // focus: eyes -> brain (soft rack during burst -> slow-mo)
  const fEyes = new THREE.Vector3(0.04, 0.88, 0.58);
  const fBrain = new THREE.Vector3(0.035, 1.12, 0.30);
  const fu = smoothstep(0.82, 1.80, t);
  const fp = fEyes.clone().lerp(fBrain, fu);
  curCamState.focus = DEBUG.brainview ? camera.position.distanceTo(new THREE.Vector3(0.04, 1.03, 0.10)) : camera.position.distanceTo(fp);

  // sun screen position for god rays
  const suv = sunWorld.clone().project(camera);
  curCamState.sunUv.set(suv.x * 0.5 + 0.5, suv.y * 0.5 + 0.5);

  // skull opening
  const open = burstT <= 0 ? 0 : easeOutCubic(clamp01(burstT / 0.075));
  for (let i = 0; i < 3; i++) {
    const p = statueMat.clippingPlanes[i];
    p.constant = cutConst[i] + 2.8 * (1 - open);
  }
  statueMat.clippingPlanes[3].constant = -MIRROR_Y + 0.004;
  uFilmOpen.value = open;

  // brain
  const showBrain = burstT >= 0;
  brainGroup.visible = showBrain && !DEBUG.nobrain;
  if (hairCrown) hairCrown.visible = burstT < 0 && !DEBUG.nohair;
  cavity.visible = false;
  if (showBrain) {
    const reveal = smoothstep(0, 0.36, burstT);
    const slowPulse = Math.sin(warp * 1.25) * 0.5 + 0.5;
    brainGroup.scale.setScalar(0.925 + 0.065 * easeOutCubic(reveal) + 0.010 * slowPulse * reveal);
    brainGroup.rotation.y = 0.04 + Math.sin(warp * 0.42) * 0.075;
    brainGroup.rotation.x = 0.10 + Math.sin(warp * 0.36 + 0.6) * 0.04;
    brainGroup.rotation.z = 0.03 + Math.sin(warp * 0.29) * 0.022;
    const pulse = 0.72 + 0.42 * slowPulse;
    const emi = 0; // carved-stone brain: no glow
    for (const m of brain.mats) m.emissiveIntensity = emi;
    brainLight.intensity = LOOK.brain.light * (0.06 + 0.92 * reveal) * (0.82 + 0.34 * slowPulse);
    brainLight.position.set(0.035 + Math.sin(warp * 0.55) * 0.08, 1.12 + Math.sin(warp * 0.4) * 0.03, 0.22 + Math.cos(warp * 0.5) * 0.05);
  } else {
    brainLight.intensity = 0;
  }
  // impact flash light
  impactLight.intensity = burstT >= 0 ? 2.0 * Math.exp(-burstT / 0.11) : 0;
  impactLight.position.set(0.04 + Math.sin(burstT * 40) * 0.12 * shake, 1.18, 0.64 + Math.cos(burstT * 30) * 0.08 * shake);

  // torn rim appears as the vault opens
  for (const m of rimMeshes) m.visible = burstT >= 0 && !DEBUG.noshards && !DEBUG.norim; // stone rim shards hug the opened edge (sides/back only)
  if (rimBand) rimBand.visible = burstT >= 0 && !DEBUG.noshards;
  // skull plates + chips
  for (const p of capPieces) {
    const m = p.mesh;
    m.visible = burstT >= 0 && !DEBUG.noshards && !(DEBUG.nochips && p.chip) && !(DEBUG.nocap && !p.chip);
    if (burstT < 0) continue;
    const u = clamp01((tw - p.delay) / p.dur);
    const ePos = 1 - Math.pow(1 - u, 4);
    const eKick = 1 - Math.pow(1 - u, 6);
    const eSpin = 1 - Math.pow(1 - u, 3);
    m.position.copy(p.start).lerp(p.target, ePos);
    m.position.y += p.arc * Math.sin(Math.PI * ePos);
    m.position.x += p.dir.x * 0.07 * eKick;
    m.position.z += p.dir.z * 0.07 * eKick;
    const sd = slow * (0.35 + 0.65 * u);
    m.position.x += Math.sin(warp * 0.52 + p.drift[0]) * p.drift[1] * sd;
    m.position.y += Math.cos(warp * 0.46 + p.drift[2]) * p.drift[1] * 0.7 * sd;
    m.position.z += Math.sin(warp * 0.44 + p.drift[0] * 1.7) * p.drift[1] * 0.6 * sd;
    m.rotation.x = p.rot0[0] + p.spin[0] * eSpin + warp * p.slowSpin[0] * 0.35 * slow;
    m.rotation.y = p.rot0[1] + p.spin[1] * eSpin + warp * p.slowSpin[1] * 0.35 * slow;
    m.rotation.z = p.rot0[2] + p.spin[2] * eSpin + warp * p.slowSpin[2] * 0.35 * slow;
  }
  // dust
  if (dustPoints) {
    dustPoints.material.uniforms.uTime.value = t;
    dustPoints.material.uniforms.uBurstT.value = burstT;
  }
  // floor / sun time
  if (floorMat) {
    floorMat.uniforms.uTime.value = t;
    floorMat.uniforms.uCam.value.copy(camera.position);
  }
  if (sunMesh) sunMesh.material.uniforms.uTime.value = t;
  if (sunHalo) sunHalo.material.uniforms.uTime.value = t;
  for (const m of shaftMats) m.uniforms.uTime.value = t;

  // exposure boost in slow-mo + tiny flash on impact
  let expo = LOOK.exposure + 0.055 * slow * (0.5 + 0.5 * Math.sin(warp * 0.9));
  if (burstT >= 0) expo += 0.045 * Math.exp(-burstT / 0.13);
  gradeMat.uniforms.uExposure.value = expo;
}

/* ------------------------------------------------------------ */
/* Mirror camera + subframe render + post                        */
/* ------------------------------------------------------------ */
const biasMat = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
function updateMirror() {
  const camPos = camera.position;
  mirrorCam.position.set(camPos.x, 2 * MIRROR_Y - camPos.y, camPos.z);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const look = camPos.clone().add(fwd);
  const lookRef = new THREE.Vector3(look.x, 2 * MIRROR_Y - look.y, look.z);
  const upRef = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  upRef.y *= -1;
  mirrorCam.up.copy(upRef);
  mirrorCam.lookAt(lookRef);
  mirrorCam.fov = camera.fov; mirrorCam.aspect = camera.aspect; mirrorCam.near = camera.near; mirrorCam.far = camera.far;
  mirrorCam.updateProjectionMatrix();
  mirrorCam.updateMatrixWorld();
  floorMat.uniforms.uTexMat.value.copy(biasMat).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
}

function renderSceneAt(t, keepDepth) {
  updateWorld(t);
  // mirror pass (floor hidden; scene reflected across y = MIRROR_Y)
  floorMesh.visible = false;
  orbMesh.visible = false;
  updateMirror();
  renderer.setRenderTarget(mirrorRT);
  renderer.clear();
  renderer.render(scene, mirrorCam);
  floorMesh.visible = true;
  // main pass
  renderer.setRenderTarget(sceneRT);
  renderer.clear();
  renderer.render(scene, camera);
}

// ping-pong accumulation targets
const accA = makeRT(W, H, { depth: false });
const accB = makeRT(W, H, { depth: false });
let lastSubframes = 1;

async function renderAt(t, opts = {}) {
  const nSub = Math.max(1, Math.min(4, opts.subframes || (LOW ? 1 : 2)));
  const shutter = opts.shutter !== undefined ? opts.shutter : 0.5 / FPS; // 180° at 24 fps
  lastSubframes = nSub;
  for (let s = 0; s < nSub; s++) {
    const st = nSub === 1 ? t : t + ((s / (nSub - 1)) - 0.5) * shutter;
    renderSceneAt(Math.max(0, st));
    if (s === 0) {
      // copy scene into accA
      accumMat.uniforms.tPrev.value = sceneRT.texture; accumMat.uniforms.tScene.value = sceneRT.texture; accumMat.uniforms.uMix.value = 1;
      fsPass(accumMat, accA);
    } else {
      accumMat.uniforms.tPrev.value = accA.texture; accumMat.uniforms.tScene.value = sceneRT.texture; accumMat.uniforms.uMix.value = 1 / (s + 1);
      fsPass(accumMat, accB);
      // swap accA/accB contents by swapping textures? easiest: render accB then copy accB->accA? use two refs
      // swap objects: rename via temp
      const tmp = accA; // we'll manage by alternating: easier: after writing accB, copy back into accA via copy pass
      // copy accB -> accA
      accumMat.uniforms.tPrev.value = accB.texture; accumMat.uniforms.tScene.value = accB.texture; accumMat.uniforms.uMix.value = 1;
      fsPass(accumMat, accA);
    }
  }
  // if nSub===1, accA holds the scene (copy); depth from sceneRT (last subframe)
  const accTex = accA.texture;
  // bright
  brightMat.uniforms.tAcc.value = accTex;
  brightMat.uniforms.tDepth.value = sceneRT.depthTexture;
  brightMat.uniforms.uNear.value = camera.near; brightMat.uniforms.uFar.value = camera.far;
  fsPass(brightMat, brightRT);
  // rays toward sun
  rayMat.uniforms.tBright.value = brightRT.texture;
  rayMat.uniforms.uSun.value.copy(curCamState.sunUv);
  fsPass(rayMat, rayRT);
  // bloom: downsample bright -> bloomA (already half? bright is half; blur at quarter via bloomW)
  // simple: copy bright into bloomA via blur pass with zero offset? Use blurMat on brightRT -> bloomA then A<->B
  blurMat.uniforms.tSrc.value = brightRT.texture; blurMat.uniforms.uDir.value.set(1, 0); blurMat.uniforms.uTexel.value.set(1 / (W / 2), 1 / (H / 2));
  fsPass(blurMat, bloomA);
  blurMat.uniforms.tSrc.value = bloomA.texture; blurMat.uniforms.uDir.value.set(0, 1);
  fsPass(blurMat, bloomB);
  blurMat.uniforms.tSrc.value = bloomB.texture; blurMat.uniforms.uDir.value.set(1, 0);
  fsPass(blurMat, bloomA);
  blurMat.uniforms.tSrc.value = bloomA.texture; blurMat.uniforms.uDir.value.set(0, 1);
  fsPass(blurMat, bloomB);
  if (DEBUG.depth) {
    depthVisMat.uniforms.tDepth.value = sceneRT.depthTexture;
    fsPass(depthVisMat, null);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  }
  if (DEBUG.dbg) {
    const map = { bloom: [bloomB.texture, 3.0], bright: [brightRT.texture, 2.0], rays: [rayRT.texture, 6.0], acc: [accTex, 1.4] };
    const it = map[DEBUG.dbg] || map.acc;
    dbgViewMat.uniforms.tSrc.value = it[0]; dbgViewMat.uniforms.uScale.value = it[1];
    fsPass(dbgViewMat, null);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  }
  // dof composite
  dofMat.uniforms.tAcc.value = accTex;
  dofMat.uniforms.tDepth.value = sceneRT.depthTexture;
  dofMat.uniforms.tBloom.value = bloomB.texture;
  dofMat.uniforms.tRays.value = rayRT.texture;
  dofMat.uniforms.uFocus.value = curCamState.focus;
  dofMat.uniforms.uNear.value = camera.near; dofMat.uniforms.uFar.value = camera.far;
  dofMat.uniforms.uRes.value.set(W, H);
  if (DEBUG.nofx) { dofMat.uniforms.uDofGain.value = 0; dofMat.uniforms.uBloom.value = 0; dofMat.uniforms.uRays.value = 0; }
  if (DEBUG.norays) dofMat.uniforms.uRays.value = 0;
  if (DEBUG.nobloom) dofMat.uniforms.uBloom.value = 0;
  if (DEBUG.nodof) dofMat.uniforms.uDofGain.value = 0;
  fsPass(dofMat, compRT);
  // grade to screen
  gradeMat.uniforms.tComp.value = compRT.texture;
  gradeMat.uniforms.uSeed.value = Math.round(t * 1000) * 0.031 + 1.7;
  fsPass(gradeMat, null);
  // make sure the canvas has presented
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return true;
}

window.__film = {
  ready: false,
  W, H, FPS, DURATION, theme: THEME, bucket: BUCKET, quality: QUALITY,
  renderAt,
  info: () => ({ W, H, theme: THEME, bucket: BUCKET, quality: QUALITY, focus: curCamState.focus, sunUv: curCamState.sunUv.toArray() }),
  inspect: () => ({ statueVisible: !!(statue && statue.visible), brainVisible: !!(brainGroup && brainGroup.visible), clips: statueMat ? statueMat.clippingPlanes.map((p) => ({ n: p.normal.toArray().map((v) => +v.toFixed(2)), c: +p.constant.toFixed(3) })) : null, cam: camera.position.toArray().map((v) => +v.toFixed(2)), look: curCamState }),
  hideBrain: (v) => { if (brainGroup) brainGroup.visible = !v; },
};

build().then(() => {
  window.__film.ready = true;
}).catch((e) => {
  console.error('FILM BUILD ERROR', e);
  window.__film.error = String(e && e.stack || e);
});
