/** "Back to the start", pressed late: a ride that has already crossed must come back for the friends, or they are stranded. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { Game } from '../src/core/game.ts';
import { Bot, run } from '../src/core/bot.ts';

const calm = () => ({ mx: 0, my: 0, ax: 0, ay: 0, jump: false, sense: false, act: false, use: false, lean: false, say: 0 });
/** After a trip home and a minute's rest, is everyone somewhere the room can be finished from? */
const FINE: Record<string, (g: Game) => boolean> = {
  'reed-2': g => g.s.vars.ride === 1 || g.s.vars.ride === 0 && Math.abs(g.ent('raft').x - 40.55) < .1 || g.s.pom.x > 61 && g.s.wick.x > 61,
  'reed-3': g => g.s.vars.fly === 1 || g.s.vars.fly === 0 && Math.abs(g.ent('fly').x - 35.1) < .1 || g.s.pom.x > 54 && g.s.wick.x > 54 && g.ent('fly').x > 54,
  'den-6': g => !g.s.vars.home || g.s.pom.y > 50 && g.s.wick.y > 50,
};
for (const id of Object.keys(FINE)) test(`${id}: going back to the start strands nobody`, () => {
  const def = ROOMS.find(r => r.id === id)!, v = Game.variants(def)[0], whole = new Game(def, v); assert.ok(run(whole).ok);
  const g = new Game(def, v), b = new Bot(g), script = def.bot(b, g), from = whole.s.tick * .8; let tried = 0;
  while (g.s.phase === 'play' && !script.next().done) {
    const i = b.take(); g.step(i.pom, i.wick); if (g.s.tick < from || g.s.tick % 10 || g.s.phase !== 'play') continue;
    const h = new Game(def, v); h.s = structuredClone(g.s); h.home(); for (let t = 0; t < 60 * 60; t++) h.step(calm(), calm());
    const at = `${id} at tick ${g.s.tick}: pom ${h.s.pom.x.toFixed(1)},${h.s.pom.y.toFixed(1)} wick ${h.s.wick.x.toFixed(1)},${h.s.wick.y.toFixed(1)}`; tried++;
    assert.ok([h.s.pom, h.s.wick].every(a => a.poof <= 0 && a.ground), at + ' still falling'); assert.ok(FINE[id](h), at + ' stranded');
  }
  assert.ok(tried > 20, 'tried ' + tried);
});
