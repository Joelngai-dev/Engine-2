// Talking A-roll stand-in from ONE portrait photo (background removed).
// Every frame is computed: a fine mesh over the photo is warped by small "muscles" —
// jaw (lip-synced to a voice), blinks, brows, smile, head tilt/nod/turn, breathing —
// then relit into the studio set and graded like the B-roll. Nothing is generated per frame,
// so there is no flicker and any length renders seamlessly.
//
// Inputs (served from out/avatar/):  cutout.png  +  speech.json (tools/speech_env.py)
// Options: --args "img=/out/avatar/cutout.png&speech=/out/avatar/speech.json&lead=0.45&zoom=1"
// Face landmarks below are in the photo's pixel coordinates — re-measure them for a new photo.
import { THREE, W, H, rng, range, ease, lerp, makeRenderer, makeBroll, roundRect } from '../core.js';

const LM = {
  size: [941, 1672],
  eyeL: [387, 512], eyeR: [562, 506],
  lip: [478, 708],          // centre of the lip line
  face: [478, 620],         // centre of the face (nose bridge/tip area)
  neck: [478, 940],         // pivot for head motion
};

const VERT = /* glsl */`
  uniform vec2 uSize, uPlane, uEyeL, uEyeR, uLip, uFace, uNeck, uHeadOff;
  uniform float uHeadRot, uYaw, uPitch, uJaw, uBlink, uBrow, uBreath, uSmile;
  varying vec2 vUv; varying float vGap;
  float band(float x, float a, float b, float c, float d){ return smoothstep(a,b,x) * (1.0 - smoothstep(c,d,x)); }
  vec2 blink(vec2 p, vec2 c){
    float wx = 1.0 - smoothstep(30.0, 47.0, abs(p.x - c.x));
    float wy = smoothstep(c.y - 22.0, c.y - 11.0, p.y) * (1.0 - smoothstep(c.y + 6.0, c.y + 10.0, p.y));
    return vec2(0.0, uBlink * wx * wy * max(0.0, (c.y + 9.0) - p.y) * 0.95);
  }
  void main(){
    vUv = uv;
    vec2 p = vec2(uv.x * uSize.x, (1.0 - uv.y) * uSize.y);   // photo pixels, y down
    vec2 q = p;
    float mx = abs(p.x - uLip.x), sx = sign(p.x - uLip.x);

    // jaw: everything below the lip line drops, tapering out at the cheeks and the neck
    float jaw = (1.0 - smoothstep(55.0, 150.0, mx)) * smoothstep(uLip.y - 5.0, uLip.y + 5.0, p.y) * (1.0 - smoothstep(840.0, 905.0, p.y));
    // lower lip drops in a curve (most at the centre); chin and below drop evenly
    float lens = pow(1.0 - smoothstep(4.0, 66.0, mx), 0.8);
    q.y += uJaw * 21.0 * jaw * mix(lens, 1.0, smoothstep(uLip.y + 8.0, uLip.y + 45.0, p.y));
    // mouth opening: the stretched rows at the lip line, lens-shaped, become the dark inside of the mouth
    float mw = 1.0 - smoothstep(18.0, 62.0, mx);
    vGap = uJaw * mw * band(p.y, uLip.y - 6.0, uLip.y - 1.0, uLip.y + 1.0, uLip.y + 6.0);
    q.y -= uJaw * 2.5 * (1.0 - smoothstep(50.0, 110.0, mx)) * band(p.y, uLip.y - 38.0, uLip.y - 18.0, uLip.y - 8.0, uLip.y - 2.0);
    float corner = smoothstep(30.0, 68.0, mx) * (1.0 - smoothstep(82.0, 125.0, mx));
    q.x -= sx * uJaw * 4.0 * corner * band(p.y, uLip.y - 18.0, uLip.y - 6.0, uLip.y + 10.0, uLip.y + 27.0);
    // smile: corners up and out
    float sm = corner * band(p.y, uLip.y - 28.0, uLip.y - 8.0, uLip.y + 12.0, uLip.y + 37.0);
    q += vec2(sx * 3.0, -4.5) * uSmile * sm;
    q.y -= uSmile * 2.0 * band(p.y, uLip.y - 90.0, uLip.y - 60.0, uLip.y - 25.0, uLip.y - 10.0) * corner; // cheeks lift

    q += blink(p, uEyeL) + blink(p, uEyeR);
    // brows
    q.y -= uBrow * 7.0 * band(p.y, 420.0, 442.0, 470.0, 487.0) * (1.0 - smoothstep(170.0, 235.0, abs(p.x - uFace.x)));

    // fake 3D turn: inner face features slide against the head outline (nose most)
    float fw = 1.0 - smoothstep(110.0, 235.0, length((p - uFace) * vec2(1.0, 0.75)));
    float nose = 1.0 - smoothstep(20.0, 70.0, length((p - vec2(uFace.x, 615.0)) * vec2(1.0, 0.6)));
    q += vec2(uYaw * (7.0 * fw + 4.0 * nose), uPitch * (5.0 * fw + 3.0 * nose));

    // head tilt + drift around the neck
    float hw = (1.0 - smoothstep(850.0, 985.0, p.y)) * (1.0 - smoothstep(330.0, 430.0, abs(p.x - uNeck.x)));
    float a = uHeadRot * hw;
    vec2 d = q - uNeck;
    q = uNeck + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)) + uHeadOff * hw;

    // breathing: shoulders and everything above rise, chest widens a touch
    q.y -= uBreath * 4.0 * (1.0 - smoothstep(1050.0, 1672.0, p.y));
    q.x += (p.x - uNeck.x) * uBreath * 0.006 * smoothstep(900.0, 1250.0, p.y);

    vec3 pos = vec3((q.x / uSize.x - 0.5) * uPlane.x, (0.5 - q.y / uSize.y) * uPlane.y, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }`;

const FRAG = /* glsl */`
  uniform sampler2D uMap; uniform vec2 uTexel;
  varying vec2 vUv; varying float vGap;
  void main(){
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.01) discard;
    vec3 col = c.rgb;
    col = mix(col * 0.35, col, smoothstep(0.45, 1.0, c.a));                 // kill white fringe from the old backdrop
    col *= mix(0.6, 1.04, smoothstep(0.12, 0.78, vUv.x));                    // key from camera-right, fall-off left
    col *= mix(0.55, 1.0, smoothstep(0.0, 0.45, vUv.y));                     // darker toward the bottom of frame
    float aR = texture2D(uMap, vUv + vec2(uTexel.x * 7.0, 0.0)).a;          // blue back-light on the right edge
    float aL = texture2D(uMap, vUv - vec2(uTexel.x * 6.0, 0.0)).a;          // cool white from the LED tubes, left edge
    col += vec3(0.10, 0.22, 0.9) * clamp(c.a - aR, 0.0, 1.0) * 1.4;
    col += vec3(0.75, 0.82, 1.0) * clamp(c.a - aL, 0.0, 1.0) * 0.45 * smoothstep(0.3, 0.6, vUv.y);
    col = mix(col, vec3(0.10, 0.03, 0.035), smoothstep(0.1, 0.6, vGap) * 0.92);   // inside of the mouth
    gl_FragColor = vec4(col, c.a);
  }`;

function studio() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#04060c'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(760, 560, 40, 760, 640, 950);
  g.addColorStop(0, '#2457e0'); g.addColorStop(0.42, '#0f2a78'); g.addColorStop(1, '#04060c');
  ctx.fillStyle = g; ctx.fillRect(330, 0, W - 330, 1600);
  for (let x = 0; x < 330; x += 46) { ctx.fillStyle = x % 92 ? '#0a0d16' : '#080a12'; ctx.fillRect(x, 0, 44, H); }
  ctx.save(); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 40; ctx.fillStyle = '#f4f6ff';
  roundRect(ctx, 70, 150, 26, 360, 13); ctx.fill(); roundRect(ctx, 70, 720, 26, 360, 13); ctx.fill(); ctx.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default async function (params) {
  const img = params.get('img') || '/out/avatar/cutout.png';
  const speechUrl = params.get('speech') || '/out/avatar/speech.json';
  const LEAD = +(params.get('lead') || 0.45), ZOOM = +(params.get('zoom') || 1);
  const sp = await (await fetch(speechUrl)).json();
  const tex = await new THREE.TextureLoader().loadAsync(img);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;

  const renderer = makeRenderer();
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -100, 100);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: studio() }));
  bg.position.z = -1; scene.add(bg);

  // photo plane: 9:16 photo scaled to frame width ×1.15, head near the top of the window
  const [iw, ih] = LM.size, k = (W / iw) * 1.15;
  const PW = iw * k, PH = ih * k;
  const v2 = (a) => new THREE.Vector2(a[0], a[1]);
  const uni = {
    uMap: { value: tex }, uTexel: { value: new THREE.Vector2(1 / iw, 1 / ih) },
    uSize: { value: v2(LM.size) }, uPlane: { value: new THREE.Vector2(PW, PH) },
    uEyeL: { value: v2(LM.eyeL) }, uEyeR: { value: v2(LM.eyeR) }, uLip: { value: v2(LM.lip) },
    uFace: { value: v2(LM.face) }, uNeck: { value: v2(LM.neck) }, uHeadOff: { value: new THREE.Vector2() },
    uHeadRot: { value: 0 }, uYaw: { value: 0 }, uPitch: { value: 0 }, uJaw: { value: 0 }, uBlink: { value: 0 },
    uBrow: { value: 0 }, uBreath: { value: 0 }, uSmile: { value: 0 },
  };
  const person = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH, 236, 420),
    new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true }));
  person.position.set(25, H / 2 - 40 - PH / 2, 0);
  scene.add(person);
  const faceScreen = new THREE.Vector2(person.position.x + (LM.face[0] / iw - 0.5) * PW, person.position.y + (0.5 - LM.face[1] / ih) * PH);

  // ---- performance, derived from the speech ----
  const DUR = LEAD + sp.duration + +(params.get("tail") || 0.7);
  const env = (ts) => {
    const f = ts * sp.fps; if (f < 0 || f >= sp.env.length - 1) return 0;
    const i = Math.floor(f); return lerp(sp.env[i], sp.env[i + 1], f - i);
  };
  const words = sp.words || [];
  const stressed = words.filter((w) => w.w.replace(/[^\w%]/g, '').length >= 4 || /\d/.test(w.w));
  const sentenceStarts = words.filter((w, i) => i === 0 || /[.?!]$/.test(words[i - 1].w)).map((w) => w.s);
  const R = rng(5);
  const blinks = []; for (let b = 0.6 + R() * 0.8; b < DUR; b += 2.3 + R() * 1.9) blinks.push(b);
  words.forEach((w, i) => { if (/[.?!]$/.test(w.w)) blinks.push(LEAD + w.e + 0.08); });
  const bump = (x, w) => (x < 0 || x > w ? 0 : Math.sin((x / w) * Math.PI) ** 2);
  const blinkAt = (t) => blinks.reduce((m, b) => {
    const x = t - b; if (x < 0 || x > 0.2) return m;
    return Math.max(m, x < 0.07 ? ease.outCubic(x / 0.07) : x < 0.1 ? 1 : 1 - ease.inOutCubic((x - 0.1) / 0.1));
  }, 0);

  const fx = makeBroll(renderer, { scene, camera: cam, bloom: { strength: 0.12, threshold: 0.95 }, grade: { uGrain: 0.045, uVignette: 0.5 } });

  return {
    duration: DUR, canvas: renderer.domElement,
    render(t) {
      const ts = t - LEAD;
      const talk = env(ts);
      let nod = 0, brow = 0;
      stressed.forEach((w, i) => { const b = bump(ts - w.s + 0.05, 0.38); nod += b; if (i % 3 === 0) brow += b; });
      sentenceStarts.forEach((s) => { brow += 0.8 * bump(ts - s + 0.1, 0.5); });
      uni.uJaw.value = Math.min(1, talk * 0.95);
      uni.uBlink.value = blinkAt(t);
      uni.uBrow.value = Math.min(1, brow * 0.7);
      uni.uSmile.value = 0.15 + 0.6 * ease.inOutCubic(range(ts, sp.duration + 0.05, sp.duration + 0.55));
      uni.uBreath.value = 0.5 + 0.5 * Math.sin((t / 4.0) * Math.PI * 2 - 1.2) + 0.4 * bump(t + 0.1, LEAD + 0.3);
      uni.uHeadRot.value = 0.011 * Math.sin(t * 0.83 + 1.1) + 0.005 * Math.sin(t * 1.9 + 0.3) + 0.004 * talk * Math.sin(t * 5.1);
      uni.uHeadOff.value.set(2.5 * Math.sin(t * 0.6), 1.8 * Math.sin(t * 0.95 + 2) + Math.min(1.2, nod) * 5);
      uni.uYaw.value = 0.55 * Math.sin(t * 0.5 + 0.7) + 0.25 * Math.sin(t * 1.3);
      uni.uPitch.value = Math.min(1.2, nod) * 0.9 - 0.25 * brow;
      // slow push-in toward the face
      const z = ZOOM * lerp(1.0, 1.035, ease.inOutCubic(t / DUR));
      cam.zoom = z; cam.position.set(faceScreen.x * (1 - 1 / z), faceScreen.y * (1 - 1 / z), 10);
      cam.updateProjectionMatrix();
      fx.render(t);
    },
  };
}
