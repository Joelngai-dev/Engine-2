// three.js props. Each builder returns a Group about 3-4 units tall; animate with the functions in userData.
import * as THREE from 'three';
export const C = { pink:'#FF2D95', cyan:'#00E5FF', yellow:'#FFDD00', green:'#14FF96', orange:'#FF7032', blue:'#4682FF', violet:'#B45AFF', red:'#FF2338', ink:'#090B13', panel:'#141A33' };
const V = (x, y) => new THREE.Vector2(x, y);
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .38, metalness: .05, ...o });
export const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#fff'), .35 * k) });
const neon = c => std(new THREE.Color(c).lerp(new THREE.Color('#fff'), .25), { emissive: c, emissiveIntensity: .45, roughness: .3 });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const group = (...a) => { const g = new THREE.Group(); a.forEach(o => g.add(o)); return g; };

export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.redraw = (...a) => { x.clearRect(0, 0, w, h); draw(x, w, h, ...a); t.needsUpdate = true; };
  t.redraw(); return t;
}
export function fitText(x, s, font, size, maxW) { do { x.font = font.replace('$', size); size -= 2; } while (x.measureText(s).width > maxW && size > 8); return size + 2; }
export function rr(w, h, r) {
  const s = new THREE.Shape(), a = -w / 2, b = -h / 2;
  s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.absarc(a + w - r, b + r, r, -Math.PI / 2, 0); s.lineTo(a + w, b + h - r); s.absarc(a + w - r, b + h - r, r, 0, Math.PI / 2);
  s.lineTo(a + r, b + h); s.absarc(a + r, b + h - r, r, Math.PI / 2, Math.PI); s.lineTo(a, b + r); s.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5); return s;
}
// extruded shape whose front carries a w x h picture
export function slab(shape, depth, map, w, h, side, bevel = .05, o = {}) {
  map.repeat.set(1 / w, 1 / h); map.offset.set(.5, .5); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, [std('#fff', { map, roughness: .45, emissive: '#fff', emissiveMap: map, emissiveIntensity: .3, ...o }), std(side)]);
}
const neonEdge = (shape, color, z, r = .035) => {
  const p = shape.getSpacedPoints(120).map(v => new THREE.Vector3(v.x, v.y, z));
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 200, r, 8, true), glow(color));
};

// ---- price tag
const TAG = [[-1.3, -1.7], [1.3, -1.7], [1.3, .85], [.6, 1.7], [-.6, 1.7], [-1.3, .85]];
const poly = (pts, hole) => { const s = new THREE.Shape(pts.map(p => V(...p))); if (hole) { const h = new THREE.Path(); h.absarc(0, 1.2, .2, 0, Math.PI * 2, true); s.holes.push(h); } return s; };
const tagFace = price => tex(520, 680, (x, w, h, p = price, col = '#FFD21E') => {
  x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff30'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * .55, 0); x.lineTo(w * .1, h); x.lineTo(0, h); x.fill();
  x.strokeStyle = '#3a2200'; x.lineWidth = 9; x.setLineDash([22, 14]); x.strokeRect(36, 236, w - 72, h - 276); x.setLineDash([]);
  x.fillStyle = '#2a1700'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 50px Poppins'; x.fillText('PRICE', w / 2, 300);
  fitText(x, p, '$px Anton', 210, w - 120); x.fillText(p, w / 2, 465);
});
function string() { const c = new THREE.CatmullRomCurve3([[0, 1.2, .1], [.25, 1.75, .12], [.1, 2.15, 0], [0, 2.6, 0]].map(p => new THREE.Vector3(...p))); return mesh(new THREE.TubeGeometry(c, 40, .035, 8), std('#ffffff')); }
export function tag(price = '$100', withString = true) {
  const map = tagFace(price), g = group(slab(poly(TAG, 1), .2, map, 2.6, 3.4, '#C98A00'));
  const ring = mesh(new THREE.TorusGeometry(.24, .06, 12, 32), std('#fff', { metalness: .6, roughness: .25 }), 0, 1.2, .16); g.add(ring);
  if (withString) g.add(string());
  let cur = price; g.userData.price = (p, col) => { if (p + col !== cur) { map.redraw(p, col); cur = p + col; } }; return g;
}
export function tagCut(price = '$100') { // two halves
  const map = tagFace(price), up = [[1.3, .1], [1.3, .85], [.6, 1.7], [-.6, 1.7], [-1.3, .85], [-1.3, -.9]], lo = [[-1.3, -1.7], [1.3, -1.7], [1.3, .1], [-1.3, -.9]];
  const a = slab(poly(up, 1), .2, map, 2.6, 3.4, '#C98A00', .02), b = slab(poly(lo), .2, map, 2.6, 3.4, '#C98A00', .02), g = group(group(a, string()), b);
  g.userData.fall = k => { b.position.set(-.25 * k, -2.6 * k * k - .1 * Math.min(1, k * 8), .3 * k); b.rotation.set(.5 * k, 0, .9 * k); }; return g;
}
export function tagShatter(price = '$100') {
  const map = tagFace(price), g = new THREE.Group(), nx = 5, ny = 7, P = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j <= ny; j++) { P[j] = []; for (let i = 0; i <= nx; i++) { const e = i % nx && j % ny; P[j][i] = [-1.3 + 2.6 * i / nx + (e ? (r() - .5) * .4 : 0), -1.7 + 3.4 * j / ny + (e ? (r() - .5) * .35 : 0)]; } }
  const inside = p => Math.abs(p[0]) < 1.3 - Math.max(0, p[1] - .85) * .82;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const t of [[P[j][i], P[j][i + 1], P[j + 1][i + 1]], [P[j][i], P[j + 1][i + 1], P[j + 1][i]]]) {
    const c = [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]; if (!inside(c)) continue;
    const m = slab(poly(t), .18, map, 2.6, 3.4, '#C98A00', 0); m.geometry.translate(-c[0], -c[1], 0); m.material[0].map = map;
    const uv = m.geometry.attributes.uv, pos = m.geometry.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) + c[0], pos.getY(k) + c[1]);
    m.userData = { c, v: [c[0] * (1.6 + r()) + (r() - .5) * 2, c[1] * .9 + 2.2 + r() * 2.4, 1 + r() * 4], w: [(r() - .5) * 9, (r() - .5) * 9, (r() - .5) * 9] }; g.add(m);
  }
  g.userData.burst = t => g.children.forEach(m => { const { c, v, w } = m.userData; m.position.set(c[0] + v[0] * t, c[1] + v[1] * t - 5.2 * t * t, v[2] * t); m.rotation.set(w[0] * t, w[1] * t, w[2] * t); }); g.userData.burst(0); return g;
}
// ---- speech bubble, optional second side
export function bubble(text, { color = '#ffffff', ink = '#0c1024', w = 3.6, h = 1.7, edge = C.cyan, back, tail = -1 } = {}) {
  const mk = (t, flip) => tex(900, Math.round(900 * h / w), (x, W, H) => {
    x.fillStyle = flip ? back.color : color; x.fillRect(0, 0, W, H); x.fillStyle = flip ? back.ink : ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    const L = t.split('\n'); let sz = 400; L.forEach(l => sz = Math.min(sz, fitText(x, l, '$px Anton', Math.min(sz, H * .82 / L.length), W * .84))); x.font = sz + 'px Anton'; L.forEach((l, i) => x.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * sz * 1.18 + sz * .04));
  });
  const s = rr(w, h, .38), g = group(slab(s, .22, mk(text), w, h, edge), neonEdge(rr(w + .1, h + .1, .42), edge, .12));
  const tl = new THREE.Shape([V(-.32, 0), V(.32, 0), V(-.28 * -tail, -.62)]); const tm = mesh(new THREE.ExtrudeGeometry(tl, { depth: .2, bevelEnabled: false }), std(color, { emissive: color, emissiveIntensity: .22 }), tail * w * .26, -h / 2 + .02, -.1); g.add(tm);
  if (back) { const b = slab(s, .02, mk(back.text, 1), w, h, edge); b.rotation.y = Math.PI; b.position.z = -.19; g.add(b, neonEdge(rr(w + .1, h + .1, .42), back.edge, -.2)); }
  return g;
}
// ---- flag
export function flag(color) {
  const geo = new THREE.PlaneGeometry(2.3, 1.5, 28, 10); geo.translate(1.15, 0, 0); const base = geo.attributes.position.array.slice();
  const m = std(color, { side: THREE.DoubleSide, emissive: color, emissiveIntensity: .35, roughness: .6 }), cloth = mesh(geo, m, .06, 1.15, 0);
  const g = group(mesh(new THREE.CylinderGeometry(.07, .07, 4.2, 16), std('#eef2ff', { metalness: .5, roughness: .25 }), 0, -.1), mesh(new THREE.SphereGeometry(.15, 20, 16), std('#FFD21E', { metalness: .6 }), 0, 2.05), cloth);
  g.userData.wave = t => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], k = x / 2.3; p.setZ(i, Math.sin(x * 2.6 - t * 6) * .26 * k); p.setY(i, base[i * 3 + 1] + Math.sin(x * 1.9 - t * 5) * .1 * k); } p.needsUpdate = true; geo.computeVertexNormals(); };
  g.userData.lit = k => { m.emissiveIntensity = .08 + .6 * k; m.color.set(color).multiplyScalar(.35 + .65 * k); }; g.userData.wave(0); return g;
}
// ---- scissors, tip pointing left; open(angle)
export function scissors(color = C.pink) {
  const half = sg => {
    const bl = new THREE.Shape([V(.25, -.17), V(.25, .17), V(-1.2, .17), V(-2.45, .02), V(-2.45, -.03), V(-1.2, -.1)]); const g = new THREE.Group();
    const b = mesh(new THREE.ExtrudeGeometry(bl, { depth: .08, bevelEnabled: true, bevelSize: .03, bevelThickness: .02, bevelSegments: 2 }), std('#dfe7ff', { metalness: .85, roughness: .22 }), 0, 0, sg * .06 - .04); b.scale.y = sg;
    const arm = mesh(new THREE.CylinderGeometry(.11, .13, 1.1, 14), std(color), .65, -sg * .2, sg * .06); arm.rotation.z = Math.PI / 2 - sg * .36;
    const ring = mesh(new THREE.TorusGeometry(.46, .14, 16, 40), std(color, { emissive: color, emissiveIntensity: .25 }), 1.52, -sg * .55, sg * .06); g.add(b, arm, ring); return g;
  };
  const a = half(1), b = half(-1), g = group(a, b, mesh(new THREE.CylinderGeometry(.14, .14, .34, 20).rotateX(Math.PI / 2), std('#FFD21E', { metalness: .6 })));
  g.userData.open = k => { a.rotation.z = -k * .42; b.rotation.z = k * .42; }; g.userData.open(1); return g;
}
export function padlock(color = C.cyan) {
  const body = mesh(new THREE.ExtrudeGeometry(rr(2.3, 1.9, .35), { depth: .7, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 4 }).translate(0, 0, -.35), std('#FFC21A', { metalness: .15, roughness: .35, emissive: '#a86a00', emissiveIntensity: .3 }), 0, -.7);
  const steel = std('#e6ecff', { metalness: .85, roughness: .2 }), sh = group(mesh(new THREE.TorusGeometry(.72, .17, 18, 40, Math.PI), steel, 0, .55), mesh(new THREE.CylinderGeometry(.17, .17, .75, 18), steel, -.72, .2), mesh(new THREE.CylinderGeometry(.17, .17, .75, 18), steel, .72, .2));
  const g = group(body, sh, mesh(new THREE.CylinderGeometry(.22, .22, .1, 24).rotateX(Math.PI / 2), std('#2a1700'), 0, -.55, .44), mesh(new THREE.BoxGeometry(.17, .5, .1), std('#2a1700'), 0, -.85, .44), Object.assign(neonEdge(rr(2.5, 2.1, .42), color, .1), {}));
  g.children[4].position.y = -.7; g.userData.close = k => { sh.position.y = .55 * (1 - k); sh.rotation.y = (1 - k) * .0; }; return g;
}
export function qmark(color = C.cyan, r = .24) {
  const P = [[-.8, .75], [-.72, 1.25], [-.3, 1.62], [.25, 1.62], [.72, 1.28], [.78, .75], [.5, .3], [.08, 0], [0, -.35], [0, -.6]].map(p => new THREE.Vector3(...p, 0)), m = neon(color);
  const g = group(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 90, r, 18), m), mesh(new THREE.SphereGeometry(r * 1.25, 24, 18), m, 0, -1.3)); for (const p of [P[0], P[P.length - 1]]) g.add(mesh(new THREE.SphereGeometry(r, 18, 14), m, p.x, p.y)); return g;
}
export function percent(color = C.orange) {
  const m = neon(color), b = mesh(new THREE.CapsuleGeometry(.16, 2.2, 8, 18), m); b.rotation.z = -.6;
  return group(b, mesh(new THREE.TorusGeometry(.38, .15, 16, 36), m, -.72, .72), mesh(new THREE.TorusGeometry(.38, .15, 16, 36), m, .72, -.72));
}
export function siren() {
  const dome = mesh(new THREE.SphereGeometry(.85, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2), std(C.red, { emissive: C.red, emissiveIntensity: .6, roughness: .2 })); dome.scale.y = 1.25;
  const beam = mesh(new THREE.BoxGeometry(.25, .7, .9), glow('#ffb0b0'), 0, .4), g = group(dome, beam, mesh(new THREE.CylinderGeometry(1.05, 1.15, .42, 36), std('#2b3357'), 0, -.2), mesh(new THREE.CylinderGeometry(1.2, 1.25, .16, 36), std('#e6ecff', { metalness: .6 }), 0, -.48));
  for (const s of [-1, 0, 1]) { const l = mesh(new THREE.CapsuleGeometry(.07, .42, 6, 10), glow(C.red), s * 1.25, 1.5 - Math.abs(s) * .35); l.rotation.z = -s * .8; g.add(l); }
  g.userData.blink = t => { dome.material.emissiveIntensity = .35 + .75 * (Math.sin(t * 16) > 0); }; return g;
}
export function cross(color = C.pink, s = 1) { const m = neon(color), g = new THREE.Group(); for (const a of [1, -1]) { const b = mesh(new THREE.CapsuleGeometry(.17, 2.4, 8, 16), m); b.rotation.z = a * Math.PI / 4; g.add(b); } g.scale.setScalar(s); return g; }
export function check(color = C.green, s = 1) { const c = new THREE.CurvePath(), a = new THREE.Vector3(-.9, 0, 0), b = new THREE.Vector3(-.25, -.7, 0), d = new THREE.Vector3(1.1, .9, 0), m = neon(color), g = new THREE.Group(); for (const [p, q] of [[a, b], [b, d]]) { const o = mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 2, .19, 16), m); g.add(o); } for (const p of [a, b, d]) g.add(mesh(new THREE.SphereGeometry(.19, 16, 12), m, p.x, p.y)); g.scale.setScalar(s); return g; }
export function ghost(color = C.violet) {
  const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pts.push(V(Math.sin(a) * 1.05, .55 + Math.cos(a) * 1.05)); } pts.push(V(1.08, 0), V(1.12, -.6), V(1.18, -1.25));
  const geo = new THREE.LatheGeometry(pts, 56), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < .1) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, y + Math.sin(a * 7) * .17 * (.1 - y)); } } geo.computeVertexNormals();
  const dark = std('#170b2e', { roughness: .15 }), g = group(mesh(geo, std('#f3ecff', { emissive: color, emissiveIntensity: .2, side: THREE.DoubleSide, roughness: .5 })));
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.17, 20, 16), dark, s * .38, .62, .93); e.scale.y = 1.4; g.add(e, mesh(new THREE.SphereGeometry(.055, 10, 8), glow('#fff'), s * .38 + .05, .72, 1.09)); const c = mesh(new THREE.SphereGeometry(.15, 14, 10), std('#ff9fd0', { emissive: C.pink, emissiveIntensity: .3 }), s * .66, .28, .82); c.scale.set(1, .6, .4); g.add(c); const arm = mesh(new THREE.CapsuleGeometry(.17, .4, 8, 14), g.children[0].material, s * 1.2, .0, .25); arm.rotation.z = s * .9; g.add(arm); }
  const mo = mesh(new THREE.SphereGeometry(.13, 16, 12), dark, 0, .25, 1.0); mo.scale.y = 1.2; g.add(mo); return g;
}
export function trophy() {
  const gold = std('#FFC21A', { metalness: .45, roughness: .25, emissive: '#b07000', emissiveIntensity: .45 }), prof = [[0, -.4], [.28, -.36], [.62, -.05], [.95, .55], [1.08, 1.3], [1.14, 1.36], [1.08, 1.4], [.98, 1.34], [.84, .6], [0, .1]].map(p => V(...p));
  const g = group(mesh(new THREE.LatheGeometry(prof, 48), gold), mesh(new THREE.CylinderGeometry(.14, .3, .75, 24), gold, 0, -.72), mesh(new THREE.CylinderGeometry(.62, .7, .22, 32), gold, 0, -1.15), mesh(new THREE.CylinderGeometry(.85, .92, .5, 32), std('#2b2150'), 0, -1.5));
  for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.42, .1, 14, 32, Math.PI * 1.25), gold, s * 1.12, .72); h.rotation.z = s > 0 ? -Math.PI * .62 : Math.PI * .37; g.add(h); }
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .16 : .36; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.add(mesh(new THREE.ExtrudeGeometry(st, { depth: .06, bevelEnabled: false }), glow('#fff6c0'), 0, .72, 1.02)); g.userData.gold = gold; return g;
}
export function burst(text, color = C.red, ink = '#fff') {
  const s = new THREE.Shape(), n = 32; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = i % 2 ? 1.28 : 1.55; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const map = tex(620, 620, (x, w, h) => { x.fillStyle = color; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffffcc'; x.lineWidth = 10; x.beginPath(); x.arc(w / 2, h / 2, 225, 0, 7); x.stroke(); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = text.split('\n'); let sz = 300; L.forEach(l => sz = Math.min(sz, fitText(x, l, '$px Anton', 210 / L.length ** .5, 380))); x.font = sz + 'px Anton'; L.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * sz * 1.12 + 6)); });
  return group(slab(s, .16, map, 3.1, 3.1, '#fff', .05));
}
export function coin(text = '$') { const f = tex(400, 400, (x, w) => { x.fillStyle = '#FFCB2E'; x.fillRect(0, 0, w, w); x.strokeStyle = '#a86a00'; x.lineWidth = 12; x.beginPath(); x.arc(200, 200, 160, 0, 7); x.stroke(); x.fillStyle = '#6b3f00'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '230px Anton'; x.fillText(text, 200, 212); }); const c = new THREE.Shape(); c.absarc(0, 0, .95, 0, Math.PI * 2); return group(slab(c, .2, f, 1.9, 1.9, '#E09A00', .05)); }
export function magnifier(color = C.cyan) { const g = group(mesh(new THREE.TorusGeometry(1.05, .15, 18, 56), neon(color)), mesh(new THREE.CircleGeometry(1.0, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .16, depthWrite: false })), mesh(new THREE.CapsuleGeometry(.19, 1.35, 8, 18), std('#2b3a7a'), 1.42, -1.42)); g.children[2].rotation.z = Math.PI / 4; return g; }
export function scale(color = '#FFC21A') {
  const m = std(color, { metalness: .7, roughness: .25 }), beam = group(mesh(new THREE.CapsuleGeometry(.09, 3.7, 8, 16).rotateZ(Math.PI / 2), m)), pans = [], g = group(mesh(new THREE.CylinderGeometry(.09, .13, 3.6, 18), m, 0, -.3), mesh(new THREE.CylinderGeometry(.85, 1.0, .25, 36), m, 0, -2.1), mesh(new THREE.SphereGeometry(.24, 24, 18), m, 0, 1.6), beam); beam.position.y = 1.45;
  for (const s of [-1, 1]) { const p = group(mesh(new THREE.CylinderGeometry(.85, .6, .16, 36), m, 0, -1.75)); for (const a of [0, 2.1, 4.2]) { const l = new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(Math.cos(a) * .75, -1.7, Math.sin(a) * .75)); p.add(mesh(new THREE.TubeGeometry(l, 2, .022, 6), std('#fff'))); } g.add(p); pans.push([s, p]); }
  g.userData.pans = pans.map(p => p[1]); g.userData.tilt = a => { beam.rotation.z = a; pans.forEach(([s, p]) => p.position.set(s * 1.85 * Math.cos(a), 1.45 + s * 1.85 * Math.sin(a), 0)); }; g.userData.tilt(0); return g;
}
export function iceberg() { // waterline at y = 0
  const mk = (r, sx, sy, sz, y, c, e, seed) => { const geo = new THREE.IcosahedronGeometry(r, 2), p = geo.attributes.position, h = (x, y, z) => { const s = Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + seed) * 43758.5; return s - Math.floor(s); }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i), z = p.getZ(i), k = .84 + .3 * h(+x.toFixed(2), +yy.toFixed(2), +z.toFixed(2)); p.setXYZ(i, x * k * sx, yy * k * sy, z * k * sz); } geo.computeVertexNormals(); return mesh(geo, std(c, { flatShading: true, emissive: e, emissiveIntensity: .28, roughness: .3 }), 0, y); };
  return group(mk(1, 1.15, 1.35, .9, .35, '#F2FBFF', '#8fdcff', 1), mk(1, 2.35, 2.9, 1.5, -2.35, '#3F8DFF', '#1746ff', 5));
}
export function phone() { // draws a chat; call chat([{t,me}], typing)
  const f = tex(560, 1120, (x, w, h, msgs = [], typing = 0) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a2352'); g.addColorStop(1, '#0c1130'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff14'; x.fillRect(0, 0, w, 150); x.fillStyle = '#05070f'; x.beginPath(); x.roundRect(w / 2 - 80, 22, 160, 36, 18); x.fill();
    x.fillStyle = '#8fa0e8'; x.beginPath(); x.arc(70, 105, 28, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '700 34px Poppins'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Customer', 115, 107);
    let y = 200; for (const m of msgs) { x.save(); const k = m.k ?? 1; x.globalAlpha = Math.min(1, k * 2); x.font = '700 56px Poppins'; const tw = x.measureText(m.t).width + 60, X = m.me ? w - 28 - tw : 28; x.translate(X + (m.me ? tw : 0), y + 60); x.scale(k, k); x.translate(-X - (m.me ? tw : 0), -y - 60); x.fillStyle = m.me ? C.pink : '#fff'; x.beginPath(); x.roundRect(X, y, tw, 124, 44); x.fill(); x.fillStyle = m.me ? '#fff' : '#0c1024'; x.fillText(m.t, X + 30, y + 65); x.restore(); y += 160; }
    if (typing) { x.fillStyle = '#ffffffaa'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(60 + i * 34, y + 40 + Math.sin(typing * 9 - i) * 8, 11, 0, 7); x.fill(); } }
  });
  const g = group(mesh(new THREE.ExtrudeGeometry(rr(2.55, 4.85, .38), { depth: .22, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 4 }).translate(0, 0, -.16), std('#1a1e2e', { metalness: .8, roughness: .25 })), Object.assign(slab(rr(2.4, 4.7, .3), .005, f, 2.4, 4.7, '#000', 0, { emissiveIntensity: .75, roughness: .9 }), {})); g.children[1].position.z = .135; g.add(neonEdge(rr(2.66, 4.96, .42), C.cyan, 0, .03)); g.userData.chat = f.redraw; return g;
}
export function card(w, h, color, label) { // neon framed panel, optional words at the bottom
  const map = tex(500, Math.round(500 * h / w), (x, W, H) => { const g = x.createRadialGradient(W / 2, H * .4, 10, W / 2, H / 2, H * .75); g.addColorStop(0, '#27306a'); g.addColorStop(1, '#0a0d20'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = color + '40'; for (let i = 0; i < 30; i++) for (let j = 0; j < 9; j++) { x.beginPath(); x.arc(i * 18 + 8, j * 18 + 8, 5 * (1 - j / 9), 0, 7); x.fill(); }
    if (label) { let sz = 150; label.forEach(l => sz = Math.min(sz, fitText(x, l, '$px Anton', sz, W * .84))); x.font = sz + 'px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle'; const b = label.length * sz * 1.16 + 40; x.fillStyle = color; x.fillRect(0, H - b, W, b); x.fillStyle = '#0a0d20'; label.forEach((l, i) => x.fillText(l, W / 2, H - b / 2 + (i - (label.length - 1) / 2) * sz * 1.14 + 4)); } });
  const g = group(slab(rr(w, h, .22), .1, map, w, h, '#0a0d20', .02), neonEdge(rr(w + .06, h + .06, .25), color, .07, .045)), base = g.children[1].material.color.clone(), m = g.children[0].material[0];
  g.userData.lit = k => { m.color.setScalar(.3 + .7 * k); m.emissiveIntensity = .3 * k; g.children[1].material.color.copy(base).multiplyScalar(.3 + .7 * k); }; return g;
}
export function rings(color = C.cyan, n = 4) { const g = new THREE.Group(); for (let i = 0; i < n; i++) g.add(mesh(new THREE.TorusGeometry(1, .02, 8, 80).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true }))); g.userData.run = t => g.children.forEach((r, i) => { const k = (t * .35 + i / n) % 1; r.scale.setScalar(.6 + k * 3); r.material.opacity = (1 - k) * .9; }); g.userData.run(0); return g; }
export function confetti(n = 70) { const cs = [C.pink, C.cyan, C.yellow, C.green, C.violet], g = new THREE.Group(); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const m = mesh(new THREE.PlaneGeometry(.17, .1), new THREE.MeshBasicMaterial({ color: cs[i % 5], side: THREE.DoubleSide })); m.userData = { v: [(r() - .5) * 7, 3 + r() * 4, (r() - .3) * 3], w: r() * 14 }; g.add(m); } g.userData.run = t => { g.visible = t > 0; g.children.forEach(m => { const { v, w } = m.userData; m.position.set(v[0] * t * (1 - t * .18), v[1] * t - 3.2 * t * t, v[2] * t); m.rotation.set(w * t, w * t * .7, w); }); }; g.userData.run(0); return g; }
