// Lets someone (or something) play the built game with real key presses, one move at a time. Time stands still between moves.
//   node tools/hands.mjs 7001 [room-id] [--alone]        then, for example:
//   curl -s localhost:7001 -d 'KeyD 900'                 hold a key for 900 ms
//   curl -s localhost:7001 -d 'KeyD+KeyW 500, wait 400, ArrowRight 700 & KeyF 300'     , = then   & = at the same time   + = together
// Answers with the path of a picture taken afterwards, and what is written on screen.
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync } from 'node:fs'; import http from 'node:http'; import { execFileSync } from 'node:child_process';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright')); }
const port = Number(process.argv[2] ?? 7001), room = process.argv[3]?.startsWith('--') ? undefined : process.argv[3], types = { html: 'text/html', js: 'text/javascript', css: 'text/css' }, dir = `shots/hands-${port}`; mkdirSync(dir, { recursive: true });
const files = {}; const get = u => files[u] ??= readFileSync('dist/web' + u);
const web = http.createServer((q, r) => { const u = q.url === '/' ? '/index.html' : q.url.split('?')[0]; try { const f = get(u); r.setHeader('content-type', types[u.split('.').pop()] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1120, height: 630 } }); const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(`http://localhost:${web.address().port}/#drive`); await p.waitForFunction('window.__ready');
if (room) { await p.getByRole('button', { name: 'Play' }).first().click(); if (process.argv.includes('--alone')) await p.getByRole('button', { name: 'Players' }).first().click(); await p.getByRole('button', { name: 'Begin' }).first().click(); await p.evaluate(id => half.enter(id), room); await p.waitForTimeout(1500); }
let n = 0; const nap = ms => new Promise(r => setTimeout(r, ms)), still = on => p.evaluate(on => { half.speed(on ? 0 : 1); }, on);
const hold = async s => { const [k, ms] = s.trim().split(/\s+/); if (k === 'wait') return nap(Number(ms)); const ks = k.split('+'); for (const x of ks) await p.keyboard.down(x); await nap(Number(ms ?? 90)); for (const x of ks.reverse()) await p.keyboard.up(x); };
async function look() { const f = `${dir}/${String(++n).padStart(3, '0')}.png`; await p.screenshot({ path: f }); return { picture: f, words: await p.evaluate(() => [...document.querySelectorAll('#hud .toast.on, #hud .hint.on, #hud .caps span, #menu button, #menu h2, #menu p')].map(e => e.textContent.trim()).filter(Boolean)), where: await p.evaluate(() => { const s = half.state; return s.room ? `${s.room.id} ${s.room.phase}` : s.scene?.id; }), errors }; }
await still(true);
http.createServer(async (q, r) => { let d = ''; for await (const c of q) d += c; try { if (d.trim()) { await still(false); for (const step of d.split(',')) await Promise.all(step.split('&').map(hold)); await nap(60); await still(true); } r.end(JSON.stringify(await look()) + '\n'); } catch (e) { r.end(JSON.stringify({ problem: e.message }) + '\n'); } }).listen(port, () => console.log('ready on ' + port));
