// Digital Health OS: nine glowing cubes ride a track, lift off and dock as the nine modules of a three-layer machine.
// One continuous camera moves through eight shots (docs/dhos-3d-storyboard.md); the last shot hands the
// model to the reader to turn, hover and open. Loaded only with motion welcome, WebGL and a wide screen.
// Everything tied to the story is a function of scroll, so it plays the same forwards and backwards;
// only the idle life (drift, pulses, flicker) runs on the clock.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DHOS_LAYERS, DHOS_LOOP, DHOS_STAGE, DHOS_TONES, DHOS_WEAKEST } from '../data/dhos';

gsap.registerPlugin(ScrollTrigger);

const BLUE = new THREE.Color('#298fc9');
const GLOW = new THREE.Color('#4fb0e6');
const AMBER = new THREE.Color('#f5a524');
const FAULT = new THREE.Color('#ff5a4d');
const TONES = DHOS_TONES.map((c) => new THREE.Color(c));

// Where each shot starts, as a share of the scroll. Shot k runs from SHOTS[k] to SHOTS[k + 1].
const SHOTS = [0, 0.10, 0.22, 0.36, 0.54, 0.68, 0.80, 0.90, 1.001];
const LAYER_Y = [3, 0, -3];          // Direct on top, Run at the bottom
const W = 10.4, D = 2.6, H = 0.9, GAP = 0.4, CUBE = 0.78, TRACK_Y = -1.6;

// The camera path: [scroll, position, target]. Between two keys it eases, so each shot settles before the next.
const KEYS: [number, number[], number[]][] = [
  [0.00, [4.6, -0.75, 11.2], [-2.2, -1.25, 0.8]],
  [0.09, [3.2, -0.2, 12.6], [-1.4, -1.0, 0.6]],
  [0.21, [8.5, 5.2, 16], [0, -0.2, 0]],
  // The layer shots look a little below the layer in focus, so it sits above the caption.
  [0.25, [-1.6, 4.6, 13], [-0.6, 1.9, 0]],
  [0.34, [1.6, 4.6, 13], [0.6, 1.9, 0]],
  [0.39, [-2.2, 1.6, 13], [-0.8, -1.1, 0]],
  [0.52, [2.2, 1.6, 13], [0.8, -1.1, 0]],
  [0.57, [-1.8, -1.6, 13], [-0.6, -4.2, 0]],
  [0.66, [1.8, -1.6, 13], [0.6, -4.2, 0]],
  [0.72, [15.5, 1.0, 13], [3, 0, 0]],
  [0.79, [15.5, 2.0, 13], [3, 0, 0]],
  [0.84, [-4.2, 2.4, 12], [-1.4, -1.0, 0]],
  [0.89, [-3.9, 2.4, 12], [-1.4, -1.0, 0]],
  [0.94, [8.5, 5.2, 16], [0, -0.2, 0]],
  [1.00, [8.5, 5.2, 16], [0, -0.2, 0]],
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// The camera runs on a monotone cubic through the keys (Fritsch-Carlson), one curve per channel (position x, y, z,
// then target x, y, z). It carries its speed through a key instead of stopping at every one, and it never overshoots:
// it comes to rest only where the path turns back, which is where a shot is meant to settle.
const KX = KEYS.map((k) => k[0]);
const KV = KEYS.map((k) => [...k[1], ...k[2]]);
const KM = KV.map(() => [0, 0, 0, 0, 0, 0]);
for (let c = 0; c < 6; c++) for (let i = 1; i < KX.length - 1; i++) {
  const h0 = KX[i] - KX[i - 1], h1 = KX[i + 1] - KX[i];
  const d0 = (KV[i][c] - KV[i - 1][c]) / h0, d1 = (KV[i + 1][c] - KV[i][c]) / h1;
  if (d0 * d1 > 0) { const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; KM[i][c] = (w0 + w1) / (w0 / d0 + w1 / d1); }
}
function cameraAt(p: number, out: number[]) {
  let i = 0;
  while (i < KX.length - 2 && p >= KX[i + 1]) i++;
  const h = KX[i + 1] - KX[i], t = clamp01((p - KX[i]) / h), t2 = t * t, t3 = t2 * t;
  const a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * h, c = 3 * t2 - 2 * t3, d = (t3 - t2) * h;
  for (let n = 0; n < 6; n++) out[n] = a * KV[i][n] + b * KM[i][n] + c * KV[i + 1][n] + d * KM[i + 1][n];
}

// Picture quality, best first: [most device pixels per CSS pixel, multi-sampling]. A separate graphics card starts at
// the top; built-in graphics start at START_BUILT_IN (on an Intel Iris Xe, 4x multi-sampling alone costs 6 ms a frame,
// so there the edges are smoothed by the last pass only). The scene then finds its own step from what a frame costs.
const QUALITY: [number, number][] = [[1.5, 4], [1.5, 0], [1.25, 0], [1.1, 0], [1, 0], [0.8, 0], [0.65, 0]];
const START_BUILT_IN = 2;
const SEPARATE_CARD = /nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|\barc\b|apple m\d/i;
// The glow is blurred at a size tied to the layout, not to the quality step, so it looks the same on every step
// (and it is the dearest pass in the frame, so it is kept small).
const BLOOM_RES = 0.75;

// A studio for the blocks to mirror: soft panels of light in a dark room. It is drawn once into the reflection map,
// so the gloss it gives the casings costs nothing per frame.
function studio() {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#01070d');
  const panel = (color: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  // None of them is bright enough to set off the glow on its own: a mirrored panel must read as gloss, not as a lamp.
  panel('#dff1ff', 6.5, 14, 5, 0, 11, 2);     // a soft box overhead: the sheen on the top faces
  panel('#4fb0e6', 4.5, 5, 14, -12, 2, 5);    // a tall blue strip, front left
  panel('#ffffff', 4, 2, 12, 11, 4, -7);      // a white strip, back right: the light on the far edges
  panel('#298fc9', 5, 16, 2, 0, -3, 12);      // a low blue band in front, for the front bevels
  return room;
}

// Detail the materials draw themselves, from each part's own coordinates. A line made this way is smoothed against
// the size of a pixel, so it stays whole at any distance (a thin strip of geometry breaks into dashes).
const GLSL_HEAD = /* glsl */ `
varying vec3 vOP;
varying vec3 vON;
float dhBox(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
float dhLine(float d, float w) { float a = max(fwidth(d), 1e-5); return clamp((w - abs(d)) / a + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / a + 0.35); }
float dhGrid(vec2 p, float pitch, float w) { vec2 c = abs(fract(p / pitch + 0.5) - 0.5) * pitch; return max(dhLine(c.x, w), dhLine(c.y, w)); }
`;
function detail(mat: THREE.Material, uniforms: Record<string, THREE.IUniform>, declare: string, body: string) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOP;\nvarying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;\nvON = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_HEAD}${declare}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${body}`);
  };
  mat.customProgramCacheKey = () => body;
}
// A block: an inset glass panel on top with a lit frame and fine seams, light from its bar spilling up the front
// face, a darker foot where it meets the deck, and a cool light along the edges that turn away from the camera.
const BLOCK_DECL = 'uniform vec3 uHalf;\nuniform vec3 uTop;\nuniform vec3 uCore;\nuniform vec2 uBar;\n';
const BLOCK_BODY = /* glsl */ `{
  vec3 on = normalize(vON);
  float up = smoothstep(0.92, 0.99, on.y), front = smoothstep(0.92, 0.99, on.z);
  float sd = dhBox(vOP.xz, uHalf.xz - 0.27, 0.09);
  float inside = up * (1.0 - smoothstep(-0.5, 0.5, sd / max(fwidth(sd), 1e-5)));
  diffuseColor.rgb *= 1.0 - 0.5 * inside;
  roughnessFactor *= 1.0 - 0.2 * inside;
  diffuseColor.rgb *= mix(1.0, mix(0.5, 1.0, smoothstep(-uHalf.y, -uHalf.y + 0.55, vOP.y)), 1.0 - up);
  totalEmissiveRadiance += uTop * up * (dhLine(sd, 0.02) + 0.13 * inside * dhGrid(vOP.xz, 0.42, 0.006));
  float dx = max(max(uBar.x - vOP.x, vOP.x - uBar.y), 0.0);
  totalEmissiveRadiance += uCore * front * 0.035 * exp(-8.0 * length(vec2(dx, vOP.y + 0.26)));
  float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  totalEmissiveRadiance += (vec3(0.018, 0.06, 0.11) + 0.05 * uTop) * fr;
}`;
// A deck: a lit frame, a fine grid, and under each block a soft shadow with the block's own light spilling round it.
const SLAB_DECL = 'uniform vec3 uLine;\nuniform float uSX;\nuniform vec4 uSpot[4];\nuniform vec3 uSpotCol[4];\n';
const SLAB_BODY = /* glsl */ `{
  float up = smoothstep(0.92, 0.99, normalize(vON).y);
  vec2 q = vOP.xz;
  float sd = dhBox(q, vec2(${((W + 1.4) / 2 - 0.15).toFixed(3)}, ${((D + 1.4) / 2 - 0.15).toFixed(3)}), 0.12);
  float grid = dhGrid(q, 0.65, 0.005) * (1.0 - smoothstep(-0.12, 0.0, sd));
  vec3 glow = vec3(0.0);
  float shade = 0.0;
  vec2 qw = vec2(q.x * uSX, q.y);
  for (int i = 0; i < 4; i++) {
    vec2 d = abs(qw - vec2(uSpot[i].x, 0.0)) - vec2(uSpot[i].y, ${(D / 2).toFixed(3)});
    float sb = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    glow += uSpotCol[i] * uSpot[i].z * mix(0.4, 1.0, smoothstep(-1.3, 1.3, q.y)) * exp(-max(sb, 0.0) * 3.6);
    shade = max(shade, uSpot[i].z * (1.0 - smoothstep(-0.3, 0.22, sb)));
  }
  diffuseColor.rgb *= 1.0 - 0.55 * shade * up;
  totalEmissiveRadiance += up * (uLine * (dhLine(sd, 0.018) + 0.07 * grid) + glow * (0.05 + 0.3 * grid));
}`;
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Mod {
  id: string; layer: number; edition: string | null; width: number;
  group: THREE.Group; body: THREE.Mesh; shellMesh: THREE.Mesh;
  shell: THREE.MeshBasicMaterial; core: THREE.MeshBasicMaterial; coreMesh: THREE.Mesh; top: THREE.MeshBasicMaterial;
  ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial; pool: THREE.Mesh; poolMat: THREE.MeshBasicMaterial;
  home: THREE.Vector3; cube: THREE.Vector3; u0: number; phase: number; start: number; litAt: number; order: number; lift: number;
  label: Placed | null; bar: THREE.Vector2; spot: THREE.Vector4; led: THREE.MeshBasicMaterial | null;
}
// An HTML element pinned to a point of the scene. What was last written is kept, so the page is only touched on change.
interface Placed { el: HTMLElement; t: string; s: string; shown: boolean; cls: Record<string, boolean> }
const placed = (el: HTMLElement | null): Placed | null => (el ? { el, t: '', s: '', shown: true, cls: {} } : null);
const flag = (pl: Placed | null, name: string, on: boolean) => { if (pl && pl.cls[name] !== on) { pl.cls[name] = on; pl.el.classList.toggle(name, on); } };

export function mountDhos(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('.dStage')!;
  const bar = root.querySelector<HTMLElement>('.dProgress span');
  const caps = Array.from(root.querySelectorAll<HTMLElement>('.dCap'));
  const loopTag = placed(root.querySelector<HTMLElement>('.dLoopTag'));

  // The scene is drawn into the composer's own buffers, so anti-aliasing and depth live there, not on the canvas.
  const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  // A stage darker than the page's navy, so the light has something to pool on.
  // It is the same deep navy in the light and the dark theme (the dark theme's own navy is close to black, which made
  // the glow harsher than it needs to be). The page's CSS holds the same value as --dhos-bg.
  const bg = new THREE.Color(DHOS_STAGE);
  const scene = new THREE.Scene();
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 22, 58);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), 0.035).texture;
  scene.environmentIntensity = 1;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight('#bfe2ff', '#02080e', 0.35));
  const key = new THREE.DirectionalLight('#ffffff', 1.1);
  key.position.set(-5, 9, 10);
  // The blue light stands well back from the model: close in, it burnt a hot spot into the nearest glossy corner.
  const fill = new THREE.PointLight('#4fb0e6', 270, 46);
  fill.position.set(-8, 3.5, 11);
  // No lamp behind the model: at a low angle it mirrored off every flat top as a hard white spot. The light along
  // the far edges comes from the materials themselves and from the studio they reflect.
  scene.add(key, fill);

  // The quality steps this screen can tell apart (a 1x screen has no use for the 1.5x step).
  const ladder = QUALITY.map(([cap, samples]) => [Math.min(devicePixelRatio, cap), samples]).filter((q, i, all) => !i || q[0] !== all[i - 1][0] || q[1] !== all[i - 1][1]);
  const forced = Number(new URLSearchParams(location.search).get('dhosq') ?? NaN);   // ?dhosq=2 pins a step, for testing
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const card = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  const startAt = (i: number) => { const [pr, n] = [Math.min(devicePixelRatio, QUALITY[i][0]), QUALITY[i][1]]; return Math.max(0, ladder.findIndex((q) => q[0] === pr && q[1] === n)); };
  let quality = Number.isFinite(forced) ? Math.max(0, Math.min(ladder.length - 1, forced)) : startAt(SEPARATE_CARD.test(card) ? 0 : /apple/i.test(card) ? 1 : START_BUILT_IN);

  // The scene's light runs past white, so its buffer holds floats. The packed 32-bit kind moves half the memory of the
  // 64-bit one each frame and looks the same here; the 64-bit one is the fallback where the packed kind cannot be drawn to.
  const buffer = renderer.extensions.has('EXT_color_buffer_float') ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType };
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { ...buffer, samples: ladder[quality][1] }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.8, 0.58, 0.88);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // Edges are smoothed on the finished picture: one cheap pass, where true multi-sampling costs this chip 3 to 6 ms.
  composer.addPass(new FXAAPass());

  const rand = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const glowTex = glowTexture();
  const additive = (color: THREE.Color, opacity = 1, map: THREE.Texture | null = null) =>
    new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });

  // ----- Pooled light: behind the model, on the floor under it, and an amber one for the loop -----
  const pool = (color: THREE.Color, w: number, h: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), additive(color, 0, glowTex));
  const backPool = pool(BLUE.clone().multiplyScalar(0.55), 46, 30); backPool.position.set(-3, 0.5, -9);
  const floorPool = pool(BLUE.clone().multiplyScalar(0.8), 30, 18); floorPool.rotation.x = -Math.PI / 2; floorPool.position.set(0, -4.9, 0.5);
  const amberPool = pool(AMBER.clone().multiplyScalar(0.5), 26, 22); amberPool.position.set(9, 0, -6);
  const trackPool = pool(BLUE.clone().multiplyScalar(0.5), 40, 16); trackPool.position.set(-6, 0.5, -10);
  scene.add(backPool, floorPool, amberPool, trackPool);
  // A floor grid that fades into the dark: it gives the machine something to stand over and the camera a depth to read.
  const floorMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: BLUE.clone() }, uOn: { value: 0 } },
    vertexShader: 'varying vec2 vP;\nvoid main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `varying vec2 vP;
      uniform vec3 uColor;
      uniform float uOn;
      float ln(float d, float w) { float a = max(fwidth(d), 1e-5); return clamp((w - abs(d)) / a + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / a + 0.35); }
      float grid(float pitch, float w) { vec2 c = abs(fract(vP / pitch + 0.5) - 0.5) * pitch; return max(ln(c.x, w), ln(c.y, w)); }
      void main() {
        float g = 0.35 * grid(1.3, 0.011) + grid(5.2, 0.02);
        gl_FragColor = vec4(uColor * g * exp(-dot(vP, vP) / 240.0) * uOn, 1.0);
      }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -5.6;
  scene.add(floor);

  // ----- Shot 01: the track the loose cubes ride -----
  const trackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-26, TRACK_Y, -20), new THREE.Vector3(-13, TRACK_Y, -8), new THREE.Vector3(-4, TRACK_Y, -0.5),
    new THREE.Vector3(3.5, TRACK_Y, 4.5), new THREE.Vector3(9, TRACK_Y, 11), new THREE.Vector3(12, TRACK_Y, 24),
  ], false, 'catmullrom', 0.5);
  const track = new THREE.Group();
  const trackMat = new THREE.MeshStandardMaterial({ color: '#050f18', metalness: 0.85, roughness: 0.22, transparent: true });
  const railMat = new THREE.MeshBasicMaterial({ color: GLOW.clone().multiplyScalar(2.2), transparent: true, toneMapped: false });
  const rails: THREE.CatmullRomCurve3[] = [];
  {
    const segs = 220, up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), pos: number[] = [], idx: number[] = [];
    const left: THREE.Vector3[] = [], right: THREE.Vector3[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, pt = trackCurve.getPointAt(t), tan = trackCurve.getTangentAt(t);
      side.crossVectors(tan, up).normalize().multiplyScalar(0.85);
      pos.push(pt.x - side.x, pt.y, pt.z - side.z, pt.x + side.x, pt.y, pt.z + side.z);
      left.push(new THREE.Vector3(pt.x - side.x, pt.y + 0.03, pt.z - side.z)); right.push(new THREE.Vector3(pt.x + side.x, pt.y + 0.03, pt.z + side.z));
      if (i < segs) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    track.add(new THREE.Mesh(geo, trackMat));
    [left, right].forEach((pts) => { const c = new THREE.CatmullRomCurve3(pts); rails.push(c); track.add(new THREE.Mesh(new THREE.TubeGeometry(c, segs, 0.022, 5, false), railMat)); });
  }
  // Sparks run down the rails, so the track reads as moving even where no cube is passing.
  const sparkMat = new THREE.MeshBasicMaterial({ color: GLOW.clone().multiplyScalar(3.4), transparent: true, toneMapped: false });
  const sparkGeo = new THREE.SphereGeometry(0.05, 8, 6);
  const sparks = Array.from({ length: 8 }, (_, k) => { const s = new THREE.Mesh(sparkGeo, sparkMat); track.add(s); return { s, rail: rails[k % 2], at: k / 8 + (k % 2) * 0.06 }; });
  scene.add(track);

  // ----- The model: slabs, modules, cables and the loop live in one group so the whole machine can float -----
  const model = new THREE.Group();
  scene.add(model);

  const slabMat = new THREE.MeshStandardMaterial({ color: '#06131d', metalness: 0.75, roughness: 0.28, transparent: true, opacity: 0 });
  const slabGeo = new RoundedBoxGeometry(W + 1.4, 0.16, D + 1.4, 3, 0.07);
  const slabs = LAYER_Y.map((y, i) => {
    const g = new THREE.Group();
    const mat = slabMat.clone();
    const line = new THREE.Color(0, 0, 0), sx = { value: 1 };
    const spot = [0, 1, 2, 3].map(() => new THREE.Vector4()), spotCol = [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0));
    detail(mat, { uLine: { value: line }, uSX: sx, uSpot: { value: spot }, uSpotCol: { value: spotCol } }, SLAB_DECL, SLAB_BODY);
    g.add(new THREE.Mesh(slabGeo, mat));
    g.position.set(0, y - H / 2 - 0.16, 0);
    model.add(g);
    const tag = placed(root.querySelector<HTMLElement>(`.dTag[data-layer="${DHOS_LAYERS[i].id}"]`));
    if (tag) tag.el.style.color = TONES[i].getStyle();
    return { g, mat, line, sx, spot, spotCol, tag, tagW: 0, anchor: new THREE.Vector3(-W / 2 - 1.3, y - H / 2, D / 2) };
  });

  const bodyMat = new THREE.MeshPhysicalMaterial({ color: '#0b2c47', metalness: 0.68, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.3 });
  const chipMat = new THREE.MeshStandardMaterial({ color: '#040c13', metalness: 0.9, roughness: 0.3 });
  const ringGeo = new THREE.RingGeometry(0.93, 1, 64); ringGeo.rotateX(-Math.PI / 2);
  const ledGeo = new RoundedBoxGeometry(0.22, 0.07, 0.04, 2, 0.02);
  const poolGeo = new THREE.PlaneGeometry(1, 1); poolGeo.rotateX(-Math.PI / 2);
  const mods: Mod[] = [];
  const total = DHOS_LAYERS.reduce((n, l) => n + l.modules.length, 0);
  DHOS_LAYERS.forEach((layer, li) => {
    const n = layer.modules.length;
    const width = (W - GAP * (n - 1)) / n;
    const bodyGeo = new RoundedBoxGeometry(width, H, D, 4, 0.13);
    const shellGeo = new THREE.BoxGeometry(width * 1.05, H * 1.05, D * 1.05);
    const coreW = width * 0.7;
    const coreGeo = new RoundedBoxGeometry(coreW, 0.075, 0.05, 2, 0.02); coreGeo.translate(coreW / 2, 0, 0);
    const chipGeo = new RoundedBoxGeometry(Math.min(0.9, width * 0.3), 0.05, 0.62, 2, 0.02);
    layer.modules.forEach((m, k) => {
      const i = mods.length;
      const shell = additive(GLOW.clone(), 0);
      const core = new THREE.MeshBasicMaterial({ color: GLOW.clone(), toneMapped: false });
      const top = new THREE.MeshBasicMaterial({ color: GLOW.clone(), toneMapped: false, side: THREE.DoubleSide });
      const group = new THREE.Group();
      const home = new THREE.Vector3(-W / 2 + width / 2 + k * (width + GAP), LAYER_Y[li], 0);
      const mat = bodyMat.clone(), bar = new THREE.Vector2(-coreW / 2, coreW / 2);
      detail(mat, { uHalf: { value: new THREE.Vector3(width / 2, H / 2, D / 2) }, uTop: { value: top.color }, uCore: { value: core.color }, uBar: { value: bar } }, BLOCK_DECL, BLOCK_BODY);
      const spot = slabs[li].spot[k].set(home.x, width / 2, 0, 0);
      slabs[li].spotCol[k] = core.color;          // the deck is lit by the block's own bar, whatever colour it turns
      const body = new THREE.Mesh(bodyGeo, mat);
      body.userData.mod = i;
      const coreMesh = new THREE.Mesh(coreGeo, core); coreMesh.position.set(-coreW / 2, -0.26, D / 2 + 0.005);
      // A module with a published edition carries a small amber light: amber is the page's colour for "there is something to read".
      const led = m.edition ? new THREE.MeshBasicMaterial({ color: AMBER.clone(), toneMapped: false }) : null;
      const dot = led ? new THREE.Mesh(ledGeo, led) : new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), core);
      dot.position.set(-width / 2 + (led ? 0.28 : 0.3), led ? 0.29 : 0.26, D / 2 + 0.01);   // the amber light keeps to the corner, clear of the name
      const chip = new THREE.Mesh(chipGeo, chipMat); chip.position.y = H / 2 + 0.02;
      const chipLight = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), top); chipLight.rotation.x = -Math.PI / 2; chipLight.position.y = H / 2 + 0.05;
      const shellMesh = new THREE.Mesh(shellGeo, shell);
      group.add(body, shellMesh, coreMesh, dot, chip, chipLight);
      model.add(group);
      // The pulse that runs out under a block when it docks, and the pool of light a loose cube throws on the track.
      const ringMat = additive(GLOW.clone().multiplyScalar(1.6), 0);
      const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.set(home.x, home.y - H / 2 - 0.06, 0);
      model.add(ring);
      const poolMat = additive(GLOW.clone(), 0, glowTex);
      const pl = new THREE.Mesh(poolGeo, poolMat); pl.scale.set(3.2, 1, 3.2);
      scene.add(pl);
      const s0 = SHOTS[2 + li], s1 = SHOTS[3 + li];
      mods.push({
        id: m.id, layer: li, edition: m.edition, width, group, body, shellMesh, shell, core, coreMesh, top, ring, ringMat, pool: pl, poolMat, home,
        cube: new THREE.Vector3(CUBE / width, CUBE / H, CUBE / D),
        u0: ((i * 4) % total) / total,              // spread along the track, not in reading order
        phase: rand() * 6.28,
        start: SHOTS[1] + ((i * 5) % total) * 0.004,
        litAt: s0 + (s1 - s0) * (0.15 + (0.7 * k) / n),
        order: 0, lift: 0,
        label: placed(root.querySelector<HTMLElement>(`.dLabel[data-id="${m.id}"]`)), bar, spot, led,
      });
    });
  });
  const byId = (id: string) => mods.find((m) => m.id === id)!;
  const weakest = byId(DHOS_WEAKEST);
  mods.forEach((m) => { m.order = m.home.distanceTo(weakest.home); });
  const loopFrom = byId(DHOS_LOOP.from), loopTo = byId(DHOS_LOOP.to);
  loopFrom.label?.el.classList.add('loopEnd');
  loopTo.label?.el.classList.add('loopEnd');

  // ----- Cables behind the layers: direction flows down them as blue pulses -----
  const cableMat = new THREE.MeshStandardMaterial({ color: '#0d2a40', metalness: 0.7, roughness: 0.35 });
  const pulseGeo = new THREE.SphereGeometry(0.065, 10, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: GLOW.clone().multiplyScalar(3.2), toneMapped: false });
  const CABLE_SEG = 28, CABLE_RAD = 6;
  const cables: { geo: THREE.TubeGeometry; mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; dot: THREE.Mesh; phase: number }[] = [];
  [[0, 1], [1, 2]].forEach(([a, b]) => {
    const y0 = LAYER_Y[a] - H / 2 - 0.24, y1 = LAYER_Y[b] - H / 2 - 0.08;
    [[-4.4, -1.62], [-1.5, -1.62], [1.5, -1.62], [4.4, -1.62], [-5.55, 0.5]].forEach(([x, z]) => {
      const s = rand() < 0.5 ? -1 : 1;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, y0, z), new THREE.Vector3(x + s * 0.28, y0 - 0.9, z - 0.18),
        new THREE.Vector3(x - s * 0.22, y1 + 0.9, z - 0.12), new THREE.Vector3(x, y1, z),
      ]);
      const geo = new THREE.TubeGeometry(curve, CABLE_SEG, 0.038, CABLE_RAD, false);
      geo.setDrawRange(0, 0);
      const dot = new THREE.Mesh(pulseGeo, pulseMat), mesh = new THREE.Mesh(geo, cableMat);
      model.add(mesh, dot);
      cables.push({ geo, mesh, curve, dot, phase: rand() });
    });
  });

  // ----- The learning loop: an amber line from Measurement out, up and back into Strategy -----
  const a = loopFrom.home.clone().add(new THREE.Vector3(loopFrom.width / 2, 0, 0));
  const b = loopTo.home.clone().add(new THREE.Vector3(loopTo.width / 2, 0, 0));
  const out = W / 2 + 2.6;
  const loopCurve = new THREE.CatmullRomCurve3([
    a, new THREE.Vector3(a.x + 1.3, a.y, 0), new THREE.Vector3(out, a.y + 1.3, 0), new THREE.Vector3(out + 0.2, (a.y + b.y) / 2, 0),
    new THREE.Vector3(out, b.y - 1.3, 0), new THREE.Vector3(b.x + 1.3, b.y, 0), b,
  ], false, 'catmullrom', 0.5);
  const LOOP_SEG = 180, LOOP_RAD = 8;
  const loopGeo = new THREE.TubeGeometry(loopCurve, LOOP_SEG, 0.055, LOOP_RAD, false);
  loopGeo.setDrawRange(0, 0);
  const loopMesh = new THREE.Mesh(loopGeo, new THREE.MeshBasicMaterial({ color: AMBER.clone().multiplyScalar(2.3), toneMapped: false }));
  model.add(loopMesh);
  // The comet that travels the loop: a bright head and a fading tail.
  const cometMat = new THREE.MeshBasicMaterial({ color: AMBER.clone().multiplyScalar(4), toneMapped: false });
  const comet = Array.from({ length: 6 }, (_, k) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.17 * (1 - k * 0.13), 14, 10), cometMat); model.add(s); return s; });
  const loopMid = loopCurve.getPointAt(0.5).add(new THREE.Vector3(0.5, 0, 0));

  // ----- Dust in the air -----
  const dustN = 420, dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) dustPos.set([(rand() - 0.5) * 44, (rand() - 0.5) * 24, (rand() - 0.5) * 30], i * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#7cc8f2', size: 0.06, transparent: true, opacity: 0.45 }));
  scene.add(dust);

  // The section is eight screens tall: about one screen of scrolling per shot.
  root.style.height = '800vh';
  // ScrollTrigger only keeps the section's start and end up to date. The frame reads the scroll position itself, right
  // after the page's smooth scrolling has moved it, so the story is smoothed once and never trails a second tween.
  const st = ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom' });
  ScrollTrigger.refresh();
  // A link to this page with a module's id (/digital-health-os/#governance) opens the model on that module, lit and
  // with its card open, so an edition or an email can point at the place its module has in the whole.
  const smoothScroll = () => (window as unknown as { dhdLenis?: { scrollTo: (y: number, o: object) => void } }).dhdLenis;
  const toModule = () => {
    const m = mods.find((x) => x.id === location.hash.slice(1));
    if (!m) return;
    const y = st.start + (m.litAt + 0.027) * (st.end - st.start), lenis = smoothScroll();
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
  };
  toModule();
  addEventListener('hashchange', toModule);
  const scrollTarget = () => clamp01((scrollY - st.start) / Math.max(1, st.end - st.start));

  let sw = 1, sh = 1;
  const applyQuality = () => {
    const [pr, samples] = ladder[quality];
    stage.dataset.quality = `${pr}x${samples}`;
    renderer.setPixelRatio(pr);
    renderer.setSize(sw, sh, false);
    for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (rt.samples !== samples) { rt.samples = samples; rt.dispose(); }
    composer.setPixelRatio(pr);
    composer.setSize(sw, sh);
    bloom.setSize(sw * BLOOM_RES, sh * BLOOM_RES);
  };
  const resize = () => {
    sw = stage.clientWidth; sh = stage.clientHeight;
    for (const s of slabs) s.tagW = s.tag ? s.tag.el.offsetWidth : 0;   // read here, never in the frame
    applyQuality();
    camera.aspect = sw / sh; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  // ----- Pointer: a little parallax all the way through; in shot 08 the reader turns, hovers and opens -----
  let yaw = 0, pitch = 0, yawS = 0, pitchS = 0, dragging = false, moved = 0, px = 0, py = 0, hovered: Mod | null = null, exploring = false;
  let mx = 0, my = 0, sx = 0, sy = 0, cx = -1, cy = -1;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const bodies = mods.map((m) => m.body);
  // In the last shot the stage fills the window, so window coordinates are stage coordinates.
  const pick = (x: number, y: number) => {
    if (x < 0) return null;
    ndc.set((x / sw) * 2 - 1, -(y / sh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(bodies, false)[0];
    return hit ? mods[hit.object.userData.mod as number] : null;
  };
  // A finger has no hover, so on a touch screen the first tap on a module opens its card and a second tap its edition.
  let touch = false, tapped: Mod | null = null;
  const onDown = (e: PointerEvent) => {
    if (!exploring || (e.target as HTMLElement).closest('.btn, .dSkip, .dRail')) return;
    touch = e.pointerType !== 'mouse';
    cx = e.clientX; cy = e.clientY;                    // where a finger lands is where it points
    dragging = true; moved = 0; px = e.clientX; py = e.clientY;
  };
  const onMove = (e: PointerEvent) => {
    cx = e.clientX; cy = e.clientY;
    mx = (cx / innerWidth) * 2 - 1; my = (cy / innerHeight) * 2 - 1;
    if (!dragging) return;
    const dx = cx - px, dy = cy - py;
    px = cx; py = cy; moved += Math.abs(dx) + Math.abs(dy);
    yaw -= dx * 0.0035;                                // limited in the frame, so the model never turns edge-on
    pitch = Math.max(-0.35, Math.min(0.3, pitch - dy * 0.003));
    if (moved > 6) stageFlag('dragging', true);
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false; stageFlag('dragging', false);
    if (moved > 6) { if (touch) { cx = -1; tapped = null; } return; }   // after a turn of the model no card is left hanging open
    if (e.target !== renderer.domElement) return;
    const m = pick(e.clientX, e.clientY);
    if (touch && m !== tapped) { tapped = m; if (!m) cx = -1; return; }
    // A click (not a drag) on a block that has an edition opens it.
    if (m?.edition) location.href = `/editions/${m.edition}/`;
  };
  const onCancel = () => { dragging = false; stageFlag('dragging', false); };   // the browser took the gesture for scrolling
  // A drag that ends on a label must not follow its link.
  const onClick = (e: MouseEvent) => {
    if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; return; }
    if (!touch || !exploring) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>('.dLabel');
    const m = el ? mods.find((x) => x.label?.el === el) : null;
    if (m && m !== tapped) { e.preventDefault(); tapped = m; }          // first tap on a name: the card, not the link
  };
  // The chapter rail: one tick per shot. A tick takes the reader to the point where that shot has settled.
  const STOPS = [0.03, 0.212, 0.30, 0.46, 0.62, 0.77, 0.86, 0.97];
  const railBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('.dRail button'));
  const onRail = (e: MouseEvent) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.dRail button');
    if (!b) return;
    const y = st.start + STOPS[Number(b.dataset.go)] * (st.end - st.start);
    const lenis = smoothScroll();
    if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: 'smooth' });
  };
  stage.addEventListener('click', onRail);
  stage.addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onCancel);
  stage.addEventListener('click', onClick, true);

  // ----- Frame -----
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), v = new THREE.Vector3(), pt = new THREE.Vector3();
  const sph = new THREE.Spherical(), ident = new THREE.Quaternion(), spin = new THREE.Quaternion(), eul = new THREE.Euler(), col = new THREE.Color(), tint = new THREE.Color(), ONE = new THREE.Vector3(1, 1, 1);
  const cam = [0, 0, 0, 0, 0, 0], inFocus = [0, 0, 0];
  const prevPos = new THREE.Vector3(), right = new THREE.Vector3();
  const RING_BLUE = GLOW.clone().multiplyScalar(1.6), RING_AMBER = AMBER.clone().multiplyScalar(2.4);
  let speedS = 0, bankS = 0, moving = false;
  const stageOn: Record<string, boolean> = {};
  const stageFlag = (name: string, on: boolean) => { if (stageOn[name] !== on) { stageOn[name] = on; stage.classList.toggle(name, on); } };
  const place = (pl: Placed | null, at: THREE.Vector3, anchor: string, scale?: number, minX = 0) => {
    if (!pl) return;
    v.copy(at).project(camera);
    const shown = v.z <= 1;
    if (shown !== pl.shown) { pl.shown = shown; pl.el.style.visibility = shown ? '' : 'hidden'; }
    if (!shown) return;
    const x = Math.max(minX, (v.x * 0.5 + 0.5) * sw);
    const t = `translate3d(${x.toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * sh).toFixed(1)}px, 0) translate(${anchor})`;
    if (t !== pl.t) { pl.t = t; pl.el.style.transform = t; }
    if (scale === undefined) return;
    // The type size follows the distance in small steps: each change lays the label out again, so only when it shows.
    const s = (Math.round(scale * 40) / 40).toFixed(3);
    if (s !== pl.s) { pl.s = s; pl.el.style.setProperty('--s', s); }
    flag(pl, 'flip', x > sw * 0.58);
  };
  const dipAt = (p: number) => smooth(0.805, 0.84, p) * (1 - smooth(0.875, 0.90, p));

  // The story value chases the scroll on a critically damped spring: a soft start, a soft stop and no overshoot,
  // the same at any frame rate. It also makes a jump (Page Down, the scrollbar) into a move you can follow.
  const FOLLOW = 0.3;
  let eased = 0, vel = 0, started = false;
  const follow = (target: number, dt: number) => {
    const omega = 2 / FOLLOW, x = omega * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = eased - target, temp = (vel + omega * change) * dt;
    vel = (vel - omega * temp) * k;
    eased = clamp01(target + (change + temp) * k);
  };

  // Picture quality follows the time the graphics chip really spends drawing a frame (a timer around the draw), not
  // how long frames take to arrive: a busy machine or a throttled tab slows frames without the scene being the cause,
  // and that must never blur the picture. Other work on the chip only ever adds to a reading, so each spell of frames
  // is judged by its lower quartile. Two spells over DOWN_MS in a row step the picture down. After a step down the
  // scene tries the step above again (up to where it started), waiting twice as long before each new try: a busy
  // spell costs sharpness for seconds, not for the visit, and a chip that is truly too slow soon stops being asked.
  const DOWN_MS = 8, SPELL = 60;
  const gl2 = gl as WebGL2RenderingContext;
  const timer = Number.isFinite(forced) || !gl2.createQuery ? null : gl2.getExtension('EXT_disjoint_timer_query_webgl2');
  const queries: WebGLQuery[] = [];
  const spell: number[] = [];
  const first = quality;
  // The first couple of seconds are not judged: the page is still loading then, and that is not the scene's doing.
  let skip = 150, over = 0, retryAt = 0, wait = 12, slow = 0, counted = 0, strikes = 0;
  const setQuality = (q: number) => { quality = q; applyQuality(); skip = 30; spell.length = 0; over = slow = counted = strikes = 0; };
  const draw = () => {
    if (!timer) { composer.render(); return; }
    const q = gl2.createQuery()!;
    gl2.beginQuery(timer.TIME_ELAPSED_EXT, q);
    composer.render();
    gl2.endQuery(timer.TIME_ELAPSED_EXT);
    queries.push(q);
    while (queries.length && gl2.getQueryParameter(queries[0], gl2.QUERY_RESULT_AVAILABLE)) {
      const done = queries.shift()!, ms = gl2.getQueryParameter(done, gl2.QUERY_RESULT) / 1e6;
      gl2.deleteQuery(done);
      if (skip > 0) skip--;
      else if (!gl2.getParameter(timer.GPU_DISJOINT_EXT)) spell.push(ms);
    }
    while (queries.length > 12) gl2.deleteQuery(queries.shift()!);   // answers that never came
    if (spell.length < SPELL) return;
    spell.sort((x, y) => x - y);
    const typical = spell[SPELL >> 2];
    spell.length = 0;
    stage.dataset.gpu = typical.toFixed(1);
    over = typical > DOWN_MS ? over + 1 : 0;
    if (over >= 2 && quality < ladder.length - 1) { retryAt = time + wait; setQuality(quality + 1); }
    else if (quality > first && typical < DOWN_MS && time > retryAt) { wait *= 2; retryAt = time + wait; setQuality(quality - 1); }
  };
  // Where the browser has no such timer, long frames are the only sign. Then the scene is slower to judge and gives
  // up at most two steps: it takes two slow spells in a row, and a hidden or stalled page does not count.
  const watch = (real: number) => {
    if (timer || Number.isFinite(forced) || quality >= Math.min(ladder.length - 1, first + 2)) return;
    if (real > 0.1 || document.hidden) { slow = counted = 0; return; }
    slow += real; counted++;
    if (counted < 60) return;
    strikes = slow / counted > 1 / 45 ? strikes + 1 : 0;
    slow = counted = 0;
    if (strikes >= 2) setQuality(quality + 1);
  };

  let shot = -1, time = 0, trackT = 0, last = 0, barAt = '', shownOnce = false, focus: Mod | null = null;
  const frame = () => {
    const now = performance.now(), real = last ? (now - last) / 1000 : 1 / 60, dt = Math.min(0.05, real);
    last = now;
    watch(real);
    time += dt;
    const target = scrollTarget();
    if (started) follow(target, Math.min(0.1, real)); else { eased = target; vel = 0; started = true; }
    const p = eased;
    const bs = target.toFixed(4);
    if (bar && bs !== barAt) { barAt = bs; bar.style.transform = `scaleX(${bs})`; }
    trackT += dt * 0.02 * (1 - smooth(0.085, 0.115, p));   // the cubes stop riding as they lift off

    // Which shot we are in: captions and the stage's state classes follow it.
    let k = 0;
    while (k < SHOTS.length - 2 && p >= SHOTS[k + 1]) k++;
    if (k !== shot) {
      shot = k;
      stage.dataset.shot = String(k);
      caps.forEach((c, i) => c.classList.toggle('on', i === k));
      railBtns.forEach((b, i) => (i === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    }
    exploring = p > 0.925;
    stageFlag('explore', exploring);
    stageFlag('assembled', p > 0.185);
    if (!exploring) { const back = Math.exp(-dt * 6.3); yaw *= back; pitch *= back; hovered = null; dragging = false; tapped = null; }

    // Camera: the path through the keys; a slow float and the pointer keep it alive; in the last shot the drag orbits it.
    cameraAt(p, cam);
    pos.set(cam[0], cam[1], cam[2]); tgt.set(cam[3], cam[4], cam[5]);
    // How fast the path is carrying the camera, and how much of that is sideways: the lens opens a touch at speed
    // and the camera leans a degree or two into a sideways move, as a hand-held one would.
    if (!moving) { prevPos.copy(pos); moving = true; }
    v.copy(pos).sub(prevPos); prevPos.copy(pos);
    const per = 1 / Math.max(dt, 1 / 240), settle = 1 - Math.exp(-dt * 5);
    speedS += (Math.min(40, v.length() * per) - speedS) * settle;
    bankS += (Math.max(-30, Math.min(30, v.dot(right.setFromMatrixColumn(camera.matrixWorld, 0)) * per)) - bankS) * settle;
    const dip = dipAt(p);
    // The fault in shot 07 jolts the frame while the reader is scrolling through it.
    const jolt = dip > 0.03 && dip < 0.6 ? 0.012 * Math.min(1, Math.abs(vel) * 30) : 0;
    tgt.x += Math.sin(time * 61) * jolt; tgt.y += Math.sin(time * 47 + 1.3) * jolt;
    const soft = 1 - Math.exp(-dt * 3);
    sx += (mx - sx) * soft; sy += (my - sy) * soft;
    fill.position.set(-8 + sx * 5, 3.5 - sy * 3, 11);     // the blue light leans towards the pointer
    const intro = Math.pow(1 - clamp01(time / 2.6), 3);  // on arrival the camera pushes in from further back and settles
    const fit = Math.max(1, 1.6 / camera.aspect);         // stand further back on narrow screens
    sph.setFromVector3(pos.sub(tgt));
    yaw = Math.max(-0.95 - sph.theta, Math.min(0.95 - sph.theta, yaw));
    const glide = 1 - Math.exp(-dt * 12);                 // the turn trails the hand a little and coasts to a stop
    yawS += (yaw - yawS) * glide; pitchS += (pitch - pitchS) * glide;
    sph.radius *= fit * (1 + 0.22 * intro);
    sph.theta += yawS + sx * 0.05 + Math.sin(time * 0.21) * 0.012 - 0.12 * intro;
    sph.phi = Math.max(0.35, Math.min(2.6, sph.phi + pitchS - sy * 0.025 + Math.sin(time * 0.17) * 0.008 - 0.05 * intro));
    camera.position.setFromSpherical(sph).add(tgt);
    camera.lookAt(tgt);
    camera.rotateZ(-bankS * 0.0011);
    const fov = 40 + 3.5 * smooth(3, 24, speedS);
    if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();

    const built = smooth(0.125, 0.2, p);
    const drawn = smooth(0.69, 0.765, p);
    // The whole machine breathes once it is built.
    model.position.y = Math.sin(time * 0.6) * 0.05 * built;
    model.rotation.y = Math.sin(time * 0.23) * 0.02 * built;
    model.updateMatrixWorld();

    // What is under the pointer is read once a frame, so it stays right while the model drifts under a still hand.
    if (exploring && !dragging) hovered = pick(cx, cy);
    stageFlag('pointing', !!hovered?.edition);

    // The module whose card is open: the latest to light up, or the one under the pointer.
    let f: Mod | null = null;
    if (exploring) f = hovered;
    else if (p < SHOTS[5]) for (const m of mods) if (p >= m.litAt) f = m;
    if (p > 0.82 && p < 0.895) f = weakest;
    if (f !== focus) { flag(focus?.label ?? null, 'on', false); flag(f?.label ?? null, 'on', true); focus = f; }

    // While a layer is in focus (shots 03 to 05) the other two step back.
    let anyFocus = 0;
    for (let li = 0; li < 3; li++) {
      inFocus[li] = smooth(SHOTS[2 + li] - 0.012, SHOTS[2 + li] + 0.012, p) * (1 - smooth(SHOTS[3 + li] - 0.012, SHOTS[3 + li] + 0.012, p));
      anyFocus = Math.max(anyFocus, inFocus[li]);
    }
    // The comet's place on the loop, and the flash it sets off when it reaches Strategy.
    const cometT = drawn < 1 ? drawn * 0.999 : (time * 0.2) % 1;
    const arrive = drawn >= 1 ? Math.max(0, 1 - ((cometT + 0.04) % 1) / 0.16) : 0;
    const trackOn = 1 - smooth(0.12, 0.19, p);
    const lifting = 1 - Math.exp(-dt * 9);

    for (const m of mods) {
      const raw = clamp01((p - m.start) / 0.07);
      const morph = smooth(0.35, 1, raw);                 // cube to block, in the second half of the flight
      const loose = 1 - morph;
      let edge = 1;
      m.lift += ((m === focus && exploring ? 0.28 : 0) - m.lift) * lifting;
      const lit = smooth(m.litAt, m.litAt + 0.03, p);
      const kick = Math.sin(Math.PI * clamp01((p - m.litAt) / 0.035));      // a flash and a small hop as it switches on

      if (raw < 1) {
        // Riding the track, then one arc up and over into its place.
        const e = ease(raw), u = (m.u0 + trackT) % 1;
        edge = lerp(smooth(0, 0.07, u) * (1 - smooth(0.93, 1, u)), 1, smooth(0, 0.3, raw));   // grows in at one end of the track, out at the other
        trackCurve.getPointAt(0.2 + 0.77 * u, pt);
        pt.y += CUBE / 2 + 0.12 + Math.sin(time * 1.3 + m.phase) * 0.07;
        m.pool.position.set(pt.x, TRACK_Y + 0.04, pt.z);
        m.poolMat.opacity = 0.5 * (1 - smooth(0, 0.25, raw)) * trackOn * edge;
        m.group.position.lerpVectors(pt, m.home, e);
        m.group.position.y += Math.sin(Math.PI * e) * 2.6 + m.lift;
        eul.set(0.35 + Math.sin(time * 0.5 + m.phase) * 0.2, time * 0.7 + m.phase, 0.2);
        m.group.quaternion.copy(spin.setFromEuler(eul)).slerp(ident, smooth(0, 0.85, raw));
        const popIn = 1 + 0.1 * Math.sin(Math.PI * smooth(0.82, 1, raw));     // a small overshoot as it docks
        m.group.scale.lerpVectors(m.cube, ONE, morph).multiplyScalar(popIn * Math.max(0.001, edge));
      } else {
        // Docked: nothing left to work out but the lift under the pointer.
        m.poolMat.opacity = 0;
        m.group.position.copy(m.home); m.group.position.y += m.lift + 0.08 * kick;
        m.group.quaternion.copy(ident);
        m.group.scale.copy(ONE);
      }
      m.pool.visible = m.poolMat.opacity > 0.004;

      // The pulse that runs out from under it: as it docks, as it switches on, and (in amber) each time the comet
      // brings the loop back into Strategy.
      const dock = (p - (m.start + 0.063)) / 0.018, on = (p - m.litAt) / 0.03;
      const amber = m === loopTo && arrive > 0;
      const rt = dock > 0 && dock < 1 ? dock : on > 0 && on < 1 ? on : amber ? 1 - arrive : -1;
      m.ring.visible = rt >= 0;
      if (m.ring.visible) {
        m.ring.scale.set(m.width * 0.55 * (1 + 1.5 * rt), 1, D * 0.55 * (1 + 1.5 * rt));
        m.ringMat.opacity = (1 - rt) * 0.9;
        m.ringMat.color.copy(amber && !(dock > 0 && dock < 1) && !(on > 0 && on < 1) ? RING_AMBER : RING_BLUE);
      }

      // Light: a glowing cube cools into a dark block, then lights again when its shot arrives.
      const d = dipAt(p - 0.0045 * m.order);              // the fault spreads outwards from the weakest module
      let level = (0.14 + 0.86 * lit) * (1 - 0.6 * (anyFocus - inFocus[m.layer]));
      // The failing module blinks about two and a half times a second: under the three a second that flashing must stay below.
      if (m === weakest) level *= (1 - 0.94 * d) * (d > 0.03 && d < 0.6 ? 0.55 + 0.45 * Math.sign(Math.sin(time * 16)) : 1);
      else level *= 1 - 0.6 * d;
      if (m === focus) level = Math.min(1.4, level + 0.35);
      if (exploring && focus && m !== focus) level *= 0.6;
      m.shell.opacity = 0.3 * loose * loose * loose;
      m.shellMesh.visible = m.shell.opacity > 0.004;
      col.copy(BLUE).lerp(TONES[m.layer], Math.min(1, level)).multiplyScalar(0.22 + 2.9 * level + 2.4 * loose * loose + 2.2 * kick);
      if (m === weakest) col.lerp(tint.copy(FAULT).multiplyScalar(0.9 + 0.5 * Math.sin(time * 5)), dip);
      if (m === loopTo) col.lerp(tint.copy(AMBER).multiplyScalar(4), arrive);
      m.core.color.copy(col);
      m.coreMesh.scale.x = lerp(1, 0.1 + 0.9 * lit, morph);                    // the bar fills as the module lights
      m.bar.y = m.bar.x + m.width * 0.7 * m.coreMesh.scale.x;                 // how far its light reaches along the face
      m.spot.z = smooth(0.8, 1, raw);                                         // the deck is lit and shaded once the block is down
      m.top.color.copy(TONES[m.layer]).multiplyScalar(0.12 + 1.5 * level + 1.8 * loose * loose + 1.4 * kick);
      if (m.led) m.led.color.copy(AMBER).multiplyScalar(0.4 + 2.4 * Math.min(1, level) * morph);
      if (m === weakest) m.top.color.lerp(tint.copy(FAULT).multiplyScalar(0.5), dip);

      flag(m.label, 'lit', lit > 0.5 && !(m === weakest && dip > 0.5));
      // Labels: above a loose cube, on the front face of a docked block.
      v.set(0, lerp(0.95, 0.08, morph), lerp(0, D / 2, morph));
      pt.copy(m.group.position).add(v);
      model.localToWorld(pt);
      const dist = camera.position.distanceTo(pt);
      flag(m.label, 'gone', edge < 0.5 || (loose > 0.5 && dist > 21));
      place(m.label, pt, '-50%, -50%', Math.max(0.9, Math.min(1.45, 18 / dist)));
    }

    // Track and slabs cross-fade: the line of loose parts gives way to the machine. What has faded out is not drawn at all.
    trackMat.opacity = trackOn; railMat.opacity = trackOn; sparkMat.opacity = trackOn;
    track.visible = trackOn > 0.01;
    if (track.visible) for (const sp of sparks) sp.rail.getPointAt((sp.at + time * 0.07) % 1, sp.s.position);
    for (let li = 0; li < slabs.length; li++) {
      const s = slabs[li];
      s.g.visible = built > 0.002;
      s.mat.opacity = built;
      s.line.copy(TONES[li]).multiplyScalar((0.5 + 1.3 * (1 - 0.6 * (anyFocus - inFocus[li]))) * (1 - 0.6 * dip));
      s.sx.value = s.g.scale.x = 0.25 + 0.75 * ease(built);
      pt.copy(s.anchor); model.localToWorld(pt);
      place(s.tag, pt, '-100%, -50%', undefined, s.tagW + 18);   // a layer's name never runs off the left edge
    }
    backPool.material.opacity = 0.5 * built * (1 - 0.55 * dip);
    floorPool.material.opacity = 0.42 * built * (1 - 0.55 * dip);
    trackPool.material.opacity = 0.4 * trackOn;
    amberPool.material.opacity = 0.34 * drawn * (1 - 0.5 * dip);
    backPool.visible = floorPool.visible = floor.visible = built > 0.002;
    floorMat.uniforms.uOn.value = 0.3 * built * (1 - 0.55 * dip);
    trackPool.visible = trackOn > 0.002;
    amberPool.visible = drawn > 0.002;

    // Cables grow once the blocks have docked; pulses run down them, slower and dimmer during the fault.
    const wired = smooth(0.185, 0.218, p);
    const wiredTo = Math.floor(CABLE_SEG * wired) * CABLE_RAD * 6;
    for (const c of cables) {
      c.mesh.visible = wiredTo > 0;
      c.geo.setDrawRange(0, wiredTo);
      c.dot.visible = wired > 0.98;
      if (c.dot.visible) {
        c.curve.getPointAt((time * 0.32 * (1 - 0.7 * dip) + c.phase) % 1, c.dot.position);
        c.dot.scale.setScalar((0.8 + 0.3 * Math.sin(time * 5 + c.phase * 9)) * (1 - 0.6 * dip));
      }
    }

    // The loop draws itself in shot 06 and stays; the comet keeps travelling round it.
    const loopTo6 = Math.floor(LOOP_SEG * drawn) * LOOP_RAD * 6;
    loopMesh.visible = loopTo6 > 0;
    loopGeo.setDrawRange(0, loopTo6);
    for (let j = 0; j < comet.length; j++) {
      const s = comet[j], ct = cometT - j * 0.012;
      s.visible = drawn > 0.02 && ct > 0;
      if (s.visible) loopCurve.getPointAt(Math.min(0.999, ct), s.position);
    }
    stageFlag('looped', drawn > 0.6 && p < 0.925);
    pt.copy(loopMid); model.localToWorld(pt);
    place(loopTag, pt, '14px, -50%');

    bloom.strength = 0.8 * (1 - 0.4 * dip);
    dust.rotation.y += dt * 0.012;
    draw();
    if (!shownOnce) { shownOnce = true; stage.classList.add('ready'); }   // the picture fades in on its first finished frame
  };

  // The frame runs on the page's own ticker, straight after its smooth scrolling, and only while the scene is on screen.
  let running = false, ready = false, visible = false, dead = false;
  const run = (on: boolean) => {
    if (on === running) return;
    running = on;
    if (on) { last = 0; gsap.ticker.add(frame); } else gsap.ticker.remove(frame);
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(visible && ready); });
  io.observe(root);

  // Every shader is built before the first frame (against the buffer the scene is really drawn into), so nothing
  // hitches the first time a ring, the loop or the comet comes on screen.
  renderer.setRenderTarget(composer.readBuffer);
  const warm = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  const begin = () => { if (dead) return; ready = true; run(visible); };
  warm.then(begin, begin);

  return () => {
    dead = true;
    run(false);
    io.disconnect(); ro.disconnect(); st.kill();
    removeEventListener('hashchange', toModule); removeEventListener('pointercancel', onCancel);
    stage.removeEventListener('pointerdown', onDown);
    stage.removeEventListener('click', onRail);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    stage.removeEventListener('click', onClick, true);
    pmrem.dispose();
    for (const q of queries) gl2.deleteQuery(q);
    composer.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    stage.classList.remove('ready');
    root.style.height = '';
  };
}
