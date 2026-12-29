/** Small things several Den rooms share. */
import { DT, type Game } from '../../core/game.ts';
import type { Build } from '../../core/build.ts';
import type { Actor, Ent, Who } from '../../core/types.ts';

export const FRIENDS = ['pom', 'wick'] as const;
/** Being carried back lands both friends at the last resting place they reached together, not at the very start. */
export function restAt(g: Game, places: [number, number][]) {
  const p = places[g.s.vars.cp ?? 0];
  if (g.s.phaseT < DT * 1.5 && g.s.tick > 9 && p) for (const who of FRIENDS) {
    const a = g.s[who]; a.x = a.sx = p[0] + (who === 'pom' ? .5 : -.6); a.y = a.sy = p[1];
  }
}
/** Set someone down gently at x, y with a puff. */
export function putBack(g: Game, a: Actor, x: number, y: number) { if (a.poof <= 0) { g.poof(a); a.sx = x; a.sy = y; } }
/** Loudness of a voice Pom let out this very tick, or -1. */
export function voiceNow(g: Game): number { const e = g.s.echoes.at(-1); return e && e.t < DT * 1.5 ? e.loud : -1; }
/** Has a ring from Pom washed over this spot just now? */
export function echoed(g: Game, x: number, y: number): boolean {
  return g.s.echoes.some(e => { const d = Math.hypot(e.x - x, e.y - y); return d < e.r && Math.abs(d / 26 - e.t) < DT * 1.01; });
}
export const mid = (e: Ent): [number, number] => [e.x + e.w / 2, e.y + e.h / 2];
export const other = (w: Who): Who => w === 'pom' ? 'wick' : 'pom';

/**
 * A sleeper that listens to footsteps rather than only to voices. Same manners as the Grumble of the Rim:
 * a noise opens one eye, a second noise wakes it, and three still seconds send it back to sleep.
 */
export function hears(g: Game, e: Ent, loud: number) {
  if (loud < 1 || e.mood === 2) return;
  if (loud > 1 || (e.mood === 1 && e.t > .8)) { e.mood = 2; e.t = e.settle = e.grab = 0; g.fx('wake', e.x + e.w / 2, e.y + 2, 'both'); }
  else if (e.mood === 0) { e.mood = 1; e.t = 0; g.fx('stir', e.x + e.w / 2, e.y + 2, 'both'); }
}
export function stepSleeper(g: Game, e: Ent) {
  if (g.s.phaseT < DT * 1.5) { e.mood = 0; e.t = e.settle = e.grab = 0; }
  e.t += DT;
  if (e.mood === 1 && e.t > 6) { e.mood = 0; e.t = 0; }
  if (e.mood !== 2) return;
  if (g.s.pom.still > .1 && g.s.wick.still > .1) { e.settle += DT; e.grab = Math.max(0, e.grab - DT * .5); }
  else { e.settle = 0; if (e.t > 1.5 * g.ease) e.grab += DT; }
  if (e.grab > .8 * g.ease) g.caught();
  else if (e.settle >= 3) { e.mood = 0; e.t = 0; g.fx('settle', e.x + e.w / 2, e.y + 2, 'both'); g.progress(); }
}
/** Old things half seen in the ground, so that the dark under the floor is somewhere too. */
export function bury(b: Build, y: number, x0: number, x1: number) { for (let x = x0 + 1.5, i = Math.round(x0); x < x1 - 1; x += 3.6 + (i * 7 % 5) * .5, i++) b.add('denBuried', x - 1, y + (i * 5 % 3) * .55, 2, 2, { n: i }); }
