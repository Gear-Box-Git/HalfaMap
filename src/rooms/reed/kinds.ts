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
/** The rolled-up tip of a young reed. */
const curl = (x: number, y: number, d: number) => { const p: number[] = []; for (let i = 0; i <= 12; i++) { const a = i * .55, R = .3 * (1 - i / 15); p.push(r3(x + d * (.3 - Math.cos(a) * R)), r3(y - Math.sin(a) * R)); } return p; };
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
      return { lines: [{ p: side(-.22), smooth: true }, { p: side(0), smooth: true }, { p: side(.22), smooth: true }, ...(e.jumpy ? [-.22, .22].map(d => ({ p: curl(q[4] + d * .5, q[5], e.dir), smooth: true })) : [])], hot: e.sung > 0, always: e.sung > 0,
        ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: r3(q[4] + e.dir * .4 - (e.bend > .5 ? e.dir * e.len * .5 : 0)), ly: r3(q[5] - .45) }) };
    },
    light: e => ({ rx: e.rx, ry: e.ry, dir: e.dir, len: e.len, bend: r3(e.bend), seed: e.seed, wake: e.sung > 0, lit: e.lit! > 0, coral: e.lit! > 0 || e.sting ? !!e.coral : undefined, spring: !!e.spring, jumpy: !!e.jumpy, warm: !!e.warm }),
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
  frogPad: { echo: e => ({ lines: [{ p: [e.x, e.y, e.x + e.w, e.y, e.x + e.w - .3, e.y + .2, e.x + .3, e.y + .2], close: true }, ...(e.tall ? [{ p: [e.x + e.w / 2, e.y + .2, e.x + e.w / 2 + .2, e.y + 2.2, e.x + e.w / 2, e.y + 4.4], smooth: true, w: .06 }] : [])] }), light: e => ({ tall: e.tall, seed: e.seed }) },
  /** `note` is Pom's: a frog croaks it when hopped on or hummed at. `hue` is Wick's, and only shows in the light. */
  frog: {
    echo: e => {
      const d = e.duck > 0 ? .75 : e.squash > 0 ? .3 : 0, h = e.h - d, y = e.y + d, X = (k: number) => r3(e.x + e.w * k), Y = (k: number) => r3(y + h * k);
      return { lines: [{ p: [X(0), Y(1), X(-.02), Y(.6), X(.14), Y(.25), X(.2), Y(0), X(.36), Y(.02), X(.42), Y(.16), X(.58), Y(.16), X(.64), Y(.02), X(.8), Y(0), X(.86), Y(.25), X(1.02), Y(.6), X(1), Y(1)], smooth: true }], hot: e.hold > 0 || e.ring > 0, always: e.hold > 0 || e.ring > 0,
        ...((e.ring > 0 || e.hold > 0) && { label: NOTE_NAME[e.note], lx: X(.5), ly: r3(e.y - .35) }) };
    },
    light: e => ({ hue: e.lit! > 0 || e.hold > 0 ? e.hue : undefined, sing: e.hold > 0, giggle: r3(e.giggle), duck: e.duck > 0, squash: r3(e.squash), leap: r3(e.leap) }),
  },
  /** The heron holds up a painted leaf for the frog it wants. To Pom it is a tall shape tapping its foot. */
  conductor: {
    echo: e => ({ lines: [{ p: heronPts(e), smooth: true }, { p: [e.x + 1, e.y + 2.4, e.x + 1, e.y + 3.6] }], sound: { x: e.x + 1, y: e.y + 3.4, k: 'click', rate: 1, amp: .35 } }),
    light: (e, g) => { const V = g.s.vars, i = V.rest > 0 || e.fly ? undefined : V.parts[V.part]?.find((i: number) => !(g.ent('f' + i).hold > 0)); return { cue: i === undefined ? '' : g.ent('f' + i).hue, mood: e.mood, fly: !!e.fly, right: e.x < 20 || !!e.fly, count: V.parts[V.part] ? V.parts[V.part].length : 0, done: V.parts[V.part] ? V.parts[V.part].filter((i: number) => g.ent('f' + i).hold > 0).length : 0 }; },
  },
  reedGate: { echo: e => ({ lines: [0, .33, .67, 1].map(k => ({ p: [r3(e.x + e.w * k), r3(e.y), r3(e.x + e.w * k), r3(e.y + e.h)] })) }), light: () => ({}) },
  /**
   * A lily. The beats ticking inside a closed bud are Pom's, and only from close by. Curl and colour are Wick's.
   * Beats are drawn as short and long bars, the sounding one lit thickest.
   */
  lily: {
    echo: e => {
      const m = e.x + e.w / 2, W = e.w / 2, o = e.bloom, lines: any[] = [], big = e.big ? 1.6 : 1;
      if (o > .55) lines.push({ p: [e.x, e.y, e.x + e.w, e.y] }, { p: [e.x - .1, e.y - .2, e.x + .4, e.y + .25, m, e.y + .4, e.x + e.w - .4, e.y + .25, e.x + e.w + .1, e.y - .2], smooth: true });
      else lines.push({ p: [m, e.y + .3, m - .62 * big, e.y - .1, m - .5 * big, e.y - .9 * big, m, e.y - 1.7 * big, m + .5 * big, e.y - .9 * big, m + .62 * big, e.y - .1, m, e.y + .3].map(r3), smooth: true });
      if (e.tall) lines.push({ p: [m, e.y + .4, m + .2, e.y + 1.6, m, 12], smooth: true, w: .05 });
      if (!(e.near || e.ring > 0) || o > .5) return { lines };
      const y = r3(e.y - 1.7 * big - .55), wide = e.beat.reduce((a: number, b: number) => a + (b ? .7 : .08) + .46, -.46); let x = m - wide / 2; void W;
      const bars = e.beat.map((b: number, i: number) => { const l = b ? .7 : .08, q = { p: [r3(x), y, r3(x + l), y], w: e.tick === i ? .3 : .17 }; x += l + .46; return q; });
      return { lines: [...lines, ...bars], hot: true, always: true, sound: { x: m, y: e.y - .8 * big, k: 'tick', rate: 1.6, amp: .3 } };
    },
    light: e => ({ hue: e.hue, back: e.back, bloom: r3(e.bloom), going: e.open > 0 && e.open <= 2.6, shake: r3(e.shake), tall: e.tall, big: e.big, seed: e.seed }),
  },
  /** Painted sign: a bud that curls backwards wants its beats back to front. */
  budSign: { light: () => ({}) },
  /** The blinks Wick has just made, so nobody loses count. */
  blinkTrail: { light: e => ({ beats: e.beats, dizzy: !!e.dizzy }) },
  /** `soft` is Pom's, after a call. `dry` is Wick's. */
  tussock: {
    echo: e => ({ lines: [{ p: [e.x - .1, e.y + 1.1, e.x, e.y + .15, e.x + .25, e.y, e.x + e.w - .25, e.y, e.x + e.w, e.y + .15, e.x + e.w + .1, e.y + 1.1].map(r3), smooth: true, dash: e.ring > 0 && e.soft }], hot: e.ring > 0 && !e.soft, always: e.ring > 0, ...(e.ring > 0 && { label: e.soft ? 'mud' : 'firm', lx: r3(e.x + e.w / 2), ly: r3(e.y - .3) }) }),
    light: e => ({ dry: e.dry, jolt: r3(e.jolt), seed: e.seed }),
  },
  /** The gust crossing the reeds. Pom cannot tell it from the wind that always blows here. */
  gustReeds: { light: (_e, g) => ({ front: g.s.vars.front === null ? null : r3(g.s.vars.front), big: !!g.s.vars.big, wide: 23 * g.ease }) },
  oldHeron: {
    echo: e => { const u = e.up, hx = r3(e.x + 3.5 - 1.4 * (1 - u)), hy = r3(e.y + 4.6 - 4 * u); return { lines: [{ p: [e.x + 1, e.y + 6.6, e.x + 2, e.y + 4.6, e.x + 4.6, e.y + 4.4, e.x + 6.2, e.y + 6.6], smooth: true }, { p: [e.x + 4.6, e.y + 4.8, r3(hx + 1), r3((hy + e.y + 5) / 2), hx, hy], smooth: true }, { p: [e.x + 3, e.y + 6.6, e.x + 3, e.y + 11] }, { p: [e.x + 4.3, e.y + 6.6, e.x + 4.3, e.y + 11] }], ...(u < .1 && { sound: { x: e.x + 3.5, y: e.y + 3.6, k: 'snore', rate: .35, amp: .8 } }) }; },
    light: e => ({ up: r3(e.up), awake: e.wake > 0 }),
  },
  heronWing: { echo: e => e.spread > .1 ? { lines: [{ p: [r3(51 - 8 * e.spread), e.y, r3(51 + 8 * e.spread), e.y] }, ...[-1, 1].flatMap(d => [2, 4, 6].map(k => ({ p: [r3(51 + d * k * e.spread), e.y + .1, r3(51 + d * (k + 1.2) * e.spread), e.y + .55], w: .06 })))] } : null, light: e => e.spread > .02 ? { spread: r3(e.spread), shiver: e.shiver } : null },
});
const heronPts = (e: Ent) => [[.1, 2.3], [.7, 1.7], [1.3, 1.7], [1.35, 1.2], [1.1, .7], [1.3, .25], [1.6, .15], [2.3, .3], [1.6, .4], [1.4, .8], [1.65, 1.3], [1.6, 2], [1.2, 2.4], [.1, 2.3]].flatMap(([x, y]) => [r3(e.x + 2 - x), r3(e.y + y)]);
const ringPts = (x: number, y: number, r: number) => { const p: number[] = []; for (let i = 0; i < 10; i++) p.push(r3(x + Math.cos(i * .628) * r), r3(y + Math.sin(i * .628) * r)); return p; };
function podLines(e: Ent, h: number) {
  const m = e.x + e.w / 2, w = e.w / 2;
  return [{ p: [m - w, e.y, m + w, e.y] }, { p: [m - w * .9, e.y, m - w * 1.02, e.y + h * .4, m - w * .6, e.y + h * .85, m, e.y + h, m + w * .6, e.y + h * .85, m + w * 1.02, e.y + h * .4, m + w * .9, e.y].map(r3), smooth: true }];
}
export type { Ent };
