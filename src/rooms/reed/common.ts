/** Things every Reed Beds room shares: water that sends you back, and plants that answer an echo. */
import type { Build } from '../../core/build.ts';
import type { Ent } from '../../core/types.ts';
import { DT, RING_SPEED, type Game } from '../../core/game.ts';

/** Open water from x to x+w with its surface at y. Falling in is a splash and a trip back to the bank. */
export const pool = (b: Build, x: number, y: number, w: number, o: object = {}) => b.add('pool', x, y, w, b.level.h - y, { ...o });
/** Leafy dressing in front of or behind the action. Only paint: it never carries a clue. */
export const fringe = (b: Build, x: number, y: number, w: number, h: number, seed: number, front = false) => b.add(front ? 'frontReeds' : 'backReeds', x, y - h, w, h, { seed });

export function wetFeet(g: Game) {
  for (const p of g.all('pool')) for (const a of [g.s.pom, g.s.wick])
    if (a.poof <= 0 && a.y > p.y + .75 && a.x > p.x - .3 && a.x < p.x + p.w + .3) { g.fx('splash', a.x, p.y); g.poof(a); }
}
/** Counts `ring` down, and starts it when one of Pom's echoes washes over the thing. `min` is the quietest voice it answers. */
export function answerEchoes(g: Game, kind: string, secs: number, min = 0, on?: (e: Ent) => void) {
  for (const e of g.all(kind)) {
    e.ring = Math.max(0, (e.ring ?? 0) - DT);
    for (const q of g.s.echoes) {
      if (q.loud < min) continue;
      const d = Math.hypot(e.x + e.w / 2 - q.x, e.y + e.h / 2 - q.y), was = (q.t - DT) * RING_SPEED, now = q.t * RING_SPEED;
      if (d <= q.r + .8 && d > was && d <= now) { e.ring = secs * g.ease; on?.(e); }
    }
  }
}
export const round2 = (v: number) => Math.round(v * 100) / 100;
export const between = (x: number, a: number, b: number) => x > a && x < b;
