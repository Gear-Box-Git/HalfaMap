// Pictures of a room being played by its bot, for looking at with your own eyes.
//   node tools/shot.mjs rim-2 --at 2,8,20 [--v 3/17] [--show pom|wick] [--size 1280x720] [--all]
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import http from 'node:http';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
execFileSync('node', ['tools/build.mjs', '--dev'], { stdio: 'inherit' }); mkdirSync('shots', { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { try { const f = readFileSync('dist/web' + q.url.split('?')[0]); r.setHeader('content-type', types[q.url.split('.').pop()] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(); const [w, h] = opt('size', '1280x720').split('x').map(Number);
const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.error('page error', e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text()));
await p.goto(`http://localhost:${srv.address().port}/dev.html`); await p.waitForFunction('window.ready');
const ids = a.includes('--all') ? await p.evaluate('rooms()') : a[0].split(','), v = opt('v')?.split('/').map(Number), show = opt('show');
for (const id of ids) {
  console.log(id, JSON.stringify(await p.evaluate(([id, v, show, w, h, vars]) => window.start(id, v && { p: v[0], w: v[1] }, { view: { ...(show && { show }) }, vars }, w, h), [id, v, show, w, h, JSON.parse(opt('vars', '{}'))])));
  for (const t of opt('at', '3').split(',')) { const s = await p.evaluate(t => window.to(t), Number(t)); if (opt('toys')) await p.evaluate(t => window.toys(t), Number(opt('toys'))); await p.locator('canvas').screenshot({ path: `shots/${id}-${t}${show ? '-' + show : ''}.png` }); console.log(`  shots/${id}-${t}.png`, JSON.stringify(s)); }
  if (a.includes('--bench')) console.log('  ms/frame (software rendering here):', await p.evaluate('bench(20)'));
}
await b.close(); srv.close();
