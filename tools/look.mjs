// One contact sheet per place, for comparing milestones, and drawing costs.
//   node tools/look.mjs [rim,reed,mirror,den,bell,fog] [--at 4,14,30] [--show pom|wick] [--rooms den-5,den-6] [--calm] [--contrast] [--out shots/look]
//   node tools/look.mjs --parts [--rooms den-5] [--at 14]     which pictures cost the most
//   node tools/look.mjs --spills      checks that pictures marked still fit the margin kept for them
//   node tools/look.mjs --profile [--rooms den-6,reed-2] [--size 1920x1080] [--json file]     cost per room instead of pictures
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import http from 'node:http';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const a = process.argv.slice(2), has = n => a.includes('--' + n), opt = (n, d) => has(n) ? a[a.indexOf('--' + n) + 1] : d;
execFileSync('node', ['tools/build.mjs', '--dev'], { stdio: 'inherit' });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { try { const f = readFileSync('dist/web' + q.url.split('?')[0]); r.setHeader('content-type', types[q.url.split('.').pop()] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const profile = has('profile') || has('parts'), [w, h] = opt('size', profile ? '1920x1080' : '1280x720').split('x').map(Number), out = opt('out', 'shots/look'), show = opt('show');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 400, height: 300 } });
p.on('pageerror', e => { console.error('page error', e.message); process.exitCode = 1; }); p.on('console', m => m.type() === 'error' && console.error(m.text()));
await p.goto(`http://localhost:${srv.address().port}/dev.html`); await p.waitForFunction('window.ready');
const all = await p.evaluate('rooms()'), place = id => id.split('-')[0], want = a[0] && !a[0].startsWith('--') ? a[0].split(',') : [...new Set(all.map(place))];
const ids = opt('rooms') ? opt('rooms').split(',') : all.filter(id => want.includes(place(id)));
const start = id => p.evaluate(([id, view, w, h]) => window.start(id, undefined, { view }, w, h), [id, { ...(show && { show }), calm: has('calm'), contrast: has('contrast') }, w, h]);
if (has('spills')) { const bad = new Set(); for (const id of ids) { await start(id); for (const t of [1, 20]) { await p.evaluate(t => window.to(t), t); for (const k of await p.evaluate('spills()')) bad.add(k); } } console.log(bad.size ? 'still pictures that spill: ' + [...bad].join(', ') : 'no spills'); if (bad.size) process.exitCode = 1; }
else if (has('parts')) { for (const id of ids) { await start(id); console.log(id, await p.evaluate(([t, n]) => window.parts(t, n), [+opt('at', '14'), +opt('n', 10)])); } }
else if (profile) {
  const rows = {}, at = opt('at', '5,14,25').split(',').map(Number);
  for (const id of ids) { await start(id); rows[id] = await p.evaluate(([t, n]) => window.profile(t, n), [at, +opt('n', 12)]); }
  console.table(rows); if (opt('json')) writeFileSync(opt('json'), JSON.stringify(rows, null, 1));
} else {
  mkdirSync(out, { recursive: true }); const at = opt('at', '4,14,30').split(',').map(Number), cw = +opt('cell', 640), ch = Math.round(cw * h / w);
  for (const pl of new Set(ids.map(place))) {
    const mine = ids.filter(id => place(id) === pl); await p.evaluate(x => window.sheet(...x), [at.length, mine.length, cw, ch]);
    for (const [r, id] of mine.entries()) { await start(id); for (const [c, t] of at.entries()) { await p.evaluate(t => window.to(t), t); await p.evaluate(x => window.stamp(...x), [c, r, cw, ch, `${id}  ${t}s`]); } }
    const f = `${out}/${pl}${show ? '-' + show : ''}.jpg`; writeFileSync(f, Buffer.from((await p.evaluate('sheetData()')).split(',')[1], 'base64')); console.log(f);
  }
}
await b.close(); srv.close();
