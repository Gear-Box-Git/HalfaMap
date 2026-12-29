/** The story parts: campfires can always be enjoyed and left, and scenes are well formed. */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { CAMPS } from '../src/story/camp.ts';
import { Game, DT } from '../src/core/game.ts';
import { Bot, run } from '../src/core/bot.ts';
import { pomScene, wickScene } from '../src/core/scene.ts';
import { NO_INPUT } from '../src/core/types.ts';

// The scenes are pictures; Node has no Path2D, and nothing here draws.
(globalThis as any).Path2D ??= class {};
const { SCENES } = await import('../src/story/scenes.ts'), { CREDITS, CREDITS_SCENE } = await import('../src/story/credits.ts');

const ALL = Array.from({ length: 15 }, (_, i) => i), WORDS = Array.from({ length: 12 }, (_, i) => i + 1);
const make = (d: (typeof CAMPS)[number], owned: number[], o = {}, v = { p: 0, w: 0 }) => { const g = new Game(d, v, o); g.s.vars.owned = owned; g.s.vars.words = owned.length ? WORDS : []; return g; };

test('four camps in order, one after each of the first four places', () => assert.deepEqual(CAMPS.map(c => [c.id, c.place, c.mode]), [0, 1, 2, 3].map(i => [`camp-${i + 1}`, i, 'open'])));
for (const def of CAMPS) describe(def.id, () => {
  for (const [name, owned] of [['no keepsakes', []], ['all fifteen', ALL], ['one', [7]]] as const) for (const o of [{}, { solo: true }, { relaxed: true }]) test(`finishes with ${name} ${JSON.stringify(o)}`, () => {
    for (const v of Game.variants(def)) { const g = make(def, [...owned], o, v), r = run(g, 180); assert.ok(r.ok, `${v.w}: ${r.error}`); assert.ok(g.s.solved); }
  });
  test('without vars set at all', () => { const r = run(new Game(def, { p: 0, w: 0 }), 180); assert.ok(r.ok, r.error); });
  test('every keepsake answers to either friend, and the stone teaches', () => {
    for (const who of ['pom', 'wick'] as const) for (const i of ALL) {
      const g = make(def, ALL), b = new Bot(g), e = g.ent('toy' + i), s = (function* () { yield* b.walk(who, e.x + .4, { eps: .05 }); for (let n = 0; n < 4 && e.t < 0; n++) yield* b.use(who); })();
      while (!s.next().done) { const n = b.take(); g.step(n.pom, n.wick); } assert.ok(e.t >= 0, `${who} could not play with ${i}`);
      for (let k = 0; k < 6.5 / DT; k++) { g.step(NO_INPUT, NO_INPUT); assert.ok(JSON.stringify(wickScene(g)) && JSON.stringify(pomScene(g))); } assert.equal(e.t, -1, 'it finishes');
    }
    const g = make(def, ALL), b = new Bot(g), s = (function* () { yield* b.walk('pom', 5.4); yield* b.use('pom'); })(); while (!s.next().done) { const n = b.take(); g.step(n.pom, n.wick); } assert.ok(g.s.pom.say > 0);
  });
});
test('they sit closer at each fire', () => {
  const gaps = CAMPS.map(def => { const g = make(def, []), b = new Bot(g), s = def.bot(b, g); let gap = 99; while (g.s.phase === 'play') { s.next(); const n = b.take(); g.step(n.pom, n.wick); if (g.s.pom.sit === 1 && g.s.wick.sit === 1) gap = Math.min(gap, Math.abs(g.s.pom.x - g.s.wick.x)); } return gap; });
  for (let i = 1; i < 4; i++) assert.ok(gaps[i] < gaps[i - 1] - .3, gaps.join()); assert.ok(gaps[3] < 1);
});
test('scenes have lengths, captions and cues in order', () => {
  for (const s of [...Object.values(SCENES), CREDITS_SCENE]) { assert.ok(s.length > 20 && s.caption.length > 20); s.beats.forEach((b, i) => { assert.ok(b.t >= 0 && b.t <= s.length, `${s.id} ${b.cue}`); assert.ok(!i || b.t >= s.beats[i - 1].t); }); }
  assert.ok(CREDITS.includes('Stephen (Gear-Box-Git)')); assert.ok(!CREDITS.some(l => /play.?test/i.test(l)));
});
