/** Small shared rules for the Bell's rooms: carrying things on Pom's head, choosing what a beam points at, friendly neighbours. */
import type { Bot } from '../../core/bot.ts';
import { DT, type Game } from '../../core/game.ts';
import type { Build } from '../../core/build.ts';
import type { Ent } from '../../core/types.ts';

export const mid = (e: Ent) => e.x + e.w / 2;
export const cy = (e: Ent) => e.y + e.h / 2;
/** Which of these is the beam pointing at right now? The nearest to its line, if any is near enough. */
export function beamPick(g: Game, list: Ent[], reach = .85, from = 0): Ent | null {
  const b = g.s.beam; let best: Ent | null = null, bd = reach;
  for (let i = from; i + 3 < b.length; i += 2) {
    const [x, y, X, Y] = [b[i], b[i + 1], b[i + 2], b[i + 3]], L = Math.hypot(X - x, Y - y) || 1;
    for (const e of list) { if (e.gone) continue; const q = Math.max(0, Math.min(1, ((mid(e) - x) * (X - x) + (cy(e) - y) * (Y - y)) / L / L)), d = Math.hypot(x + (X - x) * q - mid(e), y + (Y - y) * q - cy(e)); if (d < bd) { bd = d; best = e; } }
  }
  return best;
}
/** Things Pom can balance on the horn: `hx, hy` is home. `put` returns true if that is a place for it. */
export function carryUse(g: Game, e: Ent, kind: string, put: (e: Ent) => boolean) {
  const V = g.s.vars;
  if (V.carry) {
    const c = g.ent(V.carry); V.carry = '';
    if (put(c)) g.fx('clack', mid(c), c.y + c.h); else { c.back = 1; g.fx('rustle', mid(c), c.y); }
  } else if (e.k === kind && !e.stuck) { V.carry = e.id; e.back = 0; e.at = ''; g.fx('pop', mid(e), e.y); }
}
export function carryStep(g: Game, kind: string) {
  const V = g.s.vars, p = g.s.pom;
  if (V.carry && p.poof > 0) { g.ent(V.carry).back = 1; V.carry = ''; }
  for (const e of g.all(kind)) {
    e.held = V.carry === e.id; if (e.stuck) e.use = undefined;                                       // settled for good: no more "use" beside it
    if (e.held) { const x = p.x + p.face * .1 - e.w / 2, y = p.y - 1.5 - e.h; e.x += (x - e.x) * .4; e.y += (y - e.y) * .5; }
    else if (e.back) { const d = Math.hypot(e.hx - e.x, e.hy - e.y), k = Math.min(1, 11 * DT / Math.max(d, 1e-6)); e.x += (e.hx - e.x) * k; e.y += (e.hy - e.y) * k; if (d < .02) { e.x = e.hx; e.y = e.hy; e.back = 0; } }
  }
}
/** A neighbour of Wick's kind. (x, y) is between the feet. `n` picks how they look. */
export function villager(b: Build, x: number, y: number, n: number, h: number, o: object = {}) {
  return b.add('villager', x - .5, y - h, 1, h, { look: n, face: -1 as 1 | -1, mood: 0, talk: 0, no: 0, joy: 0, walk: 0, hold: 0, ask: [] as string[], ...o });
}
/** Timers, and a stroll to wherever `tx, ty` says. */
export function villagers(g: Game) {
  for (const e of g.all('villager')) {
    e.talk = Math.max(0, e.talk - DT); e.no = Math.max(0, e.no - DT); if (e.joy < 9) e.joy = Math.max(0, e.joy - DT); e.walk = 0;
    if (e.tx !== undefined) {
      const d = e.tx - e.x, ty = (e.ty ?? e.y + e.h) - e.h;
      if (Math.abs(d) > .05) { const st = Math.sign(d) * Math.min(Math.abs(d), (e.pace ?? 2.4) * DT); e.x += st; e.face = d > 0 ? 1 : -1; e.walk = 1; } else if (e.look2) e.face = e.look2;
      if (Math.abs(ty - e.y) > .02) e.y += Math.sign(ty - e.y) * Math.min(Math.abs(ty - e.y), 3 * DT);
    } else if (g.s.wick.y < e.y + e.h + 3 && Math.abs(g.s.wick.x - mid(e)) < 6) e.face = g.s.wick.x > mid(e) ? 1 : -1;
  }
}
/** Wick blinks hello: whoever is nearest answers. */
export function greet(g: Game, reach = 3.6): Ent | null {
  let best: Ent | null = null, bd = reach;
  for (const e of g.all('villager')) { const d = Math.hypot(g.s.wick.x - mid(e), g.s.wick.y - e.y - e.h); if (d < bd && e.ask.length) { bd = d; best = e; } }
  if (best) { best.talk = 14 * g.ease; g.fx('glow', mid(best), best.y, 'wick'); }
  return best;
}
/** Bot: put this on Pom's head, whatever is there now. */
export function* fetch(b: Bot, g: Game, id: string): Generator<void, void, void> {
  for (let k = 0; g.s.vars.carry !== id; k++) {
    if (k > 12) throw new Error('cannot pick up ' + id);
    if (g.s.vars.carry) yield* b.use('pom');
    const e = g.ent(id); yield* b.until(() => !e.back, 6);
    yield* b.walk('pom', mid(e), { eps: .1 }); yield* b.wait(.1); yield* b.use('pom');
  }
}
/** Echo outline of a small upright person. */
export function person(e: Ent): { p: number[]; close?: boolean; smooth?: boolean }[] {
  const x = mid(e), y = e.y + e.h, s = e.h, ring: number[] = [];
  for (let i = 0; i < 10; i++) ring.push(x + Math.cos(i * Math.PI / 5) * s * .15, e.y + s * .15 + Math.sin(i * Math.PI / 5) * s * .15);
  return [{ p: ring, close: true, smooth: true }, { p: [x - s * .06, y, x - s * .04, y - s * .34, x - s * .08, y - s * .68, x + s * .08, y - s * .68, x + s * .06, y - s * .34, x + s * .07, y] }];
}
