// Plays the built game start to finish in a real browser, menus included.
//   node tools/play.mjs couch|solo|online [--from rim-1] [--until rim-3] [--speed 12] [--shots]
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync } from 'node:fs'; import http from 'node:http'; import { execFileSync } from 'node:child_process';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright')); }
const a = process.argv.slice(2), mode = a[0], opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, shots = a.includes('--shots'), speed = Number(opt('speed', mode === 'online' ? 1 : 12)), from = opt('from'), until = opt('until');
if (!a.includes('--no-build')) execFileSync('node', ['tools/build.mjs'], { stdio: 'inherit' }); mkdirSync('shots', { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { try { const u = q.url.split('?')[0], f = readFileSync('dist/web' + (u === '/' ? '/index.html' : u)); r.setHeader('content-type', types[(u === '/' ? 'html' : u.split('.').pop())] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const url = `http://localhost:${srv.address().port}/#drive`, b = await chromium.launch(), problems = [];
async function page(name) { const c = await b.newContext({ viewport: { width: Number(opt('w', 960)), height: Number(opt('h', 540)) } }), p = await c.newPage(); p.on('pageerror', e => problems.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' || m.text().startsWith('half a map')) problems.push(name + ': ' + m.text()); }); await p.goto(url); await p.waitForFunction('window.__ready', null, { timeout: 20000 }); return p; }
const click = (p, t) => p.getByRole('button', { name: t }).first().click(), S = p => p.evaluate('half.state'), nap = ms => new Promise(r => setTimeout(r, ms));
let p = await page('one'), q = null; if (shots) await p.screenshot({ path: `shots/play-${mode}-title.png` });
if (mode === 'online') {
  q = await page('two'); for (const x of [p, q]) { await click(x, 'Two screens'); await click(x, 'Connect by hand'); }
  await click(p, 'I am starting'); await click(q, 'I am joining'); const t = p.locator('textarea'), u = q.locator('textarea'); await t.first().waitFor(); await u.first().fill(await t.first().inputValue()); await click(q, 'Make my reply');
  await q.waitForFunction(() => document.querySelectorAll('textarea')[1]?.value.length > 40, null, { timeout: 20000 }); await t.nth(1).fill(await u.nth(1).inputValue()); await click(p, 'Connect');
  await p.waitForFunction('half.state.stop && half.state.scene?.id === "opening"', null, { timeout: 20000 });
} else { await click(p, 'Play'); if (mode === 'solo') await click(p, 'Players'); if (shots) await p.screenshot({ path: `shots/play-${mode}-setup.png` }); await click(p, 'Begin'); }
for (const x of [p, q]) if (x) await x.evaluate(n => { half.auto(); half.speed(n); }, speed);
if (from) await p.evaluate(id => half.enter(id), from);
let seen = '', at = Date.now(), t0 = Date.now(), done = false, log = [];
while (!done) {
  await nap(120); const s = await S(p); if (s.scene && s.scene.t > 1 && s.scene.id !== 'title') { if (shots) await p.screenshot({ path: `shots/play-${mode}-${s.scene.id}.png` }); await p.evaluate('half.sceneOver()'); }
  if (s.stop !== seen) { if (seen) log.push(`${seen} ${((Date.now() - at) / 1000).toFixed(1)}s`); seen = s.stop; at = Date.now(); if (shots && s.room) { await nap(900); await p.screenshot({ path: `shots/play-${mode}-${seen}.png` }); if (q) await q.screenshot({ path: `shots/play-${mode}-${seen}-guest.png` }); } }
  if (s.scene?.id === 'title' && log.length || seen === until) done = true;
  if (Date.now() - at > Number(opt('patience', 90)) * 1000) { problems.push(`stuck in ${seen}: ${JSON.stringify({ ...s, save: null })} ${await p.evaluate('half.trouble')} ${q ? JSON.stringify({ ...(await S(q)), save: null }) + await q.evaluate('half.trouble') : ''}`); await p.screenshot({ path: 'shots/stuck.png' }); break; }
}
const slot = await p.evaluate(() => half.saves.load(1)), trouble = await p.evaluate('half.trouble');
console.log(log.join(', ')); console.log(JSON.stringify({ mode, minutes: ((Date.now() - t0) / 60000).toFixed(1), state: slot.state, next: slot.save?.next, done: slot.save?.done.length, words: slot.save?.words.length, finished: slot.save?.finished, trouble, problems }, null, 1));
await b.close(); srv.close(); process.exit(problems.length || !done ? 1 : 0);
