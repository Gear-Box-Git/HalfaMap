'use strict';
/** `--smoke`: does this very build start, save, and play over a socket? Used on the finished zips. */
const fs = require('node:fs');

/** Runs in the page, with nothing but what the page has. */
const inPage = async () => {
  const b = window.halfamap, r = {}, limit = (p, what, ms = 8000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(what + ' took too long')), ms))]);
  r.isolated = typeof require === 'undefined' && typeof process === 'undefined';
  const text = 'smoke ' + Math.random(); await b.files.write('slot3', text); r.save = await b.files.read('slot3') === text; await b.files.remove('slot3'); r.save &&= await b.files.read('slot3') === null;
  const events = []; let wake = () => {}; b.lan.on(e => { events.push(e); wake(); }); const event = f => limit((async () => { for (;;) { const e = events.find(f); if (e) return e; await new Promise(k => wake = k); } })(), 'LAN event');
  const s = await b.lan.start(4242, true); r.addresses = s.addresses; r.port = s.port;
  const visit = async address => {
    events.length = 0;
    const ws = new WebSocket(`ws://${address}:${s.port}/half-a-map`), got = new Promise(k => ws.onmessage = e => k(e.data));
    await limit(new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no answer from ' + address)); }), 'LAN join');
    ws.send(JSON.stringify({ hi: 1, key: 4242, me: 'smoke' })); const e = await event(e => e.t === 'open'); await event(e => e.t === 'text');
    b.lan.send(e.id, '{"hello":1}'); const ok = await limit(got, 'LAN reply') === '{"hello":1}'; ws.close(); await event(e => e.t === 'close'); return ok;
  };
  r.lan = await visit('127.0.0.1');
  if (s.addresses[0]) r.lanByAddress = await visit(s.addresses[0].address).catch(e => e.message);     // told, not required: a build machine may have a strict firewall
  r.found = (await b.lan.find()).some(g => g.port === s.port && g.key === 4242);
  await b.lan.stop();
  r.escape = await fetch('https://example.com/').then(() => 'reached the web', () => 'blocked'); try { r.eval = new Function('return "allowed"')(); } catch { r.eval = 'blocked'; }
  if (typeof window.__selftest === 'function') r.selftest = await limit(Promise.resolve(window.__selftest()), 'self test', 60000);
  return r;
};

module.exports = async ({ app, win, problems, out }) => {
  const started = Date.now(); let result;
  const give = setTimeout(() => finish({ error: 'ran out of time' }), 90000);
  const finish = r => {
    clearTimeout(give);
    const uncaught = problems.filter(p => /^Uncaught|^preload:|^page gone/.test(p));
    const ok = !r.error && r.ready === true && r.isolated && r.save === true && r.lan === true && r.found === true && r.escape === 'blocked' && r.eval === 'blocked' && (r.selftest === undefined || r.selftest?.ok === true) && !uncaught.length;
    const text = JSON.stringify({ ok, version: app.getVersion(), electron: process.versions.electron, platform: process.platform, packaged: app.isPackaged, ms: Date.now() - started, ...r, problems }, null, 2);
    if (typeof out === 'string') fs.writeFileSync(out, text + '\n');
    console.log(text); app.exit(ok ? 0 : 1);
  };
  try {
    let ready = false;
    while (!ready && Date.now() - started < 45000) { ready = await win.webContents.executeJavaScript('window.__ready === true').catch(() => false); if (!ready) await new Promise(r => setTimeout(r, 100)); }
    if (!ready) return finish({ ready, error: 'the game never said it was ready' });
    result = await win.webContents.executeJavaScript(`(${inPage})()`);
    finish({ ready, ...result });
  } catch (e) { finish({ ready: true, error: String(e?.message ?? e) }); }
};
