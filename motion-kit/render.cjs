#!/usr/bin/env node
// Renders every scene in src/scenes frame-by-frame in headless Chromium and encodes with ffmpeg.
//
//   node render.cjs                         render all scenes
//   node render.cjs broll-03-repetition     render only matching scenes
//   node render.cjs --stills 0.5,2,4 broll  write PNG stills at those times (quick look)
//   node render.cjs --jobs 2                parallel browsers (default 3)
//   node render.cjs ovl-01 --args "items=SHAME|BOREDOM|PAIN"   pass scene options
//   node render.cjs ovl-01 --args "..." --name ovl-01-custom     save a variant under another name
//
// Output: out/broll/*.mp4, out/overlays/*.{mov,webm,_preview.mp4,_screen.mp4}, out/overlays/*.png
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'out');
const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(name);
  if (i < 0) return def;
  const v = argv[i + 1]; argv.splice(i, 2); return v;
};
const stills = opt('--stills', null);
const jobs = parseInt(opt('--jobs', '3'), 10);
const extraArgs = opt('--args', '');
const outName = opt('--name', null); // output base name for a variant render (single scene)
const filters = argv;

const scenes = fs.readdirSync(path.join(ROOT, 'src/scenes'))
  .filter((f) => f.endsWith('.js')).map((f) => f.replace(/\.js$/, ''))
  .filter((n) => !filters.length || filters.some((f) => n.includes(f)))
  .sort();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });

async function renderScene(browser, port, name) {
  const base = outName || name;
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  page.on('pageerror', (e) => console.error(`[${name}] page error:`, e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.error(`[${name}]`, m.text()); });
  const q = extraArgs ? `&${extraArgs}` : '';
  await page.goto(`http://127.0.0.1:${port}/index.html?scene=${name}${q}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const meta = await page.evaluate(() => window.__meta);
  const write = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));

  if (stills) {
    const dir = path.join(OUT, 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const s of stills.split(',').map(Number)) {
      const url = await page.evaluate(([i]) => window.__frame(i, 'image/png'), [Math.round(s * meta.fps)]);
      write(path.join(dir, `${base}@${s}.png`), url);
    }
    await page.close();
    console.log(`stills  ${name}`);
    return;
  }

  const isBroll = !meta.alpha;
  const sub = meta.still ? 'overlays' : isBroll ? 'broll' : 'overlays';
  const dir = path.join(OUT, sub); fs.mkdirSync(dir, { recursive: true });

  if (meta.still) {
    write(path.join(dir, `${base}.png`), await page.evaluate(() => window.__frame(0, 'image/png')));
    await page.close();
    console.log(`done    ${name} (png)`);
    return;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `mk-${name}-`));
  const n = Math.round(meta.duration * meta.fps);
  const ext = isBroll ? 'jpg' : 'png';
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    write(path.join(tmp, `f_${String(i).padStart(4, '0')}.${ext}`), await page.evaluate((k) => window.__frame(k), i));
    if (i % 30 === 0) process.stdout.write(`  ${name} ${i}/${n}\r`);
  }
  await page.close();
  const seq = path.join(tmp, `f_%04d.${ext}`);
  const rate = ['-framerate', String(meta.fps), '-i', seq];
  const h264 = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];

  if (isBroll) {
    ff([...rate, ...h264, path.join(dir, `${base}.mp4`)]);
  } else {
    // ProRes 4444 with alpha: Premiere, Final Cut, DaVinci, After Effects, CapCut desktop (Mac).
    ff([...rate, '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-alpha_bits', '16', '-vendor', 'apl0', path.join(dir, `${base}.mov`)]);
    // VP9 with alpha: web, DaVinci, small file.
    ff([...rate, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '22', '-row-mt', '1', '-auto-alt-ref', '0', path.join(dir, `${base}.webm`)]);
    // Preview over a studio-blue backdrop, and a black-background version for Screen/Add blend mode (CapCut mobile).
    const over = (bg, out) => ff(['-f', 'lavfi', '-i', `color=c=${bg}:s=1080x1920:r=${meta.fps}`, ...rate,
      '-filter_complex', '[0][1]overlay=shortest=1:format=auto', ...h264, out]);
    over('0x0d1630', path.join(dir, `${base}_preview.mp4`));
    over('black', path.join(dir, `${base}_screen.mp4`));
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`done    ${base}  ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

(async () => {
  if (!scenes.length) { console.error('no scenes match', filters); process.exit(1); }
  const srv = await serve();
  const port = srv.address().port;
  const queue = [...scenes];
  const worker = async () => {
    const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    while (queue.length) {
      const name = queue.shift();
      try { await renderScene(browser, port, name); } catch (e) { console.error(`FAILED ${name}:`, e.message); process.exitCode = 1; }
    }
    await browser.close();
  };
  await Promise.all(Array.from({ length: Math.min(jobs, scenes.length) }, worker));
  srv.close();
})();
