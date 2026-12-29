import { prove } from './proofs.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../../src/rooms/index.ts';
import { Game } from '../../src/core/game.ts';
import { NO_INPUT } from '../../src/core/types.ts';

prove('reed-');

test('reed-2: walking or hopping off the big leaf stops at its edge, with no yank back', () => {
  const def = ROOMS.find(r => r.id === 'reed-2')!, still = { ...NO_INPUT };
  for (const dir of [1, -1]) for (const hop of [false, true]) {
    const g = new Game(def, Game.variants(def)[5]), r = g.ent('raft'), w = g.s.wick;
    Object.assign(g.s.pom, { x: r.x + 3, y: r.y }); Object.assign(w, { x: r.x + 1.2, y: r.y });
    for (let i = 0; i < 400; i++) {
      const x = w.x, gone = w.poof > 0, off = g.s.vars.ride === 1;
      g.step(still, { ...still, mx: off ? dir : 0, jump: hop && off && i % 60 < 20 });
      if (!gone && w.poof <= 0) assert.ok(Math.abs(w.x - x) < .25, `jumped ${x.toFixed(2)} to ${w.x.toFixed(2)}, dir ${dir}`);
    }
  }
});
