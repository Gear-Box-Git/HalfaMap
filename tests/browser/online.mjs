/**
 * What goes wrong when two people play online, done to the real game in two separate browsers.
 *   node tests/browser/online.mjs [--no-build] [--only drop]
 * The host has the desktop game's own LAN server behind it, so codes, dropping out and coming back are the real thing.
 */
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import http from 'node:http'; import { execFileSync } from 'node:child_process'; import assert from 'node:assert/strict';
const req = createRequire(import.meta.url); let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright')); }
const { createLan } = req('../../desktop/lan.cjs'), args = process.argv.slice(2), only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
if (!args.includes('--no-build')) execFileSync('node', ['tools/build.mjs'], { stdio: 'inherit' });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { try { const u = q.url.split('?')[0], f = readFileSync('dist/web' + (u === '/' ? '/index.html' : u)); r.setHeader('content-type', types[u === '/' ? 'html' : u.split('.').pop()] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(0);
await new Promise(r => srv.once('listening', r));
const url = `http://localhost:${srv.address().port}/#drive`, b = await chromium.launch(), errors = [], nap = ms => new Promise(r => setTimeout(r, ms));

async function open(name, ctx, lan) {
  const c = ctx ?? await b.newContext({ viewport: { width: 640, height: 360 } }), p = await c.newPage(); p.name = name;
  await p.routeWebSocket(/peerjs/, ws => p.meeting ? p.meeting(ws) : ws.close());      // no strangers' servers in tests
  p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/WebSocket/.test(m.text())) errors.push(name + ': ' + m.text()); });
  if (lan) {
    const server = p.lan = createLan(e => { if (e.id === p.shut) return; if (e.t === 'open') { if (Date.now() < p.outage) { p.shut = e.id; return server.drop(e.id); } p.guestId = e.id; } p.evaluate(e => window.__lanOn?.(e), e).catch(() => {}); });
    for (const k of ['start', 'stop', 'send', 'drop', 'find']) await p.exposeFunction('__lan_' + k, async (...a) => { const r = await server[k](...a); return k === 'start' && r.port ? { ...r, addresses: [{ name: 'here', address: '127.0.0.1' }] } : r; });
    await p.addInitScript(() => { const L = localStorage, k = 'desk/'; window.halfamap = { desktop: true, platform: 'linux', version: 'test', lan: { start: (k, near) => __lan_start(k, near), find: () => __lan_find(), stop: () => __lan_stop(), send: (i, t) => void __lan_send(i, t), drop: i => void __lan_drop(i), on: f => window.__lanOn = f }, files: { read: async n => L.getItem(k + n), write: async (n, t) => (L.setItem(k + n, t), true), remove: async n => L.removeItem(k + n) }, fullscreen: async () => false, awake() {}, quit() {} }; });
  }
  await p.goto(url); await p.waitForFunction('window.__ready', null, { timeout: 20000 }); return p;
}
const click = (p, t) => p.getByRole('button', { name: t }).first().click({ timeout: 6000 }), S = p => p.evaluate('half.state');
const until = async (p, f, what, ms = 12000) => p.waitForFunction(f, null, { timeout: ms }).catch(async () => { throw new Error(`${p.name}: ${what} never happened. ${JSON.stringify({ ...await S(p), save: null })} "${await p.locator('#menu').innerText()}"`); });
const says = (p, t) => until(p, `document.querySelector('#menu').innerText.toLowerCase().includes(${JSON.stringify(t.toLowerCase())})`, `“${t}”`);
const playing = async (H, G, what) => { for (const p of [H, G]) { await until(p, 'half.playing && !half.state.menu && !half.state.paused', what); } const t = (await S(H)).room.tick; await nap(300); assert.ok((await S(H)).room.tick > t, what + ': time stands still'); };
/** A real key on the guest's keyboard moves the guest's friend on the host's screen. */
async function walks(H, G) { const w = (await S(G)).first, x = await H.evaluate(w => half.game().s[w].x, w); await G.keyboard.down('d'); await nap(500); await G.keyboard.up('d'); await nap(300); const y = await H.evaluate(w => half.game().s[w].x, w); assert.ok(y > x + .5, `the guest walks as ${w}: ${x} ${y}`); }
/** The line fails, and stays dead for a second and a half. */
const cut = H => { H.outage = Date.now() + 1500; H.lan.drop(H.guestId); };
async function meet(o = {}) {
  const H = await open('host', null, true), G = await open('guest', o.guest); if (o.before) await o.before(G);
  await click(H, 'Host a game'); await H.locator('.code').first().waitFor({ timeout: 15000 });
  H.code = await H.locator('.code').first().innerText(); await joinWith(G, H.code); await until(G, 'half.state.scene?.id === "opening"', 'the opening'); return [H, G];
}
async function joinWith(G, code) { await click(G, 'Join a game'); await G.locator('#menu input').fill(' ' + code.toLowerCase().replaceAll('-', ' ')); await click(G, 'Join'); }
const room = async (H, G, id = 'rim-2') => { await H.evaluate(id => half.enter(id), id); await until(G, `half.state.room?.id === ${JSON.stringify(id)}`, id); await playing(H, G, id); };
const over = async (...ps) => { for (const p of ps) { await p.lan?.stop(); await p.context().close(); } };

const cases = {
  async 'same network: the game is listed, one press joins, and it comes back after a drop'() {
    const H = await open('host', null, true), G = await open('guest', null, true); await click(G, 'Join a game'); await says(G, 'looking'); await click(H, 'Host a game'); await says(H, 'this game is listed');
    await G.locator('.near button').first().waitFor({ timeout: 8000 }); assert.equal(await G.locator('.near button').count(), 1); assert.ok(await G.evaluate('document.activeElement.closest(".near")'), 'ready to press'); await G.keyboard.press('Enter'); await until(G, 'half.state.scene?.id === "opening"', 'the opening');
    await room(H, G); await walks(H, G); assert.deepEqual(await G.evaluate('halfamap.lan.find()'), [], 'a full game is not offered'); cut(H); await says(G, 'line went quiet'); await playing(H, G, 'coming back'); await over(H, G);
  },
  async 'same network: not listed when the host says so, and the old code stops working'() {
    const H = await open('host', null, true), G = await open('guest', null, true); await click(H, 'Host a game'); await says(H, 'this game is listed'); const old = await H.locator('.code').first().innerText();
    await click(H, 'They cannot join'); await click(H, 'Listed for computers nearby'); await click(H, 'Back'); await until(H, `document.querySelector('.code') && document.querySelector('.code').innerText !== ${JSON.stringify(old)}`, 'a new code'); assert.ok(!(await H.locator('#menu').innerText()).includes('is listed'));
    assert.deepEqual(await G.evaluate('halfamap.lan.find()'), []); await joinWith(G, old); await says(G, 'earlier game'); await over(H, G);
  },
  async 'a whole invitation can be pasted, and joins by itself'() {
    const H = await open('host', null, true), G = await open('guest'); await click(H, 'Host a game'); await H.locator('.code').first().waitFor(); await H.evaluate('navigator.clipboard.writeText = async t => { window.copied = t; }'); await click(H, 'Copy an invitation'); await says(H, 'copied');
    await click(G, 'Join a game'); await G.locator('#menu input').fill((await H.evaluate('window.copied')).replaceAll('\n', ' ')); await until(G, 'half.state.scene?.id === "opening"', 'the opening'); await over(H, G);
  },
  async 'the guest may skip a scene, by pressing twice'() {
    const [H, G] = await meet(); await nap(600); await G.keyboard.press('Space'); await nap(300); assert.equal((await S(H)).scene?.id, 'opening', 'one press is not enough'); await G.keyboard.press('Space');
    await until(G, 'half.state.room?.id === "rim-1"', 'the first room'); await playing(H, G, 'after the scene'); await walks(H, G); await over(H, G);
  },
  async 'pause: either stops both, either starts both'() {
    const [H, G] = await meet(); await room(H, G);
    for (const [a, z] of [[H, G], [G, H]]) for (const by of [a, z]) {
      await a.keyboard.press('Escape'); await says(z, 'your friend pressed pause'); await says(a, 'back to the start'); const t = (await S(H)).room.tick; await nap(400); assert.equal((await S(H)).room.tick, t);
      await click(by, 'Carry on'); await playing(H, G, 'carrying on');
    }
    await G.keyboard.press('Escape'); await click(G, 'Back to the start'); await until(H, 'half.state.room.phase === "caught"', 'being carried home'); await playing(H, G, 'after going back'); await over(H, G);
  },
  async 'drop and return: cut off, closed and started again, while paused, and in a story scene'() {
    const [H, G] = await meet(); await room(H, G); await walks(H, G); const v = JSON.stringify((await S(H)).room.v), mark = await H.evaluate('half.game().s.vars.mine = 77');
    cut(H); await says(G, 'line went quiet'); await says(H, 'dropped out'); let t = (await S(H)).room.tick; await nap(300); assert.equal((await S(H)).room.tick, t, 'the room waits');
    await playing(H, G, 'coming back by itself'); assert.ok((await S(H)).room.tick >= t); assert.equal(await G.evaluate('half.game().s.vars.mine'), mark); await walks(H, G);
    await H.keyboard.press('Escape'); await says(G, 'pressed pause'); cut(H); await says(H, 'dropped out'); await playing(H, G, 'coming back from a pause');
    const ctx = G.context(); await G.close(); await says(H, 'dropped out'); assert.ok((await H.locator('.code').first().innerText()) === H.code); const G2 = await open('guest again', ctx); await joinWith(G2, H.code); await playing(H, G2, 'a fresh start on the guest\'s side'); assert.equal(await G2.evaluate('half.game().s.vars.mine'), mark); assert.equal(JSON.stringify((await S(G2)).room.v), v); await walks(H, G2);
    await H.evaluate('half.enter("epilogue")'); await until(G2, 'half.state.scene?.id === "epilogue"', 'the epilogue'); await nap(700); cut(H); await says(H, 'dropped out'); await until(G2, 'half.net().connected && half.state.scene?.id === "epilogue" && !half.state.menu', 'the scene after returning'); assert.ok(Math.abs((await S(H)).scene.t - (await S(G2)).scene.t) < 1, 'both see the same moment');
    await H.evaluate('half.enter("opening")'); await until(G2, 'half.state.scene?.id === "opening"', 'the opening'); await G2.close(); await says(H, 'dropped out'); await H.evaluate('half.sceneOver()'); await until(H, 'half.state.room?.id === "rim-1"', 'the next room'); await says(H, 'dropped out');
    const G3 = await open('guest once more', ctx); await joinWith(G3, H.code); await playing(H, G3, 'a room that began without them'); await over(H, G3);
  },
  async 'drop and return at a campfire, at the very moment a room changes, and in the middle of a swap'() {
    const [H, G] = await meet(); await room(H, G, 'camp-1'); cut(H); await says(G, 'line went quiet'); await playing(H, G, 'back at the fire'); assert.equal((await S(G)).room.id, 'camp-1'); await walks(H, G);
    cut(H); await H.evaluate('half.enter("fog-1")'); await until(H, '!half.net().connected', 'the drop'); await playing(H, G, 'a new place, straight after a drop'); assert.equal((await S(G)).room.id, 'fog-1');
    await room(H, G); await H.keyboard.press('Escape'); await click(H, 'Swap Pom and Wick'); cut(H); await until(H, '!half.net().connected', 'the drop'); await playing(H, G, 'back after a swap'); assert.deepEqual([(await S(H)).first, (await S(G)).first], ['wick', 'pom']); await walks(H, G);
    await G.keyboard.press('Escape'); await click(G, 'Swap Pom and Wick'); await says(H, 'your friend asks'); cut(H); await says(H, 'dropped out'); await playing(H, G, 'back after asking'); assert.equal((await S(G)).first, 'pom'); await over(H, G);
  },
  async 'after the bell: the same ending for both, and the other way round without starting on one screen'() {
    const [H, G] = await meet(); await H.evaluate('half.state.save.swapped = true; half.state.save.words.push(3); half.enter("epilogue")'); await until(G, 'half.state.scene?.id === "epilogue"', 'the epilogue');
    await H.evaluate('half.sceneOver()'); await until(G, 'half.state.scene?.id === "credits"', 'the credits'); await H.evaluate('half.enter("epilogue")'); await until(G, 'half.state.scene?.id === "epilogue"', 'the epilogue again');
    assert.equal(await G.evaluate('document.querySelector("#sceneCap").textContent'), await H.evaluate('document.querySelector("#sceneCap").textContent'), 'a swapped journey ends the swapped way on both screens');
    await H.evaluate('half.sceneOver()'); await until(H, 'half.state.scene?.id === "credits"', 'the credits'); await H.evaluate('half.sceneOver()'); await says(H, 'you rang the bell'); await says(G, 'the journey is finished'); await click(G, 'All right');
    const was = (await S(H)).first; await click(H, 'The other way round'); await click(H, 'Start again'); await says(H, 'waiting for your friend'); await H.locator('.code').first().waitFor({ timeout: 15000 }); await joinWith(G, await H.locator('.code').first().innerText());
    await until(G, 'half.state.scene?.id === "opening"', 'the opening'); const s = await S(H); assert.notEqual(s.first, was); assert.deepEqual([s.mode, s.save.next, s.save.runs, s.save.swapped, s.save.finished], ['host', 'opening', 1, false, true]);
    await H.evaluate('half.state.save.next = "credits"; half.pause(true)'); await click(H, 'Save and leave'); await click(H, 'Host a game'); await click(H, 'Journey 1'); await says(H, 'this journey is finished'); await over(H, G);
  },
  async 'swapping and skipping: the host just does it, the guest asks'() {
    const [H, G] = await meet(); await room(H, G); assert.deepEqual([(await S(H)).first, (await S(G)).first], ['pom', 'wick']);
    await H.keyboard.press('Escape'); await click(H, 'Swap Pom and Wick'); await until(G, 'half.state.first === "pom"', 'the swap'); await playing(H, G, 'after the swap'); assert.equal((await S(H)).first, 'wick'); await walks(H, G);
    await G.keyboard.press('Escape'); await click(G, 'Swap Pom and Wick'); await says(H, 'your friend asks'); await click(H, 'Keep trying'); await playing(H, G, 'after saying no'); assert.equal((await S(G)).first, 'pom');
    await G.keyboard.press('Escape'); await click(G, 'Swap Pom and Wick'); await says(H, 'your friend asks'); await click(H, 'Swap'); await until(G, 'half.state.first === "wick"', 'the swap back'); await playing(H, G, 'after swapping back');
    await G.keyboard.press('Escape'); await click(G, 'Skip this room'); await click(G, 'Skip it'); await says(H, 'skip this room'); await click(H, 'Keep trying'); await playing(H, G, 'after refusing to skip'); assert.equal((await S(G)).room.id, 'rim-2');
    await G.keyboard.press('Escape'); await click(G, 'Skip this room'); await click(G, 'Skip it'); await says(H, 'skip this room'); await click(H, 'Skip it'); await until(G, 'half.state.room?.id === "rim-3"', 'the next room'); await playing(H, G, 'after skipping');
    await H.keyboard.press('Escape'); await click(H, 'Skip this room'); await click(H, 'Skip it'); await until(G, 'half.state.room?.id === "rim-4"', 'the room after'); await playing(H, G, 'after the host skipped'); assert.deepEqual((await S(H)).save.skipped, ['rim-2', 'rim-3']);
    await until(G, 'half.saves.load(1).then(l => l.save?.skipped.length === 2)', 'the guest\'s copy'); await over(H, G);
  },
  async 'the guest\'s copy never lands on a journey of their own; the host leaving is said'() {
    const own = async p => { await p.evaluate(async () => { const s = half.saves.fresh(1, 'reed-2'); s.words = [1, 2, 3]; s.done = ['opening', 'rim-1']; await half.saves.save(s); }); await p.reload(); await p.waitForFunction('window.__ready'); };
    const [H, G] = await meet({ before: own }); await room(H, G); await H.evaluate(() => { const v = half.state.save; v.words.push(5); half.sceneOver(); half.game().s.phase = 'done'; }); await until(G, 'half.state.room?.id === "rim-3"', 'the next room'); await nap(500);
    let l = await G.evaluate('half.saves.list()'); assert.equal(l[0].save.next, 'reed-2'); assert.equal(l[1].save.next, 'rim-3'); assert.ok(l[1].save.words.includes(5)); assert.equal(l[2].state, 'empty'); assert.equal(l[1].save.created, (await S(H)).save.created);
    // Further along with the same journey than the host: theirs is left alone, and the host's goes beside it.
    await G.evaluate(async () => { const s = (await half.saves.load(2)).save; s.done.push('bell-1'); s.next = 'bell-2'; await half.saves.save(s); }); await H.evaluate(() => { half.game().s.phase = 'done'; }); await until(G, 'half.state.room?.id === "rim-4"', 'one more room'); await nap(500);
    l = await G.evaluate('half.saves.list()'); assert.equal(l[1].save.next, 'bell-2'); assert.equal(l[2].save.next, 'rim-4');
    await H.keyboard.press('Escape'); await click(H, 'Save and leave'); await says(G, 'your friend has gone'); assert.equal((await S(G)).scene?.id, 'title'); await until(H, 'half.state.scene?.id === "title"', 'the title'); l = await H.evaluate('half.saves.load(1)'); assert.equal(l.save.next, 'rim-4'); await over(H, G);
  },
  async 'a stranger\'s flood of journeys takes one place, not three'() {
    const [H, G] = await meet(); await H.evaluate('for (let n = 0; n < 5; n++) half.net().sendApp({ a: "save", save: { ...half.state.save, created: 100 + n } })'); await nap(800);
    assert.deepEqual((await G.evaluate('half.saves.list()')).map(l => l.state), ['ok', 'empty', 'empty']); await over(H, G);
  },
  async 'both leave, and carry on later on the other computer, each with the same friend'() {
    const [H, G] = await meet(); await room(H, G); await H.evaluate(() => { half.game().s.phase = 'done'; }); await until(G, 'half.state.room?.id === "rim-3"', 'the next room'); await playing(H, G, 'rim-3'); await nap(300);
    const c = G.context(); await H.keyboard.press('Escape'); await click(H, 'Save and leave'); await says(G, 'your friend has gone'); await G.close(); const H2 = await open('the other host', c, true);
    await H2.evaluate(async () => { for (const n of [1, 2, 3]) { const t = localStorage.getItem('halfamap/slot' + n); if (t) localStorage.setItem('desk/slot' + n, t); } const t = localStorage.getItem('halfamap/settings'); if (t) localStorage.setItem('desk/settings', t); }); await H2.reload(); await H2.waitForFunction('window.__ready');
    await click(H2, 'Host a game'); await click(H2, 'Journey 1'); await H2.locator('.code').first().waitFor(); await joinWith(H, await H2.locator('.code').first().innerText()); await playing(H2, H, 'the other way about');
    assert.equal((await S(H)).room.id, 'rim-3'); assert.deepEqual([(await S(H2)).first, (await S(H)).first], ['wick', 'pom'], 'each has the friend they had');
    await H2.evaluate(() => { half.game().s.phase = 'done'; }); await until(H, 'half.state.room?.id === "rim-4"', 'onward'); await nap(400); const l = await H.evaluate('half.saves.list()'); assert.equal(l[0].save.next, 'rim-4'); assert.equal(l[1].state, 'empty'); await over(H2, H);
  },
  async 'an invitation given up on cannot spoil the next one'() {
    const H = await open('host'), begin = async () => { await click(H, 'Host a game'); await says(H, 'stop waiting'); };
    H.meeting = () => {}; await begin(); await click(H, 'Stop waiting'); H.meeting = ws => ws.send('{"type":"OPEN"}'); await begin(); await H.locator('.code').first().waitFor(); const code = await H.locator('.code').first().innerText();
    await nap(12500); assert.equal(await H.locator('.code').first().innerText({ timeout: 1000 }).catch(() => ''), code, 'the code is still there when the first try fails'); await over(H);
  },
  async 'the guest leaves, and connecting by hand brings them back to the same room'() {
    const H = await open('host'), G = await open('guest');
    const byHand = async (first) => {
      if (first) { await click(H, 'Host a game'); await click(H, 'They cannot join'); await click(H, 'Connect by hand'); } else await click(H, 'Connect by hand again');
      await click(G, 'Join a game'); await click(G, 'I cannot join'); await click(G, 'Connect by hand'); const t = H.locator('textarea'), u = G.locator('textarea'); await t.first().waitFor(); await u.first().fill(await t.first().inputValue()); await click(G, 'Make my reply');
      await until(G, 'document.querySelectorAll("textarea")[1]?.value.length > 40', 'a reply'); await t.nth(1).fill(await u.nth(1).inputValue()); await click(H, 'Connect');
    };
    await byHand(true); await until(G, 'half.state.scene?.id === "opening"', 'the opening'); await room(H, G); await H.evaluate('half.game().s.vars.mine = 5'); await G.keyboard.press('Escape'); await click(G, 'Leave'); await says(H, 'dropped out'); await until(G, 'half.state.scene?.id === "title"', 'the title');
    await byHand(false); await playing(H, G, 'by hand again'); assert.equal(await G.evaluate('half.game().s.vars.mine'), 5); await over(H, G);
  },
  async 'an ill-meaning friend can say anything and change nothing'() {
    const [H, G] = await meet(); await room(H, G); const junk = `(() => { const evil = '<img src=x onerror="window.pwned=1">', big = 'x'.repeat(3900), vals = [null, true, -1, 1e14, 1.5, '', evil, 'opening', 'constructor', '__proto__', [], {}, [evil], { a: evil }, Array(300).fill(big.slice(0, 100))], out = [];
      for (const a of ['skip', 'swap', 'skiproom', 'scene', 'save', 'word', 'bye2', 'wait', evil, 7, null]) for (const v of vals) out.push({ a, id: v, t: v, w: v, text: v, save: v });
      for (const k of ['next', 'done', 'skipped', 'words', 'keepsakes', 'name', 'created', 'updated', 'seconds', 'runs', 'finished']) for (const v of vals) out.push({ a: 'save', save: { v: 1, slot: 1, created: 5, updated: 9, next: 'rim-1', done: [], skipped: [], words: [1], keepsakes: [], swapped: false, finished: false, runs: 0, seconds: 0, [k]: v } });
      return out; })()`;
    const own = JSON.stringify(await G.evaluate('half.saves.load(1)')), hostSave = JSON.stringify((await S(H)).save);
    for (const [from, to] of [[G, H], [H, G]]) { const n = await from.evaluate(`(async () => { const l = ${junk}; for (const o of l) { half.net().sendApp(o); await new Promise(r => setTimeout(r, 6)); } return l.length; })()`); assert.ok(n > 300); await nap(800); assert.equal(await to.evaluate('window.pwned ?? document.querySelectorAll("img").length'), 0); assert.ok(await to.evaluate('half.net().connected'), 'still connected'); }
    assert.equal(JSON.stringify((await S(H)).save), hostSave, 'the host\'s journey is untouched'); assert.equal((await S(H)).room.id, 'rim-2'); assert.equal(await G.evaluate('JSON.stringify((await half.saves.load(1)))'.replace('JSON', '(async () => JSON') + ')()'), own, 'the guest\'s first copy is untouched');
    for (const s of (await G.evaluate('half.saves.list()')).slice(1)) assert.ok(s.state === 'empty' || s.save && s.save.done.every(x => /^[\w-]+$/.test(x)) && !/[<>]/.test(s.save.name ?? ''));
    if (await H.evaluate('half.state.menu')) await click(H, 'Keep trying'); await room(H, G, 'rim-3'); await walks(H, G);
    // A picture that cannot be drawn ends the call rather than leaving a frozen screen, and coming back puts it right.
    const quiet = errors.length; await G.evaluate('(() => { const v = half.view, was = v.draw; v.draw = () => { throw new Error("cannot draw this"); }; setTimeout(() => { v.draw = was; }, 2500); })()'); await says(G, 'line went quiet'); await nap(2500); await playing(H, G, 'after a broken picture'); errors.length = quiet; await walks(H, G);
    // A journey pointing at no such place still opens.
    await H.evaluate('half.state.save.next = "constructor", half.net().sendApp({ a: "save", save: half.state.save })'); await nap(400); const slot = await G.evaluate('half.saves.list().then(l => l.find(x => x.save?.next === "constructor")?.save.slot)'); assert.ok(slot, 'the odd copy arrived');
    const G4 = await open('guest later', G.context()); await G4.evaluate(n => half.begin(n), slot); await nap(300); assert.ok((await S(G4)).room ?? (await S(G4)).scene, 'a journey with nowhere to go'); await G4.close();
    // Things no honest copy sends end the call, politely.
    await G.evaluate('half.net().sendApp({ a: "x", deep: JSON.parse("[".repeat(40) + "]".repeat(40)) })'); await says(H, 'dropped out'); await over(H, G);
  },
};
let bad = 0;
for (const [name, f] of Object.entries(cases)) {
  if (only && !name.includes(only)) continue; const t = Date.now(), n = errors.length; let e = null; try { await f(); } catch (x) { e = x; } const new_ = errors.slice(n); if (!e && new_.length) e = new Error(new_.slice(0, 3).join(' | '));
  console.log(`${e ? 'FAIL' : 'ok  '} ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)${e ? '\n     ' + String(e.message).slice(0, 700) + ' ' + (e.stack?.match(/online\.mjs:\d+:\d+/g) ?? []).join(' ') : ''}`); if (e) { bad++; for (const c of b.contexts()) await c.close().catch(() => {}); }
}
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
