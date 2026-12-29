/** Lifts and ceilings: nobody may end up inside rock, whatever carries them there. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core/game.ts';
import { NO_INPUT, type RoomDef } from '../src/core/types.ts';

const shaft = (solid: 1 | 2, side: boolean): RoomDef => ({
  id: 'lift', place: 0, name: 'Lift', size: [20, 16], variants: [1, 1], hints: [] as any, answer: () => '', *bot() {},
  build(b) { b.walls().floor([[0, 12]]).rock(5, 0, 4, 6); if (side) b.rock(5, 6, .5, 6).rock(8.5, 6, .5, 6); b.spawn(7, 12, 6.6, 12).exit(17, 12); b.add('ledge', 5.5, 11.98, 3, .4, { id: 'up', solid }); },
  update(g) { g.slide(g.ent('up'), 5.5, 6.2, 2); },
});
for (const solid of [1, 2] as const) for (const side of [false, true]) test(`a rising ${solid === 1 ? 'block' : 'one-way platform'} under a ceiling${side ? ' in a shaft' : ''} never puts anyone in the rock`, () => {
  const g = new Game(shaft(solid, side), { p: 0, w: 0 });
  for (let i = 0; i < 600; i++) {
    g.step(NO_INPUT, NO_INPUT);
    for (const a of [g.s.pom, g.s.wick]) if (a.poof <= 0) for (const [x, y] of [[a.x - a.w / 2 + .01, a.y - a.h + .01], [a.x + a.w / 2 - .01, a.y - a.h + .01], [a.x, a.y - .05]]) assert.ok(!g.rockAt(x, y), `${a.who} in rock at tick ${i}: ${a.x.toFixed(2)},${a.y.toFixed(2)}`);
  }
  if (!side) { const x = g.s.wick.x; for (let i = 0; i < 120; i++) g.step(NO_INPUT, { ...NO_INPUT, mx: 1 }); assert.ok(g.s.wick.x > x + 1, 'and they can still walk away'); }
});
