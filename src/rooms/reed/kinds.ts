/** What each sense makes of this place's things. */
import type { Ent } from '../../core/types.ts';
import { NOTE_NAME, defineKinds } from '../../core/kinds.ts';

const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Where a clump's stalks run for a given bend: root, belly, tip. Shared by both halves, so it holds nothing secret. */
export function reedCurve(e: { rx: number; ry: number; dir: number; len: number; bend: number }): [number, number, number, number, number, number] {
  const a = (1 - e.bend) * Math.PI / 2 * .94, tx = e.rx + e.dir * Math.cos(a) * e.len, ty = e.ry - Math.sin(a) * e.len;
  return [e.rx, e.ry + 1.2, e.rx + e.dir * .12, e.ry - Math.sin(a) * e.len * .55, tx, ty];
}
export function curvePts(q: number[], n = 9): number[] {
  const p: number[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; p.push(r3(u * u * q[0] + 2 * u * t * q[2] + t * t * q[4]), r3(u * u * q[1] + 2 * u * t * q[3] + t * t * q[5])); }
  return p;
}
const wave = (x: number, y: number, w: number) => { const p: number[] = []; for (let i = 0; i <= w * 2; i++) p.push(x + i / 2, y + (i % 2 ? .07 : -.07)); return p; };

defineKinds({
  /** Water: a flat shiver to Pom, dark and glinting to Wick. */
  pool: { echo: e => ({ lines: [{ p: wave(e.x + .1, e.y + .1, e.w - .2), smooth: true, w: .05 }, { p: wave(e.x + .4, e.y + .5, e.w - .8), smooth: true, w: .03 }] }), light: () => ({}) },
  backReeds: { light: e => ({ seed: e.seed }) },
  frontReeds: { light: e => ({ seed: e.seed }) },
  /** `note` is Pom's fact and only sounds after an echo or a song. `coral` (it stings) is Wick's, and needs light. */
  reedClump: {
    echo: e => {
      const q = reedCurve(e as any), side = (d: number) => curvePts([q[0] + d, q[1], q[2] + d, q[3], q[4] + d * .5, q[5] - (e.bend > .5 ? d * .3 : 0)]);
      return { lines: [{ p: side(-.22), smooth: true }, { p: side(0), smooth: true }, { p: side(.22), smooth: true }], hot: e.sung > 0, always: e.sung > 0,
        ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: r3(q[4] - (e.bend > .5 ? e.dir * e.len * .5 : 0)), ly: r3(q[5] - .45) }) };
    },
    light: e => ({ rx: e.rx, ry: e.ry, dir: e.dir, len: e.len, bend: r3(e.bend), seed: e.seed, wake: e.sung > 0, lit: e.lit! > 0, coral: e.lit! > 0 || e.sting ? !!e.coral : undefined, spring: !!e.spring }),
  },
});
export type { Ent };
