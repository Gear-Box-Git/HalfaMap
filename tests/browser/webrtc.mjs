/**
 * WebRTC for real, between separate Chromium pages.
 *   node tests/browser/webrtc.mjs                  copy-and-paste codes (no service needed)
 *   node tests/browser/webrtc.mjs --slow           …with 70 s between the invitation and the pasted reply
 *   node tests/browser/webrtc.mjs --internet       join code through the public meeting service, then drop out and rejoin
 *   node tests/browser/webrtc.mjs --local          the same through a stand-in for that service, here on this computer
 *   … --server ws://127.0.0.1:9000                 the same through a PeerServer of your own
 *   … --between 'command'                        run something (such as restarting that server) before the return
 *   … --out file.json
 */
import * as esbuild from 'esbuild';
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const args = process.argv.slice(2), opt = n => { const i = args.indexOf('--' + n); return i < 0 ? undefined : args[i + 1]; }, has = n => args.includes('--' + n);

const dir = mkdtempSync(join(tmpdir(), 'halfamap-rtc-'));
await esbuild.build({ stdin: { resolveDir: resolve('.'), loader: 'ts', contents: `
  import * as c from './src/net/connect.ts'; import { netCode } from './src/net/codes.ts';
  import { GuestSync, HostSync } from './src/net/sync.ts'; import { someVariant } from './src/net/selftest.ts'; import { roomById, ROOMS } from './src/rooms/index.ts'; import { NO_INPUT } from './src/core/types.ts';
  Object.assign(window, { c, netCode, GuestSync, HostSync, roomById, ROOMS, NO_INPUT, someVariant, ready: true });` }, bundle: true, format: 'esm', target: 'chrome120', outfile: join(dir, 'game.js'), logLevel: 'warning', define: { __VERSION__: '"test"' } });
const srv = http.createServer((q, r) => { if (q.url === '/game.js') { r.setHeader('content-type', 'text/javascript'); r.end(readFileSync(join(dir, 'game.js'))); } else { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><script type=module src=/game.js></script>'); } }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r));
/** The few words of the meeting service that matter: greet, pass invitations between the two, and say when nobody is there. */
let meeting = opt('server');
if (has('local')) {
  const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' }), here = new Map(); await new Promise(r => wss.once('listening', r)); meeting = `ws://127.0.0.1:${wss.address().port}`; wss.unref?.();
  wss.on('connection', (ws, q) => {
    const id = new URL(q.url, 'http://x').searchParams.get('id'); if (here.has(id)) return ws.send(JSON.stringify({ type: 'ID-TAKEN', payload: { msg: 'taken' } }));
    here.set(id, ws); ws.on('close', () => here.delete(id)); ws.send('{"type":"OPEN"}');
    ws.on('message', d => { const m = JSON.parse(String(d)); if (!m.dst) return; const to = here.get(m.dst); if (to) to.send(JSON.stringify({ ...m, src: id })); else ws.send(JSON.stringify({ type: 'EXPIRE', src: m.dst })); });
  });
}
const b = await chromium.launch(), result = { ok: false, mode: has('internet') ? 'internet' : meeting ? 'own server' : 'by hand' };

const page = async () => {
  const p = await (await b.newContext()).newPage(); p.on('pageerror', e => console.error('page error:', e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction('window.ready'); await p.evaluate(url => {
    if (url) { const u = new URL(url); Object.assign(c.MEETING, { host: u.hostname, port: Number(u.port), secure: false, path: '/' }); }
    // Whoever holds a link plays 60 ticks a second on it and can say where Wick is.
    window.play = (l, isHost) => {
      const s = window.s ??= isHost ? new HostSync(roomById) : new GuestSync(roomById); s.onProblem = m => window.problem = m; s.attach(l);
      if (isHost && !s.game) s.start({ roomId: ROOMS[0].id, variant: someVariant(ROOMS[0]), options: {}, host: 'pom' });
      window.walk ??= 0; window.loop ??= setInterval(() => s.tick({ ...NO_INPUT, mx: isHost ? 0 : window.walk-- > 0 ? window.way : 0 }), 1000 / 60);
    };
  }, meeting); return p;
};
const until = async (p, f, what, ms = 30000) => p.waitForFunction(f, null, { timeout: ms }).catch(async () => { throw new Error(what + ' took too long: ' + (await p.evaluate('window.problem ?? "no reason given"'))); });
/** The guest walks; both pages must end up seeing Wick in the same new place. */
const together = async (h, g, what, way = 1) => {
  await until(h, 's.playing', what); await until(g, 's.playing', what);
  const x = await h.evaluate('s.game.s.wick.x'); await g.evaluate(way => { window.way = way; window.walk = 40; }, way); await new Promise(r => setTimeout(r, 2500));
  const a = await h.evaluate('({ x: s.game.s.wick.x, tick: s.game.s.tick, problem: window.problem })'), c = await g.evaluate('({ x: s.game.s.wick.x, rtt: Math.round(s.rtt), problem: window.problem })');
  if (a.problem || c.problem || Math.abs(a.x - c.x) > .02 || (a.x - x) * way < 1) throw new Error(`${what}: ${JSON.stringify([x, a, c])}`);
  return { host: a, guest: c };
};
try {
  const H = await page(), G = await page();
  if (result.mode === 'by hand') {
    const offer = await H.evaluate(async () => (window.offer = await c.manualOffer()).text), answer = await G.evaluate(async t => { const a = await c.manualAnswer(t); a.link.then(l => play(l, false), e => window.problem = e.message); return a.text; }, offer);
    result.offer = offer.length; result.answer = answer.length; if (has('slow')) await new Promise(r => setTimeout(r, 70000));
    await H.evaluate(async t => play(await c.manualAccept(window.offer, t), true), answer);
    result.first = await together(H, G, 'playing');
  } else {
    const code = await H.evaluate(async () => { const h = window.hosting = await c.host({ lan: false }); h.onGuest = l => play(l, true); return h.codes.net; }); console.log('code', code);
    const go = p => p.evaluate(code => c.join(code).then(l => { play(l, false); return 'in'; }, e => e.message), code), third = await page();
    result.join = await go(G); if (result.join !== 'in') throw new Error(result.join); result.first = await together(H, G, 'playing');
    result.third = await go(third); if (!/already playing/.test(result.third)) throw new Error('a third player was told: ' + result.third);
    result.nobody = await third.evaluate(() => c.join(netCode(12345, 678)).then(() => 'in', e => e.message));
    if (!/Nobody is waiting/.test(result.nobody)) throw new Error('an empty code said: ' + result.nobody);
    if (opt('between')) { execSync(opt('between'), { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 12000)); }
    const t = await H.evaluate('s.game.s.tick'); await G.evaluate('s.close()'); await until(H, '!s.connected', 'noticing', 6000); result.back = await go(G); if (result.back !== 'in') throw new Error('coming back: ' + result.back);
    result.second = await together(H, G, 'after returning', -1); if (result.second.host.tick <= t) throw new Error('the room started over');
    // The host leaves, just as the page does it: the guest must hear a goodbye, not a line gone quiet.
    await G.evaluate('void (s.onApp = o => { if (o.a === "bye") window.bye = true; })'); await H.evaluate('s.stop(); s.sendApp({ a: "bye" }); s.close(); hosting.close()'); await until(G, '!s.connected', 'the end', 8000);
    result.bye = await G.evaluate('!!window.bye'); if (!result.bye) throw new Error('the host\'s goodbye was lost');
  }
  result.ok = true;
} catch (e) { result.error = e.message.split('\n')[0]; }
await b.close(); srv.close(); rmSync(dir, { recursive: true, force: true });
console.log(JSON.stringify(result, null, 2)); if (opt('out')) writeFileSync(opt('out'), JSON.stringify(result, null, 2)); process.exit(result.ok ? 0 : 1);
