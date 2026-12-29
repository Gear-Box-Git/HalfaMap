import type { Ent, Loud } from './types.ts';
import type { Game } from './game.ts';

const DT = 1 / 60;
/**
 * The Grumble. Moods: 0 asleep, 1 one eye open, 2 awake and feeling about.
 * Wick sees the mood; Pom hears only how it breathes.
 */
export function grumbleHears(g: Game, x: number, y: number, loud: Loud) {
  for (const e of g.all('grumble')) {
    if (e.deaf) continue;
    const d = Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y);
    if (loud === 0 || d > (loud === 2 ? 28 : 15)) continue;
    if (loud === 2 || (e.mood === 1 && e.t < 6)) wake(g, e);
    else if (e.mood === 0) { e.mood = 1; e.t = 0; g.fx('stir', e.x + e.w / 2, e.y, 'both'); }
  }
}
export function wake(g: Game, e: Ent) {
  if (e.mood === 2) { e.settle = 0; return; }
  e.mood = 2; e.t = 0; e.settle = 0; e.grab = 0; g.fx('wake', e.x + e.w / 2, e.y, 'both');
}
export function stepGrumble(g: Game) {
  for (const e of g.all('grumble')) {
    e.t = (e.t ?? 0) + DT; e.mood ??= 0;
    if (e.mood === 1 && e.t > 6) { e.mood = 0; e.t = 0; }
    if (e.mood !== 2 || g.s.phase !== 'play') continue;
    const still = g.s.pom.still > .1 && g.s.wick.still > .1;
    if (still) { e.settle += DT; e.grab = Math.max(0, e.grab - DT * .5); }
    else { e.settle = 0; if (e.t > 1.3 * g.ease) e.grab += DT; }      // a moment to react before it reaches
    if (e.grab > .7 * g.ease) g.caught();
    else if (e.settle >= 3) { e.mood = 0; e.t = 0; g.fx('settle', e.x + e.w / 2, e.y, 'both'); g.progress(); }
  }
}
