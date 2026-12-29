/** Every room of one place, finished together over a 120 ms line with jitter, whoever hosts. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../../src/rooms/index.ts';
import { Game } from '../../src/core/game.ts';
import { same, session, until } from './pair.ts';

const FULL = !!process.env.FULL, only = process.env.ROOM;

export function overTheLine(prefix: string) {
  for (const def of ROOMS.filter(r => r.id.startsWith(prefix) && (!only || r.id.startsWith(only)))) for (const hostPlays of ['pom', 'wick'] as const) test(`${def.id}, host plays ${hostPlays}`, () => {
    for (const seed of FULL ? [1, 2, 3, 4] : [def.id === 'reed-1' ? 2 : def.id.length + 1]) {        // reed-1's second: a rider on a reed that stands up
      const S = session(120, 40, seed), variant = Game.pick(def, seed);
      S.host.start({ roomId: def.id, variant, options: {}, host: hostPlays });
      until(S, () => S.host.game!.s.phase === 'done' && S.guest.game?.s.phase === 'done', 420, `seed ${seed}`);
      S.frame(60); assert.ok(S.bot.retries < 4, `${S.bot.retries} retries: ${S.bot.error}`);
      if (process.env.SHOW) console.log(def.id, hostPlays, seed, S.host.game!.s.tick, S.bot.retries, S.worst, S.bot.log);
      same(S.host.game!, S.guest.game!);
      assert.ok(S.worst.own < .75 && S.worst.friend < .75, `someone jumped ${JSON.stringify(S.worst)}`);
    }
  });
}
