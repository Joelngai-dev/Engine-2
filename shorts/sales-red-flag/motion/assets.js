// Stand-alone stickers, icons, cards and the cover. Loaded by render.cjs assets.
const { P, C, THREE, R, cam, stage, cv, sign, backdrop, lit } = window.K;
function shot(build, w = 1000, h = 1000, dist = 13) { // transparent render of one object
  const s = stage(); s.position.y = 0; build(s); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0); R.render(s, cam);
  const [c, x] = cv(w, h); x.drawImage(R.domElement, 0, 0); return c;
}
const one = (o, f = () => { }) => s => { f(o); s.add(o); };
const tilt = (y, z = 0, sc = 1, px = 0, py = 0) => o => { o.rotation.y = y; o.rotation.z = z; o.scale.setScalar(sc); o.position.set(px, py, 0); };
const glowed = (src, col, r = 34) => { const [c, x] = cv(src.width, src.height); x.save(); x.shadowColor = col; x.shadowBlur = r; x.drawImage(src, 0, 0); x.drawImage(src, 0, 0); x.restore(); return c; };
function sticker(src, r = 20) { // white die-cut edge
  const [m, q] = cv(src.width, src.height); q.drawImage(src, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, m.width, m.height);
  const [e, z] = cv(src.width, src.height); for (let k = 0; k < 3; k++) for (let i = 0; i < 48; i++) z.drawImage(m, Math.cos(i / 48 * 6.2832) * r * (k + 1) / 3, Math.sin(i / 48 * 6.2832) * r * (k + 1) / 3);
  const [c, x] = cv(src.width, src.height); x.shadowColor = '#0008'; x.shadowBlur = 18; x.shadowOffsetY = 10; x.drawImage(e, 0, 0); x.shadowColor = '#0000'; x.drawImage(src, 0, 0); return c;
}
const png = c => c.toDataURL('image/png');
const lockP = P.padlock(), sc1 = P.scissors(); lockP.userData.close(1); sc1.userData.open(.7);
const chat = P.phone(); chat.userData.chat([{ t: 'Too expensive', me: false }, { t: 'OK, 10% off', me: true }, { t: 'Still expensive', me: false }, { t: 'OK, 20% off', me: true }]);
const calm = () => P.bubble('?', { color: '#0b2c4a', ink: '#8ff7ff', w: 3.2, h: 2.4, edge: C.cyan });
function cutScene(s) { const g = P.tagCut('$100'), c = P.scissors(); g.userData.fall(.42); g.position.set(-.35, .35, 0); g.children[0].children[1].visible = false; c.scale.setScalar(.8); c.position.set(1.15, .0, .6); c.rotation.z = .45; c.userData.open(.55); s.add(g, c); }
const ICON = {
  'price-tag': [P.tag('$100', false), tilt(-.35, .1, 1.35), C.yellow], 'padlock': [lockP, tilt(-.4, 0, 1.45), C.cyan], 'question': [P.qmark(C.cyan), tilt(-.35, 0, 1.5), C.cyan], 'siren': [P.siren(), tilt(0, 0, 1.45, 0, -.8), C.red], 'percent': [P.percent(), tilt(-.35, 0, 1.6), C.orange],
  'scissors': [sc1, tilt(0, .5, 1.05, .3, 0), C.pink], 'ghost-of-doubt': [P.ghost(), tilt(-.3, .05, 1.5), C.violet], 'magnifier': [P.magnifier(), tilt(0, 0, 1.25, -.4, .4), C.cyan], 'trophy': [P.trophy(), tilt(-.3, 0, 1.5, 0, .2), C.yellow], 'coin': [P.coin(), tilt(-.6, 0, 2.3), C.yellow],
  'tick': [P.check(), tilt(-.3, 0, 2), C.green], 'cross': [P.cross(), tilt(-.3, 0, 1.6), C.pink], 'scale': [(() => { const g = P.scale(); g.userData.pans[0].add(Object.assign(P.tag('$100', false), {})); g.userData.pans[1].add(P.qmark()); g.userData.pans.forEach((p, i) => { const o = p.children[p.children.length - 1]; o.scale.setScalar(i ? .5 : .4); o.position.y = -.9; }); g.userData.tilt(-.15); return g; })(), tilt(0, 0, 1.05, 0, .2), C.yellow],
  'red-flag': [P.flag(C.red), tilt(0, -.05, 1.35, -1.4, 0), C.red], 'green-flag': [P.flag('#00D977'), tilt(0, -.05, 1.35, -1.4, 0), C.green], 'iceberg': [P.iceberg(), tilt(.4, 0, .82, 0, 1.55), C.blue], 'phone-chat': [chat, tilt(-.35, .05, 1.15), C.cyan],
};
const STK = {
  'too-expensive': s => s.add(P.bubble('TOO\nEXPENSIVE', { w: 4.3, h: 2.6, edge: C.orange })), 'compared-to-what': s => s.add(P.bubble('COMPARED\nTO WHAT?', { color: '#0b2c4a', ink: '#8ff7ff', w: 4.4, h: 2.6, edge: C.cyan })), 'im-not-sure': s => { const g = P.ghost(); g.scale.setScalar(.8); g.position.set(1.7, -1.55, 1); s.add(P.bubble("I'M NOT\nSURE", { color: '#2a1458', ink: '#f0dcff', w: 4.2, h: 2.5, edge: C.violet }), g); },
  'calm-question': s => { const b = calm(); b.scale.setScalar(1.35); s.add(b); }, 'minus-10': s => s.add(tl(P.burst('-10%', C.red))), 'minus-20': s => s.add(tl(P.burst('-20%', C.red))), 'discount': s => s.add(tl(P.burst('DISCOUNT', C.red))), 'deal': s => s.add(tl(P.burst('DEAL', C.pink))),
  'no-discount': s => { const b = tl(P.burst('NO\nDISCOUNT', '#101a3c')), x = P.cross(C.pink, .6); x.position.set(1.5, -1.4, 1); s.add(b, x); }, 'ask-first': s => s.add(tl(P.burst('ASK\nFIRST', '#00A85A'))), 'price-stays': s => { const g = P.tag('$100', false), l = P.padlock(); l.userData.close(1); g.scale.setScalar(1.25); g.position.x = -.5; l.scale.setScalar(.8); l.position.set(1.2, -.9, 1); s.add(g, l); }, 'cut-price': cutScene,
};
const tl = g => { g.rotation.z = -.14; g.scale.setScalar(1.45); return g; };
const obj = n => s => { const [o, f] = ICON[n]; f(o); s.add(o); };
const CARD = [ // file, colour, headline, line under the picture, picture
  ['1-the-discount-trap', C.pink, 'DISCOUNT TRAP', 'The price drops. The doubt stays.', cutScene], ['2-the-calm-question', C.cyan, 'CALM QUESTION', '"Too expensive compared to what?"', obj('scale')], ['3-what-it-means', C.violet, 'TRANSLATION', '"Too expensive" often means "I\'m not sure."', STK['im-not-sure']],
  ['4-the-real-problem', C.blue, 'LOOK DEEPER', 'Ask first. Then find the real problem.', obj('iceberg')], ['5-red-flag', C.red, 'RED FLAG', 'Cutting the price, keeping the doubt.', obj('red-flag')], ['6-green-flag', C.green, 'GREEN FLAG', 'Cutting the doubt, keeping the price.', obj('green-flag')],
];
function card([, col, head, line, pic]) {
  const w = 1080, h = 1350, [c, x] = cv(w, h); x.beginPath(); x.roundRect(34, 34, w - 68, h - 68, 60); x.save(); x.clip(); x.drawImage(backdrop(col), 0, 0, w, 1920); x.drawImage(glowed(shot(pic, 1000, 860, 12), col, 60), 40, 330); x.drawImage(sign([[head, col, 190]], 100), 0, 0);
  x.fillStyle = '#fff'; x.textAlign = 'center'; const f = P.fitText(x, line, '700 $px Poppins', 48, 920); x.fillText(line, w / 2, 1248); x.restore();
  for (const [b, l] of [[50, 16], [16, 12], [0, 8]]) { x.save(); x.shadowColor = col; x.shadowBlur = b; x.strokeStyle = b ? col : '#fff'; x.lineWidth = l; x.stroke(); x.restore(); } return c;
}
function mini(pic, col, rot, dist) { const [c, x] = cv(300, 300); x.translate(150, 150); x.rotate(rot); x.beginPath(); x.roundRect(-100, -100, 200, 200, 34); x.save(); x.shadowColor = col; x.shadowBlur = 40; x.fillStyle = '#111738'; x.fill(); x.fill(); x.clip(); x.drawImage(shot(pic, 400, 400, dist), -98, -98, 196, 196); x.restore(); x.shadowColor = col; x.shadowBlur = 14; x.lineWidth = 9; x.strokeStyle = col; x.stroke(); return c; }
function cover() {
  const W = 1080, H = 1920, [c, x] = cv(W, H); x.drawImage(backdrop(C.violet), 0, 0);
  for (const [a, b, col, al] of [[120, 1150, C.cyan, '55'], [980, 800, C.pink, '50']]) { const g = x.createRadialGradient(a, b, 0, a, b, 620); g.addColorStop(0, col + al); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  x.drawImage(sign([["DON'T CUT", C.pink, 210], ['YOUR PRICE', C.cyan, 210]], 245), 0, 0);
  x.drawImage(lit, -62 - 53, 236 - 53, 1180 * 1.06, 2000 * 1.06); // the photo itself, unchanged; only a light rim behind it
  const g = x.createLinearGradient(0, 1500, 0, H); g.addColorStop(0, '#07071600'); g.addColorStop(1, '#070716f0'); x.fillStyle = g; x.fillRect(0, 1500, W, H - 1500);
  const calmQ = s => { const q = P.qmark(C.cyan); q.scale.setScalar(1.35); s.add(q); };
  x.drawImage(mini(calmQ, C.cyan, -.07, 11), -20, 700); x.drawImage(mini(obj('ghost-of-doubt'), C.orange, .05, 11), -28, 930); x.drawImage(mini(s => { const f = P.flag('#00D977'); f.scale.setScalar(1.2); f.position.x = -1.1; s.add(f); }, C.green, -.05, 11.5), -20, 1160);
  x.drawImage(glowed(sticker(shot(cutScene, 900, 900, 12.5), 9), C.pink, 40), 598, 1150, 500, 500); return c;
}
window.assets = () => {
  const o = [];
  for (const [n, [m, f, col]] of Object.entries(ICON)) o.push([`icons/${n}.png`, png(glowed(shot(one(m, f)), col))]);
  for (const [n, b] of Object.entries(STK)) o.push([`stickers/${n}.png`, png(sticker(shot(b)))]);
  for (const d of CARD) o.push([`cards/${d[0]}.png`, png(card(d))]);
  o.push(['cover.png', png(cover())]); R.setSize(1080, 1920, false); cam.aspect = 1080 / 1920; cam.updateProjectionMatrix(); return o;
};
