/** Things every Reed Beds room shares: water that sends you back, and plants that answer an echo. */
import type { Build } from '../../core/build.ts';
import type { Ent, Variant, Who } from '../../core/types.ts';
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
/** Keeps only pairs of secrets that make a fair room, and only secrets that leave the other player guessing. */
export function pairing<P, W>(np: number, nw: number, p: (i: number) => P, w: (i: number) => W, fits: (p: P, w: W) => boolean) {
  let ok: Set<number> | null = null;
  const make = () => {
    ok = new Set(); const Ps = Array.from({ length: np }, (_, i) => p(i)), Ws = Array.from({ length: nw }, (_, i) => w(i));
    for (let i = 0; i < np; i++) for (let j = 0; j < nw; j++) if (fits(Ps[i], Ws[j])) ok.add(i * nw + j);
    for (let pass = 0; pass < 4; pass++) for (const all of [[...ok]]) {
      const cp = new Array(np).fill(0), cw = new Array(nw).fill(0);
      for (const k of all) { cp[Math.floor(k / nw)]++; cw[k % nw]++; }
      for (const k of all) if (cp[Math.floor(k / nw)] < 3 || cw[k % nw] < 3) ok.delete(k);
    }
    return ok;
  };
  return (v: Variant) => (ok ?? make()).has(v.p * nw + v.w);
}
/** A ride that waits for nobody: takes hoppers along in the air, stops walkers at its edge, and fishes out anyone who tumbles off. Moves `e`. */
export function ferry(g: Game, e: Ent, x: number, y: number, crew: readonly Who[] = ['pom', 'wick']) {
  const dx = x - e.x, dy = y - e.y;
  g.move(e, x, y);
  for (const w of crew) {
    const a = g.s[w]; a.sx = x + e.w * (w === 'pom' ? .66 : .33); a.sy = y;
    if (a.poof > 0) continue;
    if (!a.ground) { a.x += dx; a.y += Math.max(0, dy); }
    const over = Math.max(x + .3, Math.min(x + e.w - .3, a.x)) - a.x;            // faster than anyone walks, so nobody is ever yanked back
    if (Math.abs(over) < 3) { a.x += Math.sign(over) * Math.min(Math.abs(over), 7 * DT); if (a.vx * over < 0) a.vx = 0; }
    if (a.y > y + 1.2 || Math.abs(over) > 3) g.poof(a);                            // a tumble, or a trip back to the start: aboard again
  }
}
