/**
 * Finding each other. Three ways, one kind of `Link` out of all of them:
 *   LAN       a small socket server in the desktop app; the code is the address
 *   internet  WebRTC, introduced by PeerJS's free public service; the code is a random meeting place
 *   by hand   WebRTC with the introduction copied and pasted, for when that service is down
 * There is no relay server, so two strict networks may be unable to meet. The errors say so plainly.
 */
import { bridge, type Bridge } from './bridge.ts';
import { isIp, KEY_BITS, lanCode, netCode, randomBits, readCode } from './codes.ts';
import { makeLink, realClock, type Clock, type Link } from './link.ts';

/** Raise when messages or room state change shape. Both players need the same number. */
export const PROTO = 1;
declare const __VERSION__: string;
export const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';
/** Finds public addresses only; no game traffic goes through these. */
export const ICE: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
/** An error whose message is written for the player. */
export class JoinError extends Error {}
const fail = (m: string): never => { throw new JoinError(m); };
const ME = Array.from({ length: 3 }, () => randomBits(32).toString(36)).join('');      // recognises a returning guest

const NO_DIRECT = 'Your two networks will not let you connect directly. Joining the same Wi-Fi, or one of you using a phone hotspot, usually fixes it.';
const NO_SERVICE = 'The free meeting service could not be reached. Check the internet connection, or use "Connect by hand".';
const NO_RTC = 'This browser cannot play over the internet. The desktop game can.';

// ---- the first words ------------------------------------------------------------------
export interface Hello { key: number; me?: string; proto?: number; version?: string }
/** Host's half of the greeting: resolves true if the guest may stay. */
export function greetGuest(link: Link, key: number, room: (me: string) => boolean, note: (problem: string) => void = () => {}, clock: Clock = realClock): Promise<boolean> {
  return new Promise(done => {
    const end = (ok: boolean) => { stop(); link.onMessage = null as any; link.onClose = null as any; done(ok); };
    const no = (why: string) => { link.send({ no: why, version: VERSION }); clock.after(300, () => link.close()); end(false); };
    const stop = clock.after(6000, () => { end(false); link.close(); });
    link.onClose = () => end(false);
    link.onMessage = o => {
      if (typeof o.hi !== 'number') return no('odd');
      if (o.key !== key) return no('key');
      if (o.hi !== PROTO) { note(`Your friend has a different version of the game (${word(o.version)}, yours is ${VERSION}). Both need the same one.`); return no('version'); }
      if (!room(word(o.me))) return no('full');
      link.send({ ok: PROTO, version: VERSION }); end(true);
    };
  });
}
/** Guest's half. Rejects with something worth reading. */
export function greetHost(link: Link, h: Hello, clock: Clock = realClock): Promise<Link> {
  return new Promise((done, bad) => {
    const end = (e?: string) => { stop(); link.onMessage = null as any; link.onClose = null as any; if (e) { link.close(); bad(new JoinError(e)); } else done(link); };
    const stop = clock.after(8000, () => end('Your friend\'s game did not answer. Try again in a moment.'));
    link.onClose = () => end('The connection closed before you could join. Try again in a moment.');
    link.onMessage = o => {
      if (o.ok === PROTO) return end();
      if (o.no === 'version' || 'ok' in o) return end(`Your friend has a different version of the game (${word(o.version)}, yours is ${VERSION}). Both need the same one.`);
      end(o.no === 'full' ? 'Someone is already playing with your friend.' : o.no === 'key' ? 'That code is from an earlier game. Ask your friend for the new one.' : 'That does not seem to be a game of Half a Map.');
    };
    link.send({ hi: h.proto ?? PROTO, version: h.version ?? VERSION, key: h.key, me: h.me ?? ME });
  });
}
const word = (s: unknown) => typeof s === 'string' ? s.replace(/[^\w.\-]/g, '').slice(0, 40) || 'unknown' : 'unknown';

// ---- hosting --------------------------------------------------------------------------
export interface Hosting {
  /** Filled in as each way becomes ready; `onCodes` says when. */
  readonly codes: { lan?: string; net?: string };
  /** Every address this computer has, best guess first, when there is more than one. */
  readonly lanChoices: { name: string; address: string; code: string }[];
  /** Why a way is missing. */
  readonly problems: { lan?: string; net?: string };
  /** Called for the first guest, and again each time they return. */
  onGuest: (l: Link) => void;
  onCodes: () => void;
  /** Someone tried and could not join, in words. */
  onProblem: (m: string) => void;
  /** Stop listening and say goodbye to the guest. */
  close(): void;
}
export async function host(o: { lan?: boolean; net?: boolean; /** Can be found on this network without a code. */ nearby?: boolean } = {}): Promise<Hosting> {
  const key = randomBits(KEY_BITS), b = bridge();
  let current: Link | null = null, currentMe = '', greeting = 0, wrong = 0, closed = false, onGuest: ((l: Link) => void) | null = null, waiting: Link | null = null;
  const undo: (() => void)[] = [];
  const h: Hosting = {
    codes: {}, lanChoices: [], problems: {}, onCodes() {}, onProblem() {},
    get onGuest() { return onGuest ?? (() => {}); },
    set onGuest(f) { onGuest = f; if (waiting) { const l = waiting; waiting = null; f(l); } },
    close() { closed = true; for (const f of undo) f(); current?.close(); current = null; },
  };
  const admit = async (link: Link) => {
    if (closed || greeting >= 6 || wrong > 40) return link.close();
    greeting++;
    let me = '';
    const ok = await greetGuest(link, key, m => { me = m; return !current || m === currentMe; }, m => h.onProblem(m)).finally(() => greeting--);
    if (!ok) { wrong++; setTimeout(() => wrong--, 60_000); return; }
    if (closed || current && me !== currentMe) return link.close();
    current?.close();                                          // same guest, new line: the old one is a ghost
    current = link; currentMe = me;
    link.gone.then(() => { if (current === link) current = null; });
    if (onGuest) onGuest(link); else waiting = link;
  };
  const ways: Promise<boolean>[] = [];
  const way = (name: 'lan' | 'net', p: Promise<string>) => ways.push(p.then(c => { h.codes[name] = c; delete h.problems[name]; h.onCodes(); return true; }, e => { h.problems[name] = e instanceof JoinError ? e.message : 'Something went wrong while setting this up.'; h.onCodes(); return false; }));
  if (o.lan !== false) way('lan', b ? hostLan(b, key, admit, h, undo, !!o.nearby) : Promise.reject(new JoinError('Same-network games need the desktop game on the hosting side.')));
  if (o.net !== false) way('net', hostNet(key, admit, undo, () => closed));
  // Ready as soon as one way works; the other fills in when it can.
  await new Promise<void>(done => { let left = ways.length; if (!left) done(); for (const w of ways) w.then(ok => { if (ok || !--left) done(); }); });
  if (!h.codes.lan && !h.codes.net) { h.close(); fail(h.problems.net ?? h.problems.lan ?? 'Nothing to host with.'); }
  return h;
}

async function hostLan(b: Bridge, key: number, admit: (l: Link) => void, h: Hosting, undo: (() => void)[], nearby: boolean): Promise<string> {
  const links = new Map<number, ReturnType<typeof makeLink>>();
  b.lan.on(e => {
    if (e.t === 'open') { const id = e.id, w = makeLink('lan', { send: t => b.lan.send(id, t), close: () => { links.delete(id); b.lan.drop(id); } }); links.set(id, w); admit(w.link); }
    else if (e.t === 'text') links.get(e.id)?.receive(e.text);
    else { const w = links.get(e.id); links.delete(e.id); w?.closed(); }
  });
  undo.push(() => void b.lan.stop());
  const r = await b.lan.start(key, nearby);
  if ('error' in r) return fail(r.error);
  const good = r.addresses.filter(a => isPlayable(a.address));
  if (!good.length) { b.lan.stop(); return fail('This computer is not on a network.'); }
  h.lanChoices.push(...good.map(a => ({ ...a, code: lanCode(a.address, r.port, key) })));
  return h.lanChoices[0].code;
}
/** Private ranges, link-local, loopback, and the ranges home VPNs for games use. */
export function isPlayable(ip: string): boolean {
  if (!isIp(ip)) return false;
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 192 && b === 168 || a === 172 && b >= 16 && b < 32 || a === 169 && b === 254 || a === 100 && b >= 64 && b < 128 || a === 25 || a === 26;
}

type PeerMod = typeof import('peerjs');
/** The public service, as peerjs 1.5.5 itself defaults to it, but without its relay servers. Tests point this at their own. */
export const MEETING = { host: '0.peerjs.com', port: 443, path: '/', secure: true, debug: 0, config: { iceServers: ICE } };
const hasRtc = () => typeof RTCPeerConnection !== 'undefined';

function hostNet(key: number, admit: (l: Link) => void, undo: (() => void)[], closed: () => boolean): Promise<string> {
  return new Promise((done, bad) => {
    if (!hasRtc()) return bad(new JoinError(NO_RTC));
    let peer: InstanceType<PeerMod['Peer']> | null = null, code = '', place = '', ready = false, wait = 1000, tries = 0, timer: any;
    const fresh = () => { const n = randomBits(28); code = netCode(n, key); const c = readCode(code); place = 'place' in c ? c.place : ''; };
    const give = setTimeout(() => { if (!ready) { stop(); bad(new JoinError(NO_SERVICE)); } }, 12000);
    const stop = () => { clearTimeout(give); clearTimeout(timer); const p = peer; peer = null; p?.destroy(); };
    undo.push(stop); fresh();
    import('peerjs').then(({ Peer }) => {
      // The service forgets us whenever its socket drops. Come back to the same meeting place so the friend can rejoin.
      const again = () => { if (closed() || !peer || timer) return; timer = setTimeout(() => { timer = 0; if (!peer || closed()) return; if (peer.destroyed) start(); else if (peer.disconnected) peer.reconnect(); }, wait); wait = Math.min(10000, wait * 2); };
      const start = () => {
        const p = peer = new Peer(place, { ...MEETING });
        p.on('open', () => { wait = 1000; clearTimeout(give); if (!ready) { ready = true; done(code); } });
        p.on('connection', c => { if (c.serialization !== 'raw') return c.close(); c.on('open', () => admit(channelLink(c.dataChannel, () => c.close(), c.peerConnection))); c.on('error', () => {}); });
        p.on('disconnected', again); p.on('close', again);
        p.on('error', e => {
          if (ready) return;                              // a lost socket also says 'disconnected', above
          if (e.type === 'unavailable-id' && tries++ < 3) { peer = null; p.destroy(); fresh(); return start(); }
          if (['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id'].includes(e.type)) { stop(); bad(new JoinError(NO_SERVICE)); }
          else if (e.type === 'browser-incompatible') { stop(); bad(new JoinError(NO_RTC)); }
        });
      };
      if (!closed()) start();
    }).catch(() => bad(new JoinError(NO_RTC)));
  });
}
function channelLink(dc: RTCDataChannel, close: () => void, pc?: RTCPeerConnection): Link {
  const w = makeLink('net', { send: t => dc.send(t), close: () => { try { dc.close(); } catch { /* closed already */ } setTimeout(close, 200); }, backlog: () => dc.bufferedAmount });
  dc.addEventListener('message', e => w.receive(e.data)); dc.addEventListener('close', () => w.closed());
  pc?.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') w.closed(); });
  return w.link;
}

// ---- joining --------------------------------------------------------------------------
export async function join(code: string): Promise<Link> {
  const c = readCode(code);
  if ('error' in c) return fail(c.error);
  return greetHost(c.kind === 'lan' ? await joinLan(c.ip, c.port) : await joinNet(c.place), { key: c.key });
}
/** Games waiting on this network, each with the code that joins it. Only the desktop game can look. */
export async function nearby(): Promise<{ name: string; code: string }[]> {
  const list = await bridge()?.lan.find().catch(() => []) ?? [];
  return list.filter(g => isPlayable(g.address)).map(g => ({ name: g.name, code: lanCode(g.address, g.port, g.key) }));
}
/** Keep trying the same code after a dropout. Resolves null when time runs out or `stop` says so. */
export async function rejoin(code: string, o: { seconds?: number; onTry?: (n: number, last: string) => void; stop?: () => boolean } = {}): Promise<Link | null> {
  const end = Date.now() + (o.seconds ?? 120) * 1000; let last = '';
  for (let n = 1; Date.now() < end && !o.stop?.(); n++) {
    o.onTry?.(n, last);
    try { const l = await join(code); if (o.stop?.()) { l.close(); return null; } return l; } catch (e) { last = e instanceof JoinError ? e.message : ''; }
    await new Promise(r => setTimeout(r, Math.min(5000, 700 * n)));
  }
  return null;
}
function joinLan(ip: string, port: number): Promise<Link> {
  if (!isPlayable(ip)) return fail('That code does not point to a computer near you.');
  if (globalThis.location?.protocol === 'https:') return fail('Browsers do not let this page join a game on your own network. Use the desktop game, or an internet code.');
  return new Promise((done, bad) => {
    const lost = () => { clearTimeout(t); ws.onopen = ws.onerror = ws.onclose = null; try { ws.close(); } catch { /* never opened */ } bad(new JoinError('Your friend\'s computer did not answer. Check you are both on the same network, and that their firewall allows Half a Map.')); };
    let ws: WebSocket; const t = setTimeout(() => lost(), 6000);
    try { ws = new WebSocket(`ws://${ip}:${port}/half-a-map`); } catch { clearTimeout(t); return bad(new JoinError('This page is not allowed to join a game on your own network. Use the desktop game, or an internet code.')); }
    ws.onerror = ws.onclose = lost;
    ws.onopen = () => {
      clearTimeout(t); ws.onerror = null;
      const w = makeLink('lan', { send: x => ws.send(x), close: () => ws.close(), backlog: () => ws.bufferedAmount });
      ws.onmessage = e => w.receive(e.data); ws.onclose = e => { if (e.code === 4001) w.receive('{"no":"key"}'); w.closed(); }; done(w.link);      // the desktop server turns a wrong key away before the page hears of it
    };
  });
}
async function joinNet(place: string): Promise<Link> {
  if (!hasRtc()) return fail(NO_RTC);
  const { Peer } = await import('peerjs');
  return new Promise((done, bad) => {
    const peer = new Peer('half-a-map-g-' + randomBits(32).toString(36) + randomBits(32).toString(36), { ...MEETING });
    let opened = false, met = false;
    const lose = (m: string) => { clearTimeout(t); if (opened) return; opened = true; peer.destroy(); bad(new JoinError(m)); };
    const t = setTimeout(() => lose(met ? NO_DIRECT : NO_SERVICE), 25000);
    peer.on('error', e => lose(e.type === 'peer-unavailable' ? 'Nobody is waiting at that code. Check it with your friend, and that their game is still open.' : e.type === 'browser-incompatible' ? NO_RTC : e.type === 'webrtc' ? NO_DIRECT : NO_SERVICE));
    peer.on('open', () => {
      if (opened) return;
      met = true;
      const c = peer.connect(place, { serialization: 'raw', reliable: true });
      c.on('error', () => lose(NO_DIRECT)); c.on('close', () => lose(NO_DIRECT));
      c.on('open', () => { if (opened) return; opened = true; clearTimeout(t); const l = channelLink(c.dataChannel, () => { c.close(); peer.destroy(); }, c.peerConnection); peer.disconnect(); done(l); });
    });
  });
}

// ---- by hand --------------------------------------------------------------------------
export interface Offer { /** Send this to your friend. */ text: string; pc: RTCPeerConnection; key: number; /** Listening from the moment it opens: the friend speaks first, and at once. */ opened: Promise<Link>; cancel(): void }
export interface Answer { /** Send this back. */ text: string; /** Resolves once the friend has pasted it. */ link: Promise<Link>; cancel(): void }

/** Host, step 1. */
export async function manualOffer(): Promise<Offer> {
  if (!hasRtc()) fail(NO_RTC);
  const pc = new RTCPeerConnection({ iceServers: ICE }), dc = pc.createDataChannel('half-a-map'), key = randomBits(KEY_BITS), opened = new Promise<Link>(done => { dc.onopen = () => done(channelLink(dc, () => pc.close(), pc)); });
  await pc.setLocalDescription(await pc.createOffer());
  return { text: await packSdp('A', await gathered(pc), key), pc, key, opened, cancel: () => pc.close() };
}
/** Guest: paste the host's text, get one to send back, then wait on `link`. */
export async function manualAnswer(text: string): Promise<Answer> {
  if (!hasRtc()) fail(NO_RTC);
  const { sdp, key, cands } = await unpackSdp('A', text), pc = new RTCPeerConnection({ iceServers: ICE });
  const link = new Promise<Link>((done, bad) => {
    // Pasting takes people a while. Keep knocking so that this side's router stays open for the reply.
    const knock = setInterval(() => { if (pc.signalingState === 'closed') return end('Cancelled.'); if (pc.iceConnectionState !== 'connected') for (const c of cands) pc.addIceCandidate({ candidate: c, sdpMid: '0' }).catch(() => {}); }, 10000);
    const limit = setTimeout(() => end('Your friend did not paste the reply in time. Start again.'), 15 * 60000);
    const end = (m: string) => { clearInterval(knock); clearTimeout(limit); pc.close(); bad(new JoinError(m)); };
    pc.ondatachannel = e => { const dc = e.channel, go = () => { clearInterval(knock); clearTimeout(limit); greetHost(channelLink(dc, () => pc.close(), pc), { key }).then(done, bad); }; if (dc.readyState === 'open') go(); else dc.onopen = go; };
  });
  link.catch(() => {});
  try { await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); } catch { pc.close(); fail('That text is damaged. Copy all of it and try again.'); }
  return { text: await packSdp('B', await gathered(pc), key), link, cancel: () => pc.close() };
}
/** Host, step 2: paste the guest's reply. */
export async function manualAccept(offer: Offer, text: string): Promise<Link> {
  const { sdp, key } = await unpackSdp('B', text), { pc } = offer;
  if (key !== offer.key) fail('That reply belongs to an earlier invitation. Send your friend the new text.');
  const open = new Promise<Link>((done, bad) => {
    const t = setTimeout(() => bad(new JoinError(NO_DIRECT)), 30000);
    offer.opened.then(l => { clearTimeout(t); done(l); });
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { clearTimeout(t); bad(new JoinError(NO_DIRECT)); } };
  });
  open.catch(() => {});
  try { await pc.setRemoteDescription({ type: 'answer', sdp }); } catch { fail('That text is damaged. Copy all of it and try again.'); }
  const link = await open;
  if (!await greetGuest(link, offer.key, () => true)) fail('Your friend\'s game could not join. Check you both have the same version.');
  return link;
}
function gathered(pc: RTCPeerConnection): Promise<string> {
  return new Promise(done => {
    const end = () => { clearTimeout(t); done(pc.localDescription!.sdp); }, t = setTimeout(end, 5000);
    if (pc.iceGatheringState === 'complete') end(); else pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') end(); };
  });
}

/** Only the few facts that matter travel, and each is checked; the rest of the SDP is written here. */
interface Facts { k: number; u: string; p: string; f: string; c: [proto: string, prio: number, ip: string, port: number, typ: string][] }
const HOSTNAME = /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-f:]{2,45}|[0-9a-f-]{36}\.local)$/i;
export async function packSdp(side: 'A' | 'B', sdp: string, key: number): Promise<string> {
  const get = (n: string) => new RegExp(`^a=${n}:(.*)$`, 'm').exec(sdp)?.[1].trim() ?? '';
  const facts: Facts = { k: key, u: get('ice-ufrag'), p: get('ice-pwd'), f: get('fingerprint').replace(/^sha-256 /i, '').replaceAll(':', ''), c: [] };
  for (const m of sdp.matchAll(/^a=candidate:\S+ 1 (udp) (\d+) (\S+) (\d+) typ (\w+)/gim)) if (facts.c.length < 16) facts.c.push([m[1].toLowerCase(), Number(m[2]), m[3], Number(m[4]), m[5]]);
  const z = await squash(new TextEncoder().encode(JSON.stringify([facts.k, facts.u, facts.p, facts.f, facts.c])), true);
  const b = btoa(String.fromCharCode(...z)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return `HALF${side}.${b}.${sum(b)}`;
}
export async function unpackSdp(side: 'A' | 'B', text: string): Promise<{ sdp: string; key: number; cands: string[] }> {
  const m = /HALF([AB])\.([\w-]{40,8000})\.([0-9a-z]{7})/.exec(String(text).slice(0, 20000).replace(/\s+/g, ''));
  if (!m) return fail('That does not look like text from Half a Map. Copy all of it, from HALF to the end.');
  if (m[1] !== side) return fail(side === 'A' ? 'That is a reply. Paste the first text your friend sent.' : 'That is the first text. Paste the reply your friend sent back.');
  if (sum(m[2]) !== m[3]) return fail('Part of that text is missing or changed. Copy all of it and try again.');
  let a: any; try { a = JSON.parse(new TextDecoder().decode(await squash(Uint8Array.from(atob(m[2].replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)), false))); } catch { return fail('That text is damaged. Copy all of it and try again.'); }
  const [k, u, p, f, c] = Array.isArray(a) ? a : [];
  const ok = Number.isInteger(k) && k >= 0 && /^[\w+/=-]{4,256}$/.test(u) && /^[\w+/=-]{22,256}$/.test(p) && /^[0-9A-F]{64}$/i.test(f) && Array.isArray(c) && c.length <= 16
    && c.every((x: any) => Array.isArray(x) && x[0] === 'udp' && Number.isInteger(x[1]) && x[1] >= 0 && x[1] < 2 ** 32 && typeof x[2] === 'string' && HOSTNAME.test(x[2]) && Number.isInteger(x[3]) && x[3] > 0 && x[3] < 65536 && /^(host|srflx|prflx)$/.test(x[4]));
  if (!ok) return fail('That text is damaged. Copy all of it and try again.');
  const cands: string[] = c.map(([pr, prio, ip, port, typ]: Facts['c'][number], i: number) => `candidate:${i + 1} 1 ${pr} ${prio} ${ip} ${port} typ ${typ}${typ === 'host' ? '' : ' raddr 0.0.0.0 rport 0'}`);
  const sdp = ['v=0', 'o=- 1 1 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...cands.map(x => 'a=' + x), 
    `a=ice-ufrag:${u}`, `a=ice-pwd:${p}`, `a=fingerprint:sha-256 ${f.toUpperCase().match(/../g)!.join(':')}`, `a=setup:${side === 'A' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
  return { sdp, key: k, cands };
}
const sum = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36).padStart(7, '0'); };
async function squash(data: Uint8Array, pack: boolean): Promise<Uint8Array> {
  const s = new Blob([data as BlobPart]).stream().pipeThrough((pack ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw')) as any) as ReadableStream<Uint8Array>;
  const out: number[] = [], r = s.getReader();
  for (;;) { const { done, value } = await r.read(); if (done) return Uint8Array.from(out); if (out.length + value.length > 32768) { r.cancel(); throw new Error('too long'); } for (const x of value) out.push(x); }
}
