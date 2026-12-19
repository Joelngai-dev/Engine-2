// "The shame of rejection" — an endless stream of rejection messages tumbles toward camera;
// each one gets a red REJECTED stamp slammed onto it as it passes.
import { THREE, W, H, PAL, HEX, rng, range, ease, lerp, fract, makeRenderer, makeBroll, makeDust, canvasTexture, roundRect, font } from '../core.js';

const MESSAGES = [
  ['Hiring Team', "Thanks, but we'll pass."],
  ['Investor', 'Not a fit for us right now.'],
  ['Client', 'We went with someone else.'],
  ['Her', 'I just see you as a friend.'],
  ['Editor', 'Unfortunately, no.'],
  ['Prospect', 'Not interested. Please stop.'],
  ['Landlord', 'Application declined.'],
  ['Recruiter', 'We will not be moving forward.'],
];

function cardTexture([from, msg], hue) {
  return canvasTexture(900, 560, (ctx, w, h) => {
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30;
    roundRect(ctx, 20, 20, w - 40, h - 40, 44); ctx.fillStyle = HEX.panel; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(120,150,220,0.35)'; ctx.stroke();
    // avatar + header
    ctx.fillStyle = `hsl(${hue},55%,45%)`; ctx.beginPath(); ctx.arc(110, 110, 46, 0, 7); ctx.fill();
    ctx.fillStyle = HEX.white; ctx.font = font(44, 800); ctx.textBaseline = 'middle'; ctx.fillText(from, 180, 95);
    ctx.fillStyle = HEX.grey; ctx.font = font(30, 800); ctx.fillText('now', 180, 140);
    // message bubble
    roundRect(ctx, 64, 200, w - 128, 150, 36); ctx.fillStyle = '#16203a'; ctx.fill();
    ctx.fillStyle = HEX.white; ctx.font = font(48, 800);
    ctx.fillText(msg, 104, 276, w - 210);
    // faux reply bar
    roundRect(ctx, 64, 392, w - 128, 84, 42); ctx.fillStyle = '#0f1729'; ctx.fill();
    ctx.fillStyle = '#3a4560'; ctx.font = font(32, 800); ctx.fillText('Reply…', 110, 436);
  });
}

const stampTexture = canvasTexture(900, 560, (ctx, w, h) => {
  ctx.translate(w / 2, h / 2); ctx.rotate(-0.16);
  ctx.strokeStyle = HEX.red; ctx.lineWidth = 18;
  roundRect(ctx, -340, -95, 680, 190, 26); ctx.stroke();
  ctx.fillStyle = HEX.red; ctx.font = font(132, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.letterSpacing = '6px'; ctx.fillText('REJECTED', 0, 8);
});

export default async function () {
  const renderer = makeRenderer();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03050b);
  scene.fog = new THREE.Fog(0x03050b, 10, 24);
  const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 100);

  const R = rng(21);
  const texs = MESSAGES.map((m, i) => cardTexture(m, 200 + i * 23));
  const cardGeo = new THREE.PlaneGeometry(2.4, 1.49);
  const LEN = 22, SPEED = 4.4, COUNT = 13;
  const cards = [];
  for (let i = 0; i < COUNT; i++) {
    const g = new THREE.Group();
    const card = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ map: texs[i % texs.length], transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    const stampMat = new THREE.MeshBasicMaterial({ map: stampTexture, transparent: true, depthWrite: false, opacity: 0 });
    stampMat.color.setScalar(1.6); // hot red → blooms
    const stamp = new THREE.Mesh(cardGeo, stampMat); stamp.position.z = 0.01;
    g.add(card, stamp); scene.add(g);
    // keep a clear lane in the middle so nothing smacks the lens dead-centre
    let x, y;
    x = ((i % 2) ? 1 : -1) * (0.9 + R() * 1.3); y = ((i * 7) % 13 / 12 - 0.5) * 7.5 + (R() - 0.5) * 0.6;
    cards.push({ g, stamp, card, x, y, z0: (i / COUNT) * LEN, rx: (R() - 0.5) * 0.5, ry: (R() - 0.5) * 0.7, rz: (R() - 0.5) * 0.5, sp: 0.6 + R() * 0.8 });
  }

  // red wash light from behind camera when stamps land
  const dust = makeDust({ count: 600, box: [12, 18, 36], center: [0, 0, -16], vel: [0, 0, 2.5], size: 0.5, seed: 9, brightness: 0.7 });
  scene.add(dust.points);

  const fx = makeBroll(renderer, { scene, camera: cam, bloom: { strength: 0.7, threshold: 0.82 } });
  const STAMP_Z = -7; // stamp lands when a card reaches this depth

  return {
    duration: 5, canvas: renderer.domElement,
    render(t) {
      for (const c of cards) {
        const z = fract((c.z0 + SPEED * t) / LEN) * LEN - LEN + 1.5; // −20.5 … 1.5
        c.g.position.set(c.x, c.y, z);
        const life = z + LEN;
        c.g.rotation.set(c.rx + life * 0.012 * c.sp, c.ry - c.x * 0.12 + life * 0.015 * c.sp, c.rz + life * 0.008);
        const sp = range(z, STAMP_Z - 0.9, STAMP_Z);
        c.stamp.material.opacity = ease.outCubic(range(z, STAMP_Z - 0.9, STAMP_Z - 0.4));
        c.stamp.scale.setScalar(lerp(1.9, 1, ease.outCubic(sp)));
        c.card.material.color.setScalar(lerp(1.15, 0.8, sp)); // card dims once rejected
        const fadeIn = range(z, -LEN + 1.5, -LEN + 6), fadeOut = 1 - range(z, -1.5, 1.2);
        c.card.material.opacity = fadeIn * fadeOut;
        c.stamp.material.opacity *= fadeIn * fadeOut;
      }
      cam.position.set(Math.sin(t * 0.9) * 0.15, Math.cos(t * 0.7) * 0.12, 3);
      cam.rotation.z = Math.sin(t * 0.5) * 0.03;
      dust.update(t);
      fx.render(t);
    },
  };
}
