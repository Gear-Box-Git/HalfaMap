// The menus, controls and saves of the built game, by real key presses and pretend controllers. Run `npm run build` first.
// `#drive` is used to look at the game's state and to jump to a room, never to press anything.
import { createRequire } from 'node:module'; import { existsSync, mkdirSync, readFileSync } from 'node:fs'; import http from 'node:http'; import { execFileSync } from 'node:child_process'; import assert from 'node:assert/strict';
if (!existsSync('dist/web/game.js')) { console.error('Run npm run build first.'); process.exit(1); }
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright')); }
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => { try { const u = q.url.split('?')[0], f = readFileSync('dist/web' + (u === '/' ? '/index.html' : u)); r.setHeader('content-type', types[u === '/' ? 'html' : u.split('.').pop()] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const nap = ms => new Promise(r => setTimeout(r, ms)), browser = await chromium.launch(), troubles = []; let failed = 0, page = null;

const PADS = () => {
  window.pads = [null, null, null, null]; navigator.getGamepads = () => window.pads;
  window.plug = (i, id = 'Xbox') => { window.pads[i] = { index: i, id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; };
  window.button = (i, b, on) => { window.pads[i].buttons[b] = { pressed: on, value: on ? 1 : 0 }; };
};
async function open(w = 1024, h = 640) {
  const c = await browser.newContext({ viewport: { width: w, height: h } }), p = page = await c.newPage();
  await p.routeWebSocket(/peerjs/, ws => ws.close()); p.on('pageerror', e => troubles.push(e.message)); p.on('console', m => { if (m.type() === 'error') troubles.push(m.text()); }); p.on('dialog', d => d.accept());
  await p.addInitScript(PADS); await p.goto(`http://localhost:${srv.address().port}/#drive`); await p.waitForFunction('window.__ready');
  const g = {
    p, is: e => p.waitForFunction(e, null, { timeout: 8000, polling: 40 }), get: e => p.evaluate(e),
    async keys(...k) { for (const x of k) { await p.keyboard.press(x); await nap(45); } },
    async hold(k, ms) { await p.keyboard.down(k); await nap(ms); await p.keyboard.up(k); await nap(50); },
    async pad(i, b) { await p.evaluate(([i, b]) => window.button(i, b, true), [i, b]); await nap(70); await p.evaluate(([i, b]) => window.button(i, b, false), [i, b]); await nap(70); },
    at: () => p.evaluate(() => { const c = document.activeElement?.cloneNode(true); c?.querySelectorAll('small').forEach(e => e.remove()); return c?.textContent ?? ''; }),
    /** Walk the focus to a button with one key, as a person without a mouse would. */
    async to(name, key = 'ArrowDown') { for (let n = 0; n < 45; n++) { if ((await g.at()).startsWith(name)) return; await g.keys(key); } assert.fail(`cannot reach “${name}” with ${key}, stopped at “${await g.at()}”`); },
    async pick(...names) { for (const n of names) { await g.to(n, 'Tab'); await g.keys('Enter'); await nap(60); } },
    async room(id) { await g.get(`half.enter(${JSON.stringify(id)})`); await g.is(`half.state.room?.id === ${JSON.stringify(id)} && half.state.room.tick > 5`); },
  };
  return g;
}
async function check(name, f) { const t = Date.now(); try { await f(); console.log(`ok    ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`); } catch (e) { failed++; mkdirSync('shots', { recursive: true }); await page?.screenshot({ path: `shots/ui-${name.replace(/\W+/g, '-')}.png` }).catch(() => {}); console.log(`FAIL  ${name}: ${e.message}`); } await page?.context().close(); }

await check('keyboard: launch to playing, and the controls', async () => {
  const g = await open(), t = Date.now(); assert.match(await g.at(), /^Play/); await g.keys('Enter'); assert.match(await g.at(), /^Begin/); await g.keys('Enter'); await g.is('half.state.scene?.id === "opening"'); await nap(100); await g.keys('Enter', 'Enter');
  await g.is('half.state.room?.tick > 5'); assert.ok(Date.now() - t < 8000, 'skipping straight in takes seconds');
  const legend = await g.get('document.querySelector(".pom .keys").textContent + document.querySelector(".wick .keys").textContent'); for (const k of ['AD', 'W hop', 'F hum', '←→', '↑ hop']) assert.ok(legend.includes(k), `legend shows ${k}: ${legend}`);
  const x = await g.get('[half.game().s.pom.x, half.game().s.wick.x]'); await g.p.keyboard.down('d'); await g.p.keyboard.down('ArrowRight'); await nap(300); await g.p.keyboard.up('d'); await g.p.keyboard.up('ArrowRight'); const y = await g.get('[half.game().s.pom.x, half.game().s.wick.x]'); assert.ok(y[0] > x[0] + .3 && y[1] > x[1] + .3, 'both friends walk at once');
  await g.room('rim-2'); await g.p.keyboard.down('g'); await g.p.keyboard.down('w'); await nap(120); await g.p.keyboard.up('w'); await nap(30); await g.p.keyboard.up('g'); await nap(60);
  assert.equal(await g.get('half.game().s.fx.filter(f => f.t === "note").map(f => f.v).join()'), '3', 'a high note stays high when "up" is let go first'); assert.ok(await g.get('half.game().s.pom.ground'), 'and does not hop');
  await nap(300); await g.p.keyboard.down('f'); await nap(950); assert.ok(await g.get('document.querySelectorAll(".pom .chip")[2].classList.contains("on") && !!document.querySelector(".pom .aside.on kbd")'), 'shout and its way out are shown first'); await g.p.keyboard.down('s'); await nap(50); await g.p.keyboard.up('f'); await g.p.keyboard.up('s'); await nap(60);
  assert.equal(await g.get('half.game().s.fx.filter(f => f.t === "voice").length'), 0, 'a shout can be swallowed'); await nap(200); await g.hold('f', 90); assert.equal(await g.get('half.game().s.fx.filter(f => f.t === "voice").map(f => f.v).join()'), '0', 'a tap hums');
  await g.p.keyboard.down('Period'); const a = await g.get('half.game().s.wick.aim'); await g.hold('ArrowUp', 350); const b = await g.get('half.game().s.wick.aim'); assert.ok(b < a - .1, 'up tilts the beam'); await g.p.mouse.move(700, 500); await nap(120); assert.ok(await g.get('half.game().s.wick.aim') !== b, 'the mouse aims it'); await g.p.keyboard.up('Period');
});
await check('pause, restart, skip, focus loss, quit and continue', async () => {
  const g = await open(); await g.keys('Enter', 'Enter'); await nap(150); await g.keys('Enter', 'Enter'); await g.is('half.state.room?.id === "rim-1" && half.state.room.tick > 5'); await g.get('window.dispatchEvent(new Event("blur"))'); await g.is('half.state.paused'); await g.keys('Enter'); await g.is('!half.state.paused');
  await g.keys('Escape'); await g.is('half.state.paused'); const t = Date.now(); await g.pick('Start this room again'); await g.is('half.state.room?.tick > 1 && half.state.room.tick < 60 && !half.state.paused'); assert.ok(Date.now() - t < 2000, `restart took ${Date.now() - t} ms`);
  await g.keys('Escape'); await g.pick('Skip this room', 'Skip it'); await g.is('half.state.room?.id === "rim-2"'); await nap(100);
  await g.p.reload(); await g.p.waitForFunction('window.__ready'); assert.match(await g.at(), /^Continue/, 'closing mid-room keeps the journey'); await g.keys('Enter', 'Enter'); assert.match(await g.at(), /^Continue the journey/); await g.keys('Enter'); await g.is('half.state.room?.id === "rim-2"');
  assert.deepEqual(await g.get('half.state.save.skipped'), ['rim-1']); await g.keys('Escape'); await g.pick('Save and leave'); await g.is('half.state.scene?.id === "title" && half.state.menu');
});
await check('two controllers, one unplugged, another taking over', async () => {
  const g = await open(); await g.get('window.plug(0); window.plug(1, "DualSense 054c")'); await nap(80); await g.pad(0, 0); const cards = await g.get('document.querySelector(".cards").textContent'); assert.ok(cards.includes('A hop') && cards.includes('✕ hop'), cards); await g.pad(1, 0); await g.is('half.state.scene?.id === "opening"'); await nap(100); await g.pad(0, 0); await g.pad(1, 0); await g.is('half.state.room?.tick > 5');
  const x = await g.get('half.game().s.wick.x'); await g.get('window.pads[1].axes[0] = 1'); await nap(250); await g.get('window.pads[1].axes[0] = 0'); assert.ok(await g.get('half.game().s.wick.x') > x + .3);
  await g.get('window.pads[1] = null'); await g.is('half.state.paused'); assert.match(await g.get('document.querySelector("#menu").textContent'), /Player 2’s controller/); await g.pad(0, 1); assert.ok(await g.get('half.state.paused'), 'still waiting for player 2');
  await g.get('window.plug(2, "Pro Controller 057e")'); await nap(120); await g.pad(2, 0); await g.is('!half.state.paused'); assert.ok(await g.get('half.game().s.wick.ground'), 'the button that carried on did not also hop'); assert.equal(await g.get('half.ctl.devices.join()'), 'pad0,pad2');
  await g.pad(0, 9); await g.is('half.state.paused'); await g.pad(0, 13); await g.pad(0, 1); await g.is('!half.state.paused');
});
await check('one look for each stretch between campfires', async () => {
  const g = await open(), look = async () => { await g.get('Object.assign(half.game().s.wick, { x: half.game().s.pom.x + 1, y: half.game().s.pom.y })'); await g.p.keyboard.down('r'); await g.p.keyboard.down(','); await nap(700); await g.p.keyboard.up('r'); await g.p.keyboard.up(','); return g.get('half.game().s.lean > 4'); };
  await g.keys('Enter', 'Enter'); await g.room('rim-2'); assert.ok(await look()); await g.room('rim-4'); assert.ok(!await look(), 'used up, and the next room knows');
  await g.p.reload(); await g.p.waitForFunction('window.__ready'); assert.ok(await g.p.evaluate(async () => (await half.saves.load(1)).save.leaned), 'starting again does not bring it back');
  await g.keys('Enter', 'Enter', 'Enter'); await g.is('half.state.save'); await g.room('camp-1'); await g.get('void (half.game().s.phase = "done")'); await g.is('half.state.room?.id === "reed-1" && half.state.room.tick > 5'); assert.ok(await look(), 'a campfire gives another');
});
await check('alone: switching, holding on, badges', async () => {
  const g = await open(); await g.keys('Enter'); await g.to('Players', 'ArrowDown'); await g.keys('ArrowRight'); await g.to('Begin', 'ArrowUp'); await g.keys('Enter'); await g.is('half.state.mode === "solo"'); await g.room('rim-4');
  await g.p.keyboard.down('d'); await g.is('!!document.querySelector(".pom .badge.on")'); await g.p.keyboard.up('d'); assert.equal(await g.get('document.querySelector(".pom .badge").textContent'), 'Euse'); await nap(200);
  await g.p.keyboard.down('e'); await nap(120); await g.keys('Tab'); await g.p.keyboard.up('e'); await nap(80); assert.equal(await g.get('document.querySelector(".pom .aside.on")?.textContent'), 'still holding on'); assert.ok(await g.get('half.game().all("lever").some(l => l.on)')); await g.hold('d', 200); assert.ok(await g.get('half.game().all("lever").some(l => l.on)'), 'and goes on holding'); await g.keys('Tab'); await nap(80); assert.ok(!await g.get('half.game().all("lever").some(l => l.on)'), 'until switched back');
});
await check('changing keys reaches the game and its legend', async () => {
  const g = await open(); await g.pick('Settings', 'Change the controls', 'Keyboard, left side', 'Hum louder'); await nap(200); await g.keys('KeyT'); assert.match(await g.at(), /T$/); await g.keys('Enter'); await nap(200); await g.keys('F5'); assert.match(await g.get('document.querySelector(".page").textContent'), /belongs to the computer/);
  await g.keys('Escape'); await g.pick('Check the keyboard'); await g.p.keyboard.down('a'); await g.p.keyboard.down('ArrowLeft'); await nap(120); assert.equal(await g.get('document.querySelector(".check").textContent'), 'A←'); await g.p.keyboard.up('a'); await g.p.keyboard.up('ArrowLeft'); await g.keys('Escape', 'Escape', 'Escape');
  await g.p.reload(); await g.p.waitForFunction('window.__ready'); await g.pick('Play', 'Begin'); await g.room('rim-1'); assert.match(await g.get('document.querySelector(".pom .keys").textContent'), /T hum/); await g.hold('t', 90); assert.equal(await g.get('half.game().s.fx.filter(f => f.t === "voice").length'), 1);
});
await check('saves: copy, erase, restore, damage, finished rooms', async () => {
  const g = await open(), seed = (n, o) => g.p.evaluate(async ([n, o]) => { await half.saves.save({ ...half.saves.fresh(n, 'rim-3'), words: [1, 2], done: ['opening', 'rim-1', 'rim-2'], ...o }); }, [n, o]), again = async () => { await g.p.reload(); await g.p.waitForFunction('window.__ready'); };
  await seed(1, {}); await again(); await g.pick('Continue', 'Manage journeys', 'Journey 1: copy'); const text = await g.p.locator('textarea').inputValue(); assert.match(text, /^HALFAMAP1 /); await g.keys('Escape'); await g.pick('Journey 1: erase'); assert.match(await g.at(), /^Keep it/, 'the safe choice is first'); await g.pick('Erase'); await g.is('half.state.listed[0] === "empty"');
  await g.pick('Restore from text'); await g.p.locator('textarea').fill(text.slice(0, -3)); await g.pick('Restore'); assert.match(await g.get('document.querySelector(".page").textContent'), /not complete/); await g.p.locator('textarea').fill(text); await g.pick('Restore'); await g.is('half.state.listed[0] === "ok"');
  await seed(1, { next: 'rim-4' }); await g.get('localStorage.setItem("halfamap/slot1", localStorage.getItem("halfamap/slot1").slice(0, -9))'); await again(); await g.keys('Enter'); assert.match(await g.get('document.querySelector(".page").textContent'), /was damaged/);
  await g.get('localStorage.setItem("halfamap/slot1.bak", "junk")'); await again(); await g.keys('Enter'); assert.match(await g.get('document.querySelector(".page").textContent'), /Both copies/, 'told even when nothing can be continued'); await g.keys('Escape');
  await seed(2, { next: 'credits', finished: true }); await again(); await g.pick('Continue', 'Journey 2', 'Choose a room', 'The Pipe Gate'); await g.is('half.state.room?.id === "rim-2"'); await g.keys('Escape'); await g.pick('Skip this room', 'Skip it'); await g.is('half.state.menu && !half.state.room'); assert.match(await g.get('document.querySelector(".page").textContent'), /Choose a room/); await nap(100);
  const s = await g.p.evaluate(async () => (await half.saves.load(2)).save); assert.equal(s.next, 'credits'); assert.deepEqual(s.skipped, [], 'a visit does not undo what was done'); assert.ok(s.finished); await g.pick('The Pipe Gate'); await g.is('half.state.save?.slot === 2 && half.state.room?.id === "rim-2"');
});
await check('largest text at 1024 × 640: nothing cut off, focus always somewhere', async () => {
  const g = await open(); await g.pick('Settings'); await g.to('Text size'); await g.keys('ArrowRight', 'ArrowRight');
  const look = async name => { await nap(80); assert.deepEqual(await g.p.evaluate(() => { const out = [], P = document.querySelector('.page'), R = P.getBoundingClientRect(); if (R.right > innerWidth + 1 || P.scrollWidth > P.clientWidth + 1) out.push('too wide'); for (const e of P.querySelectorAll('.item,.pick,.label,.card,.tile')) if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') out.push('cut: ' + e.textContent); if (!P.contains(document.activeElement)) out.push('no focus'); return out; }), [], name); };
  await look('settings'); await g.pick('Change the controls'); await look('controls'); await g.pick('Keyboard, right side'); await look('keys'); await g.keys('Escape'); await g.pick('Controllers'); await look('pads'); await g.keys('Escape', 'Escape', 'Escape'); await look('title'); await g.pick('Host a game'); await look('hosting'); await g.pick('They cannot join'); await look('they cannot join'); await g.keys('Escape'); await g.pick('Stop waiting'); await g.pick('Join a game'); await look('joining'); await g.pick('I cannot join'); await look('I cannot join'); await g.keys('Escape', 'Escape');
  await g.pick('Play'); await look('who is who'); await g.pick('Begin'); await g.room('rim-1'); await g.keys('Escape'); await look('pause'); for (const n of ['A hint', 'Which button', 'Phrasebook', 'Keepsakes']) { await g.pick(n); await look(n); await g.keys('Escape'); }
});
await browser.close(); srv.close(); if (troubles.length) { failed++; console.log('Errors in the page:', troubles); } process.exit(failed ? 1 : 0);
