/** Shared by the four fog passages: what a hum touches, and Pom's breath. */
import type { Bot } from '../../core/bot.ts';
import type { Build } from '../../core/build.ts';
import { DT, FOG_CONE, RING_SPEED, type Game } from '../../core/game.ts';
import type { Echo } from '../../core/types.ts';

export type Leg = [x: number, y: number];                    // ground height from x on; 99 is a drop
export const GAP = 99;
export function ground(b: Build, legs: Leg[]) { const H = b.level.h; b.walls().floor(legs.map(([x, y]) => [x, y === GAP ? H + 1 : y] as [number, number])); }
/** Puffs of breath, shown over Pom. `refill` is seconds for one to come back. */
export function breath(b: Build, refill: number) { b.add('fogBreath', 0, 0, 0, 0, { id: 'breath' }); return { breath: 3, refill }; }

/** The aimed hum whose edge reaches (x, y) this very tick, if any. */
export function touched(g: Game, x: number, y: number, slack = .12): Echo | null {
  for (const e of g.s.echoes) {
    if (e.aim === undefined) continue;
    const d = Math.hypot(x - e.x, y - e.y), R = e.t * RING_SPEED;
    if (d > Math.min(R, e.r) || d <= R - RING_SPEED * DT) continue;
    if (Math.abs(turn(Math.atan2(y - e.y, x - e.x) - e.aim)) < FOG_CONE + slack) return e;
  }
  return null;
}
export const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A heavy thing lands and its noise lights the fog round about. */
export function shed(g: Game, x: number, y: number, r: number) { g.s.echoes.push({ x, y, r, t: 0, loud: 0 }); }
/** Bot: point the horn at a place and hum once there is breath. */
export function* humAt(b: Bot, g: Game, x: number, y: number): Generator<void, void, void> {
  yield* b.until(() => g.s.vars.breath >= 1 && g.s.pom.cool <= 0 && g.s.pom.poof <= 0, 20, 'for breath');
  const p = g.s.pom, dx = x - p.x, dy = y - p.y + 1.2, d = Math.hypot(dx, dy) || 1; b.pom.ax = dx / d; b.pom.ay = dy / d; b.pom.sense = true; yield; yield;
}
