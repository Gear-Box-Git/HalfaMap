import { Build } from './build.ts';
import { stepGrumble, grumbleHears } from './grumble.ts';
import { Rng } from './rng.ts';
import type { Actor, Ent, Fx, Input, Level, Loud, Note, RoomDef, State, Variant, Who } from './types.ts';

export const DT = 1 / 60;
export const HUM = 4, CALL = 10, SHOUT = 28;
export const RANGE = [HUM, CALL, SHOUT] as const;
export const ECHO_LIFE = 3, RING_SPEED = 26;
export const FOG_CONE = .5;               // half-angle of an aimed fog hum
const GRAV = 26;
const EYE = 1.92;                         // Wick's lantern above the feet

export interface Options {
  /** One person controls both, switching. Rooms loosen anything needing four hands. */
  solo?: boolean;
  /** Relaxed timing: windows are roughly doubled. */
  relaxed?: boolean;
  /** Two computers: a call, a word over the phone and a press each arrive a little late, so timing windows are half as long again. */
  online?: boolean;
}
const bits = (i: Input) => (i.jump ? 1 : 0) | (i.sense ? 2 : 0) | (i.act ? 4 : 0) | (i.use ? 8 : 0) | (i.lean ? 16 : 0);

/**
 * One room being played. Deterministic: same definition, variant, options and inputs give the same state.
 * `s` is plain JSON, so snapshots, rollback and saves are a stringify away. `level` never changes.
 */
export class Game {
  readonly def: RoomDef; readonly v: Variant; readonly o: Options; readonly level: Level;
  s: State;
  /** Set by a room to swallow noise this tick (gusts, bells). */
  hush = false;
  private inp: { pom: Input; wick: Input } = null as any;

  constructor(def: RoomDef, v: Variant, o: Options = {}) {
    this.def = def; this.v = v; this.o = o;
    const b = new Build(...def.size);
    def.build(b, v);
    this.level = b.level;
    const [px, py] = b.level.spawn.pom, [wx, wy] = b.level.spawn.wick;
    this.s = {
      tick: 0, phase: 'play', phaseT: 0,
      pom: actor('pom', px, py), wick: actor('wick', wx, wy),
      ents: b.ents, echoes: [], fx: [], fxN: 0, beam: [], beamHit: '',
      lean: 0, leanLeft: 1, progress: 0, keepsake: false, solved: false, vars: b.vars,
    };
  }
  static variants(def: RoomDef): Variant[] {
    const out: Variant[] = [];
    for (let p = 0; p < def.variants[0]; p++) for (let w = 0; w < def.variants[1]; w++) if (!def.valid || def.valid({ p, w })) out.push({ p, w });
    return out;
  }
  static pick(def: RoomDef, seed: number): Variant {
    const r = new Rng(seed); r.next();
    for (;;) { const v = { p: r.int(def.variants[0]), w: r.int(def.variants[1]) }; if (!def.valid || def.valid(v)) return v; }
  }

  /** The hints that fit the part of the room the friends have reached. */
  get hints() { return this.def.later?.(this) ?? this.def.hints; }

  // ---- helpers for rooms -------------------------------------------------------------
  get time() { return this.s.tick * DT; }
  /** Multiply any timing window by this. */
  get ease() { return (this.o.relaxed ? 2 : this.o.online ? 1.5 : 1) * (this.o.solo ? 3 : 1); }
  ent(id: string): Ent { const e = this.s.ents.find(e => e.id === id); if (!e) throw new Error(`${this.def.id}: no entity ${id}`); return e; }
  all(k: string): Ent[] { return this.s.ents.filter(e => e.k === k && !e.gone); }
  input(who: Who): Input { return this.inp[who]; }
  /** Is this actor's box touching the entity, grown by `pad`? */
  touching(a: Actor, e: Ent, pad = 0): boolean {
    return !e.gone && a.x + a.w / 2 > e.x - pad && a.x - a.w / 2 < e.x + e.w + pad && a.y > e.y - pad && a.y - a.h < e.y + e.h + pad;
  }
  /** Standing on it. */
  standing(a: Actor, e: Ent): boolean { return a.ground && a.on === e.id; }
  dist(a: { x: number; y: number }, e: Ent): number { return Math.hypot(a.x - (e.x + e.w / 2), a.y - (e.y + e.h / 2)); }
  /** Holding the use button next to it. */
  holding(who: Who, e: Ent): boolean { return this.inp[who].use && this.touching(this.s[who], e, .45) && this.s.phase === 'play'; }
  fx(t: string, x: number, y: number, to: Fx['to'] = 'both', v?: number, s?: string) {
    this.s.fx.push({ n: ++this.s.fxN, tick: this.s.tick, t, x, y, to, ...(v !== undefined && { v }), ...(s !== undefined && { s }) });
  }
  /** Something useful happened: resets the hint timer. */
  progress() { this.s.progress = this.s.tick; }
  /** The room's puzzle is finished. Safe to call every tick. */
  solve() { if (!this.s.solved) { this.s.solved = true; this.progress(); this.fx('solved', this.s.pom.x, this.s.pom.y - 2); } }
  /** Move something; anyone standing on it is carried. Call at most once per tick per entity. */
  move(e: Ent, x: number, y: number) { e.dx = x - e.x; e.dy = y - e.y; e.x = x; e.y = y; }
  /** Slide towards a target at a speed in units per second. Returns true on arrival. */
  slide(e: Ent, x: number, y: number, speed: number): boolean {
    const d = Math.hypot(x - e.x, y - e.y), st = speed * DT;
    if (d < 1e-6) return true;
    if (d <= st) { this.move(e, x, y); return true; }
    this.move(e, e.x + (x - e.x) / d * st, e.y + (y - e.y) / d * st);
    return false;
  }
  /** Gently return someone to their last safe footing. They stop standing on whatever let them down, or it would go on letting them down. */
  poof(a: Actor) { if (a.poof <= 0 && this.s.phase === 'play') { a.poof = .7; a.vx = a.vy = 0; a.on = ''; a.ground = false; this.fx('poof', a.x, a.y - a.h / 2); } }
  /** The Grumble carries both friends back to the start. Puzzle progress is kept. */
  caught() { if (this.s.phase === 'play') { this.s.phase = 'caught'; this.s.phaseT = 0; this.fx('caught', this.s.pom.x, this.s.pom.y); } }
  /** The same trip, asked for from the pause menu when someone has lost their way. */
  home() { if (this.s.phase === 'play') { this.s.phase = 'caught'; this.s.phaseT = 0; this.fx('home', this.s.pom.x, this.s.pom.y); } }
  /** Make a noise that sleepers may hear. */
  noise(x: number, y: number, loud: Loud) { if (!this.hush) grumbleHears(this, x, y, loud); }

  // ---- stepping ----------------------------------------------------------------------
  step(pom: Input, wick: Input) {
    const s = this.s;
    this.inp = { pom, wick };
    s.tick++; s.phaseT += DT;
    if (s.fx.length && s.fx[0].tick < s.tick - 60) s.fx = s.fx.filter(f => f.tick >= s.tick - 60);
    for (const e of s.echoes) e.t += DT;
    if (s.echoes.length && s.echoes[0].t > ECHO_LIFE) s.echoes = s.echoes.filter(e => e.t <= ECHO_LIFE);
    if (s.phase === 'done') return;
    if (s.phase === 'caught') {
      if (s.phaseT > 1.6) {
        const L = this.level.spawn;
        s.pom = { ...actor('pom', ...L.pom), prev: bits(pom) }; s.wick = { ...actor('wick', ...L.wick), prev: bits(wick) };
        for (const e of s.ents) if (e.k === 'grumble') { e.mood = 0; e.t = 0; e.calls = 0; e.settle = 0; e.grab = 0; }
        s.phase = 'play'; s.phaseT = 0;
      }
      return;
    }
    if (s.phase === 'exit') { if (s.phaseT > .9) { s.phase = 'done'; s.phaseT = 0; } return; }

    for (const e of s.ents) { e.dx = 0; e.dy = 0; if (e.lit) e.lit = Math.max(0, e.lit - DT); }
    this.hush = false;
    this.def.update?.(this);
    this.carry(s.pom); this.carry(s.wick);
    this.crates();

    if (this.def.mode === 'fog') this.stepFog(pom, wick);
    else {
      this.stepActor(s.pom, pom); this.stepActor(s.wick, wick);
      this.pomVoice(pom); this.wickLight(wick);
      this.leanIn(pom, wick);
    }
    for (const w of ['pom', 'wick'] as const) {
      const a = s[w], i = this.inp[w];
      if (i.say && a.sayT <= 0) { a.say = i.say; a.sayT = 2.2; this.fx('say', a.x, a.y - a.h - .5, 'both', i.say, w); }
      if (a.sayT > 0) a.sayT -= DT; else a.say = 0;
      if (i.use && !(a.prev & 8) && a.poof <= 0) this.tryUse(a);
      a.prev = bits(i);
    }
    stepGrumble(this);
    const X = this.level.exit;
    const inX = (a: Actor) => a.poof <= 0 && a.x > X.x && a.x < X.x + X.w && a.y > X.y && a.y <= X.y + X.h + .1;
    if (!s.vars.locked && inX(s.pom) && inX(s.wick) && (s.phase as string) === 'play') {
      s.vars.exitT = (s.vars.exitT ?? 0) + DT;
      if (s.vars.exitT > .35) { s.solved = true; s.phase = 'exit'; s.phaseT = 0; this.fx('exit', X.x + X.w / 2, X.y + 1); }
    } else s.vars.exitT = 0;
  }

  private tryUse(a: Actor) {
    let best: Ent | null = null, bd = 9;
    for (const e of this.s.ents) {
      if (e.gone || !e.use || (e.use !== 'both' && e.use !== a.who) || !this.touching(a, e, .45)) continue;
      const d = Math.abs(a.x - (e.x + e.w / 2)) + Math.abs(a.y - a.h / 2 - (e.y + e.h / 2)) * .5;
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) return;
    a.still = 0;
    if (best.k === 'keepsake') { best.gone = true; this.s.keepsake = true; this.fx('keepsake', best.x + .4, best.y, 'both', best.index); this.progress(); return; }
    this.def.onUse?.(this, best, a.who);
  }

  // ---- bodies ------------------------------------------------------------------------
  cell(cx: number, cy: number): number {
    const L = this.level;
    if (cx < 0 || cx >= L.cw) return 1;
    if (cy < 0 || cy >= L.ch) return 0;
    return L.cells[cy * L.cw + cx];
  }
  rockAt(x: number, y: number): boolean { return this.cell(Math.floor(x * 2), Math.floor(y * 2)) > 0; }
  /** Does a box (left, top, right, bottom) overlap rock or a solid thing? */
  blocked(l: number, t: number, r: number, b: number, skip = ''): boolean {
    const e = 1e-4;
    for (let j = Math.floor((t + e) * 2); j <= Math.floor((b - e) * 2); j++)
      for (let i = Math.floor((l + e) * 2); i <= Math.floor((r - e) * 2); i++) if (this.cell(i, j)) return true;
    for (const n of this.s.ents) if (n.solid === 1 && !n.gone && n.id !== skip && r - e > n.x && l + e < n.x + n.w && b - e > n.y && t + e < n.y + n.h) return true;
    return false;
  }
  private free(a: Actor, x: number, y: number, skip = '') { return !this.blocked(x - a.w / 2, y - a.h, x + a.w / 2, y, skip); }
  /** What holds up feet at (x±hw, y)? '' rock, an entity id, or null. */
  private support(x: number, y: number, hw: number, prevY = y): string | null {
    const j = Math.floor((y + .02) * 2);
    for (let i = Math.floor((x - hw + 1e-4) * 2); i <= Math.floor((x + hw - 1e-4) * 2); i++) if (this.cell(i, j)) return '';
    for (const n of this.s.ents) if (n.solid && !n.gone && x + hw > n.x + 1e-4 && x - hw < n.x + n.w - 1e-4 && y + .03 >= n.y && y - .15 <= n.y && prevY <= n.y + .15) return n.id;
    return null;
  }
  private carry(a: Actor) {
    if (a.poof > 0) return;
    if (a.on) {
      const e = this.s.ents.find(e => e.id === a.on);
      if (e && (e.dx || e.dy)) {
        if (this.free(a, a.x + e.dx!, a.y, e.id)) a.x += e.dx!;
        if (this.free(a, a.x, a.y + e.dy!, e.id)) a.y += e.dy!;
      }
    }
    for (const n of this.s.ents) {              // a moving solid has come into someone: ease them out of it
      if (n.solid !== 1 || n.gone || !(n.dx || n.dy || n.fresh)) continue;
      const l = a.x + a.w / 2 - n.x, r = n.x + n.w - (a.x - a.w / 2), t = a.y - n.y, b = n.y + n.h - (a.y - a.h);
      if (l <= 0 || r <= 0 || t <= 0 || b <= 0) continue;
      if (t < .6 && this.free(a, a.x, n.y, n.id)) { a.y = n.y; continue; }
      const out = (l < r ? [-l, r] : [r, -l]).find(d => this.free(a, a.x + d, a.y, n.id));     // the near side, or the far one if rock is in the way
      if (out !== undefined) a.x += out; else this.poof(a);                                    // nowhere left to stand
    }
  }
  private crates() {
    for (const e of this.s.ents) {
      if (!e.push || e.gone) continue;
      e.vy = Math.min(14, (e.vy ?? 0) + GRAV * DT);
      let ny = e.y + e.vy * DT;
      if (this.blocked(e.x, e.y, e.x + e.w, ny + e.h, e.id)) {
        let k = 0; ny = e.y;
        while (k++ < 20 && !this.blocked(e.x, ny, e.x + e.w, ny + e.h + .02, e.id)) ny += .02;
        if (e.vy > 5) { this.fx('thud', e.x + e.w / 2, e.y + e.h); this.noise(e.x, e.y, 1); }
        e.vy = 0;
      }
      if (ny !== e.y) { e.dy = ny - e.y; e.y = ny; }
      if (e.y > this.level.h + 2) { e.x = e.hx ?? e.x; e.y = e.hy ?? 0; e.vy = 0; this.fx('poof', e.x, e.y); }
    }
  }

  private stepActor(a: Actor, i: Input) {
    const s = this.s, pom = a.who === 'pom';
    if (a.poof > 0) { a.poof -= DT; if (a.poof <= .35 && (a.x !== a.sx || a.y !== a.sy)) { a.x = a.sx; a.y = a.sy; a.vx = a.vy = 0; } return; }
    const aiming = pom ? i.act : i.sense;           // up/down choose a note or tilt the beam
    const up = i.my < -.5, pressJump = i.jump && !(a.prev & 1) && !(aiming && up);
    let mx = Math.abs(i.mx) < .15 ? 0 : i.mx;
    if (pom && i.act) mx = 0;
    a.jumpBuf = pressJump ? .12 : Math.max(0, a.jumpBuf - DT);
    a.coyote = a.ground ? .1 : Math.max(0, a.coyote - DT);

    // climbing
    const touch = !pom && this.climbable(a);
    if (a.climb && !touch) { a.climb = false; if (up) a.vy = -6; }
    else if (touch && !a.climb && ((up && !aiming) || (!a.ground && a.vy > 0 && mx && !this.free(a, a.x + Math.sign(mx) * .1, a.y)))) a.climb = true;
    if (a.climb && pressJump && !up) { a.climb = false; a.vy = -6.5; a.vx = -a.face * 3; a.jumpBuf = 0; }
    if (a.climb && a.ground && i.my > .5) a.climb = false;

    const top = pom ? 4.2 : a.climb ? 1.8 : a.glide ? 5.2 : 4.5;
    const acc = (a.ground ? 45 : 24) * DT, tv = mx * top;
    a.vx += Math.max(-acc, Math.min(acc, tv - a.vx));
    if (mx) a.face = mx > 0 ? 1 : -1;
    a.glide = false;
    if (a.climb) a.vy = (aiming ? 0 : i.my) * 3.4;
    else {
      if (a.jumpBuf > 0 && a.coyote > 0) { a.vy = pom ? -9.5 : -10; a.jumpBuf = a.coyote = 0; a.ground = false; this.fx('hop', a.x, a.y, 'both', 0, a.who); }
      if (!i.jump && a.vy < -4 && !a.ground) a.vy = -4;
      a.vy = Math.min(13, a.vy + GRAV * DT);
      if (!pom && a.vy > 1.5 && (i.jump || (up && !aiming))) { a.vy = Math.max(1.5, a.vy - 60 * DT); a.glide = true; }
    }

    // sideways
    const px = a.x, py = a.y; a.push = false;
    let nx = a.x + a.vx * DT;
    if (!this.free(a, nx, a.y)) {
      let ok = false;
      if (a.ground && mx) for (const k of [.25, .52]) if (this.free(a, nx, a.y - k) && this.free(a, a.x, a.y - k)) { a.y -= k; ok = true; break; }
      if (!ok && pom && mx && a.ground) {
        const c = s.ents.find(e => e.push && !e.gone && a.y > e.y + .1 && a.y - a.h < e.y + e.h && (mx > 0 ? Math.abs(a.x + a.w / 2 - e.x) < .12 : Math.abs(a.x - a.w / 2 - e.x - e.w) < .12));
        if (c) {
          a.push = true;
          const d = Math.sign(mx) * 1.9 * DT;
          if (!this.blocked(c.x + d, c.y, c.x + c.w + d, c.y + c.h - .02, c.id)) { c.x += d; c.dx = d; nx = a.x + d; ok = this.free(a, nx, a.y); if (s.tick % 24 === 0) this.fx('scrape', c.x, c.y + c.h, 'pom'); }
        }
      }
      if (!ok) { nx = a.x; a.vx = 0; }
    }
    a.x = nx;

    // up and down
    let ny = a.y + a.vy * DT; const was = a.ground, fall = a.vy;
    a.ground = false; a.on = '';
    if (a.vy < 0) {
      if (!this.free(a, a.x, ny)) { a.vy = 0; ny = a.y; }
      a.y = ny;
    } else {
      const sup = this.landing(a, a.y, ny);
      if (sup) { a.y = sup.y; a.vy = 0; a.ground = true; a.on = sup.id; if (a.climb && i.my >= 0) a.climb = false; }
      else a.y = ny;
    }
    if (a.ground && !was && fall > 4) { this.fx('land', a.x, a.y, 'both', fall, a.who); }
    if (a.ground && Math.abs(a.vx) > 1 && s.tick % 16 === 0) this.fx('step', a.x, a.y, 'both', 0, a.who);
    const moved = Math.hypot(a.x - px, a.y - py) > .012;
    a.still = moved || i.sense || i.act ? 0 : a.still + DT;
    if (a.ground && a.on === '' && s.tick % 6 === 0 && this.support(a.x - .5, a.y, .1) === '' && this.support(a.x + .5, a.y, .1) === '' && !s.ents.some(e => e.sting && !e.gone && this.touching(a, e, .3))) { a.sx = a.x; a.sy = a.y; }
    if (a.y - a.h > this.level.h + .5) this.poof(a);
  }
  private landing(a: Actor, y0: number, y1: number): { y: number; id: string } | null {
    const l = a.x - a.w / 2 + 1e-4, r = a.x + a.w / 2 - 1e-4;
    let best: { y: number; id: string } | null = null;
    for (let j = Math.floor(y0 * 2 - 1e-3); j <= Math.floor(y1 * 2 + .04); j++) {
      const ty = j / 2; if (ty < y0 - .02) continue;
      let hit = false;
      for (let i = Math.floor(l * 2); i <= Math.floor(r * 2) && !hit; i++) hit = this.cell(i, j) > 0;
      if (hit) { best = { y: ty, id: '' }; break; }
    }
    for (const n of this.s.ents) if (n.solid && !n.gone && r > n.x && l < n.x + n.w && y0 <= n.y + .16 && y1 >= n.y - .02 && (!best || n.y < best.y) && (n.y >= y0 || this.free(a, a.x, n.y, n.id))) best = { y: n.y, id: n.id };
    return best;
  }
  climbable(a: Actor): boolean {
    for (let j = Math.floor((a.y - a.h * .7) * 2); j <= Math.floor((a.y - .1) * 2); j++)
      for (const x of [a.x - a.w / 2 - .12, a.x + a.w / 2 + .12]) if (this.cell(Math.floor(x * 2), j) === 2) return true;
    return this.s.ents.some(e => e.climb && !e.gone && a.x > e.x - .15 && a.x < e.x + e.w + .15 && a.y > e.y + .05 && a.y - a.h * .7 < e.y + e.h);
  }

  // ---- senses ------------------------------------------------------------------------
  private pomVoice(i: Input) {
    const s = this.s, a = s.pom;
    a.cool = Math.max(0, a.cool - DT);
    if (a.poof > 0) { a.charge = a.acting = 0; return; }
    if (i.sense && i.my > .7 && a.charge > 0) { a.charge = 0; a.cool = .15; }        // down swallows a shout before it gets out
    if (i.sense && a.cool <= 0) a.charge += DT;
    else if (a.charge > 0) { this.voice(loudness(a.charge)); a.charge = 0; }
    if (i.act) { a.acting += DT; a.charge = 0; }
    else if (a.acting > 0) { a.acting = 0; const n = noteFrom(a.aim); a.aim = 0; this.sing(n); }
    if (i.act) a.aim = i.my < -.4 ? -1 : i.my > .4 ? 1 : 0;
  }
  /** Send out an echo. */
  voice(l: Loud) {
    const a = this.s.pom;
    a.cool = .35;
    const x = a.x + a.face * .4, y = a.y - 1.2;
    this.s.echoes.push({ x, y, r: RANGE[l], t: 0, loud: l });
    this.fx('voice', x, y, 'both', l);
    if (l) this.noise(x, y, l);
  }
  private sing(n: Note) {
    const a = this.s.pom, x = a.x + a.face * .4, y = a.y - 1.2;
    this.fx('note', x, y, 'both', n);
    this.def.onNote?.(this, n, x, y);
  }
  eye(): [number, number] { const w = this.s.wick; return [w.x + w.face * .12, w.y - EYE]; }
  private wickLight(i: Input) {
    const s = this.s, a = s.wick;
    s.beam = []; s.beamHit = '';
    if (a.poof > 0) { a.acting = 0; return; }
    if (i.sense) {
      if (i.ax || i.ay) { if (Math.abs(i.ax) > .2) a.face = i.ax > 0 ? 1 : -1; a.aim = Math.atan2(i.ay, Math.abs(i.ax)); }
      else { a.charge = Math.abs(i.my) > .2 ? Math.min(1, a.charge + DT * 2.5) : 0; a.aim += Math.sign(Math.abs(i.my) > .2 ? i.my : 0) * (.25 + a.charge * 1.1) * DT; }
      a.aim = Math.max(-1.45, Math.min(1.2, a.aim));
      this.shine();
    } else a.charge = 0;
    if (i.act) a.acting += DT;
    else if (a.acting > 0) {
      const long = a.acting > .32; a.acting = 0;
      const [x, y] = this.eye();
      this.fx('blink', x, y, 'wick', long ? 1 : 0);
      this.def.onBlink?.(this, long, x, y);
    }
  }
  private shine() {
    const s = this.s, a = s.wick;
    let [x, y] = this.eye(), dx = Math.cos(a.aim) * a.face, dy = Math.sin(a.aim), left = 40, last = '';
    const pts = [x, y];
    for (let n = 0; n < 12 && left > 0; n++) {
      let t = left, mir: Ent | null = null, hit = '';
      for (const e of s.ents) {
        if (e.mirror === undefined || e.gone || e.id === last) continue;
        const cx = e.x + e.w / 2, cy = e.y + e.h / 2, hl = e.w / 2, ux = Math.cos(e.mirror), uy = Math.sin(e.mirror);
        const den = dx * uy - dy * ux; if (Math.abs(den) < 1e-6) continue;
        const k = ((cx - x) * uy - (cy - y) * ux) / den, m = ((cx - x) * dy - (cy - y) * dx) / den;
        if (k > .02 && k < t && Math.abs(m) <= hl) { t = k; mir = e; }
      }
      for (const e of s.ents) if (e.block && !e.gone && e.mirror === undefined) { const k = rayBox(x, y, dx, dy, e); if (k !== null && k < t) { t = k; mir = null; hit = e.id; } }
      for (let k = 0; k < t; k += .1) if (this.rockAt(x + dx * k, y + dy * k) && k > .05) { t = k; mir = null; hit = ''; break; }
      const ex = x + dx * t, ey = y + dy * t;
      for (const e of s.ents) if (!e.gone) {
        const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
        const q = Math.max(0, Math.min(t, (cx - x) * dx + (cy - y) * dy));
        if (Math.hypot(x + dx * q - cx, y + dy * q - cy) < Math.max(e.w, e.h) * .4 + .25 + (n ? 0 : q * .06)) { if (e.needBeam && !e.lit) this.progressSoft(); e.lit = Math.max(e.lit ?? 0, 3); }
      }
      pts.push(ex, ey); left -= t;
      if (!mir) { s.beamHit = hit; break; }
      const ux = Math.cos(mir.mirror!), uy = Math.sin(mir.mirror!), d = 2 * (dx * ux + dy * uy);
      dx = d * ux - dx; dy = d * uy - dy; x = ex; y = ey; last = mir.id;
    }
    s.beam = pts.map(v => Math.round(v * 1000) / 1000);
  }
  /** Looking at a clue counts a little towards not being stuck. */
  private progressSoft() { this.s.progress = Math.max(this.s.progress, this.s.tick - 45 * 60); }
  private leanIn(p: Input, w: Input) {
    const s = this.s, close = Math.abs(s.pom.x - s.wick.x) < 1.6 && Math.abs(s.pom.y - s.wick.y) < 1;
    if (this.def.mode === 'open' || s.vars.joined) return;               // nothing is hidden from anyone
    if (s.lean > 0) { s.lean = Math.max(0, s.lean - DT); return; }
    s.vars.leanT = p.lean && w.lean && close && s.leanLeft > 0 ? (s.vars.leanT ?? 0) + DT : 0;
    if (s.vars.leanT > .4) { s.lean = 5; s.leanLeft--; s.vars.leanT = 0; this.fx('lean', (s.pom.x + s.wick.x) / 2, s.pom.y - 1.5); }
  }

  // ---- fog: one body, two drivers ----------------------------------------------------
  private stepFog(p: Input, w: Input) {
    const s = this.s, a = s.pom;
    this.stepActor(a, { ...w, sense: false, act: false });
    a.cool = Math.max(0, a.cool - DT);
    // Pom's player turns the horn and hums; breath comes back slowly, so where to listen matters.
    if (p.ax || p.ay) a.aim = Math.atan2(p.ay, p.ax);
    else if (p.mx || p.my) { const want = Math.atan2(p.my, p.mx), d = Math.atan2(Math.sin(want - a.aim), Math.cos(want - a.aim)); a.aim += Math.max(-4 * DT, Math.min(4 * DT, d)); }
    const V = s.vars, puffs = V.breath !== undefined;
    if (puffs) { V.breath = Math.min(3, V.breath + DT * this.ease / V.refill); V.pff = Math.max(0, (V.pff ?? 0) - DT); }
    if (p.sense && !V.fogPrev && a.cool <= 0 && a.poof <= 0 && puffs && V.breath < 1) V.pff = .7;
    else if (p.sense && !V.fogPrev && a.cool <= 0 && a.poof <= 0) {
      if (puffs) V.breath--;
      a.cool = puffs ? .5 : 1.6; s.echoes.push({ x: a.x, y: a.y - 1.2, r: 11, t: 0, loud: 0, aim: a.aim });
      this.fx('voice', a.x, a.y - 1.2, 'both', 0);
    }
    s.vars.fogPrev = p.sense;
    if (p.act) { a.acting += DT; s.vars.fogNote = p.my < -.4 ? 3 : p.my > .4 ? 1 : 2; }
    else if (a.acting > 0) { a.acting = 0; this.fx('note', a.x, a.y - 1.2, 'both', s.vars.fogNote); this.def.onNote?.(this, s.vars.fogNote, a.x, a.y - 1.2); }
    const f = s.wick;                                  // Wick keeps a hand on Pom's back
    const tx = a.x - a.face * .85;
    f.x += (tx - f.x) * Math.min(1, DT * 9); f.y += (a.y - f.y) * Math.min(1, DT * 14);
    f.face = a.face; f.ground = a.ground; f.vx = a.vx; f.vy = a.vy; f.poof = a.poof;
  }
}

export const loudness = (charge: number): Loud => charge < .28 ? 0 : charge < .85 ? 1 : 2;
export const noteFrom = (aim: number): Note => aim < -.5 ? 3 : aim > .5 ? 1 : 2;

function rayBox(x: number, y: number, dx: number, dy: number, e: Ent): number | null {
  let lo = .02, hi = 60;
  for (const [o, d, a, b] of [[x, dx, e.x, e.x + e.w], [y, dy, e.y, e.y + e.h]]) {
    if (Math.abs(d) < 1e-9) { if (o < a || o > b) return null; continue; }
    const p = (a - o) / d, q = (b - o) / d;
    lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q));
  }
  return lo <= hi ? lo : null;
}
function actor(who: Who, x: number, y: number): Actor {
  return { who, x, y, w: who === 'pom' ? .86 : .7, h: who === 'pom' ? 1.15 : 2.1, vx: 0, vy: 0, face: 1, ground: false, climb: false, glide: false, push: false, on: '', sx: x, sy: y, poof: 0, charge: 0, acting: 0, aim: 0, coyote: 0, jumpBuf: 0, cool: 0, still: 0, say: 0, sayT: 0, prev: 0 };
}
