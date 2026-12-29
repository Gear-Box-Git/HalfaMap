/** The flame in bell-5: a friend who has to be told, and only then moves, can still shelter it. One who does nothing loses a little time, never the room. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { Game } from '../src/core/game.ts';
import { NO_INPUT } from '../src/core/types.ts';

const def = ROOMS.find(r => r.id === 'bell-5')!;
function carry(late: number, o: object = {}) {
  const g = new Game(def, { p: 4, w: 5 }, o), V = g.s.vars; Object.assign(V, { done: [1, 1, 1, 1, 1] }); g.s.pom.x = g.s.pom.sx = 73; g.s.wick.x = g.s.wick.sx = 71.9;
  for (let i = 0; i < 60 * 12 && !V.kindled; i++) g.step(NO_INPUT, NO_INPUT); assert.ok(V.kindled); g.step({ ...NO_INPUT, use: true }, NO_INPUT); assert.ok(V.carrying);
  const heard: number[] = []; let least = 3, out = false;
  for (let i = 0; i < 60 * 40; i++) {
    heard.push(g.ent('gale').dir); const told = heard[heard.length - 1 - Math.round(late * 60)] ?? 0, d = told ? g.s.pom.x - told * 1.1 - g.s.wick.x : 0;
    g.step(NO_INPUT, { ...NO_INPUT, mx: late < 9 && Math.abs(d) > .2 ? Math.sign(d) : 0 }); if (V.carrying) least = Math.min(least, g.ent('pot').fl); else out = true;
  }
  return { least, out, fl: g.ent('pot').fl, V };
}
test('one second to hear it, say it and move is enough', () => { const r = carry(1); assert.equal(r.least, 3); assert.equal(r.out, false); });
test('a second and a half is enough over the internet', () => assert.equal(carry(1.5, { online: true }).least, 3));
test('left alone, the flame goes out and is lit again where it was last safe', () => { const r = carry(99); assert.ok(r.out); assert.equal(r.fl, 3); assert.equal(r.V.carrying, false); });
