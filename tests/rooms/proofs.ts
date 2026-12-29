/** Proofs that every variant of every room can be finished, needs both halves, and leaks nothing. */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../../src/rooms/index.ts';
import { Game } from '../../src/core/game.ts';
import { run } from '../../src/core/bot.ts';
import { pomScene, wickScene } from '../../src/core/scene.ts';
import { Rng } from '../../src/core/rng.ts';
import type { RoomDef, Variant } from '../../src/core/types.ts';

const only = process.env.ROOM;                       // ROOM=rim-2 node --test …
const FULL = !!process.env.FULL;                     // every variant, not a spread sample
/** Spread sample that always includes the ends. */
function some(vs: Variant[], n: number) { return FULL || vs.length <= n ? vs : Array.from({ length: n }, (_, i) => vs[Math.floor(i * (vs.length - 1) / (n - 1))]); }
const key = (v: Variant) => `${v.p}/${v.w}`;

export function prove(prefix: string) { for (const def of ROOMS.filter(r => r.id.startsWith(prefix) && (!only || r.id.startsWith(only)))) describe(def.id, () => {
  const vs = Game.variants(def), split = def.mode !== 'fog';
  test('has variants', () => assert.ok(vs.length >= 4, `${vs.length} variants`));
  test('every variant can be finished', () => {
    for (const v of some(vs, 40)) { const r = run(new Game(def, v)); assert.ok(r.ok, `${key(v)}: ${r.error}`); }
  });
  test('can be finished alone, and with relaxed timing', () => {
    for (const v of some(vs, 6)) { const r = run(new Game(def, v, { solo: true })); assert.ok(r.ok, `solo ${key(v)}: ${r.error}`); }
    for (const v of some(vs, 3)) { const r = run(new Game(def, v, { relaxed: true })); assert.ok(r.ok, `relaxed ${key(v)}: ${r.error}`); }
  });
  if (split) test('neither half is enough', () => {
    const byP = new Map<number, Set<string>>(), byW = new Map<number, Set<string>>();
    for (const v of vs) {
      const a = def.answer(v);
      byP.set(v.p, (byP.get(v.p) ?? new Set()).add(a)); byW.set(v.w, (byW.get(v.w) ?? new Set()).add(a));
    }
    for (const [p, s] of byP) assert.ok(s.size > 1, `Pom alone can answer when p=${p}: ${[...s]}`);
    for (const [w, s] of byW) assert.ok(s.size > 1, `Wick alone can answer when w=${w}: ${[...s]}`);
  });
  if (split) test('no clue leaks into the wrong half', () => {
    const base = JSON.stringify([...new Game(def, vs[0]).level.cells]);
    const seenP = new Map<number, string>(), seenW = new Map<number, string>();
    for (const v of some(vs, 150)) {
      const g = new Game(def, v);
      assert.equal(JSON.stringify([...g.level.cells]), base, 'rock must be the same in every variant: both halves draw it');
      let p = '', w = '';
      // Same neutral play in each variant: look about, hum, shine, stroll. Nothing here solves anything.
      for (let i = 0; i < 240; i++) {
        const sense = i % 60 < 10, i0 = { mx: i > 120 ? .4 : 0, my: 0, ax: 1, ay: -.5, jump: false, sense, act: false, use: false, lean: false, say: 0 };
        for (const e of g.s.ents) if (e.needBeam) e.lit = 3;   // Wick reads everything
        g.step({ ...i0, ax: 0, ay: 0 }, i0);
        if (i % 40 === 0) { p += JSON.stringify(pomScene(g)); w += JSON.stringify(wickScene(g)); }
      }
      if (seenP.has(v.p)) assert.equal(p, seenP.get(v.p), `Pom's half changed with Wick's secret, ${key(v)}`); else seenP.set(v.p, p);
      if (seenW.has(v.w)) assert.equal(w, seenW.get(v.w), `Wick's half changed with Pom's secret, ${key(v)}`); else seenW.set(v.w, w);
    }
  });
  if (split) test('each half tells its own player something', () => {
    const P = new Set<string>(), W = new Set<string>(), sampled = some(vs, 150);
    for (const v of sampled) {
      const g = new Game(def, v); for (const e of g.s.ents) { if (e.needBeam) e.lit = 3; if ('ring' in e) e.ring = 1; }
      P.add(JSON.stringify(pomScene(g).items)); W.add(JSON.stringify(wickScene(g).items));
    }
    assert.ok(P.size > 1, "Pom's half never varies"); assert.ok(W.size > 1, "Wick's half never varies");
  });
  test('never stuck: mashing buttons still leaves a way out', () => {
    for (let seed = 0; seed < (FULL ? 25 : 6); seed++) {
      const v = Game.pick(def, seed), g = new Game(def, v), r = new Rng(seed + 77);
      const mash = () => ({ mx: r.pick([-1, 0, 1, 1]), my: r.pick([-1, 0, 0, 1]), ax: 0, ay: 0, jump: r.next() < .4, sense: r.next() < .25, act: r.next() < .3, use: r.next() < .3, lean: false, say: 0 });
      let a = mash(), b = mash();
      for (let i = 0; i < 60 * 60; i++) { if (i % 15 === 0) { a = mash(); b = mash(); } g.step(a, b); if (g.s.phase === 'exit' || g.s.phase === 'done') break; }
      if (g.s.phase === 'exit' || g.s.phase === 'done') continue;
      const calm = { ...a, mx: 0, my: 0, jump: false, sense: false, act: false, use: false };
      for (let i = 0; i < 60 * 12; i++) g.step(calm, calm);
      // "Back to the start" is always in the pause menu. It moves the friends, not the puzzle.
      g.home(); for (let i = 0; i < 110; i++) g.step(calm, calm);
      const res = run(g); assert.ok(res.ok, `seed ${seed} ${key(v)}: ${res.error}`);
    }
  });
}); }
