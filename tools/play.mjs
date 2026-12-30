// Plays the built game start to finish in a real browser, menus included.
//   node tools/play.mjs couch|solo|online [--from rim-1] [--until rim-3] [--speed 12] [--shots]
// Online runs two whole copies of the game side by side in one tab, joined by real WebRTC, so that one script can play both friends.
// Its --speed is how many times faster than life; the line then feels that many times slower, so it is kept under what the link allows.
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync } from 'node:fs'; import http from 'node:http'; import { execFileSync } from 'node:child_process';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright')); }
const a = process.argv.slice(2), mode = a[0], duo = mode === 'online', opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, shots = a.includes('--shots'), speed = Number(opt('speed', duo ? 5 : 12)), from = opt('from'), until = opt('until');
if (!a.includes('--no-build')) execFileSync('node', ['tools/build.mjs'], { stdio: 'inherit' }); mkdirSync('shots', { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' }, TWO = '<!doctype html><style>body{margin:0;display:flex;background:#000}iframe{border:0;flex:1;height:100vh}</style><iframe name=one src="/?one#drive"></iframe><iframe name=two src="/?two#drive"></iframe>';
const srv = http.createServer((q, r) => { try { const u = q.url.split('?')[0], f = u === '/two' ? TWO : readFileSync('dist/web' + (u === '/' ? '/index.html' : u)); r.setHeader('content-type', types[(u === '/' || u === '/two' ? 'html' : u.split('.').pop())] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(0);
await new Promise(r => srv.once('listening', r));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), problems = [], nap = ms => new Promise(r => setTimeout(r, ms));
const W = Number(opt('w', duo ? 640 : 960)), H = Number(opt('h', duo ? 360 : 540)), page = await (await b.newContext({ viewport: { width: duo ? W * 2 : W, height: H } })).newPage();
await page.routeWebSocket(/peerjs/, ws => ws.close()); page.on('pageerror', e => problems.push(e.message + ' ' + (e.stack ?? '').split('\n')[1])); page.on('console', m => { if (m.type() === "error" && !/WebSocket/.test(m.text()) || m.text().startsWith('half a map')) problems.push(m.text()); });
// two copies, two computers: neither may see the other's saves
await page.addInitScript(() => { if (location.search !== '?two') return; for (const k of ['getItem', 'setItem', 'removeItem']) { const f = Storage.prototype[k]; Storage.prototype[k] = function (n, ...x) { return f.call(this, 'two/' + n, ...x); }; } });
await page.goto(base + (duo ? 'two' : '#drive')); const p = duo ? page.frame('one') : page, q = duo ? page.frame('two') : null;
for (const x of [p, q]) if (x) await x.waitForFunction('window.__ready', null, { timeout: 30000 });
const click = (p, t) => p.getByRole('button', { name: t }).first().click(), S = p => p.evaluate('half.state'), shot = n => shots ? page.screenshot({ path: `shots/play-${mode}-${n}.png` }) : null;
await shot('title');
if (duo) {
  await click(p, 'Host a game'); await click(p, 'They cannot join'); await click(p, 'Connect by hand'); await click(q, 'Join a game'); await click(q, 'I cannot join'); await click(q, 'Connect by hand'); const t = p.locator('textarea'), u = q.locator('textarea'); await t.first().waitFor(); await u.first().fill(await t.first().inputValue()); await click(q, 'Make my reply');
  await q.waitForFunction(() => document.querySelectorAll('textarea')[1]?.value.length > 40, null, { timeout: 20000 }); await t.nth(1).fill(await u.nth(1).inputValue()); await click(p, 'Connect');
  await p.waitForFunction('half.state.stop && half.state.scene?.id === "opening"', null, { timeout: 20000 }); await q.waitForFunction('half.state.scene?.id === "opening"', null, { timeout: 20000 });
  // Both clocks turn together, a tick each in turn, and the line gets its say after every one.
  await page.evaluate(speed => {
    const A = frames[0].half, B = frames[1].half, play = A.duet(B); A.hold(); B.hold(); let n = 0, t0 = performance.now(); const c = new MessageChannel(), pics = Math.max(2, Math.round(speed * 3));
    c.port1.onmessage = () => { const now = performance.now(); if (now - t0 > 250) t0 = now - 250; let k = 0; while (now - t0 >= 1000 / 60 / speed && k++ < 3) { t0 += 1000 / 60 / speed; play(); A.turn(); B.turn(); if (++n % pics === 0) A.show(pics / 60); if (n % pics === pics >> 1) B.show(pics / 60); if (A.game()?.s.phase === 'done') A.show(0); } setTimeout(() => c.port2.postMessage(0), 1); };
    c.port2.postMessage(0);
  }, speed);
} else { await click(p, 'Play'); if (mode === 'solo') await click(p, 'Players'); await shot('setup'); await click(p, 'Begin'); await p.evaluate(n => { half.auto(); half.speed(n); }, speed); }
if (from) await p.evaluate(id => half.enter(id), from);
let seen = '', at = Date.now(), done = false, log = []; const t0 = Date.now();
while (!done) {
  await nap(120); const s = await S(p); if (s.scene && s.scene.t > 1 && s.scene.id !== 'title') { if (duo && (await S(q)).scene?.id !== s.scene.id) problems.push(`the friend is not watching ${s.scene.id}`); await shot(s.scene.id); await p.evaluate('half.sceneOver()'); }
  if (s.stop !== seen) { if (seen) log.push(`${seen} ${((Date.now() - at) / 1000).toFixed(1)}s`); seen = s.stop; at = Date.now(); if (shots && s.room) { await nap(900); await shot(seen); } }
  if (s.scene?.id === 'title' && log.length || seen === until) done = true;
  if (Date.now() - at > Number(opt('patience', duo ? 150 : 90)) * 1000) { problems.push(`stuck in ${seen}: ${JSON.stringify({ ...s, save: null })} ${q ? JSON.stringify({ ...(await S(q)), save: null }) : ''}`); await page.screenshot({ path: 'shots/stuck.png' }); break; }
}
const slot = await p.evaluate(() => half.saves.load(1)), trouble = await p.evaluate('half.troubles'), copy = q && await q.evaluate(() => half.saves.load(1));
if (copy && JSON.stringify([copy.save?.done, copy.save?.words, copy.save?.keepsakes]) !== JSON.stringify([slot.save?.done, slot.save?.words, slot.save?.keepsakes])) problems.push('the friend\'s copy of the save differs: ' + JSON.stringify(copy));
console.log(log.join(', ')); console.log(JSON.stringify({ mode, minutes: ((Date.now() - t0) / 60000).toFixed(1), state: slot.state, next: slot.save?.next, done: slot.save?.done.length, words: slot.save?.words.length, finished: slot.save?.finished, trouble, problems: [...new Set(problems)] }, null, 1));
await b.close(); srv.close(); process.exit(problems.length || !done ? 1 : 0);
