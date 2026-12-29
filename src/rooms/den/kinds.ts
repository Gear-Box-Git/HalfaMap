/** What each sense makes of this place's things. */
import { defineKinds, rectLine } from '../../core/kinds.ts';
import { NOTE_NAME, grumblePath } from '../../core/kinds.ts';
import type { Ent } from '../../core/types.ts';

const zig = (x: number, y: number, w: number) => { const p: number[] = []; for (let i = 0; i <= w * 2; i++) p.push(x + i / 2, y - (i % 2 ? .18 : .02)); return p; };

defineKinds({
  /** Scenery. Hard things ring; soft and glowing things are Wick's alone. */
  denDecor: {
    echo: (e: Ent) => e.type === 'ribs' ? { lines: [0, 1, 2].map(i => ({ p: [e.x + e.w * i / 3, e.y + e.h, e.x + e.w * (i / 3 - .1), e.y + e.h * .4, e.x + e.w * (i / 3 + .2), e.y + i * .3], smooth: true })) }
      : e.type === 'hull' ? { lines: [{ p: [e.x, e.y + e.h * .35, e.x + e.w * .12, e.y + e.h * .8, e.x + e.w * .4, e.y + e.h, e.x + e.w * .8, e.y + e.h, e.x + e.w, e.y + e.h * .2], smooth: true }] } : null,
    light: e => ({ type: e.type, n: e.n ?? 0 }),
  },
  denBuried: { light: e => ({ type: 'buried', n: e.n }) },
  /** Soft lining of a hollow: too soft to echo. */
  denFur: { light: () => ({}) },

  // ---- den-1
  denBack: {
    echo: (e, g) => ({ lines: [{ p: [e.x, e.y + e.h, e.x + 2, e.y + 5, e.x + 7, e.y + 1.4, e.x + 16, e.y, e.x + 28, e.y + 1, e.x + 38, e.y + 4, e.x + 42, e.y + e.h], smooth: true }], ...(g.s.vars.out && { always: true, hot: true }) }),
    light: (_e, g) => ({ mood: g.s.vars.mood ?? 0 }),
  },
  denHead: {
    echo: (e, g) => ({ lines: [{ p: grumblePath(e as any), smooth: true }], ...(g.s.vars.out && e.mood < 2 && { always: true, hot: true }) }),
    light: e => ({ mood: e.mood, t: Math.round(e.t * 60) / 60, reach: e.grab ?? 0 }),
  },
  /** The sound of its breathing, always somewhere near Pom. */
  denBreath: {
    echo: (_e, g) => {
      const V = g.s.vars, p = g.s.pom, x = Math.max(p.x - 4, Math.min(p.x + 5, 32)), y = p.y - 6, deep = V.deep[V.b], T = 3.8 * g.ease;
      const word = V.mood === 2 ? 'grrr?' : V.out ? (deep ? (V.t < T - .1 ? 'SNOOORE' : '…') : V.t < .8 * g.ease ? 'snrk!' : '…') : V.t < 0 ? '…' : deep ? 'deep in…' : 'thin in…';
      return { label: word, lx: x, ly: y - 1.5, hot: V.out && word !== '…', sound: { x, y, k: 'breath', rate: V.out ? .8 : .45, amp: V.mood === 2 ? .2 : V.out ? (word === '…' ? .15 : deep ? 1 : .55) : deep ? .5 : .28 } };
    },
  },
  denShells: { echo: e => ({ lines: [{ p: zig(e.x, e.y, e.w) }] }), light: () => ({}) },
  /** Its belly. Pom hears the shape rise; which half is ticklish is a matter of fur. */
  denHump: {
    echo: e => ({ lines: [{ p: [e.x, e.y + 4, e.x, e.y + .3, e.x + .3, e.y, e.x + e.w - .3, e.y, e.x + e.w, e.y + .3, e.x + e.w, e.y + 4] }] }),
    light: e => ({ tick: e.tick, jolt: e.jolt }),
  },
  denTail: { light: e => ({ lift: e.lift, bx: e.bx, by: e.by }) },
  denPaw: { light: e => ({ lift: e.lift }) },

  // ---- den-2
  /** A big flat shell. Cracks ring; paint is only paint. */
  shellTile: {
    echo: e => { const x = e.x + .08, w = e.w - .16, m = x + w / 2; return { hot: e.snap > 0, always: e.snap > 0, lines: [{ p: [x, e.y + .02, x + .12, e.y + .42, x + w - .12, e.y + .42, x + w, e.y + .02], dash: !!e.crack }, ...Array.from({ length: e.n }, (_, i) => ({ p: [m - .52 + (i % 5) * .22, e.y + .6 + Math.floor(i / 5) * .25, m - .52 + (i % 5) * .22, e.y + .74 + Math.floor(i / 5) * .25] })), ...(e.crack ? [{ p: [m - .5, e.y - .02, m - .2, e.y + .2, m - .05, e.y + .02, m + .22, e.y + .3, m + .5, e.y + .05] }] : [])] }; },
    light: e => ({ n: e.n, wet: (e.lit ?? 0) > 0 && e.wet && !e.dry, lit: (e.lit ?? 0) > 0, snap: e.snap }),
  },
  /** The mat: a fat roll, or a soft strip on the floor that hardly echoes at all. */
  denMat: {
    echo: e => e.flat ? { lines: [rectLine(e.x, e.y, e.w, e.h, { dash: true })] } : { lines: [{ p: Array.from({ length: 17 }, (_, i) => i / 16 * 6.283).flatMap(a => [e.x + .6 + Math.cos(a) * .6, e.y + .6 + Math.sin(a) * .6]) }, { p: [e.x + .95, e.y + .6, e.x + .75, e.y + .85, e.x + .42, e.y + .75, e.x + .42, e.y + .45, e.x + .7, e.y + .35], smooth: true }] },
    light: e => ({ flat: !!e.flat, open: e.open, from: e.from ?? 1 }),
  },
  /** A burrow in the wall with somebody small in it. */
  pupHole: {
    echo: e => ({ lines: [{ p: Array.from({ length: 13 }, (_, i) => Math.PI - i / 12 * Math.PI * 1).flatMap(a => [e.x + .9 + Math.cos(a) * .9, e.y + .9 - Math.sin(a) * .8]) }], ...(e.here > .5 && { sound: { x: e.x + .9, y: e.y + .7, k: 'giggle', rate: e.mood === 'joy' ? 2.2 : .5, amp: e.mood === 'joy' ? .8 : .3 }, ...(e.mood === 'joy' && { label: 'hee hee', lx: e.x + .9, ly: e.y - .3 }) }) }),
    light: e => ({ here: e.here, mood: e.mood ?? 'awake', look: e.look ?? 1, n: e.n }),
  },

  // ---- den-3
  /** A lost grumbling. Its squeak answers a hum; its scarf is dyed wool. */
  pup: {
    echo: e => { const { x, y } = e, m = x + .45, a = e.mood === 'asleep'; return { hot: e.ring > 0, always: e.ring > 0, lines: [{ p: [x, y + .95, x - .02, y + .5, x + .12, y + .2, x + .05, y - .12, x + .32, y + .06, m, y + .04, x + .58, y + .06, x + .85, y - .12, x + .78, y + .2, x + .92, y + .5, x + .9, y + .95], smooth: true }], ...(e.ring > 0 && { label: a ? 'zzz' : NOTE_NAME[e.note], lx: m, ly: y - .35 }), sound: { x: m, y: y + .4, k: a ? 'purr' : 'patter', rate: a ? .4 : e.walk ? 2.5 : .7, amp: a ? .35 : .25 } }; },
    light: e => ({ hue: e.known || (e.lit ?? 0) > 0 ? e.hue : '', mood: e.mood, face: e.face, walk: e.walk, n: e.n }),
  },
  /** A bed of roots in half a boat. */
  nest: {
    echo: e => ({ lines: [{ p: [e.x - .1, e.y - .1, e.x + .25, e.y + .6, e.x + .7, e.y + .8, e.x + 1.5, e.y + .8, e.x + 1.95, e.y + .6, e.x + 2.3, e.y - .1], smooth: true }] }),
    light: e => ({ hue: e.known || (e.lit ?? 0) > 0 ? e.hue : '', full: e.full, shake: e.shake }),
  },
  /** The big one, too tired to sleep. */
  denWatcher: {
    echo: e => ({ lines: [{ p: grumblePath(e as any), smooth: true }], sound: { x: e.x + e.w * .5, y: e.y + e.h * .42, k: 'breath', rate: .3, amp: e.lid > .8 ? .8 : .35 }, ...(e.lid > .75 && { label: 'aaah…', lx: e.x + e.w * .5, ly: e.y + 1.6 }) }),
    light: e => ({ lid: Math.round(e.lid * 100) / 100, look: Math.round(e.look * 100) / 100 }),
  },
});
void rectLine;