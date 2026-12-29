'use strict';
/** Same-network play: a small socket server that exists only while someone is hosting. Knows nothing about the game. */
const { networkInterfaces } = require('node:os');
const { timingSafeEqual } = require('node:crypto');
const { WebSocketServer } = require('ws');

const PORTS = Array.from({ length: 16 }, (_, i) => 47810 + i);      // the short codes in src/net/codes.ts rely on these
const MAX = 32 * 1024, PENDING = 8, GUESTS = 2, WRONG = 20;          // two guests only while one replaces its own ghost
const VIRTUAL = /docker|veth|virbr|vmnet|vmware|virtualbox|vbox|hyper-v|vethernet|wsl|br-|tailscale|zerotier|tun|tap/i;

/** This computer's addresses, the likeliest home network first. */
function addresses() {
  const out = [];
  for (const [name, list] of Object.entries(networkInterfaces())) for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) out.push({ name, address: a.address });
  const rank = a => (VIRTUAL.test(a.name) ? 10 : 0) + (a.address.startsWith('192.168.') ? 0 : a.address.startsWith('10.') ? 1 : a.address.startsWith('172.') ? 2 : a.address.startsWith('169.254.') ? 8 : 4);
  return out.sort((a, b) => rank(a) - rank(b));
}
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

function createLan(emit) {
  let server = null, guests = new Map(), next = 1, wrong = 0;
  const listen = port => new Promise((done, bad) => {
    const s = new WebSocketServer({ port, host: '0.0.0.0', path: '/half-a-map', maxPayload: MAX, perMessageDeflate: false, clientTracking: true, verifyClient: () => wrong < WRONG && s.clients.size < PENDING });
    s.once('listening', () => done(s)); s.once('error', bad);
  });
  function meet(ws, key) {
    let id = 0, tokens = 900, at = Date.now();
    const late = setTimeout(() => ws.close(4003), 6000);
    ws.on('error', () => {});
    ws.on('close', () => { clearTimeout(late); if (id) { guests.delete(id); emit({ t: 'close', id }); } });
    ws.on('message', (data, binary) => {
      const now = Date.now(); tokens = Math.min(900, tokens + (now - at) * .24); at = now;
      if (binary || --tokens < 0) return ws.terminate();
      const text = data.toString();
      if (id) return emit({ t: 'text', id, text });
      if (/^P\d{1,9}$/.test(text)) return;                          // a heartbeat may come before the greeting
      let o = null; try { o = JSON.parse(text); } catch { /* not ours */ }
      if (!o || typeof o.hi !== 'number' || !same(o.key, key)) { wrong++; setTimeout(() => wrong--, 60_000).unref(); return ws.close(4001); }
      if (guests.size >= GUESTS) return ws.close(4002);
      clearTimeout(late); id = next++; guests.set(id, ws);
      emit({ t: 'open', id }); emit({ t: 'text', id, text });
    });
  }
  const api = {
    async start(key) {
      await api.stop();
      for (const port of [...PORTS, 0]) {
        try { server = await listen(port); break; } catch (e) { if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') return { error: 'This computer would not let the game listen for your friend.' }; }
      }
      if (!server) return { error: 'This computer would not let the game listen for your friend.' };
      wrong = 0; server.on('connection', ws => meet(ws, key)); server.on('error', () => {});
      return { port: server.address().port, addresses: addresses() };
    },
    async stop() { const s = server; server = null; if (!s) return; for (const c of s.clients) c.terminate(); guests.clear(); await new Promise(r => s.close(() => r())); },
    send(id, text) { const ws = guests.get(id); if (ws && ws.readyState === 1) { if (ws.bufferedAmount > 4 << 20) return ws.terminate(); ws.send(text); } },
    /** Its place is free at once: a line that has gone dead never says goodbye, and the friend behind it is already knocking again. */
    drop(id) { const ws = guests.get(id); if (!ws) return; guests.delete(id); ws.close(1000); setTimeout(() => ws.terminate(), 1000).unref(); },
  };
  return api;
}
module.exports = { createLan, addresses };
