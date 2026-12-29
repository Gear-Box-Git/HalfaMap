/**
 * Playing one room from two computers. The host's Game is the truth. The guest runs the same Game a little ahead,
 * so its own friend answers at once, and is put right by snapshots from the host.
 *
 * Both classes are used the same way by the page: call `tick(input)` sixty times a second, draw `game`.
 * `tick` does nothing while paused, waiting or cut off, so the page never has to check.
 */
import { Game, type Options } from '../core/game.ts';
import { NO_INPUT, type Actor, type Ent, type Fx, type Input, type RoomDef, type State, type Variant, type Who } from '../core/types.ts';
import type { Link } from './link.ts';
import { diff, patch, sane, tidy } from './patch.ts';

export interface RoomStart { roomId: string; variant: Variant; options: Options; /** Who the host plays; the guest plays the other. */ host: Who }
export type Status = 'joined' | 'playing' | 'lost';
export type Rooms = (id: string) => RoomDef;

const other = (w: Who): Who => w === 'pom' ? 'wick' : 'pom';
const EVERY = 3;                     // ticks between snapshots: 20 a second
const num = (v: unknown, a: number, b: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;
const r2 = (v: unknown) => Math.round(num(v, -1, 1) * 1000) / 1000 || 0;

/** Six numbers per tick of controls. */
export const packInput = (i: Input) => [r2(i.mx), r2(i.my), r2(i.ax), r2(i.ay), (i.jump ? 1 : 0) | (i.sense ? 2 : 0) | (i.act ? 4 : 0) | (i.use ? 8 : 0) | (i.lean ? 16 : 0), i.say];
export function readInput(a: any): Input {
  if (!Array.isArray(a)) return { ...NO_INPUT };
  const b = num(a[4], 0, 31) | 0;
  return { mx: r2(a[0]), my: r2(a[1]), ax: r2(a[2]), ay: r2(a[3]), jump: !!(b & 1), sense: !!(b & 2), act: !!(b & 4), use: !!(b & 8), lean: !!(b & 16), say: num(a[5], 0, 12) | 0 };
}
/** Two ticks of controls in one, losing no press. */
const merge = (a: Input, b: Input): Input => ({ ...b, jump: a.jump || b.jump, sense: a.sense || b.sense, act: a.act || b.act, use: a.use || b.use, lean: a.lean || b.lean, say: b.say || a.say });

abstract class Sync {
  /** What to draw, or null between rooms. */
  game: Game | null = null;
  me: Who = 'pom';
  room: RoomStart | null = null;
  paused = false;
  onApp: (o: any) => void = () => {};
  onStatus: (s: Status) => void = () => {};
  /** The pause state changed. `mine` is false when the friend did it. */
  onPause: (on: boolean, mine: boolean) => void = () => {};
  /** Something went wrong, in words for the player. */
  onProblem: (m: string) => void = () => {};
  protected link: Link | null = null;
  protected run = 0;                 // counts room starts and returns; anything from an older one is ignored
  protected ready = false;
  protected rooms: Rooms;
  constructor(rooms: Rooms) { this.rooms = rooms; }

  get connected() { return !!this.link; }
  /** Connected and stepping, or would be if not paused. */
  get playing() { return !!this.link && !!this.game && this.ready; }
  get rtt() { return this.link?.rtt ?? 0; }

  /** Start using a link: the first, or a new one after a dropout. */
  attach(link: Link) {
    const old = this.link; this.link = null; this.ready = false;
    if (old && old !== link) old.close();
    this.link = link;
    this.linked();
    link.onMessage = o => { if (this.link === link) this.hear(o); };
    link.onClose = () => { if (this.link !== link) return; this.link = null; this.ready = false; this.onStatus('lost'); };
    if (this.link === link) this.onStatus('joined');
  }
  /** Menus, story, role swaps, saves: anything that is not the simulation. False if nobody is there. */
  sendApp(o: object): boolean { if (!this.link) return false; this.link.send({ t: 'app', o }); return true; }
  abstract tick(input: Input): boolean;
  abstract setPaused(on: boolean): void;
  /** "Back to the start". */
  abstract home(): void;
  /** Leave the session for good. */
  close() { const l = this.link; this.link = null; this.ready = false; l?.close(); }
  protected linked() {}
  protected abstract on(o: any): void;
  private hear(o: any) {
    try {
      if (o.t === 'app') { sane(o.o); if (o.o && typeof o.o === 'object' && !Array.isArray(o.o)) this.onApp(o.o); return; }
      this.on(o);
    } catch (e) { this.rude(e); }
  }
  protected rude(e: unknown) {
    console.warn('half a map: ' + (e instanceof Error ? e.message : e));
    this.onProblem('Your friend\'s game sent something this one could not follow, so the connection was closed.');
    this.link?.close();
  }
}

// ---- host -----------------------------------------------------------------------------
export class HostSync extends Sync {
  private q: Input[] = []; private next = 0; private ack = -1; private held: Input = { ...NO_INPUT };
  private filling = true; private want = 3; private calm = 0; private starved = 0; private low = 99; private lowN = 0;
  private sent: any = null; private fxSent = 0; private since = 0; private phase = 'play';

  /** Begin a room for both. `state` continues a saved or interrupted one. */
  start(s: RoomStart, state?: State) {
    const game = new Game(this.rooms(s.roomId), s.variant, { ...s.options, online: true });
    if (state) game.s = structuredClone(state);
    this.room = { roomId: s.roomId, variant: { ...s.variant }, options: { ...s.options, online: true }, host: s.host };
    this.me = s.host; this.game = game; this.paused = false;
    this.invite();
  }
  /** Back to menus or story. */
  stop() { this.game = null; this.room = null; this.ready = false; this.run++; this.link?.send({ t: 'stop', r: this.run }); }
  setPaused(on: boolean) { this.pause(on, true); }
  home() { if (this.playing) this.game!.home(); }

  tick(input: Input): boolean {
    const g = this.game;
    if (!g || !this.link || !this.ready || this.paused) return false;
    const mine = readInput(packInput(input)), theirs = this.take();
    if (this.me === 'pom') g.step(mine, theirs); else g.step(theirs, mine);
    if (++this.since >= EVERY || g.s.phase !== this.phase) this.snapshot(mine);
    return true;
  }
  protected linked() { if (this.game) this.invite(); }
  protected on(o: any) {
    if (o.t === 'pause') return this.pause(!!o.on, false);
    if (o.r !== this.run) return;                                      // meant for an earlier room
    if (o.t === 'ready') { if (!this.ready) { this.ready = true; this.onStatus('playing'); } }
    else if (o.t === 'home') this.home();
    else if (o.t === 'i') {
      if (!Array.isArray(o.a) || o.a.length > 30 || !Number.isInteger(o.q) || o.q > this.next) throw new Error('bad input');
      for (let k = Math.max(0, this.next - o.q); k < o.a.length; k++) { this.q.push(readInput(o.a[k])); this.next++; }
      if (this.q.length > 600) throw new Error('input flood');
    }
  }
  private pause(on: boolean, mine: boolean) {
    if (on === this.paused) return;
    this.paused = on; this.link?.send({ t: 'pause', on, by: mine ? 'host' : 'guest' }); this.onPause(on, mine);
  }
  /** Tell the guest which room, with the whole state as it stands. Play waits for the answer. */
  private invite() {
    const g = this.game!;
    this.run++; this.ready = false; this.q = []; this.next = 0; this.ack = -1; this.held = { ...NO_INPUT }; this.filling = true; this.starved = 0; this.low = 99; this.lowN = 0; this.since = 0;
    this.phase = g.s.phase; this.sent = this.flat(); this.fxSent = g.s.fxN;
    this.link?.send({ t: 'start', r: this.run, ...this.room, s: this.sent, paused: this.paused });
  }
  private flat() { const { fx, ...s } = this.game!.s; return tidy(s); }
  private snapshot(mine: Input) {
    const s = this.game!.s; this.phase = s.phase;
    if (this.link!.backlog > 48000) return;                            // the line is behind: a later one says it all
    this.since = 0;
    const now = this.flat(), d = diff(this.sent, now), f = s.fx.filter(x => x.n > this.fxSent).map(tidy);
    this.sent = now; this.fxSent = s.fxN;
    this.link!.send({ t: 's', r: this.run, a: this.ack, i: packInput(mine), ...(d && { d }), ...(f.length && { f }) });
  }
  /** The guest's controls for this tick. A few are kept in hand so that uneven arrival does not show. */
  private take(): Input {
    if (this.filling && this.q.length >= this.want) { this.filling = false; this.starved = 0; }
    if (this.filling || !this.q.length) {
      if (!this.filling) { this.filling = true; this.want = Math.min(12, this.want + 1); this.calm = 0; }
      return ++this.starved > 15 ? { ...NO_INPUT } : { ...this.held, say: 0 };
    }
    let i = this.pull();
    if (++this.calm > 600) { this.calm = 0; this.want = Math.max(2, this.want - 1); }
    this.low = Math.min(this.low, this.q.length);
    if (++this.lowN >= 60) { if (this.low > this.want && this.q.length) i = merge(i, this.pull()); this.low = 99; this.lowN = 0; }
    if (this.q.length > 45) while (this.q.length > this.want) i = merge(i, this.pull());   // after a stall, catch up at once
    this.held = i;
    return i;
  }
  private pull(): Input { this.ack++; return this.q.shift()!; }
}

// ---- guest ----------------------------------------------------------------------------
type At = [x: number, y: number, w: number, h: number];
interface Sample { tick: number; a: { pom: Actor; wick: Actor }; anchor: { pom: string; wick: string }; at: { pom: At; wick: At }; beam: number[]; beamHit: string }
/** Just put back at the start, perhaps still being moved to a later resting place. */
const settling = (s: State) => s.phase === 'play' && s.tick > 9 && s.phaseT < .06;
/** A correction smaller than this is eased into. The same for friends and things, so nobody slips off what they ride. */
const FAR = 5;
const DELAY = 6, AHEAD = 90;         // ticks: how far behind the friend is drawn; how far we run on unheard

export class GuestSync extends Sync {
  /** The host started a room, or brought us back into one (`back`). Draw `game` from now on. */
  onRoom: (r: RoomStart, back: boolean) => void = () => {};
  /** The host left the room for menus or story. */
  onStop: () => void = () => {};
  /** Nothing has been heard for a moment and our friend is standing still. */
  stalled = false;
  private sim: Game | null = null; private auth: State | null = null; private ref: State | null = null;
  private seq = 0; private acked = -1; private pending: Input[] = []; private out: number[][] = []; private lastBits = 0; private lastSay = 0;
  private theirs: Input = { ...NO_INPUT }; private dirty = false; private news: Fx[] = [];
  private shown: Fx[] = []; private shownN = 0; private mineFx: Fx[] = []; private vt = 0;
  private off = new Map<string, [number, number]>(); private samples: Sample[] = []; private rt = 0; private wasAnchor = ''; private seen = '';

  setPaused(on: boolean) { if (on !== this.paused) this.link?.send({ t: 'pause', on }); }
  home() { this.link?.send({ t: 'home', r: this.run }); }

  tick(input: Input): boolean {
    const g = this.sim;
    if (!g || !this.link || !this.ready || this.paused) return false;
    try {
      if (this.dirty) this.reconcile();
      this.stalled = this.pending.length >= AHEAD;
      if (!this.stalled) {
        const p = packInput(input), i = readInput(p);
        this.pending.push(i); this.out.push(p);
        if (this.out.length >= 2 || p[4] !== this.lastBits || p[5] !== this.lastSay) this.flush();
        this.lastBits = p[4]; this.lastSay = p[5];
        g.s.fx = [];
        this.step(i);
        for (const f of g.s.fx) if (this.isMine(f)) { const x = this.show(f, g.s.tick); this.mineFx.push(x); }
      }
      this.present();
    } catch (e) { this.rude(e); return false; }
    return true;
  }
  /** The page could not draw what the host sent. Better a closed line, which the page explains, than a frozen picture. */
  broken(e: unknown) { this.game = this.sim = this.auth = null; this.room = null; this.rude(e); }
  private flush() { if (this.out.length) this.link?.send({ t: 'i', r: this.run, q: this.seq, a: this.out }); this.seq += this.out.length; this.out = []; }
  private step(i: Input) { const t = { ...this.theirs, say: 0 }; if (this.me === 'pom') this.sim!.step(i, t); else this.sim!.step(t, i); }

  protected on(o: any) {
    if (o.t === 'pause') { const on = !!o.on; if (on !== this.paused) { this.paused = on; if (on) this.flush(); this.onPause(on, o.by === 'guest'); } return; }
    if (o.t === 'stop') { this.run = num(o.r, 0, 1e9); this.game = this.sim = this.auth = null; this.room = null; this.ready = false; return this.onStop(); }
    if (o.t === 'start') return this.begin(o);
    if (o.t !== 's' || o.r !== this.run || !this.auth) return;
    if (!Number.isInteger(o.a) || o.a < this.acked || o.a >= this.seq) throw new Error('bad ack');
    if (o.d !== undefined) this.auth = checkState(patch(this.auth, o.d), this.ref!);
    this.pending.splice(0, o.a - this.acked); this.acked = o.a;
    this.theirs = readInput(o.i); this.dirty = true;
    if (Array.isArray(o.f)) for (const f of o.f.slice(0, 200)) this.news.push(readFx(f));
    if (this.news.length > 600) this.news.splice(0, this.news.length - 600);
    this.sample();
  }
  private begin(o: any) {
    const room = this.readStart(o);
    if (!room) { this.onProblem('Your friend\'s game has a room this one does not. Check you both have the same version.'); return; }
    const back = !!this.room && this.room.roomId === room.roomId && !!this.game;
    const sim = new Game(this.rooms(room.roomId), room.variant, room.options);
    this.ref = structuredClone(sim.s);
    sane(o.s);
    this.auth = checkState({ ...o.s, fx: [] }, this.ref);
    sim.s = structuredClone(this.auth);
    this.sim = sim; this.room = room; this.me = other(room.host); this.run = o.r; this.paused = !!o.paused;
    this.seq = 0; this.acked = -1; this.pending = []; this.out = []; this.lastBits = this.lastSay = 0; this.theirs = { ...NO_INPUT }; this.dirty = false; this.news = [];
    this.shown = []; this.shownN = 0; this.mineFx = []; this.vt = this.auth.tick; this.off.clear(); this.samples = []; this.rt = this.auth.tick; this.wasAnchor = ''; this.seen = ''; this.stalled = false;
    const view: Game = Object.create(sim); view.s = sim.s; this.game = view;
    this.sample(); this.present();
    this.ready = true;
    this.link!.send({ t: 'ready', r: this.run });
    this.onRoom(room, back); this.onStatus('playing');
  }
  private readStart(o: any): RoomStart | null {
    if (!Number.isInteger(o.r) || typeof o.roomId !== 'string' || o.roomId.length > 40 || (o.host !== 'pom' && o.host !== 'wick')) throw new Error('bad start');
    let def: RoomDef; try { def = this.rooms(o.roomId); } catch { return null; }
    const v = o.variant ?? {}, whole = (x: unknown, n: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < n;
    if (!def || !whole(v.p, def.variants[0]) || !whole(v.w, def.variants[1])) return null;
    const variant = { p: v.p, w: v.w }; if (def.valid && !def.valid(variant)) return null;
    return { roomId: o.roomId, variant, options: { solo: o.options?.solo === true, relaxed: o.options?.relaxed === true, online: o.options?.online === true }, host: o.host };
  }

  // Put our copy right, then live through what the host has not heard about yet.
  private reconcile() {
    this.dirty = false;
    const g = this.sim!, before = g.s;
    const was = new Map<string, [number, number]>();
    for (const e of before.ents) { const f = this.off.get(e.id); was.set(e.id, [e.x + (f?.[0] ?? 0), e.y + (f?.[1] ?? 0)]); }
    for (const w of ['pom', 'wick'] as const) { const f = this.off.get('@' + w); was.set('@' + w, [before[w].x + (f?.[0] ?? 0), before[w].y + (f?.[1] ?? 0)]); }
    g.s = structuredClone(this.auth!); g.s.fx = [];
    for (const i of this.pending) this.step(i);
    for (const k of was.keys()) this.off.delete(k);
    const fix = (id: string, x: number, y: number) => {
      const p = was.get(id); if (!p) return;
      const dx = p[0] - x, dy = p[1] - y, d = Math.abs(dx) + Math.abs(dy);
      if (d > .002 && d < FAR) this.off.set(id, [dx, dy]);            // small: ease into it. large: they were moved, so jump
    };
    for (const e of g.s.ents) fix(e.id, e.x, e.y);
    fix('@pom', g.s.pom.x, g.s.pom.y); fix('@wick', g.s.wick.x, g.s.wick.y);
    for (const f of this.news) {
      const k = this.mineFx.findIndex(m => m.t === f.t && m.s === f.s && Math.abs(m.tick - f.tick) < 40);
      if (k >= 0) this.mineFx.splice(k, 1); else this.show(f, f.tick);
    }
    this.news = [];
    this.mineFx = this.mineFx.filter(m => m.tick > g.s.tick - 180);
  }
  /** Things we did ourselves are heard at once. The rest waits for the host, so nothing is announced that did not happen. */
  private isMine(f: Fx) {
    const body = this.sim!.def.mode !== 'fog' ? this.me : this.me === 'wick' ? 'pom' : '';       // in fog, Wick moves the one body
    return f.s === (f.t === 'say' ? this.me : body || '-') || (this.me === 'pom' ? f.t === 'voice' || f.t === 'note' : f.t === 'blink');
  }
  private show(f: Fx, tick: number): Fx { this.shown.push({ ...f, n: ++this.shownN, tick: this.vt + 1 }); return { ...f, tick }; }

  /** Which moving thing a friend is standing on or pushing, so they can be drawn with it. */
  private anchorOf(s: State, a: Actor): Ent | undefined {
    if (a.on) return s.ents.find(e => e.id === a.on);
    if (a.push) return s.ents.find(e => e.push && !e.gone && a.y > e.y && a.y - a.h < e.y + e.h && Math.min(Math.abs(a.x + a.w / 2 - e.x), Math.abs(a.x - a.w / 2 - e.x - e.w)) < .3);
    return undefined;
  }
  private sample() {
    const s = this.auth!; if (settling(s)) this.samples = [];             // carried back to the start: nothing before this leads up to it
    const p = this.anchorOf(s, s.pom), w = this.anchorOf(s, s.wick);
    this.samples.push({ tick: s.tick, a: { pom: { ...s.pom }, wick: { ...s.wick } }, anchor: { pom: p?.id ?? '', wick: w?.id ?? '' }, at: { pom: [p?.x ?? 0, p?.y ?? 0, p?.w ?? 0, p?.h ?? 0], wick: [w?.x ?? 0, w?.y ?? 0, w?.w ?? 0, w?.h ?? 0] }, beam: s.beam.slice(), beamHit: s.beamHit });
    if (this.samples.length > 40) this.samples.shift();
  }
  /** Build what the page draws: our friend ahead of the host, theirs a tenth of a second behind it, everything eased. */
  private present() {
    const g = this.sim!, s = g.s, last = this.samples[this.samples.length - 1], fog = g.def.mode === 'fog';
    this.vt += this.vt < s.tick - 3 ? 2 : this.vt > s.tick + 3 ? 0 : 1;
    const target = last.tick - DELAY; this.rt = Math.abs(target - this.rt) > 45 ? target : this.rt + 1 + Math.max(-.5, Math.min(.5, (target - this.rt) * .05));
    for (const [k, o] of this.off) { o[0] *= .86; o[1] *= .86; if (Math.abs(o[0]) + Math.abs(o[1]) < .002) this.off.delete(k); }
    const ents = s.ents.map(e => { const o = this.off.get(e.id); return o ? { ...e, x: e.x + o[0], y: e.y + o[1] } : e; });
    const own = (w: Who): Actor => { const o = this.off.get('@' + w); return o ? { ...s[w], x: s[w].x + o[0], y: s[w].y + o[1] } : { ...s[w] }; };
    const v: State = { ...s, tick: this.vt, ents, pom: own('pom'), wick: own('wick') };
    const them = other(this.me);
    if (!fog) { v[them] = this.friend(them, ents); if (them === 'wick') { const q = this.near(); v.beam = q.beam; v.beamHit = q.beamHit; } }
    else if (this.me === 'pom') { const aim = v.pom.aim; v.pom = { ...this.friend('pom', ents), aim, cool: s.pom.cool, acting: s.pom.acting }; v.wick = this.friend('wick', ents, false); }
    // Endings are the host's to declare.
    const a = this.auth!;
    if (a.phase === 'play' && s.phase !== 'play') { v.phase = 'play'; v.phaseT = a.phaseT; }
    v.solved = a.solved; v.keepsake = a.keepsake;
    this.shown = this.shown.filter(f => f.tick >= this.vt - 60); v.fx = this.shown; v.fxN = this.shownN;
    this.game!.s = v;
  }
  private near(): Sample { let b = this.samples[0]; for (const q of this.samples) if (q.tick <= this.rt + 1.5) b = q; return b; }
  private friend(w: Who, ents: Ent[], ease = true): Actor {
    const auth = this.auth!, sim = this.sim!.s; if (sim.phase === 'play' && (auth.phase === 'caught' || settling(auth))) { this.off.delete('~' + w); this.seen = ''; return { ...sim[w] }; }
    const S = this.samples; let i = S.length - 1; while (i > 0 && S[i - 1].tick > this.rt) i--;
    const b = S[i], a = S[i - 1] ?? b, k = b.tick > a.tick ? Math.max(0, Math.min(1, (this.rt - a.tick) / (b.tick - a.tick))) : 1;
    const A = a.a[w], B = b.a[w], jump = Math.abs(A.x - B.x) + Math.abs(A.y - B.y) > 3;
    let x = jump ? B.x : A.x + (B.x - A.x) * k, y = jump ? B.y : A.y + (B.y - A.y) * k, anchor = '';
    if (!jump && b.anchor[w] && a.anchor[w] === b.anchor[w]) {
      const e = ents.find(e => e.id === b.anchor[w]);
      const p = a.at[w], q = b.at[w], same = (r: At) => Math.abs(r[2] - e!.w) + Math.abs(r[3] - e!.h) < .05;        // a reed that stands up is suddenly tall and thin: its corner says nothing about its rider
      if (e && same(p) && same(q)) { anchor = e.id; x += e.x - (p[0] + (q[0] - p[0]) * k); y += e.y - (p[1] + (q[1] - p[1]) * k); }
    }
    const r: Actor = { ...(k < .5 ? A : B), x, y };
    if (ease) {
      const key = '~' + w, now = this.game!.s[w], o = this.off.get(key);
      if (anchor !== this.wasAnchor && this.seen === w && !jump) { const dx = now.x - x, dy = now.y - y; if (Math.abs(dx) + Math.abs(dy) < FAR) this.off.set(key, [dx, dy]); }
      else if (o && jump) this.off.delete(key);
      const f = this.off.get(key); if (f) { r.x += f[0]; r.y += f[1]; }
      this.wasAnchor = anchor; this.seen = w;
    }
    return r;
  }
}

// ---- suspicion ------------------------------------------------------------------------
function readFx(f: any): Fx {
  if (!f || typeof f !== 'object' || typeof f.t !== 'string' || f.t.length > 40) throw new Error('bad fx');
  return { n: 0, tick: num(f.tick, 0, 1e9), t: f.t, x: num(f.x, -1000, 1000), y: num(f.y, -1000, 1000), to: f.to === 'pom' || f.to === 'wick' ? f.to : 'both', ...(typeof f.v === 'number' && { v: num(f.v, -1e6, 1e6) }), ...(typeof f.s === 'string' && { s: f.s.slice(0, 200) }) };
}
/** Numbers and lists that anyone may count up to without the game standing still. No room comes near these. */
function modest(v: any) {
  if (typeof v === 'number' || typeof v === 'string') { if (Math.abs(Number(v)) > 1e7) throw new Error('bad state: huge'); }
  else if (v && typeof v === 'object') { const k = Object.keys(v); if (k.length > 500) throw new Error('bad state: long'); for (const x of k) modest(v[x]); }
}
/** Make sure a state from outside is one the simulation and the pictures can live with. Returns it, tightened, or throws. */
export function checkState(s: any, ref: State): State {
  const bad = (m: string): never => { throw new Error('bad state: ' + m); };
  if (!s || typeof s !== 'object') bad('none');
  if (!['play', 'caught', 'exit', 'done'].includes(s.phase)) bad('phase');
  for (const k of ['tick', 'phaseT', 'lean', 'leanLeft', 'progress', 'fxN'] as const) if (typeof s[k] !== 'number' || !(s[k] >= 0) || s[k] > 1e9) bad(k);
  if (typeof s.solved !== 'boolean' || typeof s.keepsake !== 'boolean' || typeof s.beamHit !== 'string') bad('flags');
  for (const w of ['pom', 'wick'] as const) {
    const a = s[w], r: any = ref[w]; if (!a || typeof a !== 'object') bad(w);
    for (const k in r) { if (typeof a[k] !== typeof r[k] || typeof a[k] === 'number' && !Number.isFinite(a[k])) bad(`${w}.${k}`); }
    a.who = w; a.w = r.w; a.h = r.h; a.face = a.face < 0 ? -1 : 1;
    for (const k of ['x', 'y', 'sx', 'sy']) a[k] = num(a[k], -1000, 1000);
    for (const k of ['vx', 'vy']) a[k] = num(a[k], -60, 60);
    a.say = num(a.say, 0, 12) | 0;
  }
  if (!Array.isArray(s.ents) || s.ents.length > 1000) bad('ents');
  for (const e of s.ents) {
    if (!e || typeof e !== 'object' || typeof e.id !== 'string' || typeof e.k !== 'string' || e.id.length > 60 || e.k.length > 60) bad('ent');
    for (const k of ['x', 'y', 'w', 'h']) if (typeof e[k] !== 'number' || !Number.isFinite(e[k]) || Math.abs(e[k]) > 1000) bad('ent ' + k);
    for (const k of ['dx', 'dy', 'vy', 'lit', 'mirror']) if (e[k] !== undefined && (typeof e[k] !== 'number' || Math.abs(e[k]) > 1000)) bad('ent ' + k);
  }
  if (!Array.isArray(s.echoes) || s.echoes.length > 200 || !s.echoes.every((e: any) => e && [e.x, e.y, e.r, e.t].every(v => typeof v === 'number' && Math.abs(v) < 1000) && [0, 1, 2].includes(e.loud))) bad('echoes');
  if (!Array.isArray(s.beam) || s.beam.length > 64 || !s.beam.every((v: any) => typeof v === 'number' && Math.abs(v) < 2000)) bad('beam');
  if (!s.vars || typeof s.vars !== 'object' || Array.isArray(s.vars)) bad('vars');
  modest(s.vars); s.ents.forEach((e: any) => modest(e));
  s.fx = [];
  return s;
}
