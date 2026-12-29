/** One person, two friends: every split room can be finished by hands that need nearly a second to switch over. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { Game } from '../src/core/game.ts';
import { Bot } from '../src/core/bot.ts';
import { NO_INPUT, type Input, type Who } from '../src/core/types.ts';

const SWITCH = .9;                                   // seconds with nobody steered, only held buttons
const TOGETHER = new Set(['reed-2']);                // its script hops both, but alone one friend's hop is enough
const busy = (i: Input) => Math.abs(i.mx) > .1 || Math.abs(i.my) > .1 || i.jump || i.sense || i.act || i.use || i.say > 0;

for (const def of ROOMS.filter(r => r.mode !== 'fog')) test(`${def.id} alone, unhurried`, () => {
  const all = Game.variants(def);
  for (const v of [all[0], all[all.length >> 1], all.at(-1)!]) {
    const g = new Game(def, v, { solo: true }), b = new Bot(g), script = def.bot(b, g), held = (b as unknown as { held: Record<Who, Partial<Input>> }).held; let who: Who = 'pom', over = false;
    while (g.s.phase !== 'done') {
      assert.ok(g.s.tick < 60 * 900 && g.s.phase !== 'caught', `${JSON.stringify(v)}: ${g.s.phase} ${b.where()}`);
      if (g.s.phase === 'play' && !over) over = !!script.next().done;
      const p = busy(b.pom), w = busy(b.wick), kept = { pom: { ...held.pom }, wick: { ...held.wick } }, i = b.take(), want: Who = p === w ? who : p ? 'pom' : 'wick';
      assert.ok(!(p && w) || TOGETHER.has(def.id), `${JSON.stringify(v)} needs both friends moved at once ${b.where()}`);
      if (want !== who) { who = want; for (let n = 0; n < SWITCH * 60; n++) g.step({ ...NO_INPUT, ...kept.pom }, { ...NO_INPUT, ...kept.wick }); }
      g.step(i.pom, i.wick);
    }
  }
});
