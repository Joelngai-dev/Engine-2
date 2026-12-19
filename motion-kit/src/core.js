// Shared building blocks: renderer, cinematic post chain, text planes, particles, easing.
// Every scene is a pure function of time t (seconds), so any frame renders identically
// in any order — that is what makes frame-by-frame export deterministic.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export { THREE };
export const W = 1080, H = 1920, FPS = 30;

// Palette lifted from the reference: near-black navy, studio blue, caption yellow.
export const PAL = {
  bg: 0x04060c, navy: 0x0a1a3f, blue: 0x1f5bff, cyan: 0x39c6ff,
  yellow: 0xffd60a, red: 0xff2e3b, white: 0xf5f7ff, grey: 0x2a2f3a,
};
export const HEX = {
  yellow: '#ffd60a', red: '#ff2e3b', white: '#f5f7ff', ink: '#070a12',
  blue: '#1f5bff', cyan: '#39c6ff', grey: '#8a93a8', panel: '#0b1120',
};

// ---------- math ----------
export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (t, a, b) => clamp((t - a) / (b - a)); // 0→1 progress of t across [a,b]
export const fract = (x) => x - Math.floor(x);
export const ease = {
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  outBounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};

// ---------- renderer ----------
export function makeRenderer({ alpha = false, toneMapping = THREE.NeutralToneMapping } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha, preserveDrawingBuffer: true, premultipliedAlpha: true });
  r.setPixelRatio(1);
  r.setSize(W, H, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = alpha ? THREE.NoToneMapping : toneMapping;
  if (alpha) r.setClearColor(0x000000, 0);
  return r;
}

// Display-space grade, applied last: split-tone (teal shadows / warm highlights),
// contrast, vignette, chromatic aberration and per-frame film grain.
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.06 },
    uVignette: { value: 0.55 }, uCA: { value: 0.006 }, uContrast: { value: 1.08 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uGrain, uVignette, uCA, uContrast; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      vec2 d = vUv - 0.5;
      float ca = uCA * dot(d,d) * 4.0;
      vec3 col = vec3(texture2D(tDiffuse, vUv + d*ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d*ca).b);
      float l = dot(col, vec3(0.299,0.587,0.114));
      col = mix(col, col*vec3(0.86,1.0,1.16), (1.0-l)*0.35);
      col = mix(col, col*vec3(1.06,1.0,0.93), l*0.25);
      col = (col-0.5)*uContrast + 0.5;
      float v = smoothstep(0.95, 0.25, length(d*vec2(1.0,0.8)));
      col *= mix(1.0-uVignette, 1.0, v);
      col += (hash(vUv*vec2(1080.,1920.) + fract(uTime*7.13)*91.7) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(col,0.,1.), 1.);
    }`,
};

// Cinematic B-roll pipeline: scene → bloom → optional pixel-space HUD → tone map → grade.
export function makeBroll(renderer, { scene, camera, hud = null, bloom = {}, grade = {} }) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const b = { strength: 0.8, radius: 0.5, threshold: 0.8, ...bloom };
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), b.strength, b.radius, b.threshold));
  if (hud) { // after bloom so type stays crisp
    const hp = new RenderPass(hud.scene, hud.camera);
    hp.clear = false; hp.clearDepth = true;
    composer.addPass(hp);
  }
  composer.addPass(new OutputPass());
  const gradePass = new ShaderPass(GradeShader);
  Object.entries(grade).forEach(([k, v]) => (gradePass.uniforms[k].value = v));
  composer.addPass(gradePass);
  return {
    render(t) { gradePass.uniforms.uTime.value = t; composer.render(); },
  };
}

// Orthographic overlay layer measured in pixels, origin at frame centre, +y up.
export function makeHud() {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -2000, 2000);
  return { scene, camera };
}

// Perspective camera where 1 world unit = 1 pixel on the z=0 plane (for 3D-tilting overlays).
export function pxCamera(fov = 30) {
  const cam = new THREE.PerspectiveCamera(fov, W / H, 10, 20000);
  cam.position.z = (H / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2));
  return cam;
}

// ---------- text ----------
export function font(size, weight = 900) { return `${weight} ${size}px Montserrat`; }

// A plane carrying canvas-drawn text. mesh.userData.set(text) redraws it (for counters).
export function textPlane(text, {
  size = 120, weight = 900, color = HEX.white, shadow = true, letterSpacing = 0,
  width = null, height = null, intensity = 1, align = 'center',
} = {}) {
  const pad = Math.round(size * 0.45);
  const m = document.createElement('canvas').getContext('2d');
  m.font = font(size, weight); m.letterSpacing = `${letterSpacing}px`;
  const w = width || Math.ceil(m.measureText(text).width + pad * 2);
  const h = height || Math.ceil(size * 1.2 + pad * 2);
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (str, col = color) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = font(size, weight); ctx.letterSpacing = `${letterSpacing}px`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    const x = align === 'center' ? w / 2 : align === 'left' ? pad : w - pad;
    if (shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = size * 0.22; ctx.shadowOffsetY = size * 0.05;
    }
    ctx.fillStyle = col; ctx.fillText(str, x, h / 2 + size * 0.04);
    tex.needsUpdate = true;
  };
  draw(text);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  mat.color.setScalar(intensity); // >1 pushes it into bloom
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.userData.set = draw;
  mesh.userData.size = [w, h];
  return mesh;
}

// Arbitrary canvas-drawn texture on a plane; draw(ctx, w, h) does the painting.
export function canvasPlane(w, h, draw, { worldW = w, worldH = h, basic = {} } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...basic });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), mat);
  mesh.userData.redraw = (fn) => { ctx.clearRect(0, 0, w, h); fn(ctx, w, h); tex.needsUpdate = true; };
  return mesh;
}

export function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------- particles ----------
// Soft round points with per-particle colour/alpha/size. `premultiplied` mode outputs
// premultiplied colour so it composites correctly onto a transparent canvas (overlays).
export function makePoints(count, { premultiplied = false, additive = true, sizeScale = 1, perspective = true, star = 0.45 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const alpha = new Float32Array(count), size = new Float32Array(count);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: sizeScale } },
    vertexShader: `
      attribute vec3 aColor; attribute float aAlpha; attribute float aSize; uniform float uScale;
      varying vec3 vC; varying float vA;
      void main(){
        vC = aColor; vA = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_PointSize = aSize * uScale * ${perspective ? '(100.0 / -mv.z)' : '1.0'};
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vC; varying float vA;
      void main(){
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        float a = pow(smoothstep(1.0, 0.0, r), 1.8);
        float star = (max(0., 1. - abs(d.x)*16.) * smoothstep(.5,0.,abs(d.y)) + max(0., 1. - abs(d.y)*16.) * smoothstep(.5,0.,abs(d.x)));
        a = clamp(a + star*${star.toFixed(3)}, 0., 1.) * vA;
        if (a < 0.002) discard;
        ${premultiplied ? 'gl_FragColor = vec4(vC * a, a);' : 'gl_FragColor = vec4(vC, a);'}
      }`,
    transparent: true, depthWrite: false,
  });
  if (premultiplied) {
    Object.assign(mat, {
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
  } else if (additive) {
    mat.blending = THREE.AdditiveBlending;
  }
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const commit = () => {
    for (const k of ['position', 'aColor', 'aAlpha', 'aSize']) geo.attributes[k].needsUpdate = true;
  };
  return { points, pos, col, alpha, size, commit };
}

// Slow drifting dust, wrapped inside a box so it never runs out.
export function makeDust({ count = 500, box = [16, 24, 30], center = [0, 0, -8], color = [0.5, 0.65, 1.0],
  size = 0.25, vel = [0.02, 0.08, 0.0], seed = 3, brightness = 0.6 } = {}) {
  const P = makePoints(count, { additive: true, star: 0.12 });
  const R = rng(seed);
  const base = [], v = [], ph = [];
  for (let i = 0; i < count; i++) {
    base.push([R() * box[0], R() * box[1], R() * box[2]]);
    v.push([vel[0] * (0.5 + R()), vel[1] * (0.5 + R()), vel[2] * (0.5 + R())]);
    ph.push([R() * 6.28, 0.4 + R() * 1.4, 0.4 + R()]);
    P.col.set(color, i * 3);
  }
  const wrap = (x, b) => ((x % b) + b) % b;
  const update = (t) => {
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 3; k++) P.pos[i * 3 + k] = wrap(base[i][k] + v[i][k] * t, box[k]) - box[k] / 2 + center[k];
      P.alpha[i] = brightness * (0.2 + 0.8 * Math.pow(Math.sin(ph[i][0] + t * ph[i][1]), 2));
      P.size[i] = size * ph[i][2];
    }
    P.commit();
  };
  return { points: P.points, update };
}

// Radial-gradient sprite texture for cheap glows.
export function glowTexture(stops = [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]) {
  return canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  });
}

// Wrap a plain overlay (transparent canvas, no post) in the common scene interface.
export function overlayRenderer(renderer, scene, camera) {
  return (t) => { renderer.render(scene, camera); };
}

// 50/50 split screen: an opaque studio backdrop fills the top half and everything drawn
// between begin() and end() is clipped to it. The bottom half stays transparent for the A-roll.
export function makeSplitTop(renderer) {
  const tex = canvasTexture(W, H / 2, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h * 0.5, 40, w / 2, h * 0.5, 760);
    g.addColorStop(0, '#14308f'); g.addColorStop(0.5, '#0a1844'); g.addColorStop(1, '#04060c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(120,150,255,0.10)';
    for (let y = 24; y < h; y += 48) for (let x = 24; x < w; x += 48) { ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
  });
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(W, H / 2), new THREE.MeshBasicMaterial({ map: tex, depthTest: false, depthWrite: false }));
  bg.position.y = H / 4; scene.add(bg);
  return {
    begin() {
      renderer.autoClear = false; renderer.setScissorTest(false); renderer.clear();
      renderer.setScissor(0, H / 2, W, H / 2); renderer.setScissorTest(true);
      renderer.render(scene, cam); renderer.clearDepth();
    },
    end() { renderer.setScissorTest(false); },
  };
}
