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
  /** A little stream. Wick sees petals riding it; Pom hears only that it is wet. */
  brook: { echo: e => ({ lines: [{ p: wave(e.x + .1, e.y + .08, e.w - .2), smooth: true, w: .045 }] }), light: e => ({ flow: e.flow, seed: e.seed }) },
  spill: { echo: e => ({ lines: [.3, .65, 1].map(k => ({ p: [e.x, e.y, e.x + e.w * k * .8, e.y + .5, e.x + e.w * k, e.y + e.h], smooth: true, w: .04 })) }), light: () => ({}) },
  /** Hidden under dark water: only an echo finds it. */
  sunkStone: { echo: e => ({ lines: [{ p: [e.x - .12, e.y + e.deep, e.x - .02, e.y + .3, e.x + .18, e.y, e.x + e.w - .18, e.y, e.x + e.w + .02, e.y + .3, e.x + e.w + .12, e.y + e.deep], smooth: true, w: .11 }], hot: e.bump > 0, always: e.bump > 0 }) },
  /** Petals going round and round. Silent, and too dark to see without light. */
  whirl: { light: e => ({ lit: e.lit! > 0 || e.bump > 0 }) },
  leafBoat: { echo: e => ({ lines: [{ p: [e.x, e.y - .1, e.x + e.w * .12, e.y + .28, e.x + e.w * .5, e.y + .42, e.x + e.w * .88, e.y + .28, e.x + e.w, e.y - .1], smooth: true }, { p: [e.x + .1, e.y, e.x + e.w - .1, e.y] }] }), light: e => ({ big: e.big, wob: r3(e.wob) }) },
  /** Round pods that rise when their note is sung. Ripeness is Wick's. */
  songPod: {
    echo: e => e.popT > 0 ? null : { lines: podLines(e, 1.35), hot: e.sung > 0, always: e.sung > 0, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: e.x + e.w / 2, ly: r3(e.y - .4) }) },
    light: e => ({ ripe: e.lit! > 0 ? e.ripe : undefined, gone: r3(e.popT), swell: e.sung > 0, squash: r3(e.squash) }),
  },
  /** Pods that rise in warm light. Air or seeds inside is Pom's; the painted sun or moon is Wick's. */
  sunPod: {
    echo: e => ({ lines: [...podLines(e, 1.4), ...(e.airy ? [] : [.3, .5, .7].map(k => ({ p: ringPts(e.x + e.w * k, e.y + .75 + (k === .5 ? .22 : 0), .16), close: true, w: .06 })))], ...(e.ring > 0 && { label: e.airy ? 'airy' : 'full', lx: e.x + e.w / 2, ly: r3(e.y - .4) }) }),
    light: e => ({ sunny: e.lit! > 0 ? e.sunny : undefined, warm: r3(e.warm), tired: r3(e.tired) }),
  },
  boardwalk: { echo: e => ({ lines: [{ p: [e.x, e.y, e.x + e.w, e.y, e.x + e.w, e.y + e.h, e.x, e.y + e.h], close: true }] }), light: () => ({}) },
  /** The great thistledown boat. */
  puffBoat: {
    echo: e => ({ lines: [{ p: [e.x, e.y - .15, e.x + .4, e.y + .4, e.x + e.w - .4, e.y + .4, e.x + e.w, e.y - .15], smooth: true }, { p: [e.x + .1, e.y, e.x + e.w - .1, e.y] }, { p: [e.x + e.w / 2, e.y, e.x + e.w / 2, e.y - 2.4], w: .05 }], hot: e.sung > 0, always: e.sung > 0, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: e.x + e.w / 2, ly: r3(e.y + 1.15) }) }),
    light: e => ({ wob: r3(e.wob), swell: e.sung > 0 }),
  },
  windBand: { light: e => ({ dir: e.dir, seed: e.seed }) },
  /** Bees with bodies like clear glass. You hear them long before you meet them. */
  glassBees: {
    echo: e => ({ sound: { x: e.x + .7, y: e.y + .7, k: 'buzz', rate: 1.6, amp: .9 }, label: 'bzz', lx: e.x + .7, ly: e.y + .9, hot: true }),
    light: e => e.bump > 0 ? { bump: r3(e.bump) } : null,
  },
});
const ringPts = (x: number, y: number, r: number) => { const p: number[] = []; for (let i = 0; i < 10; i++) p.push(r3(x + Math.cos(i * .628) * r), r3(y + Math.sin(i * .628) * r)); return p; };
function podLines(e: Ent, h: number) {
  const m = e.x + e.w / 2, w = e.w / 2;
  return [{ p: [m - w, e.y, m + w, e.y] }, { p: [m - w * .9, e.y, m - w * 1.02, e.y + h * .4, m - w * .6, e.y + h * .85, m, e.y + h, m + w * .6, e.y + h * .85, m + w * 1.02, e.y + h * .4, m + w * .9, e.y].map(r3), smooth: true }];
}
export type { Ent };
