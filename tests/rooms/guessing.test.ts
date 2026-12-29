/** Guessing has a price: a wrong try stirs the puzzle up, and it can always still be finished. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../../src/rooms/index.ts';
import { Game } from '../../src/core/game.ts';
import { Bot, run } from '../../src/core/bot.ts';
import type { Input } from '../../src/core/types.ts';

type G = Generator<void, void, void>;
const setup = (id: string, i: number) => { const def = ROOMS.find(r => r.id === id)!, vs = Game.variants(def); return new Game(def, vs[Math.floor(vs.length * i / 5)]); };
/** Plays a script, then lets the room's own bot finish from wherever that left things. */
function after(g: Game, script: (b: Bot) => G) {
  const b = new Bot(g), s = script(b);
  while (!s.next().done) { const i = b.take(); g.step(i.pom as Input, i.wick as Input); }
}
const finish = (g: Game) => { const r = run(g); assert.ok(r.ok, `${g.def.id} ${JSON.stringify(g.v)}: ${r.error}`); };
const five = [0, 1, 2, 3, 4];

test('rim-2: only a whole tune is judged, and mashing notes in turn does not open the gate', () => {
  for (const i of five) {
    const g = setup('rim-2', i), bad = g.s.vars.tunes[0].slice().reverse(); if (bad.join() === g.s.vars.tunes[0].join()) continue;
    after(g, function* (b) { for (const n of bad) yield* b.sing(n); yield* b.wait(.1); });
    assert.ok(g.s.vars.cough > 0 && g.s.vars.stage === 0 && !g.s.vars.hold); finish(g);
  }
});
test('rim-3: a wrong door changes which door is right', () => {
  for (const i of five) {
    const g = setup('rim-3', i), was = g.s.vars.answer[0], wrong = g.all('odoor').find(d => d.wall === 0 && !d.right)!;
    after(g, function* (b) { const c = wrong.x + 1; yield* b.both(b.walk('pom', c - .3), b.walk('wick', c + .3)); b.latch('pom', { use: true }); b.latch('wick', { use: true }); yield* b.wait(1); b.release('pom'); b.release('wick'); yield* b.wait(5); });
    assert.notEqual(g.s.vars.answer[0], was); assert.equal(g.all('odoor').filter(d => d.wall === 0 && d.right).length, 1); assert.ok(g.s.pom.x < 6); finish(g);
  }
});
test('rim-5: a slip muddles the flight but leaves a way up', () => {
  for (const i of five) {
    const g = setup('rim-5', i), bad = g.all('slab').find(e => e.f === 0 && e.r === 0 && e.cracked)!;
    after(g, function* (b) { yield* b.walk('pom', bad.x + 1.1); yield* b.leap('pom', bad.x + 1.12); yield* b.wait(3); });
    assert.ok(g.s.vars.slips >= 1); finish(g);
  }
});
test('reed-2: a wrong boat tips you out and the streams trade places', () => {
  for (const i of five) {
    const g = setup('reed-2', i), e = g.ent('b2'), before = [0, 1, 2].map(k => g.ent('b' + k).flow + '/' + g.ent('b' + k).snag);
    if (e.flow > 0 && !e.snag) continue;
    for (const [a, x] of [[g.s.pom, 22.6], [g.s.wick, 21.6]] as const) { a.x = a.sx = x; a.y = a.sy = 11; }
    after(g, function* (b) { yield* b.both(b.walk('pom', e.x + 2), b.walk('wick', e.x + 1)); yield* b.wait(9); });
    assert.notDeepEqual([0, 1, 2].map(k => g.ent('b' + k).flow + '/' + g.ent('b' + k).snag), before); finish(g);
  }
});
test('reed-3: a popped pod sends the row round', () => {
  for (const i of five) {
    const g = setup('reed-3', i), e = g.all('songPod').find(p => !p.ripe)!, seat = e.seat;
    after(g, function* (b) { yield* b.wait(.2); for (let k = 0; k < 5 && e.seat === seat; k++) { yield* b.sing(e.note); yield* b.wait(.6); } yield* b.wait(9); });
    assert.notEqual(e.seat, seat); finish(g);
  }
});
test('reed-3: a sunny pod full of seeds waddles off with Pom aboard', () => {
  let tried = 0;
  for (const v of Game.variants(ROOMS.find(r => r.id === 'reed-3')!)) {
    const g = new Game(ROOMS.find(r => r.id === 'reed-3')!, v), e = g.all('sunPod').find(p => p.sunny && !p.airy); if (!e || tried > 4) continue; tried++;
    const x = e.x, a = g.s.pom; a.x = a.sx = x + 1; a.y = e.y; g.s.wick.x = 18;  g.s.wick.y = 7;
    after(g, function* (b) { for (let k = 0; k < 240; k++) { if (!e.tired) e.lit = 3; yield; } });
    assert.notEqual(e.x, x); assert.ok(Math.abs(a.x - e.x - 1) < .3, `Pom ${a.x} pod ${e.x}`); finish(g);
  }
  assert.ok(tried > 0);
});
test('reed-4: a wrong note makes the frog dive', () => {
  for (const i of five) {
    const g = setup('reed-4', i), f = g.ent('f' + g.s.vars.parts[0][0]);
    after(g, function* (b) { yield* b.walk('wick', 6); yield* b.walk('pom', 6); f.lit = 3; for (const n of [1, 2, 3] as const) if (n !== f.note && !f.duck) { f.lit = 3; yield* b.sing(n); } });
    assert.ok(f.duck > 0 || g.all('frog').some(q => q.giggle > 0)); finish(g);
  }
});
test('reed-5: blinking everything makes Wick dizzy, not lucky', () => {
  for (const i of five) {
    const g = setup('reed-5', i), want = g.s.vars.want[0], same = want[0];
    after(g, function* (b) { yield* b.walk('wick', 6); for (let k = 0; k < 14 && !g.s.vars.dizzy; k++) yield* b.blink(!!same); });
    assert.ok(g.s.vars.dizzy > 0); finish(g);
  }
});
test('rim-1: a snail that is only looking tucks itself in when bothered, and a trip back to the start mid-ride is no trap', () => {
  for (const i of five) {
    const g = setup('rim-1', i), e = g.ent('ride'), put = (x: number) => { for (const a of [g.s.pom, g.s.wick]) Object.assign(a, { x: a.who === 'pom' ? x + 1 : x, y: 11.5, sx: x, sy: 11.5, vx: 0, vy: 0 }); };
    put(e.x + 1.4);
    after(g, function* (b) { yield* b.until(() => g.s.vars.ride === 1, 3); for (let k = 0; k < 60 * 40 && !e.tuck && g.s.vars.ride === 1; k++) { if (k % 60 === 0) yield* b.voice(0); else if (g.s.vars.halt === 'hums') yield* b.shineAt(e.x + e.w + .35, e.y - 1.75, .2); else yield; } });
    assert.ok(e.tuck > 0, 'never tucked in');
    g.home(); after(g, function* (b) { yield* b.wait(3); }); finish(g);
  }
});
test('rim-4: letting go of the wheel at the wrong door only jams it for a moment', () => {
  for (const i of five) {
    const g = setup('rim-4', i), V = g.s.vars, d = g.ent('door'), bad = [1, 2, 3].find(k => k !== V.way)!, on = (who: 'pom' | 'wick', id: string) => { const l = g.ent(id); Object.assign(g.s[who], { x: l.x + .5, y: l.y + l.h, sx: l.x + .5, sy: l.y + l.h }); };
    on('pom', V.idle === 0 ? 'c2' : 'c0'); on('wick', V.idle === 1 ? 'c2' : 'c1');
    after(g, function* (b) { b.latch('pom', { use: true }); b.latch('wick', { use: true }); yield* b.until(() => d.turn >= bad, 20); b.release('pom'); b.release('wick'); yield* b.until(() => !V.spin, 5); });
    assert.ok(!V.open && V.jam > 0 && d.turn === bad); finish(g);
  }
});
