'use strict';
/** Same-network play: a small socket server that exists only while someone is hosting. Knows nothing about the game. */
const { networkInterfaces, hostname } = require('node:os');
const dgram = require('node:dgram');
const { timingSafeEqual } = require('node:crypto');
const { WebSocketServer } = require('ws');

const PORTS = Array.from({ length: 16 }, (_, i) => 47810 + i);      // the short codes in src/net/codes.ts rely on these
const MAX = 32 * 1024, PENDING = 8, GUESTS = 2, WRONG = 20;          // two guests only while one replaces its own ghost
const VIRTUAL = /docker|veth|virbr|vmnet|vmware|virtualbox|vbox|hyper-v|vethernet|wsl|br-|tailscale|zerotier|tun|tap/i;

/**
 * Finding a game on the same network without a code. The joining side calls out on a few UDP ports and hosts answer it alone, so
 * only the host's firewall has to allow anything. An answer holds what the join code holds. A call is never shorter than an
 * answer, and only near addresses are answered, so nobody can use this to bounce traffic.
 */
const DOORS = [47826, 47827, 47828, 47829], CALL = 'half-a-map?', SIZE = 200;
const near = ip => { const [a, b] = ip.split('.').map(Number); return a === 10 || a === 127 || a === 192 && b === 168 || a === 172 && b >= 16 && b < 32 || a === 169 && b === 254 || a === 100 && b >= 64 && b < 128 || a === 25 || a === 26; };
const plain = s => String(s).replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 24);
/** Answers calls for as long as `answer()` has something to say. */
async function doorbell(answer) {
  for (const port of DOORS) {
    const s = dgram.createSocket('udp4');
    const ok = await new Promise(r => { s.once('error', () => r(false)); s.bind(port, '0.0.0.0', () => r(true)); });
    if (!ok) { try { s.close(); } catch { /* never opened */ } continue; }
    let tokens = 40; const more = setInterval(() => { tokens = Math.min(40, tokens + 10); }, 1000); more.unref();
    s.on('error', () => {});
    s.on('message', (m, from) => {
      if (m.length < SIZE || m.length > SIZE * 2 || !m.toString().startsWith(CALL) || !near(from.address) || tokens < 1) return;
      const a = answer(); if (!a) return; tokens--;
      const text = Buffer.from(JSON.stringify({ game: 'half-a-map', ...a })); if (text.length <= SIZE) s.send(text, from.port, from.address, () => {});
    });
    return () => { clearInterval(more); try { s.close(); } catch { /* closed already */ } };
  }
  return () => {};                                                    // every door is taken: codes still work
}
/** Every game waiting on this network right now, each once. */
function find(ms = 900) {
  return new Promise(done => {
    const s = dgram.createSocket('udp4'), found = new Map();
    const end = () => { try { s.close(); } catch { /* closed already */ } done([...found.values()]); };
    s.on('error', () => {});
    s.on('message', (m, from) => {
      if (m.length > SIZE || found.size >= 8 || !near(from.address)) return;
      let o = null; try { o = JSON.parse(m.toString()); } catch { return; }
      if (o?.game !== 'half-a-map' || !Number.isInteger(o.port) || o.port < 1 || o.port > 65535 || !Number.isInteger(o.key) || o.key < 0 || o.key >= 2 ** 20) return;
      const was = found.get(o.key + ':' + o.port); if (was && !was.address.startsWith('127.')) return;      // the first way there is the quickest
      found.set(o.key + ':' + o.port, { name: plain(o.name ?? '') || 'A friend', address: from.address, port: o.port, key: o.key });
    });
    const call = () => {
      const to = new Set(['255.255.255.255', '127.0.0.1']), text = Buffer.alloc(SIZE, ' '); text.write(CALL);
      for (const list of Object.values(networkInterfaces())) for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) { const ip = a.address.split('.'), m = a.netmask.split('.'); to.add(ip.map((x, i) => Number(x) | ~Number(m[i]) & 255).join('.')); }
      for (const ip of to) for (const port of DOORS) try { s.send(text, port, ip, () => {}); } catch { /* closed meanwhile */ }
    };
    s.bind(0, () => { try { s.setBroadcast(true); } catch { /* still finds games by direct address */ } call(); setTimeout(call, 300); });
    setTimeout(end, ms);
  });
}

/** This computer's addresses, the likeliest home network first. */
function addresses() {
  const out = [];
  for (const [name, list] of Object.entries(networkInterfaces())) for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) out.push({ name, address: a.address });
  const rank = a => (VIRTUAL.test(a.name) ? 10 : 0) + (a.address.startsWith('192.168.') ? 0 : a.address.startsWith('10.') ? 1 : a.address.startsWith('172.') ? 2 : a.address.startsWith('169.254.') ? 8 : 4);
  return out.sort((a, b) => rank(a) - rank(b));
}
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

function createLan(emit) {
  let server = null, guests = new Map(), next = 1, wrong = 0, hush = () => {};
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
    /** `nearby`: let other copies of the game on this network find this one without a code. */
    async start(key, nearby = false) {
      await api.stop();
      for (const port of [...PORTS, 0]) {
        try { server = await listen(port); break; } catch (e) { if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') return { error: 'This computer would not let the game listen for your friend.' }; }
      }
      if (!server) return { error: 'This computer would not let the game listen for your friend.' };
      wrong = 0; server.on('connection', ws => meet(ws, key)); server.on('error', () => {});
      const mine = server, port = mine.address().port;
      if (nearby) { const quiet = await doorbell(() => server === mine && !guests.size && { name: plain(hostname()), port, key }); if (server === mine) hush = quiet; else quiet(); }
      return { port, addresses: addresses() };
    },
    find,
    async stop() { hush(); hush = () => {}; const s = server; server = null; if (!s) return; for (const c of s.clients) c.terminate(); guests.clear(); await new Promise(r => s.close(() => r())); },
    send(id, text) { const ws = guests.get(id); if (ws && ws.readyState === 1) { if (ws.bufferedAmount > 4 << 20) return ws.terminate(); ws.send(text); } },
    /** Its place is free at once: a line that has gone dead never says goodbye, and the friend behind it is already knocking again. */
    drop(id) { const ws = guests.get(id); if (!ws) return; guests.delete(id); ws.close(1000); setTimeout(() => ws.terminate(), 1000).unref(); },
  };
  return api;
}
module.exports = { createLan, addresses };
