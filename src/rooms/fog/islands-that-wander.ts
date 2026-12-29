import type { Ent, RoomDef } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { GAP, breath, ground, humAt, touched } from './common.ts';

/**
 * Sleepy shell-backs drift about on a sea of fog. By the time an echo is home its island has moved on, so the drawing
 * shows where it was, and which way it was going. Last comes their mother, and a ride with things to hop.
 */
const Y = 11, MUM = 7, DOCK = 48.4, SHORE = 88.6, SPEED = 1.7;
const REEFS = [58, 64.5, 70, 75.5, 80.5];
const facts = (n: number) => { const r = new Rng(n * 61 + 17), low = REEFS.map(() => r.next() < .5); low[0] = true; low[1] = false; return { phase: [0, 1, 2, 3, 4].map(() => r.next() * 6.28), low }; };
/** [middle of the drift, how far each way, seconds there and back, height, rise and fall]. */
const DRIFT: [number, number, number, number, number][] = [[12, 1.3, 9, Y, 0], [17.2, 1.4, 11, Y - .3, 0], [31.6, 1.4, 9, Y, .5], [36.8, 1.5, 12, Y - .4, .4], [42, 1.4, 10, Y - .1, .5]];
const room: RoomDef = {
  id: 'fog-2', place: 1, name: 'Islands That Wander', mode: 'fog', size: [100, 16], variants: [1, 8], minutes: 4,
  build(b, v) {
    const f = facts(v.w); ground(b, [[0, Y], [8.5, GAP], [20.8, Y], [28, GAP], [45.5, Y], [47.8, GAP], [SHORE, Y]]); b.spawn(3, Y, 2.1, Y).exit(96, Y);
    DRIFT.forEach(([x], i) => b.add('wanderer', x - 1.4, Y, 2.8, .4, { id: 'w' + i, solid: 2, ghost: 0, gx: 0, gy: 0, gd: 1, plip: 0, way: 0, ph: f.phase[i] }));
    b.add('wanderer', DOCK, Y, MUM, .4, { id: 'mum', solid: 2, mum: true, ghost: 0, gx: DOCK, gy: Y, gd: 1, plip: 0 });
    REEFS.forEach((x, i) => { if (f.low[i]) b.rock(x, Y - 1, 1, 1); else b.rock(x, 0, 1, 9); });         // a stump to hop, or a hanging root to stand under
    b.vars = { ...breath(b, 2.6), low: f.low, clock: 0, sail: false };
  },
  update(g) {
    const s = g.s, V = s.vars, p = s.pom, slow = g.ease > 1 ? .7 : 1; V.clock += DT * slow;
    DRIFT.forEach(([x, far, T, y, rise], i) => {
      const e = g.ent('w' + i), a = V.clock * 6.283 / T + e.ph, way = Math.cos(a) >= 0 ? 1 : -1; if (e.way && way !== e.way) { e.plip = .9; g.fx('drip', e.x + 1.4, y); } e.way = way;
      const on = g.standing(p, e); if (on && !e.on2) { g.progress(); g.fx('squeak', e.x + 1.4, y); } e.on2 = on; g.move(e, x - 1.4 + Math.sin(a) * far, y + Math.sin(a * .7 + i) * rise); echoed(g, e, way);
    });
    mother(g, g.ent('mum'), slow);
  },
  answer: v => JSON.stringify(facts(v.w)),
  hints: [
    { pom: 'Hum out over the gap. The drawing shows where an island was, not where it is.', wick: 'The little tail lines show which way an island was going.' },
    { pom: 'An island says "blup" when it turns round. That is the time to hum.', wick: 'Wait until it drifts close to the edge. Then hop a little ahead of it.' },
    { pom: 'On the big one, keep humming forwards. Say "hop" for a stump, "stay" for a hanging root.', wick: 'On the big one, stand near the middle. Hop over stumps. Stand still under hanging roots.' },
  ],
  *bot(b, g) {
    const s = () => g.s.pom, V = g.s.vars, w = DRIFT.map((_, i) => g.ent('w' + i)), mum = g.ent('mum'), on = (e: Ent) => g.standing(s(), e);
    const banks: [number, number[], number][] = [[8.2, [0, 1], 21.6], [27.7, [2, 3, 4], 46.3]];
    for (const [edge, list, shore] of banks) for (let k = 0; s().x < shore - 1; k++) {
      if (k > 25) throw new Error('islands ' + b.where()); yield* b.walk('pom', edge - .2, { eps: .1 }); yield* humAt(b, g, edge + 3, Y); let ok = true;
      for (const i of [...list, -1]) {
        const e = w[i], at = e ? () => e.x : () => shore - .5;
        for (let q = 0; ; q++) { if (q > 60 * 25) { ok = false; break; } if (s().poof > 0) { ok = false; break; } const gap = at() - s().x - .4, cur = w[list[list.indexOf(i) - 1]] ?? (i < 0 ? w[list[list.length - 1]] : null);
          if (gap < 1.85 && s().ground) break; if (cur && on(cur)) b.wick.mx = Math.max(-1, Math.min(1, (cur.x + cur.w - .35 - s().x) * 2)); yield; }
        if (!ok) break; yield* b.leap('pom', at() + (e ? 1.1 : 1)); if (e ? !on(e) : s().x < shore - 1) { ok = false; break; }
      }
      if (!ok) yield* b.until(() => s().poof <= 0 && s().ground, 8);
    }
    for (let k = 0; s().x < SHORE; k++) {
      if (k > 10) throw new Error('mother'); yield* b.walk('pom', 47.4, { eps: .1 }); yield* b.until(() => mum.x < DOCK + .1, 30); yield* b.leap('pom', DOCK + 2);
      while (s().poof <= 0) {
        if (mum.x + MUM > SHORE - .4 && mum.x + MUM >= SHORE - 1) { yield* b.walk('pom', mum.x + MUM - .4, { eps: .1 }); yield* b.leap('pom', SHORE + 1); break; }
        const i = REEFS.findIndex(x => x + 1.2 > s().x), d = i < 0 ? 9 : REEFS[i] - s().x, stump = i >= 0 && V.low[i], perch = s().ground && !on(mum), want = perch ? s().x + 2 : mum.x + 2.6; if (V.breath >= 1 && s().cool <= 0) { b.pom.sense = true; b.pom.ax = 1; }
        if (stump && d < 1.15 && d > .4) { yield* b.leap('pom', REEFS[i] + 1.9); continue; } b.wick.mx = Math.max(-1, Math.min(1, (want - s().x) * 2)); yield;
      }
      yield* b.until(() => s().poof <= 0 && s().ground, 8);
    }
    yield* b.leave();
  },
};
/** The front of a hum goes by: note where the thing was at that moment. */
function echoed(g: Game, e: Ent, way: number) {
  e.plip = Math.max(0, e.plip - DT); e.ghost = Math.max(0, e.ghost - DT); for (const f of [.15, .5, .85]) if (touched(g, e.x + e.w * f, e.y + .3)) { e.ghost = 3.2; e.gx = e.x; e.gy = e.y; e.gd = way; break; }
}
/** She only stirs with someone on her back, and goes home again for anyone who falls off. */
function mother(g: Game, e: Ent, slow: number) {
  const V = g.s.vars, on = g.standing(g.s.pom, e), was = V.sail; if (on) { V.sail = true; V.off = 0; } else if (V.sail) { V.off += DT; if (g.s.pom.poof > 0 || V.off > 1.2 && (g.s.pom.y > Y + 1 || g.s.pom.x < e.x - 1 || g.s.pom.x > e.x + MUM + 1)) V.sail = false; }
  if (V.sail && !was) { e.plip = 1.2; g.fx('stir', e.x + 3, e.y); g.progress(); } const end = SHORE - MUM - .3;
  if (V.sail && !on && g.s.pom.ground) g.move(e, e.x, Y);                  // someone is sitting on a stump: she waits
  else if (V.sail) g.move(e, Math.min(end, e.x + SPEED * slow * DT), Y); else if (e.x > DOCK) g.move(e, Math.max(DOCK, e.x - 7 * DT), Y);
  if (V.sail) for (const x of REEFS) if (Math.abs(g.s.pom.x - x - 1.6) < DT) g.progress(); echoed(g, e, V.sail || e.x <= DOCK ? 1 : -1);
}
export default room;
