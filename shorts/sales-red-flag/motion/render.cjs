// node render.cjs stills 1.5,6,20 | video OUT.mp4 [jobs] | broll DIR | assets DIR
const http = require('http'), fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process'), { chromium } = require('playwright');
const HERE = __dirname, MOD = process.env.NODE_MODULES_DIR || path.join(HERE, 'node_modules'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/node_modules/') ? path.join(MOD, u.slice(14)) : path.join(HERE, '..', u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
// the browser that came with Playwright, else one already on this machine (or set CHROME=/path/to/chrome)
const CHROME = process.env.CHROME || (fs.existsSync(chromium.executablePath()) ? undefined : ['/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p)));
const buf = d => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const [mode, a, b] = process.argv.slice(2);
  const open = async () => { const br = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage(); p.on('pageerror', e => { console.error('PAGE', e.message); process.exitCode = 1; }); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && console.error(m.text())); await p.goto(`http://127.0.0.1:${srv.address().port}/motion/index.html`); await p.waitForFunction('window.ready===true', null, { timeout: 60000 }); return [br, p]; };
  const enc = (o, crf = 17) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-threads', '1', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', o], { stdio: ['pipe', 'inherit', 'inherit'] });
  const feed = async (ff, list, get) => { for (const n of list) if (!ff.stdin.write(buf(await get(n)))) await new Promise(r => ff.stdin.once('drain', r)); ff.stdin.end(); await new Promise(r => ff.on('close', r)); };
  const range = (s, e) => Array.from({ length: e - s }, (_, i) => s + i);
  if (mode === 'stills') { const [br, p] = await open(); fs.mkdirSync(b || 'stills', { recursive: true }); for (const t of a.split(',')) fs.writeFileSync(path.join(b || 'stills', `${t.padStart(5, '0')}.jpg`), buf(await p.evaluate(n => window.frame(n), Math.round(t * 30)))); await br.close(); }
  if (mode === 'part') { const [br, p] = await open(), [s, e] = b.split('-').map(Number); await feed(enc(a), range(s, e), n => p.evaluate(n => window.frame(n), n)); await br.close(); }
  if (mode === 'broll') { fs.mkdirSync(a, { recursive: true }); const [br, p] = await open(), sc = (await p.evaluate(() => window.info())).scenes.filter(s => !b || b.split(',').includes(s.name)); for (const s of sc) await feed(enc(path.join(a, s.name + '.mp4'), 19), range(0, Math.round((s.t1 - s.t0) * 30)), n => p.evaluate(([m, d]) => window.clean(m, d), [s.name, n / 30])); await br.close(); }
  if (mode === 'info') { const [br, p] = await open(); console.log(JSON.stringify(await p.evaluate(() => window.info()))); await br.close(); }
  if (mode === 'assets') { const [br, p] = await open(); await p.addScriptTag({ url: '/motion/assets.js', type: 'module' }); await p.waitForFunction('window.assets'); for (const [f, d] of await p.evaluate(() => window.assets())) { const o = path.join(a, f); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, buf(d)); } await br.close(); }
  srv.close();
})();
