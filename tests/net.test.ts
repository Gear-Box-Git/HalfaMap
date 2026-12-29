/** Two copies of the game, joined by a bad line, must finish every room together. */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import WebSocket from 'ws';
import { ROOMS, roomById } from '../src/rooms/index.ts';
import { Game } from '../src/core/game.ts';
import { Bot } from '../src/core/bot.ts';
import { Rng } from '../src/core/rng.ts';
import { NO_INPUT, type Input, type Who } from '../src/core/types.ts';
import { DEAD_MS, localPair, makeLink, parse, SimClock, type Link } from '../src/net/link.ts';
import { lanCode, netCode, readCode } from '../src/net/codes.ts';
import { checkState, GuestSync, HostSync, packInput, readInput } from '../src/net/sync.ts';
import { diff, patch, tidy } from '../src/net/patch.ts';
import { greetGuest, greetHost, JoinError, packSdp, PROTO, unpackSdp } from '../src/net/connect.ts';

const FULL = !!process.env.FULL, only = process.env.ROOM;
const TICK = 1000 / 60;

/**
 * Two people on a call: one room script, each friend steered by what their own player's screen shows,
 * the puzzle as the host has it. If a jump goes wrong they walk back to the start and try again, as people do.
 */
class Pair {
  b: Bot | null = null; script: Generator | null = null; over = false; retries = 0; error = ''; idle = false; readonly S: () => { host: HostSync; guest: GuestSync }; readonly hands: { host?: Input; guest?: Input } = {};
  constructor(S: () => { host: HostSync; guest: GuestSync }) { this.S = S; }
  restart() { this.b = null; }
  private state() {
    const { host, guest } = this.S(), h = host.game!.s, g = guest.game!.s, fog = host.game!.def.mode === 'fog';
    const pom = (host.me === 'pom') !== fog ? h : g, wick = host.me === 'wick' ? h : g;     // in fog, Wick's player walks Pom's body
    return { ...h, pom: pom.pom, wick: wick.wick };
  }
  inputs(): { host: Input; guest: Input } {
    const { host, guest } = this.S(), still = { host: { ...NO_INPUT }, guest: { ...NO_INPUT } };
    if (!this.idle && host.playing && guest.playing && host.game!.s.phase !== 'play') this.b = null;
    if (!this.idle && host.playing && guest.playing && host.game!.s.phase === 'play' && guest.game!.s.phase === 'play') {
      if (!this.b) { const live = new Proxy({} as Game, { get: (_, k) => { const g = host.game as any; if (k === 's') return this.state(); if (k === 'eye') return () => g.eye.call({ s: this.state() }); const v = g[k]; return typeof v === 'function' ? v.bind(g) : v; } }); this.b = new Bot(live); this.script = host.game!.def.bot(this.b, live); this.over = false; }
      try { if (!this.over) this.over = !!this.script!.next().done; const i = this.b.take(); still.host = i[host.me]; still.guest = i[guest.me]; }
      catch (e) { this.error = (e as Error).message; this.b = null; this.retries++; host.home(); }
    }
    return { host: this.hands.host ?? still.host, guest: this.hands.guest ?? still.guest };
  }
}
interface Session { clock: SimClock; host: HostSync; guest: GuestSync; line: ReturnType<typeof localPair>; bot: Pair; frame(n?: number): void; join(): void; worst: { friend: number; own: number } }
function session(latencyMs: number, jitterMs: number, seed = 1): Session {
  const clock = new SimClock(), r = new Rng(seed), host = new HostSync(roomById), guest = new GuestSync(roomById);
  const S: Session = {
    clock, host, guest, bot: new Pair(() => S), worst: { friend: 0, own: 0 },
    join() { S.line = localPair({ latencyMs, jitterMs, clock, random: () => r.next() }); S.host.attach(S.line[0]); S.guest.attach(S.line[1]); },
    frame(n = 1) {
      for (let i = 0; i < n; i++) {
        const was = S.guest.game && [S.guest.game.s.pom, S.guest.game.s.wick].map(a => [a.x, a.y, a.poof]), phase = S.guest.game?.s.phase;
        const i = S.bot.inputs(); S.host.tick(i.host); S.guest.tick(i.guest); clock.advance(TICK);
        const now = S.guest.game;
        if (was && now && phase === 'play' && now.s.phase === 'play') [now.s.pom, now.s.wick].forEach((a, k) => {
          const w = was[k], d = Math.hypot(a.x - w[0], a.y - w[1]); if (a.poof > 0 || w[2] > 0) return;
          const key = a.who === S.guest.me ? 'own' : 'friend'; S.worst[key] = Math.max(S.worst[key], d);
        });
      }
    },
  } as Session;
  S.join();
  return S;
}
const until = (S: Session, c: () => boolean, sec: number, what: string) => { for (let i = 0; !c(); i++) { assert.ok(i < sec * 60, `${what}: too long. host ${where(S.host.game)} guest ${where(S.guest.game)} ${S.bot.error}`); S.frame(); } };
const where = (g: Game | null) => g && `${g.def.id} ${JSON.stringify(g.v)} ${g.s.phase} t=${g.s.tick} pom ${g.s.pom.x.toFixed(1)},${g.s.pom.y.toFixed(1)} wick ${g.s.wick.x.toFixed(1)},${g.s.wick.y.toFixed(1)}`;
/** Both sides agree on everything that matters at the end. */
function same(a: Game, b: Game) {
  const pick = (g: Game) => { const s = g.s; return tidy({ phase: s.phase, solved: s.solved, keepsake: s.keepsake, pom: [s.pom.x, s.pom.y], wick: [s.wick.x, s.wick.y], ents: s.ents, vars: s.vars, echoes: s.echoes.length, left: s.leanLeft }); };
  assert.deepEqual(pick(b), pick(a));
}

const rooms = ROOMS.filter(r => !only || r.id.startsWith(only));
describe('rooms over 120 ms with jitter', () => {
  for (const def of rooms) test(def.id, () => {
    for (const hostPlays of ['pom', 'wick'] as const) for (const seed of FULL ? [1, 2, 3, 4] : [def.id.length + 1]) {
      const S = session(120, 40, seed), variant = Game.pick(def, seed);
      S.host.start({ roomId: def.id, variant, options: {}, host: hostPlays });
      until(S, () => S.host.game!.s.phase === 'done' && S.guest.game?.s.phase === 'done', 420, `host plays ${hostPlays}`);
      S.frame(60); assert.ok(S.bot.retries < 4, `${S.bot.retries} retries: ${S.bot.error}`);
      if (process.env.SHOW) console.log(def.id, hostPlays, seed, S.bot.retries, S.worst);
      same(S.host.game!, S.guest.game!);
      assert.ok(S.worst.own < .75 && S.worst.friend < .75, `someone jumped ${JSON.stringify(S.worst)}`);
    }
  });
});

const PIPES = 'rim-2', start = (S: Session, host: Who = 'pom') => S.host.start({ roomId: PIPES, variant: { p: 2, w: 5 }, options: {}, host });
test('our own friend answers at once, and sounds are heard once', () => {
  const S = session(120, 30); start(S); S.bot.idle = true;
  until(S, () => S.guest.playing, 3, 'start'); S.frame(60);
  const x = S.guest.game!.s.wick.x, hx = S.host.game!.s.wick.x;
  S.bot.hands.guest = { ...NO_INPUT, mx: 1 }; S.frame(6);
  assert.ok(S.guest.game!.s.wick.x > x + .1, 'moves on the guest straight away'); assert.equal(S.host.game!.s.wick.x, hx, 'the host has not heard yet');
  S.bot.hands.guest = { ...NO_INPUT }; S.frame(60);
  const heard: string[] = []; let last = S.guest.game!.s.fx.at(-1)?.n ?? 0;
  const listen = (n: number) => { for (let i = 0; i < n; i++) { S.frame(); for (const f of S.guest.game!.s.fx) if (f.n > last) { last = f.n; heard.push(f.t); } } };
  S.bot.hands.guest = { ...NO_INPUT, jump: true }; listen(4); assert.ok(heard.includes('hop'), 'the hop is heard at once');
  S.bot.hands.guest = { ...NO_INPUT }; S.bot.hands.host = { ...NO_INPUT, act: true }; listen(8); S.bot.hands.host = { ...NO_INPUT }; listen(120);
  assert.equal(heard.filter(t => t === 'hop').length, 1); assert.equal(heard.filter(t => t === 'note').length, 1); assert.equal(heard.filter(t => t === 'land').length, 1);
});
test('dropping out mid-room: both know within four seconds, and play goes on where it stopped', () => {
  const S = session(120, 40), said: string[] = []; let backs = 0;
  S.host.onStatus = s => said.push('host ' + s); S.guest.onStatus = s => said.push('guest ' + s); S.guest.onRoom = (_, back) => { if (back) backs++; };
  start(S, 'wick'); until(S, () => S.host.game!.s.vars.stage === 1, 120, 'first gate');
  S.line.pull(); const at = S.clock.now(); S.frame(Math.ceil(DEAD_MS / TICK) + 1);
  assert.ok(S.clock.now() - at < DEAD_MS + 50); assert.ok(said.includes('host lost') && said.includes('guest lost'));
  const t = S.host.game!.s.tick; S.frame(300); assert.equal(S.host.game!.s.tick, t, 'the host waits'); assert.equal(S.host.tick({ ...NO_INPUT }), false);
  S.bot.restart(); S.join(); until(S, () => S.guest.playing, 3, 'return');
  assert.equal(backs, 1); assert.equal(S.guest.game!.s.vars.stage, 1, 'the open gate stays open');
  // A second time, politely closed rather than cut, and with the guest's game restarted from nothing.
  S.frame(30); S.line[1].close(); S.frame(20); assert.ok(!S.host.connected);
  S.guest = new GuestSync(roomById); S.bot.restart(); S.join();
  until(S, () => S.host.game!.s.phase === 'done' && S.guest.game?.s.phase === 'done', 180, 'finish after returning'); S.frame(30); same(S.host.game!, S.guest.game!);
});
test('pause, app messages, going home and leaving a room', () => {
  const S = session(50, 10), got: any[] = []; S.host.onApp = o => got.push(['host', o]); S.guest.onApp = o => got.push(['guest', o]);
  const pauses: any[] = []; S.host.onPause = (on, mine) => pauses.push(['host', on, mine]); S.guest.onPause = (on, mine) => pauses.push(['guest', on, mine]);
  S.host.sendApp({ menu: 'slots', save: { words: [1, 2], big: 'x'.repeat(3000), more: Array(2000).fill('twelve chars') } }); S.guest.sendApp({ skip: true }); S.frame(20);
  assert.equal(got.length, 2); assert.equal(got.find(g => g[0] === 'guest')[1].save.more.length, 2000); assert.deepEqual(got.find(g => g[0] === 'host')[1], { skip: true });
  start(S); until(S, () => S.guest.playing, 2, 'start'); S.frame(200);
  S.guest.setPaused(true); S.frame(20); const t = S.host.game!.s.tick; S.frame(60); assert.equal(S.host.game!.s.tick, t); assert.ok(S.guest.paused && S.host.paused);
  S.host.setPaused(false); S.frame(30); assert.ok(!S.guest.paused); assert.ok(S.host.game!.s.tick > t);
  assert.deepEqual(pauses, [['host', true, false], ['guest', true, true], ['host', false, true], ['guest', false, false]]);
  S.frame(120); S.bot.restart(); S.guest.home(); S.frame(20); assert.equal(S.guest.game!.s.phase, 'caught'); S.frame(130); assert.equal(S.guest.game!.s.phase, 'play');
  let stopped = 0; S.guest.onStop = () => stopped++; S.host.stop(); S.frame(20); assert.equal(stopped, 1); assert.equal(S.guest.game, null);
});
test('a line that stalls and floods back does not leave the guest behind', () => {
  const S = session(40, 0); start(S); until(S, () => S.guest.playing, 2, 'start'); S.frame(60);
  for (let i = 0; i < 100; i++) { S.guest.tick({ ...NO_INPUT, mx: 1 }); S.clock.advance(TICK); }         // host frozen for 1.7 s
  S.bot.idle = true; S.frame(240);
  assert.ok(Math.abs(S.host.game!.s.wick.x - S.guest.game!.s.wick.x) < .01); assert.ok(!S.guest.stalled);
});

describe('strangers', () => {
  /** A raw end to say anything at all through. */
  function rawTo(clock: SimClock) { const out: string[] = []; const w = makeLink('net', { send: t => out.push(t), close() {} }, clock); return { ...w, out }; }
  test('links refuse junk, floods and giants', () => {
    for (const junk of ['nonsense', 'null', '{"a":', '{1}', 'x'.repeat(20)]) {
      const w = rawTo(new SimClock()); let got = 0; w.link.onMessage = () => got++;
      for (let i = 0; i < 10; i++) w.receive(junk); assert.equal(got, 0); assert.equal(w.link.why, 'rude', junk.slice(0, 20));
    }
    for (const v of [new ArrayBuffer(8), 7, null, undefined, '', '{' + 'x'.repeat(40000)]) { const w = rawTo(new SimClock()); w.receive(v); assert.equal(w.link.why, 'rude'); }
    const flood = rawTo(new SimClock()); flood.link.onMessage = () => {}; for (let i = 0; i < 2000; i++) flood.receive('{}'); assert.equal(flood.link.why, 'rude');
    const giant = rawTo(new SimClock()); for (let i = 0; i < 200; i++) giant.receive('+' + 'x'.repeat(14000)); assert.equal(giant.link.why, 'rude');
    const quiet = rawTo(new SimClock()); quiet.receive('Q99'); quiet.receive('P5'); assert.ok(quiet.out.includes('Q5')); assert.equal(quiet.link.rtt, 0);
  });
  test('no road to a prototype', () => {
    for (const t of ['{"__proto__":{"x":1},"a":1}', '{"a":1,"b":{"constructor":{"prototype":{"x":1}}}}', '{"\\u005f_proto__":{"x":1}}']) { const o = Object.assign({}, parse(t), parse(t).b); assert.equal((o as any).x, undefined); assert.ok(!Object.hasOwn(o, '__proto__') && !Object.hasOwn(o, 'constructor')); }
    assert.throws(() => patch({}, JSON.parse('{"__proto__":{"x":[1]}}'))); assert.equal(({} as any).x, undefined);
    assert.equal(parse('[1]'), null); assert.equal(parse('"a"'), null);
  });
  test('controls are clamped whatever they were', () => {
    for (const a of [null, 'x', {}, [], [1e9, -1e9, 'a', null, 1e9, 99], [NaN, {}, [], 1, -4, -3], [1, 1, 1, 1, 31.9, 3.7]]) {
      const i = readInput(a as any); for (const v of [i.mx, i.my, i.ax, i.ay]) assert.ok(v >= -1 && v <= 1); assert.ok(Number.isInteger(i.say) && i.say >= 0 && i.say <= 12); assert.equal(typeof i.jump, 'boolean');
    }
    const i = { mx: .5, my: -1, ax: .25, ay: 0, jump: true, sense: false, act: true, use: false, lean: true, say: 4 }; assert.deepEqual(readInput(packInput(i)), i);
  });
  test('a hostile guest cannot hurt the host', () => {
    const bad: any[] = [{ t: 'i', r: 1, q: 5, a: [[0]] }, { t: 'i', r: 1, q: 0, a: 'x' }, { t: 'i', r: 1, q: 0, a: Array(999).fill([0]) }, { t: 'i', r: 1, q: 1.5, a: [] }, { t: 'app', o: { d: JSON.parse('['.repeat(40) + ']'.repeat(40)) } }];
    const odd: any[] = [{}, { t: 'x' }, { t: 'i' }, { t: 'i', r: 77, q: 0, a: [] }, { t: 'start', r: 1 }, { t: 's' }, { t: 'app' }, { t: 'app', o: 5 }, { t: 'i', r: 1, q: 0, a: [null, 'x', {}, [1e300, 'q']] }];
    for (const [list, closes] of [[bad, true], [odd, false]] as const) for (const m of list) {
      const clock = new SimClock(), host = new HostSync(roomById), [a, b] = localPair({ clock }); let trouble = 0; host.onProblem = () => trouble++;
      host.attach(a); host.start({ roomId: PIPES, variant: { p: 0, w: 0 }, options: {}, host: 'pom' }); clock.advance(5);
      b.send({ t: 'ready', r: 1 }); b.send(m); clock.advance(5); for (let i = 0; i < 30; i++) host.tick({ ...NO_INPUT });
      assert.equal(trouble > 0, closes, JSON.stringify(m).slice(0, 80)); assert.equal(host.connected, !closes); assert.ok(Number.isFinite(host.game!.s.wick.x));
    }
  });
  test('a hostile host cannot hurt the guest', () => {
    const def = roomById(PIPES), fresh = () => { const { fx, ...s } = new Game(def, { p: 0, w: 0 }).s; return tidy(s); };
    const go = (s: any, over = {}) => ({ t: 'start', r: 1, roomId: PIPES, variant: { p: 0, w: 0 }, options: {}, host: 'pom', s, ...over });
    const twist = (f: (s: any) => void) => { const s = fresh(); f(s); return s; };
    const starts = [go(null), go(twist(s => delete s.pom)), go(twist(s => s.pom.x = 'a')), go(twist(s => s.ents[0].h = 1e8)), go(twist(s => s.ents = Array(5000).fill(s.ents[0]))), go(twist(s => s.ents[2].id = {})), go(twist(s => s.echoes = [{}])), go(twist(s => s.beam = ['x'])), go(twist(s => s.phase = 'win')), go(fresh(), { r: 'x' }), go(fresh(), { host: 'grumble' }), go(fresh(), { roomId: 7 })];
    const later = [{ t: 's', r: 1, a: 99, i: [] }, { t: 's', r: 1, a: -1, d: { pom: [null] } }, { t: 's', r: 1, a: -1, d: { ents: { 900: [1] } } }, { t: 's', r: 1, a: -1, d: { ents: { 0: { x: ['no'] } } } }, { t: 's', r: 1, a: -1, d: { ents: [[]] , pom: { x: {} } } }, { t: 's', r: 1, a: -1, f: [null] }, { t: 's', r: 1, a: -1, d: { vars: { tunes: [null] } } }];
    for (const m of [...starts, ...later]) {
      const clock = new SimClock(), guest = new GuestSync(roomById), [a, b] = localPair({ clock }); let trouble = 0; guest.onProblem = () => trouble++; guest.attach(b);
      if (m.t === 's') a.send(go(fresh())); a.send(m); clock.advance(5); for (let i = 0; i < 30; i++) guest.tick({ ...NO_INPUT, act: i % 9 < 4 });
      if (!JSON.stringify(m).includes('tunes":[null')) assert.ok(trouble > 0, JSON.stringify(m).slice(0, 120));
      if (trouble) assert.ok(!guest.connected);
    }
    for (const [roomId, variant] of [['no-such-room', { p: 0, w: 0 }], [PIPES, { p: 1e6, w: 0 }], [PIPES, null]] as const) {
      const clock = new SimClock(), guest = new GuestSync(roomById), [a, b] = localPair({ clock }); let said = ''; guest.onProblem = m => said = m; guest.attach(b);
      a.send(go(fresh(), { roomId, variant })); clock.advance(5); assert.match(said, /same version/); assert.equal(guest.game, null);
    }
    const s = fresh(); s.pom.x = 1e6; s.pom.w = 50; assert.equal(checkState(s, new Game(def, { p: 0, w: 0 }).s).pom.w, .86); assert.equal(s.pom.x, 1000);
  });
  test('random messages in both directions', () => {
    const r = new Rng(9), val = (d = 0): any => { const k = r.int(d > 3 ? 6 : 9); return k === 0 ? null : k === 1 ? r.int(100) - 50 : k === 2 ? 1e30 * r.next() : k === 3 ? 'pom' : k === 4 ? true : k === 5 ? '' : k === 6 ? Array.from({ length: r.int(4) }, () => val(d + 1)) : Object.fromEntries(Array.from({ length: r.int(5) }, () => [r.pick(['x', 'ents', 'pom', 'wick', 'vars', '0', 'a', '-', 't', 'phase']), val(d + 1)])); };
    const warn = console.warn; console.warn = () => {};
    try {
      for (let n = 0; n < (FULL ? 4000 : 600); n++) {
        const clock = new SimClock(), host = new HostSync(roomById), guest = new GuestSync(roomById), A = localPair({ clock }), B = localPair({ clock });
        host.attach(A[0]); host.start({ roomId: 'fog-1', variant: { p: 0, w: 1 }, options: {}, host: 'pom' }); guest.attach(B[1]); A[1].onMessage = o => B[0].send(o); clock.advance(4); A[1].send({ t: 'ready', r: 1 });
        for (let k = 0; k < 6; k++) { const m = { t: r.pick(['s', 'i', 'app', 'pause', 'start', 'home', 'stop']), r: 1, a: r.pick([-1, 0, val()]), q: r.pick([0, val()]), d: val(), i: val(), f: val(), o: val(), s: val() }; A[1].send(m); B[0].send(m); clock.advance(2); host.tick({ ...NO_INPUT }); guest.tick({ ...NO_INPUT, mx: 1 }); }
        assert.ok(Number.isFinite(host.game!.s.pom.x) && (!guest.game || Number.isFinite(guest.game.s.pom.x)));
      }
    } finally { console.warn = warn; }
  });
});

test('patches rebuild any change', () => {
  const g = new Game(roomById(PIPES), { p: 1, w: 7 }); let far = tidy(g.s); let before = far;
  for (let i = 0; i < 300; i++) { g.step({ ...NO_INPUT, mx: 1, sense: i % 40 < 20 }, { ...NO_INPUT, sense: true, ax: 1, ay: -.3, mx: i % 50 < 10 ? 1 : 0 }); const now = tidy(g.s), d = diff(before, now); before = now; far = patch(far, d && JSON.parse(JSON.stringify(d))); assert.deepEqual(far, JSON.parse(JSON.stringify(now))); }
  assert.deepEqual(patch({ a: 1, b: { c: [1, 2] } }, diff({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 3], n: null } })), { b: { c: [1, 3], n: null } });
});

describe('codes', () => {
  const r = new Rng(5), bits = (n: number) => Math.floor(r.next() * 2 ** n);
  const make = () => { const key = bits(20), k = r.int(5), b = () => r.int(256); return k === 0 ? netCode(bits(28), key) : lanCode(k === 1 ? `192.168.${b()}.${b()}` : k === 2 ? `10.${b()}.${b()}.${b()}` : k === 3 ? `172.${16 + r.int(16)}.${b()}.${b()}` : `100.${64 + r.int(64)}.${b()}.${b()}`, k === 4 ? 1024 + r.int(60000) : 47810 + r.int(16), key); };
  test('say what was meant', () => {
    for (let i = 0; i < 400; i++) {
      const ip = [`192.168.${r.int(256)}.${r.int(256)}`, `10.${r.int(256)}.0.${r.int(256)}`, `172.20.${r.int(256)}.9`, `169.254.3.${r.int(256)}`][i % 4], port = i % 5 ? 47810 + r.int(16) : 50000 + r.int(9999), key = bits(20);
      const c = lanCode(ip, port, key); assert.deepEqual(readCode(c), { kind: 'lan', ip, port, key }); assert.doesNotMatch(c, /[ILOU]/); assert.match(c, /^(\w{4}-){2,3}\w{4}$/);
      const n = readCode(netCode(i * 7919, key)); assert.ok('kind' in n && n.kind === 'net' && n.key === key && n.place.endsWith('-' + (i * 7919).toString(36)));
      const messy = c.toLowerCase().replaceAll('-', i % 2 ? ' ' : '').replaceAll('0', 'o').replaceAll('1', i % 3 ? 'l' : 'I'); assert.deepEqual(readCode('  ' + messy + '\n'), readCode(c));
    }
  });
  test('catch every single slip and every swap', () => {
    const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    for (let n = 0; n < 60; n++) {
      const s = make().replaceAll('-', '');
      for (let i = 0; i < s.length; i++) {
        for (const c of ABC) if (c !== s[i]) assert.ok('error' in readCode(s.slice(0, i) + c + s.slice(i + 1)), `${s} ${i} ${c}`);
        if (i && s[i] !== s[i - 1]) assert.ok('error' in readCode(s.slice(0, i - 1) + s[i] + s[i - 1] + s.slice(i + 1)), `${s} swap ${i}`);
      }
    }
    for (const x of ['', 'hello', '!!!!-!!!!-!!!!', 'x'.repeat(5000), '0000-0000-0000']) assert.ok('error' in readCode(x), x.slice(0, 20));
  });
  test('copy-and-paste text survives wrapping and refuses damage', async () => {
    const sdp = ['v=0', 'a=candidate:1 1 udp 2113937151 192.168.1.20 51000 typ host generation 0', 'a=candidate:2 1 UDP 1677729535 203.0.113.9 51000 typ srflx raddr 0.0.0.0 rport 0', 'a=candidate:3 1 tcp 1 10.0.0.1 9 typ host tcptype active', 'a=ice-ufrag:abcd', 'a=ice-pwd:0123456789abcdefghijklmn', 'a=fingerprint:sha-256 ' + Array(32).fill('AB').join(':'), ''].join('\r\n');
    const text = await packSdp('A', sdp, 1234), wrapped = 'here you go:\n' + text.replace(/(.{40})/g, '$1\n') + '\n';
    const out = await unpackSdp('A', wrapped); assert.equal(out.key, 1234); assert.equal(out.cands.length, 2); assert.match(out.sdp, /a=ice-ufrag:abcd\r\n/); assert.ok(text.length < 400);
    await assert.rejects(unpackSdp('B', text), /first text/); await assert.rejects(unpackSdp('A', text.slice(0, -20)), JoinError);
    await assert.rejects(unpackSdp('A', text.slice(0, 60) + (text[60] === 'x' ? 'y' : 'x') + text.slice(61)), /missing or changed/); await assert.rejects(unpackSdp('A', 'hello'), JoinError);
    await assert.rejects(unpackSdp('A', await packSdp('A', sdp.replace('192.168.1.20', 'evil.example'), 1)), /damaged/);
  });
});

describe('greeting', () => {
  const meet = async (key: number, hello: object, room = true) => { const [a, b] = localPair(), notes: string[] = []; const h = greetGuest(a, 5, () => room, m => notes.push(m)); const g = await greetHost(b, { key, ...hello }).then(() => 'in', e => (e as Error).message); const r = { ok: await h, g, notes }; a.close(); b.close(); return r; };
  test('right key gets in; the wrong key, a full game and another version are told why', async () => {
    assert.deepEqual(await meet(5, {}), { ok: true, g: 'in', notes: [] });
    assert.match((await meet(6, {})).g, /earlier game/); assert.match((await meet(5, {}, false)).g, /already playing/);
    const v = await meet(5, { proto: PROTO + 1, version: '9.0<b>' }); assert.equal(v.ok, false); assert.match(v.g, /different version/); assert.match(v.notes[0], /9\.0b/);
  });
});

describe('the desktop LAN server', () => {
  const { createLan } = createRequire(import.meta.url)('../desktop/lan.cjs');
  const open = async (port: number, first?: string) => { const ws = new WebSocket(`ws://127.0.0.1:${port}/half-a-map`), got: string[] = []; const closed = new Promise<number>(r => ws.on('close', c => r(c))); ws.on('message', d => got.push(String(d))); ws.on('error', () => {}); await new Promise(r => { ws.on('open', r); ws.on('close', r); }); if (first && ws.readyState === 1) ws.send(first); return { ws, got, closed }; };
  const nap = (ms: number) => new Promise(r => setTimeout(r, ms)), hi = (key: number) => JSON.stringify({ hi: 1, key, me: 'a' });
  test('lets in who knows the key, and nobody else', async () => {
    const seen: any[] = [], lan = createLan((e: any) => seen.push(e)), r = await lan.start(77); assert.ok(r.port > 0); assert.ok(Array.isArray(r.addresses));
    try {
      const wrong = await open(r.port, hi(78)); assert.equal(await wrong.closed, 4001); const junk = await open(r.port, 'GET /'); assert.equal(await junk.closed, 4001); assert.equal(seen.length, 0);
      const a = await open(r.port, hi(77)); await nap(50); assert.deepEqual(seen.map(e => e.t), ['open', 'text']); const id = seen[0].id;
      lan.send(id, 'hello'); await nap(50); assert.deepEqual(a.got, ['hello']); a.ws.send('{"x":1}'); await nap(50); assert.equal(seen[2].text, '{"x":1}');
      a.ws.send('y'.repeat(300000)); await a.closed; await nap(50); assert.equal(seen.at(-1).t, 'close');
      const b = await open(r.port, hi(77)); await nap(30); for (let i = 0; i < 5000; i++) b.ws.send('{}'); await b.closed;
    } finally { await lan.stop(); }
    const after = await open(r.port); await after.closed; assert.notEqual(after.ws.readyState, 1, 'nothing listens once hosting ends');
  });
  test('guessing the key is slowed to a stop', async () => {
    const lan = createLan(() => {}), r = await lan.start(1);
    try { for (let i = 0; i < 25; i++) await (await open(r.port, hi(1000 + i))).closed; const late = await open(r.port, hi(1)); assert.notEqual(late.ws.readyState, 1); } finally { await lan.stop(); }
  });
});
