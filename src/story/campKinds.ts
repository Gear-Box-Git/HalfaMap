/** What each sense makes of a campsite. Nothing here is a clue, so both friends may know all of it. */
import { archLine, defineKinds } from '../core/kinds.ts';
import type { Ent } from '../core/types.ts';

/** Seconds each keepsake plays for, in keepsake order. */
export const PLAY = [3.4, 3.6, 5, 4.4, 3.6, 5.5, 4, 3.2, 3.4, 3, 4, 4.2, 4, 4.5, 3];
const T = (e: Ent) => Math.round((e.t ?? -1) * 60) / 60;
const loop = (x: number, y: number, r: number) => Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * r, y + Math.sin(i * Math.PI / 4) * r]).flat();
defineKinds({
  campNook: { light: e => ({ look: e.look }) },
  campDusk: { light: () => ({}) },
  campSeat: { light: e => ({ look: e.look }) },
  campFire: { echo: e => ({ sound: { x: e.x + e.w / 2, y: e.y, k: 'crackle', rate: .6, amp: .1 } }), light: e => ({ flare: Math.round((e.flare ?? 0) * 60) / 60, note: e.note ?? 0, spark: Math.round((e.spark ?? 0) * 60) / 60 }) },
  campShelf: { light: () => ({}) },
  /** A keepsake the players own. `t` runs from 0 while it plays, -1 at rest. */
  campToy: { echo: e => ({ lines: [{ p: loop(e.x + .4, e.y + .4, .42), close: true, smooth: true }] }), light: e => ({ i: e.i, t: T(e), dir: e.dir ?? 1, ux: Math.round((e.ux ?? 0) * 100) / 100, uy: Math.round((e.uy ?? 0) * 100) / 100, uf: e.uf ?? 1, tall: e.tall ?? 0, n: e.n ?? 0 }) },
  /** The phrasebook, cut into a stone. */
  campStone: { echo: e => ({ lines: [archLine(e.x, e.y, e.w, e.h)] }), light: (e, g) => ({ words: g.s.vars.words ?? [], sel: e.sel ?? 0, t: T(e) }) },
  /** Pom's tails round Wick, once they are close enough. In front of both. */
  campHug: { light: (e, g) => e.k01 > 0 ? { k01: Math.round(e.k01 * 100) / 100, px: Math.round(g.s.pom.x * 100) / 100, wx: Math.round(g.s.wick.x * 100) / 100, floor: g.s.pom.y } : null },
});
