// Frames of a drawn story scene, for looking at with your own eyes.
//   node tools/story-shot.mjs opening --at 2,8,20 | --every 4 [--from 0] [--to 30] [--size 1280x720] [--calm] [--contrast] [--sheet 4] [--bench]
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import http from 'node:http';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, has = n => a.includes('--' + n);
execFileSync('node', ['tools/build.mjs', '--dev'], { stdio: 'inherit' }); mkdirSync('shots', { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { try { const f = readFileSync('dist/web' + q.url.split('?')[0]); r.setHeader('content-type', types[q.url.split('.').pop()] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(); const [w, h] = opt('size', '1280x720').split('x').map(Number);
const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.error('page error', e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text()));
await p.goto(`http://localhost:${srv.address().port}/dev.html`); await p.waitForFunction('window.ready');
for (const id of a[0].split(',')) {
  const len = await p.evaluate(id => window.story(id), id), step = Number(opt('every', 0)), at = step ? Array.from({ length: Math.floor((Math.min(len, Number(opt('to', len))) - Number(opt('from', 0))) / step + 1e-6) + 1 }, (_, i) => Number(opt('from', 0)) + i * step) : opt('at', '3').split(',').map(Number);
  const dir = `shots/story-${id}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); console.log(id, len + 's', at.length, 'frames');
  for (const [i, t] of at.entries()) { await p.evaluate(([id, t, w, h, o]) => window.storyAt(id, t, w, h, o), [id, t, w, h, { calm: has('calm'), contrast: has('contrast') }]); await p.locator('canvas').screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.png` }); }
  const n = Number(opt('sheet', 3)); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dir}/%03d.png`, '-vf', `scale=${Math.floor(1560 / n)}:-1,tile=${n}x${Math.ceil(at.length / n)}:padding=6:color=white`, '-frames:v', '1', `shots/story-${id}.png`]); console.log(`  shots/story-${id}.png`, at.join(' '));
  if (has('bench')) for (const t of at) console.log('  ms/frame at', t, await p.evaluate(([id, t]) => window.storyBench(id, t), [id, t]));
}
await b.close(); srv.close();
