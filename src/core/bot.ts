import { Game, DT, loudness } from './game.ts';
import type { Ent, Input, Loud, Note, State, Who } from './types.ts';
import { NO_INPUT } from './types.ts';

type G = Generator<void, void, void>;
/**
 * Plays rooms with ordinary inputs. Room scripts are generators; each `yield` is one tick.
 * `latch` keeps a button held while the script does something else, which is also exactly what
 * solo mode does when you switch characters, so one script proves both modes.
 */
export class Bot {
  pom: Input = { ...NO_INPUT }; wick: Input = { ...NO_INPUT };
  private held: Record<Who, Partial<Input>> = { pom: {}, wick: {} };
  readonly g: Game; readonly solo: boolean;
  /** Seconds to wait and see after pressing something. On two computers the answer is never instant, and people know it. */
  readonly pause: number;
  constructor(g: Game, pause = 0) { this.g = g; this.solo = !!g.o.solo; this.pause = pause; }

  /** In fog, Wick's player drives the one body. */
  private drive(who: Who): Input { return this.g.def.mode === 'fog' ? this.wick : this[who]; }
  /** Inputs for this tick, then clear one-tick state. */
  take(): { pom: Input; wick: Input } {
    const r = { pom: { ...this.pom, ...this.held.pom }, wick: { ...this.wick, ...this.held.wick } };
    this.pom = { ...NO_INPUT }; this.wick = { ...NO_INPUT };
    return r;
  }
  latch(who: Who, i: Partial<Input>) { Object.assign(this.held[who], i); }
  release(who: Who) { this.held[who] = {}; }

  *wait(sec: number): G { for (let i = 0; i < sec * 60; i++) yield; }
  *until(c: () => boolean, max = 60, what = ''): G {
    for (let i = 0; !c(); i++) { if (i > max * 60) throw new Error(`${this.g.def.id} ${JSON.stringify(this.g.v)}: waited too long ${what} ${this.where()}`); yield; }
  }
  where() { const { pom: p, wick: w } = this.g.s; return `(pom ${p.x.toFixed(1)},${p.y.toFixed(1)} wick ${w.x.toFixed(1)},${w.y.toFixed(1)} t=${this.g.time.toFixed(1)})`; }
  /** Two jobs at once. Alone, they are done one after the other. */
  *both(a: G, b: G): G {
    if (this.solo) { yield* a; yield* b; return; }
    let x = false, y = false;
    for (;;) { if (!x) x = !!a.next().done; if (!y) y = !!b.next().done; if (x && y) return; yield; }
  }
  /** Walk to x, hopping up steps. `hop: false` never jumps; `glide` holds jump in the air. */
  *walk(who: Who, x: number, o: { hop?: boolean; max?: number; eps?: number } = {}): G {
    const eps = o.eps ?? .12; let stuck = 0, jump = 0;
    for (let i = 0; ; i++) {
      const a = this.g.s[who], d = x - a.x;
      if (Math.abs(d) < eps && a.poof <= 0) return;
      if (i > (o.max ?? 40) * 60) throw new Error(`${this.g.def.id} ${JSON.stringify(this.g.v)}: ${who} cannot walk to ${x} ${this.where()}`);
      this.drive(who).mx = Math.abs(d) < .5 ? Math.sign(d) * Math.max(.3, Math.abs(d) * 1.6) : Math.sign(d);
      stuck = Math.abs(a.vx) < .2 && !a.push ? stuck + 1 : 0;
      if (o.hop !== false && stuck > 8 && a.ground) { jump = 26; stuck = 0; }
      if (jump-- > 0) this.drive(who).jump = true;
      yield;
    }
  }
  /** Run and jump from where they stand to x. Wick glides unless told not to. */
  *leap(who: Who, x: number, o: { glide?: boolean; max?: number; jump?: boolean } = {}): G {
    const g = this.g, dir = Math.sign(x - g.s[who].x); let airborne = false;
    for (let i = 0; ; i++) {
      const a = g.s[who], d = x - a.x;
      if (i > 12 && a.ground && (o.jump !== false || airborne)) break;
      if (!a.ground) airborne = true;
      if (i > (o.max ?? 8) * 60) throw new Error(`${g.def.id}: ${who} leap to ${x} never landed ${this.where()}`);
      this.drive(who).mx = Math.sign(d) === dir ? Math.min(1, Math.abs(d) * 1.5) * dir : 0;
      this.drive(who).jump = o.jump === false ? false : who === 'pom' ? a.vy <= 0 : a.vy <= 0 || o.glide !== false;
      yield;
    }
  }
  /** Climb what Wick is touching until feet are at or above y (or below, going down), pressing `dir` into it. */
  *climb(y: number, dir: -1 | 0 | 1 = 0, max = 15): G {
    const up = this.g.s.wick.y > y;
    for (let i = 0; up ? this.g.s.wick.y > y + .02 : this.g.s.wick.y < y - .05; i++) {
      if (i > max * 60) throw new Error(`${this.g.def.id}: wick cannot climb to ${y} ${this.where()}`);
      this.wick.my = up ? -1 : 1; this.wick.mx = dir; yield;
    }
    if (up && dir) for (let i = 0; i < 90 && !this.g.s.wick.ground; i++) { this.wick.mx = dir; yield; }
  }
  *face(who: Who, dir: -1 | 1): G { while (this.g.s[who].face !== dir) { this[who].mx = dir * .3; yield; } }
  *sing(n: Note): G { for (let i = 0; i < 8; i++) { this.pom.act = true; this.pom.my = n === 3 ? -1 : n === 1 ? 1 : 0; yield; } yield; yield; yield* this.wait(this.pause); }
  *voice(l: Loud): G {
    yield* this.until(() => this.g.s.pom.cool <= 0, 3);
    while (this.g.s.pom.charge === 0 || loudness(this.g.s.pom.charge) < l) { this.pom.sense = true; yield; } yield; yield; yield* this.wait(this.pause);
  }
  *blink(long = false): G { for (let i = 0; i < (long ? 28 : 8); i++) { this.wick.act = true; yield; } yield; yield; yield* this.wait(this.pause); }
  *use(who: Who): G { for (let i = 0; i < 4; i++) { this[who].use = true; yield; } yield; yield; yield* this.wait(this.pause); }
  /** Shine at a world point until `done` (or for `sec`). Leaves the beam latched if `keep`. */
  *shineAt(x: number, y: number, sec: number, done?: () => boolean, keep = false): G {
    for (let i = 0; i < sec * 60; i++) {
      const [ex, ey] = this.g.eye(), d = Math.hypot(x - ex, y - ey) || 1;
      const aim = { sense: true, ax: (x - ex) / d, ay: (y - ey) / d };
      if (keep) this.latch('wick', aim); else Object.assign(this.wick, aim);
      yield; if (done?.()) return;
    }
    if (done) throw new Error(`${this.g.def.id}: beam at ${x},${y} never did its job ${this.where()}`);
  }
  /** Everyone to the exit. */
  *leave(): G {
    const X = this.g.level.exit, c = X.x + X.w / 2;
    if (this.g.def.mode === 'fog') { yield* this.walk('pom', c + .4, { eps: .3 }); yield* this.until(() => this.g.s.phase !== 'play', 5, 'for exit'); return; }
    yield* this.both(this.walk('pom', c + .3, { eps: .4 }), this.walk('wick', c - .3, { eps: .4 }));
    yield* this.until(() => this.g.s.phase !== 'play', 5, 'for exit');
  }
}

/**
 * A game that can be held on to. Online, the state is a new object every tick, so a script that keeps `g.s.pom` or a
 * `g.ent(…)` would go on looking at an old picture. Everything reached through this is always the present one.
 */
export function live(g: Game, state: () => State = () => g.s): Game {
  const look = <T extends object>(now: () => T | undefined): T => { let last = now()!; return new Proxy({} as T, {
    get: (_, k) => ((last = now() ?? last) as any)[k], has: (_, k) => k in (last = now() ?? last), ownKeys: () => Reflect.ownKeys(last = now() ?? last),
    getOwnPropertyDescriptor: (_, k) => { const d = Reflect.getOwnPropertyDescriptor(last, k); return d && { ...d, configurable: true }; },
  }); };
  const ents = new Map<string, Ent>(); let at: { s: State; i: Map<string, Ent> } | null = null;
  const find = (id: string) => { const s = state(); if (at?.s !== s) at = { s, i: new Map() }; let e = at.i.get(id); if (!e && (e = s.ents.find(e => e.id === id))) at.i.set(id, e); return e; };
  const ent = (e: Ent) => { let p = ents.get(e.id); if (!p) ents.set(e.id, p = look(() => find(e.id))); return p; };
  const pom = look(() => state().pom), wick = look(() => state().wick), vars = look(() => state().vars);
  const s = new Proxy({} as State, { get: (_, k) => k === 'pom' ? pom : k === 'wick' ? wick : k === 'vars' ? vars : k === 'ents' ? state().ents.map(ent) : (state() as any)[k] });
  return Object.create(g, { s: { get: () => s } });
}

export interface RunResult { ok: boolean; ticks: number; error?: string }
/** Play one room to the end without drawing. `prep` runs first (fuzzing). */
export function run(g: Game, limitSec = 900): RunResult {
  const b = new Bot(g), script = g.def.bot(b, g);
  let over = false;
  try {
    while (g.s.phase !== 'done') {
      if (!over && g.s.phase === 'play') over = !!script.next().done;
      else if (!over && g.s.phase === 'caught') { return { ok: false, ticks: g.s.tick, error: 'caught' }; }
      const i = b.take(); g.step(i.pom, i.wick);
      if (g.s.tick * DT > limitSec) return { ok: false, ticks: g.s.tick, error: 'time limit ' + b.where() };
      if (over && g.s.phase === 'play') return { ok: false, ticks: g.s.tick, error: 'script ended early ' + b.where() };
    }
  } catch (e) { return { ok: false, ticks: g.s.tick, error: (e as Error).message }; }
  return { ok: true, ticks: g.s.tick };
}
