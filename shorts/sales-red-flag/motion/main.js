import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const W = 1080, H = 1920, FPS = 30;
await Promise.all(['100px Anton', 'italic 900 88px Poppins', '700 40px Poppins'].map(f => document.fonts.load(f)));
const P = await import('./props.js'), { C } = P, { play, reveal, subject } = await import('./transitions.js'), { place } = await import('./places.js'), TR = await (await fetch('transitions.json')).json();
const lines = await (await fetch('timing.json')).json(), END = lines.end;
const WT = lines.words;
const me = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'presenter.png'; });

// ---------- word times
const LN = Object.fromEntries(lines.lines.map(l => [l.id, l]));
for (const l of lines.lines) if (!WT[l.id]) { const w = l.say.split(' '), n = w.map(x => x.length + 2), s = n.reduce((a, b) => a + b); let c = 0; WT[l.id] = w.map((x, i) => { const a = l.slot[0] + c / s * (l.slot[1] - l.slot[0]); c += n[i]; return { w: x, s: a, e: l.slot[0] + c / s * (l.slot[1] - l.slot[0]) }; }); }
const T = (id, word, nth = 0) => { const h = WT[id].filter(x => x.w.toLowerCase().replace(/[^a-z']/g, '') === word); if (!h[nth]) throw Error(`no word ${word} in ${id}`); return h[nth].s; };
const S0 = id => LN[id].slot[0] - 2 / FPS;

// ---------- easing
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), k = (t, a, d) => cl((t - a) / d), io = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) ** 3, mix = (a, b, x) => a + (b - a) * x;
const pop = (t, a, d = .32) => { const x = k(t, a, d); return x <= 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
const slam = (t, a, d = .16) => mix(2.6, 1, out(k(t, a, d))), shake = (t, a, amp = .12) => t < a ? 0 : Math.sin((t - a) * 55) * amp * Math.exp(-(t - a) * 9);
const put = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(Math.max(s, 1e-4)); o.visible = s > .001; return o; };

// ---------- three
const mkR = () => { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; return r; };
const R = mkR(), env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
export const cam = new THREE.PerspectiveCamera(30, W / H, .1, 100); cam.position.z = 20;
function stage() {
  const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.21; s.position.y = .45;
  const key = new THREE.DirectionalLight('#ffffff', 2.3); key.position.set(4.5, 6.5, 8.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -7, near: 1, far: 26 }); key.shadow.bias = -.002; key.shadow.normalBias = .03; key.shadow.radius = 5; key.shadow.intensity = 1; const a = new THREE.PointLight(C.cyan, 70, 30); a.position.set(-6, 1, 3); const b = new THREE.PointLight(C.pink, 70, 30); b.position.set(6, 1, 2); s.add(key, a, b); return s;
}

// ---------- 2D parts
const cv = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const memo = {}, once = (key, f) => memo[key] ??= f();
const backdrop = col => once('bg' + col, () => {
  const [c, x] = cv(); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#080a1e'); g.addColorStop(.5, '#121038'); g.addColorStop(1, '#070716'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (const [cx, cy, r, cc, a] of [[W * .5, 930, 760, col, '4d'], [W, 520, 620, C.pink, '38'], [0, 1250, 640, C.blue, '40']]) { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, cc + a); q.addColorStop(1, cc + '00'); x.fillStyle = q; x.fillRect(0, 0, W, H); }
  x.fillStyle = col + '55'; for (let j = 0; j < 34; j++) for (let i = 0; i < 46; i++) { const s = 6.5 * (1 - j / 34) * (.35 + .65 * i / 46); x.beginPath(); x.arc(i * 24 + (j % 2) * 12, j * 24 + 8, s, 0, 7); x.fill(); } return c;
});
// neon sign lines -> [canvas, height]
function sign(rows, y0 = 175) {
  return once('sg' + JSON.stringify(rows) + y0, () => {
    const [c, x] = cv(W, 960); let y = y0; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    for (const [txt, col, hh = 190] of rows) {
      const [m, q] = cv(W, 960); q.font = '200px Anton'; q.textAlign = 'center'; const w = q.measureText(txt).width, sx = Math.min(940 / w, 1.5 * hh / 172), sy = hh / 172;
      const text = (f) => { q.setTransform(sx, 0, 0, sy, W / 2, y + hh); f(); q.setTransform(1, 0, 0, 1, 0, 0); };
      const lay = (blur, fn, a = 1) => { q.clearRect(0, 0, W, 960); text(fn); x.save(); x.globalAlpha = a; x.filter = blur ? `blur(${blur}px)` : 'none'; x.drawImage(m, 0, 0); x.restore(); };
      const fill = s => () => { q.fillStyle = s; q.fillText(txt, 0, 0); }, line = (s, lw) => () => { q.strokeStyle = s; q.lineJoin = 'round'; q.lineWidth = lw; q.strokeText(txt, 0, 0); };
      lay(0, line('#070716', 34), .8); lay(46, line(col, 26), .75); lay(20, line(col, 20), .8); lay(7, line(col, 13), .9); lay(0, line(new THREE.Color(col).multiplyScalar(.45).getStyle(), 15)); lay(0, fill(col)); lay(0, line(col, 5));
      // white-hot centre: shrink the letters inwards, then soften
      q.clearRect(0, 0, W, 960); text(() => { q.fillStyle = '#fff'; q.fillText(txt, 0, 0); q.globalCompositeOperation = 'destination-out'; q.lineWidth = 17; q.lineJoin = 'round'; q.strokeText(txt, 0, 0); q.globalCompositeOperation = 'source-over'; }); x.save(); x.filter = 'blur(3px)'; x.drawImage(m, 0, 0); x.drawImage(m, 0, 0); x.restore();
      y += hh + 42;
    } return c;
  });
}
const flicker = (t, a) => { const d = t - a; return d < 0 ? 0 : d < .05 ? .9 : d < .1 ? .15 : d < .16 ? 1 : d < .2 ? .35 : .96 + .04 * Math.sin(t * 40); };
function captions(x, t) {
  let cur; for (const l of lines.lines) if (t >= l.slot[0] - .04) cur = l; if (!cur) return;
  const ws = WT[cur.id]; let i = 0; const G = cur.caps.map(c => c.replace(/[*/]/g, '').split(' ').map(w => { const n = /^\d+%/.test(w) ? 2 : 1, a = ws[Math.min(i, ws.length - 1)], b = ws[Math.min(i + n - 1, ws.length - 1)]; i += n; return { w, s: a.s, e: b.e }; }));
  if (i !== ws.length) throw Error('caption/word mismatch in line ' + cur.id + ` ${i} ${ws.length}`);
  let g = G[0]; for (const q of G) if (t >= q[0].s - .04) g = q; const last = G[G.length - 1]; if (g === last && t > last[last.length - 1].e + .45) return;
  x.save(); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.lineJoin = 'round'; let sz = 90; const wid = () => { x.font = `italic 900 ${sz}px Poppins`; const sp = sz * .24; return [g.map(o => x.measureText(o.w).width), sp]; }; let [m, sp] = wid(); while (m.reduce((a, b) => a + b) + sp * (g.length - 1) > 960) { sz -= 2;[m, sp] = wid(); }
  const tot = m.reduce((a, b) => a + b) + sp * (g.length - 1), p = .9 + .1 * out(k(t, g[0].s - .04, .12)); x.translate(W / 2, 1480); x.scale(p, p); let X = -tot / 2;
  g.forEach((o, j) => { const nx = g[j + 1]?.s ?? o.e + 9, on = t >= o.s - .03 && t < nx - .03; x.save(); if (on) { x.shadowColor = C.cyan; x.shadowBlur = 34; } x.lineWidth = 24; x.strokeStyle = '#05060d'; x.strokeText(o.w, X, 0); x.shadowBlur = on ? 18 : 0; x.fillStyle = on ? '#6FF6FF' : '#fff'; x.fillText(o.w, X, 0); x.restore(); X += m[j] + sp; }); x.restore();
}
const lit = me && once('me', () => { const [c, x] = cv(1180, 2000); const tint = (col, dx) => { const [m, q] = cv(1180, 2000); q.drawImage(me, 50, 50); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, 1180, 2000); x.save(); x.filter = 'blur(16px)'; x.drawImage(m, dx, 0); x.drawImage(m, dx, 0); x.restore(); }; tint(C.cyan, -12); tint(C.pink, 12); x.drawImage(me, 50, 50); return c; });

// the photo cut-out, unchanged; hair just under the sign
function man(x, dx = 0, dy = 0, z = 1) { if (lit) x.drawImage(lit, W / 2 + dx - 590 * z, 1930 - 1931 * z + 175 + dy, 1180 * z, 2000 * z); }
const FLASH = T(1, 'red'), HIT = T(1, 'nobody');

// ---------- scenes: add(from line, colour, build(stage) -> update(t), {sign(t), under(x,t), over(x,t), name})
const SC = []; const add = (t0, col, name, build, o = {}) => SC.push({ t0, col, name, build, ...o });
const sg = (...r) => t => [r];

add(0, C.pink, 'hook', s => { const f = P.flag(C.red), g = P.flag(C.red); s.add(f, g); return t => { put(f, 1.62, -.15, -.5, .6 * pop(t, .1)); f.rotation.z = -.06; put(g, -2.9, -.15, -.5, .6 * pop(t, .25)); g.rotation.z = .06; f.userData.wave(t); g.userData.wave(t + 1); }; },
  { sign: t => t < HIT - .06 ? [[['SALES', C.cyan, 185], ['RED FLAG', C.pink, 205]], FLASH] : [[['NOBODY', C.yellow, 185], ['NOTICES?', C.pink, 185]], HIT], over: (x, t) => man(x, 0, 0, 1 + .012 * t + .025 * punch(t) + (t < HIT ? 0 : .045 * Math.exp(-(t - HIT) * 6))) });
add(S0(2), C.orange, 'too-high', s => { const g = P.tag('$100'), b = P.bubble('$$$ ?!', { edge: C.orange, w: 2.9, h: 1.3, tail: -1 }), u = [0, 1, 2].map(() => P.coin()); s.add(g, b, ...u); const a = S0(2), q = T(2, 'too');
  return t => { put(g, -.45, -.95, 0, 1.04 * pop(t, a)); g.rotation.set(0, Math.sin(t * 2.2) * .32, Math.sin(t * 2.6) * .07 + shake(t, q)); put(b, 1.1, 1.3, 1.2, .92 * pop(t, q)); b.rotation.set(0, -.12, .06 + shake(t, q, .06)); u.forEach((c, i) => { put(c, [-2.3, 2.3, -2.1][i], [1.2, -1.1, -2.1][i] + Math.sin(t * 2 + i * 2) * .14, -1.2, .55 * pop(t, a + .15 + i * .1)); c.rotation.y = Math.sin(t * 2.4 + i * 2) * .9; }); }; }, { sign: t => t < T(2, 'too') - .06 ? [[['YOUR PRICE', C.orange, 230]], S0(2) + .25] : [[['TOO HIGH?', C.pink, 230]], T(2, 'too')] });
add(S0(3), C.pink, 'discount', s => { const g = P.tag('$100'), b = P.burst('DISCOUNT', C.red); s.add(g, b); const a = S0(3), q = T(3, 'discount');
  return t => { put(g, 0, -.45, 0, 1.2); g.rotation.set(shake(t, q, .15), mix(.5, 0, out(k(t, a, .4))) + Math.sin(t * 2) * .06, shake(t, q, .1)); put(b, .45, -.95, 1.3, t < q ? 0 : 1.12 * slam(t, q)); b.rotation.z = -.2 + .03 * Math.sin(t * 5); }; }, { sign: () => [[['TOO FAST', C.pink, 230]], T(3, 'discount')] });
add(S0(4), C.pink, 'never-real', s => { const g = P.tagShatter('$100'), w = P.tag('$100', false), q = T(4, 'never'), a = S0(4), n = P.cross(C.pink, 1.15); s.add(g, w, n);
  return t => { const d = Math.max(0, t - q); put(w, 0, -.45, 0, d ? 0 : 1.2); w.rotation.y = io(k(t, a, .7)) * Math.PI * 2; w.rotation.z = shake(t % .4, 0, .03) * k(t, a + 1.2, .8); put(g, 0, -.45, 0, d ? 1.2 : 0); g.userData.burst(d * .8); put(n, 0, -.35, -.5, pop(t, q + .22, .4)); n.rotation.z = Math.sin(t * 2) * .06; }; }, { sign: t => t < T(4, 'never') - .06 ? [[['FIRST PRICE', C.yellow, 230]], S0(4) + .3] : [[['NEVER REAL', C.pink, 230]], T(4, 'never')], flash: () => T(4, 'never') });
add(S0(5), C.yellow, 'discount-chat', s => { const p = P.phone(), g = P.tag('$100', false), z = [P.burst('-10%', C.red), P.burst('-20%', C.red)]; s.add(p, g, ...z); const m = [['Too expensive', 0, T(5, 'too')], ['OK, 10% off', 1, T(5, 'okay')], ['Still expensive', 0, T(6, 'still')], ['OK, 20% off', 1, T(6, 'okay')]], a = S0(5), d1 = T(5, 'ten'), d2 = T(6, 'twenty');
  return t => { put(p, -1.22, -.72, 0, 1.16); p.rotation.set(0, mix(.9, .24, out(k(t, a, .45))), .04); p.userData.chat(m.filter(x => t >= x[2]).map(x => ({ t: x[0], me: x[1], k: pop(t, x[2], .22) })), t > d1 + .5 && t < m[2][2] ? t : 0); const n = t < d1 ? 0 : t < d2 ? 1 : 2, h = [a, d1, d2][n]; g.userData.price(['$100', '$90', '$80'][n], ['#FFD21E', '#FF9F2E', '#FF5A4A'][n]);
    put(g, 1.72, .75 - n * .15, 1.0, mix(.74, .64, n / 2) * (1 + .25 * (1 - out(k(t, h, .25))))); g.rotation.set(0, -.2, shake(t, h, .14)); z.forEach((b, i) => { const q = [d1, d2][i], en = i ? 99 : d2; put(b, 1.66, -1.35, 1.5, t < q || t >= en ? 0 : .66 * slam(t, q)); b.rotation.z = -.15; }); }; }, { sign: t => t < T(5, 'ten') - .06 ? [[['TOO MUCH?', C.yellow, 230]], S0(5) + .2] : t < T(6, 'twenty') - .06 ? [[['10% OFF', C.yellow, 230]], T(5, 'ten')] : [[['20% OFF', C.orange, 230]], T(6, 'twenty')] });
add(S0(7), C.cyan, 'hands-off', s => { const g = P.tag('$100'), l = P.padlock(); s.add(g, l); const a = S0(7), q = T(7, 'price');
  return t => { put(g, -.55, -.2, -.4, 1.12); g.rotation.set(0, .22 + Math.sin(t * 1.6) * .05, .04); put(l, .95, -1.15, 1.2, .92 * pop(t, a + .12)); l.userData.close(1 - out(k(t, q, .12)) > .02 ? out(k(t, q, .12)) : 1); l.rotation.set(0, -.25, shake(t, q, .1)); }; }, { sign: () => [[['HANDS OFF', C.cyan, 230]], S0(7) + .25] });
add(S0(8), C.cyan, 'compared-to-what', s => { const c = P.scale(), g = P.tag('$100', false), q = P.qmark(C.cyan); s.add(c); c.userData.pans[0].add(g); c.userData.pans[1].add(q); const a = S0(8), w = T(8, 'what');
  return t => { put(c, 0, -.55, 0, .98 * pop(t, a, .4)); const u = k(t, w, 1.1); c.userData.tilt(t < w ? .2 : mix(.2, -.17, 1 - Math.cos(u * 7) * (1 - u) ** 2)); c.rotation.y = Math.sin(t * 1.2) * .1; put(g, 0, -.98, .1, .4); put(q, 0, -.85, .1, t < w ? 1e-4 : .52 * pop(t, w)); q.rotation.y = Math.sin(t * 3) * .4; }; }, { sign: t => [t < T(8, 'compared') ? [['ASK THIS', C.green, 230]] : [['COMPARED', C.cyan, 185], ['TO WHAT?', C.pink, 185]], t < T(8, 'compared') ? T(8, 'ask') : T(8, 'compared')] });
add(S0(9), C.cyan, 'calm-question', s => { const b = P.bubble('COMPARED\nTO WHAT?', { color: '#0b2c4a', ink: '#8ff7ff', w: 4.5, h: 2.6, edge: C.cyan }), r = P.rings(C.cyan, 5); s.add(b, r); const a = S0(9), q = T(9, 'calm');
  return t => { put(b, 0, -.4 + Math.sin(t * 1.8) * .1, .5, 1.08 * pop(t, a, .45)); b.rotation.set(.04, Math.sin(t * 1.3) * .2, 0); put(r, 0, -2.35, 0, .95); r.rotation.x = .24; r.userData.run(t); }; }, { sign: () => [[['THE CALM', C.cyan, 185], ['QUESTION', C.cyan, 185]], T(9, 'calm')] });
add(S0(10), C.green, 'three-rules', s => { const cs = [C.green, C.pink, C.orange], cd = cs.map((c, i) => P.card(1.84, 3.9, c, [['ONE', 'QUESTION'], ['NO', 'PANIC'], ['NO', 'DISCOUNT']][i])), it = [P.qmark(C.green, .22), P.siren(), P.percent(C.orange)], xs = [P.check(C.green, .42), P.cross(C.pink, .42), P.cross(C.pink, .42)]; s.add(...cd, ...it, ...xs); const q = [T(10, 'one'), T(10, 'no'), T(10, 'no', 1)];
  return t => cd.forEach((c, i) => { const X = (i - 1) * 1.8, p = pop(t, q[i], .3), Y = -.25 + Math.sin(t * 2 + i) * .05; put(c, X, Y, 0, .88 + .04 * p); c.userData.lit(out(k(t, q[i], .15))); c.rotation.y = (1 - out(k(t, q[i], .3))) * .35; put(it[i], X, Y + 1.0 - (i === 1 ? .25 : 0), .7, [.44, .44, .46][i] * p); it[i].rotation.y = Math.sin(t * 2 + i) * .3; put(xs[i], X, Y - .22, .9, .32 * pop(t, q[i] + .22, .25)); if (i === 1) it[1].userData.blink(t); }); }, { sign: () => [[['JUST ASK', C.green, 230]], T(10, 'one')] });
add(S0(11), C.blue, 'iceberg', s => { const g = P.iceberg(), w = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ color: '#1558ff', transparent: true, opacity: .3, depthWrite: false })), ln = new THREE.Mesh(new THREE.BoxGeometry(14, .035, .05), P.glow(C.cyan)), top = P.bubble('TOO EXPENSIVE', { w: 2.9, h: .85, edge: C.orange }), bot = P.bubble('REAL PROBLEM', { color: '#0b1c5a', ink: '#8ff7ff', w: 3.3, h: 1.1, edge: C.cyan }); s.add(g, w, ln, top, bot); const a = S0(11), d = S0(12), q = T(12, 'real');
  return t => { const y = mix(-1.1, 1.05, io(k(t, d - .25, 1.0))); put(g, 0, y, 0, .92); g.rotation.y = t * .22; w.position.set(0, y - 7, 2.4); ln.position.set(0, y + Math.sin(t * 3) * .02, 2.45); put(top, .75, y + 2.0, 1.6, (1 - k(t, d - .25, .25)) * pop(t, a + .15)); top.rotation.z = .04; put(bot, 0, y - 2.35, 2.8, pop(t, q)); bot.rotation.z = shake(t, q, .05); }; }, { sign: t => t < T(12, "don't") - .06 ? [[['ASK FIRST', C.cyan, 230]], S0(11) + .25] : [[['LOOK DEEPER', C.blue, 230]], T(12, "don't")], noFloor: true });
add(S0(13), C.violet, 'not-sure', s => { const b = P.bubble('TOO\nEXPENSIVE', { w: 4.3, h: 2.5, edge: C.orange, back: { text: "I'M NOT\nSURE", color: '#2a1458', ink: '#f0dcff', edge: C.violet } }), g = P.ghost(); s.add(g, b); const a = S0(13), q = T(13, "i'm");
  return t => { put(b, 0, -.1 + Math.sin(t * 2) * .06, .6, 1.08 * pop(t, a)); b.rotation.set(0, io(k(t, q - .2, .45)) * Math.PI, 0); put(g, 1.72, -2.35 + .75 * out(k(t, q + .15, .3)), 1.9, .72 * pop(t, q + .12)); g.rotation.z = Math.sin(t * 5) * .08; }; }, { sign: () => [[['TRANSLATION', C.violet, 230]], T(13, 'too')] });
add(S0(14), C.pink, 'cut-the-price', s => { const g = P.tagCut('$100'), c = P.scissors(); s.add(g, c); const a = S0(14), q = T(14, 'cut');
  return t => { put(g, -.6, -.15, 0, 1.12); g.userData.fall(Math.max(0, t - q - .05) * 1.05); const i = out(k(t, a, q - a - .02)); put(c, mix(5.2, 1.15, i) + .9 * k(t, q + .3, .5), mix(-1.4, -.5, i), .5, .86); c.rotation.z = .42; c.userData.open(t < q ? .55 + .45 * Math.cos((t - a) * 18) : 1 - out(k(t, q, .07)) + .8 * out(k(t, q + .3, .3))); }; }, { sign: () => [[['SO EASY', C.pink, 230]], T(14, 'so')] });
add(S0(15), C.yellow, 'closed-the-deal', s => { const g = P.trophy(), c = P.confetti(), b = P.burst('DEAL', C.pink); s.add(g, c, b); const a = S0(15), q = T(15, 'closed');
  return t => { put(g, 0, -.2, 0, 1.3 * pop(t, a)); g.rotation.y = Math.sin(t * 1.5) * .35; put(c, 0, .6, 1.8); c.userData.run((t - q) * .9); put(b, 1.55, .75, 1.6, t < q ? 0 : .62 * slam(t, q)); b.rotation.z = .2; }; }, { sign: () => [[['DEAL CLOSED?', C.yellow, 230]], T(15, 'closed')] });
add(S0(16), C.violet, 'what-scared-them', s => { const g = P.ghost(), m = P.magnifier(), l = new THREE.PointLight('#fff', 0, 12); s.add(g, m, l); const a = S0(16), q = T(16, 'scared');
  return t => { const f = out(k(t, q - .12, .3)); put(g, mix(.4, 0, f), -.95 + Math.sin(t * 2.4) * .1, 0, 1.25); g.rotation.set(0, Math.sin(t * 1.4) * .25, shake(t, q, .1)); g.children[0].material.emissiveIntensity = mix(.02, .06, f); g.children[0].material.color.set('#f3ecff').multiplyScalar(mix(.16, 1, f)); const x = mix(-1.9, .15, io(k(t, a, q - a))); put(m, x, mix(1.0, -.35, io(k(t, a, q - a))), 2.6, 1.0); l.position.set(x, .2, 4); l.intensity = 14; }; }, { sign: () => [[['WHAT SCARED', C.violet, 185], ['THEM?', C.violet, 185]], T(16, 'find')] });
add(S0(17), C.red, 'two-flags', s => { const r = P.flag(C.red), g = P.flag('#00D977'); s.add(r, g); const a = S0(17), q = T(17, 'red'), w = T(17, 'green');
  return (t, clean) => { const A = out(k(t, q, .2)) * (1 - .75 * out(k(t, w, .25))), B = out(k(t, w, .2)); if (clean) { put(r, -2.72, -.45 + .18 * A, .5 * A, (.94 + .12 * A) * pop(t, a)); put(g, .18, -.45 + .18 * B, .5 * B, (.94 + .12 * B) * pop(t, a + .1)); } else { put(r, -2.95, .55, -.4, (.62 + .1 * A) * pop(t, a)); put(g, 1.5, .55, -.4, (.62 + .1 * B) * pop(t, a + .1)); } r.userData.wave(t); g.userData.wave(t + .6); r.userData.lit(.12 + A); g.userData.lit(.12 + B); }; }, { sign: t => t < T(17, 'green') - .06 ? [[['RED FLAG', C.pink, 230]], T(17, 'red')] : [[['GREEN FLAG', C.green, 230]], T(17, 'green')], over: (x, t) => man(x, 0, 0, 1 + .012 * (t - S0(17) - .4) + .025 * punch(t)) });
add(S0(18), C.blue, 'which-one', s => { const cd = [P.card(2.66, 4.9, C.green, ['GREEN FLAG']), P.card(2.66, 4.9, C.red, ['RED FLAG'])], sh = [0, 1].map(() => new THREE.Mesh(new THREE.ShapeGeometry(P.rr(2.8, 5.0, .25), 12), new THREE.MeshBasicMaterial({ color: '#05060f', transparent: true, opacity: 0, depthWrite: false }))), gA = P.ghost(), gB = P.ghost(), tA = P.tag('$100', false), tB = P.tagCut('$100'), ok = P.check(C.green, .5), no = P.cross(C.pink, .45), sc = P.scissors(C.green), sd = P.scissors(C.pink); tB.children[0].children[1].visible = false; s.add(...cd, ...sh, gA, gB, tA, tB, ok, no, sc, sd); const a = S0(18), q = T(18, 'cutting'), kp = T(18, 'keep'), b = S0(19), q2 = T(19, 'cutting'), kd = T(19, 'keeping');
  return t => { const X = 1.42; cd.forEach((c, i) => { const p = pop(t, a + i * .08), dim = i ? t < b : t >= b; const X0 = (i ? 1 : -1) * X; put(c, X0, -.4, 0, p * (1 + .03 * (dim ? 0 : 1))); c.userData.lit(dim ? .3 : 1); put(sh[i], X0 * .87, -.41, 2.6, p * .885); sh[i].material.opacity = .62 * (i ? 1 - out(k(t, b, .2)) : out(k(t, b, .2))); sh[i].renderOrder = 9; });
    const f = out(k(t, q + .1, .5)); put(gA, -X, 1.1, .7, mix(.62, .22, f) * pop(t, a + .05)); gA.rotation.z = Math.sin(t * 9) * .1 * f; put(sc, mix(-.1, -.55, out(k(t, a, .3))), 1.12, 1.3, .42 * (1 - k(t, q + .7, .2)) * pop(t, a)); sc.userData.open(.5 + .5 * Math.cos((t - q) * 14)); put(tA, -X, -.85, .7, .56 * (1 + .2 * (t > kp ? Math.exp(-(t - kp) * 7) : 0)) * pop(t, a + .1)); put(ok, -.62, -1.12, 1.4, .5 * pop(t, kp));
    const h = Math.max(0, t - q2 - .12); put(tB, X, 1.1, .7, .56 * pop(t, a + .15)); tB.userData.fall(Math.min(h * .9, 1.15)); tB.children[1].visible = h < 1.1; put(sd, mix(3.6, 2.35, out(k(t, b, .25))), .95, 1.3, t < b ? 0 : .42 * (1 - k(t, q2 + .7, .2))); sd.userData.open(t < q2 ? .5 + .5 * Math.cos((t - b) * 16) : 1 - out(k(t, q2, .1))); put(gB, X, -.85, .8, mix(.4, .62, out(k(t, kd, .4))) * pop(t, a + .2)); gB.rotation.z = Math.sin(t * 4) * .08; put(no, 2.12, -1.12, 1.7, .45 * pop(t, kd + .2)); }; }, { sign: t => t < S0(19) ? [[['CUT DOUBT', C.green, 230]], T(18, 'cutting')] : [[['OR CUT PRICE?', C.pink, 230]], T(19, 'cutting')] });

// ---------- frame
const [bl, bx] = cv(270, 480), [cA, xA] = cv(), [cB, xB] = cv(), [out2, X] = cv(); document.body.append(out2);
const punch = t => { let v = 0; for (const l of lines.lines) if (t >= l.slot[0]) v = Math.exp(-(t - l.slot[0]) * 6); return v; };
function dust(x, col, t) { x.save(); for (let i = 0; i < 34; i++) { const h = n => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); }, z = .3 + .7 * h(1), X = (h(2) * 1300 + t * 26 * z * (h(3) > .5 ? 1 : -1) + 2600) % 1300 - 110, Y = (h(4) * 2100 - t * 48 * z + 21000) % 2100 - 90; x.globalAlpha = (.25 + .4 * h(5)) * z * (.6 + .4 * Math.sin(t * 3 + i)); x.fillStyle = i % 3 ? col : '#fff'; x.shadowColor = col; x.shadowBlur = 16; x.beginPath(); x.arc(X, Y, 2 + 4.5 * z, 0, 7); x.fill(); } x.restore(); }
function brackets(x, col, top, a) { if (a <= 0) return; const L = 40, Rr = W - 40, B = 1560, n = 92; x.save(); x.globalAlpha = a; x.lineCap = x.lineJoin = 'round'; for (const [bl, lw, c] of [[30, 13, col], [10, 11, col], [0, 4, '#ffffffe0']]) { x.shadowColor = col; x.shadowBlur = bl; x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); for (const [X, Y, dx, dy] of [[L, top, 1, 1], [Rr, top, -1, 1], [L, B, 1, -1], [Rr, B, -1, -1]]) { x.moveTo(X + dx * n, Y); x.lineTo(X, Y); x.lineTo(X, Y + dy * n); } x.stroke(); } x.restore(); }
const PLACE = { 'hook': 'street', 'too-high': 'shop', 'discount': 'tunnel', 'never-real': 'theatre', 'discount-chat': 'office', 'hands-off': 'vault', 'compared-to-what': 'hall', 'calm-question': 'lake', 'three-rules': 'arena', 'iceberg': 'polar', 'not-sure': 'corridor', 'cut-the-price': 'day', 'closed-the-deal': 'podium', 'what-scared-them': 'forest', 'two-flags': 'dusk', 'which-one': 'doors' };
// one scene as separate layers: bg = the place, fg = the subject cut out, full = both, shadow = what the subject throws behind it
const mkL = () => { const L = {}; [L.bg, L.xb] = cv(); [L.fg, L.xf] = cv(); [L.full, L.xu] = cv(); [L.shadow, L.xs] = cv(270, 480); return L; };
const LA = mkL(), LB = mkL();
function layers(L, i, t, o = {}) {
  const s = SC[i]; if (!s.stage) { s.stage = stage(); s.up = s.build(s.stage); s.stage.traverse(o => { if (o.isMesh && [].concat(o.material)[0].isMeshStandardMaterial) o.castShadow = o.receiveShadow = true; }); } s.up(t, o.clean);
  for (const x of [L.xb, L.xf, L.xu, L.xs]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  L.xf.clearRect(0, 0, W, H); place(L.xb, PLACE[s.name], t - s.t0); dust(L.xb, s.col, t);
  const pk = punch(t); cam.position.set(Math.sin(t * .8) * .55, .16 * Math.sin(t * .9), 20 - .25 * cl(t - s.t0, 0, 4) - .85 * pk); cam.lookAt(0, 0, 0); R.render(s.stage, cam);
  bx.clearRect(0, 0, 270, 480); bx.filter = 'blur(7px)'; bx.drawImage(R.domElement, 0, 0, 270, 480); bx.filter = 'none'; const x = L.xf; x.globalAlpha = .4; x.drawImage(bl, 0, 0, W, H); x.globalAlpha = 1; x.drawImage(R.domElement, 0, 0); if (s.over && !o.clean) s.over(x, t);
  const q = L.xs; q.clearRect(0, 0, 270, 480); q.filter = 'blur(9px)'; q.drawImage(L.fg, 0, 0, 270, 480); q.filter = 'none'; q.globalCompositeOperation = 'source-in'; q.fillStyle = '#000'; q.fillRect(0, 0, 270, 480); q.globalCompositeOperation = 'source-over';
  L.solo = y => { if (s.over) s.over(y, t); }; if (o.full) { L.xu.drawImage(L.bg, 0, 0); subject(L.xu, L); } return L;
}
// sign and corner brackets, always on top of the pictures
function neon(x, i, t, a = 1) { const s = SC[i]; if (!s.sign || a <= 0) return; const [rows, at] = s.sign(t), one = rows.length === 1, sa = flicker(t, at - .05); x.save(); x.globalAlpha = a; if (!s.over) brackets(x, rows[0][1], one ? 500 : 628, .85 * a * k(t, s.t0, .25)); if (sa > 0) { const z = 1 + .07 * Math.exp(-Math.max(0, t - at) * 14); x.globalAlpha = sa * a; x.translate(W / 2, 330); x.scale(z, z); x.translate(-W / 2, -330); x.drawImage(sign(rows, one ? 215 : 160), 0, 0); } x.restore(); }
const white = (x, i, t) => { const s = SC[i]; if (s.flash) { const d = t - s.flash(); if (d >= 0 && d < .18) { x.fillStyle = `rgba(255,255,255,${.6 * (1 - d / .18)})`; x.fillRect(0, 0, W, H); } } };
const idx = t => { let i = 0; SC.forEach((s, j) => { if (t >= s.t0) i = j; }); return i; };
// a still of any scene at its fullest, for the quick flashes
const snap = i => once('snap' + i, () => { const L = layers(mkL(), i, SC[i].t0 + .72 * ((SC[i + 1]?.t0 ?? END) - SC[i].t0), { full: true }); return L.full; }), named = (...n) => n.map(q => snap(SC.findIndex(s => s.name === q)));
const FLASH_IN = { 'slice': ['which-one', 'calm-question', 'closed-the-deal'], 'expand': ['compared-to-what', 'closed-the-deal', 'hands-off', 'three-rules'], 'pip': ['calm-question', 'iceberg'] }, used = {};
// a cut runs while the old line finishes: the old subject stays in front, so nothing being said is covered
SC.forEach((s, i) => { if (!i) return; const kd = TR.into[s.name]; s.D = used[kd] ? TR.repeat_seconds : TR.seconds; s.cut = s.t0 - TR.lead * (s.D / TR.seconds); used[kd] = 1; });
const hook = (x, t, L) => reveal(x, t - FLASH, layers(L, 0, t), t > FLASH + .4 && t < FLASH + .72 ? named('hands-off', 'closed-the-deal', 'which-one') : []);
window.frame = (n, q = .93) => {
  const t = n / FPS, j = SC.findIndex((s, i) => i && t >= s.cut && t < s.cut + s.D), LD = .5, lp = (t - (END - LD)) / LD;
  if (j > 0) { const s = SC[j], p = (t - s.cut) / s.D, kind = TR.into[s.name], flash = FLASH_IN[kind] ? named(...FLASH_IN[kind].filter(n => n !== s.name && n !== SC[j - 1].name)) : []; layers(LA, j - 1, t); layers(LB, j, Math.max(t, s.t0 + .42), { full: true });
    play(kind, X, LA, LB, p, TR, { flash, man: !!SC[j - 1].over, keep: ['never-real', 'iceberg', 'cut-the-price'].includes(SC[j - 1].name), side: j % 2 ? 1 : -1, rise: ['blinds', 'diamonds', 'lattice', 'slices'].includes(kind) }); const c = TR.swap; neon(X, j - 1, t, 1 - k(p, .06, .1)); if (p > c) neon(X, j, t); white(X, j, t); }
  else if (idx(t) === 0) { hook(X, t, LA); if (t >= FLASH) neon(X, 0, t); }
  else { const i = idx(t), L = layers(LA, i, lp >= 0 ? t : Math.max(t, SC[i].t0 + .42)); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; if (lp < 0) { X.drawImage(L.bg, 0, 0); subject(X, L); neon(X, i, t); white(X, i, t); }
    else { const p = cl(lp + 1 / FPS / LD), B = layers(LB, 0, 0); B.xb.fillStyle = '#000'; B.xb.fillRect(0, 0, W, H); B.xf.clearRect(0, 0, W, H); B.solo(B.xf); play(TR.ending, X, L, B, p, TR, {}); neon(X, i, t, 1 - k(p, .1, .25)); if (p >= 1) { X.fillStyle = '#000'; X.fillRect(0, 0, W, H); B.solo(X); } } } // whips back into the first frame, so it loops
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; if (lp < 0) captions(X, t);
  return out2.toDataURL('image/jpeg', q);
};
window.clean = (name, dt) => { const i = SC.findIndex(s => s.name === name), s = SC[i]; const L = layers(LA, i, s.t0 + dt, { clean: true }); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.drawImage(L.bg, 0, 0); subject(X, L); white(X, i, s.t0 + dt); return out2.toDataURL('image/jpeg', .93); };
window.info = () => ({ frames: Math.round(END * FPS), scenes: SC.map((s, i) => ({ name: s.name, t0: s.t0, t1: SC[i + 1]?.t0 ?? END, cut: s.cut, kind: i ? TR.into[s.name] : TR.opening })), signs: [] });
window.K = { P, C, THREE, R, cam, stage, cv, sign, backdrop, lit, W, H };
window.ready = true;
