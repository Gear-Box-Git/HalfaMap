/** What each sense makes of this place's things. */
import { defineKinds, rectLine } from '../../core/kinds.ts';
import { NOTE_NAME, grumblePath } from '../../core/kinds.ts';
import type { Ent } from '../../core/types.ts';
import { ROUNDS } from './shell-floor.ts';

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

  /** One arm across the way out. Its toes are Wick's; the prickling under the fur is Pom's. */
  denReach: {
    echo: e => ({ lines: [{ p: [e.x, e.y + 8.4, e.x + .5, e.y + 6.6, e.x + 3, e.y + 5.7, e.x + 7, e.y + 5.6, e.x + 9.4, e.y + 5.9 - e.up * 6], smooth: true }], ...(e.sigh > 0 && { always: true, hot: true, label: 'mmmm…', lx: e.x + 5, ly: e.y + 4.6 }), ...(e.jolt > 0 && { always: true, label: 'hnf!', lx: e.x + 5, ly: e.y + 4.6 }) }),
    light: e => ({ spread: Math.round(e.spread * 50) / 50, jolt: e.jolt, sigh: e.sigh > 0 ? 1 : 0, up: Math.round(e.up * 50) / 50 }),
  },
  denWrist: { echo: e => ({ lines: [{ p: [e.x, e.y + 8.6, e.x, e.y + 1, e.x + .85, e.y, e.x + 1.7, e.y + 1, e.x + 1.7, e.y + 8.6], smooth: true }] }) },
  denItch: {
    echo: e => ({ hot: e.prick || e.rub > 0, always: e.prick || e.rub > 0, lines: [{ p: Array.from({ length: 11 }, (_, i) => [e.x + .1 + i * .12, e.y + (i % 2 ? .35 : .95)]).flat() }], ...(e.prick && { label: 'prickle', lx: e.x + .7, ly: e.y - .15, sound: { x: e.x + .7, y: e.y + .7, k: 'patter', rate: 3, amp: .5 } }) }),
    light: e => ({ goose: e.goose && (e.lit ?? 0) > 0, seen: (e.lit ?? 0) > 0, rub: Math.round(e.rub * 50) / 50 }),
  },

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
  /**
   * The big shells of the pups' game. On tiptoe they make no sound at all; in the dust there is nothing to see. A pup that
   * only Pom may find giggles at a hum; one that only Wick may find blinks in the light.
   */
  hideShell: {
    echo: (e, g) => {
      const V = g.s.vars, who = V.st === 'go' ? ROUNDS[V.rd].legs[V.leg] : '', y = e.y - e.lift * 1.5, m = e.x + e.w / 2; if (who === 'wick') return null;
      const show = e.lift > .4, dome = [e.x, y + 1.7, e.x + .12, y + .9, e.x + .55, y + .25, m, y, e.x + e.w - .55, y + .25, e.x + e.w - .12, y + .9, e.x + e.w, y + 1.7];
      return { hot: !!e.move || e.ring > 0 || show, always: who === 'pom' || e.ring > 0 || show, lines: [{ p: dome, smooth: true, close: true }, ...[-.5, 0, .5].map(k => ({ p: [m + k * .5, y + .3, m + k * 1.7, y + 1.5] }))], ...(show ? { label: e.pup ? 'ta-daa!' : 'nobody', lx: m, ly: y - .3 } : e.ring > 0 ? { label: 'hee hee', lx: m, ly: y - .3 } : {}) };
    },
    light: (e, g) => { const V = g.s.vars; return V.st === 'go' && ROUNDS[V.rd].legs[V.leg] === 'pom' ? null : { peek: V.st === 'hide' && e.pup && ROUNDS[V.rd].knows === 'wick' && (e.lit ?? 0) > 0, lift: e.lift, pup: e.lift > .3 && e.pup, move: e.move }; },
  },
  /** What the one who cannot follow gets instead. */
  cupHush: {
    echo: (e, g) => g.s.vars.st === 'go' && ROUNDS[g.s.vars.rd].legs[g.s.vars.leg] === 'wick' ? { always: true, label: 'shhh… tip toe', lx: e.x + e.w / 2, ly: e.y + 1.6 } : null,
    light: (_e, g) => g.s.vars.st === 'go' && ROUNDS[g.s.vars.rd].legs[g.s.vars.leg] === 'pom' ? {} : null,
  },
  /** A pup with a nutshell drum. It beats the start, and asks nicely until somebody does. */
  pupDrum: {
    echo: (e, g) => ({ hot: e.beat > 0, always: e.beat > 0, lines: [rectLine(e.x + .2, e.y + .6, .8, .8), { p: [e.x + .2, e.y + .6, e.x + 1, e.y + 1.4] }, { p: [e.x + 1, e.y + .6, e.x + .2, e.y + 1.4] }], sound: { x: e.x + .6, y: e.y + .6, k: 'patter', rate: 1, amp: .3 }, ...(e.beat > 0 && { label: g.s.vars.st === 'go' ? 'rub-a-dub!' : 'tup', lx: e.x + .6, ly: e.y - .2 }) }),
    light: (e, g) => ({ beat: e.beat, ready: g.s.vars.st === 'hide' || g.s.vars.st === 'pause', done: g.s.vars.rd > 2 }),
  },
  /** A burrow in the wall with somebody small in it. */
  pupHole: {
    echo: e => ({ lines: [{ p: Array.from({ length: 13 }, (_, i) => Math.PI - i / 12 * Math.PI * 1).flatMap(a => [e.x + .9 + Math.cos(a) * .9, e.y + .9 - Math.sin(a) * .8]) }], ...(e.here > .5 && { sound: { x: e.x + .9, y: e.y + .7, k: 'giggle', rate: e.mood === 'joy' ? 2.2 : .5, amp: e.mood === 'joy' ? .8 : .3 }, ...(e.mood === 'joy' && { label: 'hee hee', lx: e.x + .9, ly: e.y - .3 }) }) }),
    light: e => ({ here: e.here, mood: e.mood ?? 'awake', look: e.look ?? 1, n: e.n }),
  },

  // ---- den-3
  /** A lost grumbling. Its squeak answers a hum; its scarf is dyed wool. */
  pup: {
    echo: e => { const { x, y } = e, m = x + .45, a = e.mood === 'asleep'; return { hot: e.ring > 0, always: e.ring > 0, lines: [{ p: [x, y + .95, x - .02, y + .5, x + .12, y + .2, x + .05, y - .12, x + .32, y + .06, m, y + .04, x + .58, y + .06, x + .85, y - .12, x + .78, y + .2, x + .92, y + .5, x + .9, y + .95], smooth: true }], ...(e.choo > 0 || e.try >= 0 ? { always: true, label: e.choo > 0 ? 'ah-CHOO!' : 'brrr…', lx: m, ly: y - .35 } : e.ring > 0 && { label: a ? 'zzz' : NOTE_NAME[e.note], lx: m, ly: y - .35 }), sound: { x: m, y: y + .4, k: a ? 'purr' : 'patter', rate: a ? .4 : e.walk ? 2.5 : .7, amp: a ? .35 : .25 } }; },
    light: e => ({ hue: e.known || (e.lit ?? 0) > 0 ? e.hue : '', mood: e.mood, face: e.face, walk: e.walk, n: e.n, brr: e.try >= 0, choo: Math.round(e.choo * 100) / 100 }),
  },
  /** A bed of roots in half a boat. */
  nest: {
    echo: e => ({ lines: [{ p: [e.x - .1, e.y - .1, e.x + .25, e.y + .6, e.x + .7, e.y + .8, e.x + 1.5, e.y + .8, e.x + 1.95, e.y + .6, e.x + 2.3, e.y - .1], smooth: true }] }),
    light: e => ({ hue: e.known || (e.lit ?? 0) > 0 ? e.hue : '', full: e.full, shake: e.shake, heat: Math.round(e.heat * 50) / 50, warm: Math.round(Math.min(1, e.warm / 14) * 50) / 50 }),
  },
  /** The big one, too tired to sleep. */
  denWatcher: {
    echo: e => ({ lines: [{ p: grumblePath(e as any), smooth: true }], sound: { x: e.x + e.w * .5, y: e.y + e.h * .42, k: 'breath', rate: .3, amp: e.lid > .8 ? .8 : .35 }, ...(e.lid > .75 && { label: 'aaah…', lx: e.x + e.w * .5, ly: e.y + 1.6 }) }),
    light: e => ({ lid: Math.round(e.lid * 100) / 100, look: Math.round(e.look * 100) / 100 }),
  },

  // ---- den-4
  denPlank: { echo: e => ({ hot: e.t > 0, lines: [rectLine(e.x, e.y, e.w, .3, { dash: true })] }), light: e => ({ t: e.t }) },
  /** Pom's pull cords. The tags are dyed. */
  denCord: { echo: e => ({ ...(e.knot > 0 && { always: true, label: e.i === 1 ? 'tangled' : '', lx: e.x + .25, ly: e.y + 1.1 }), lines: [{ p: [e.x + .25, e.y, e.x + .25, e.y + e.h - .5 + e.pull * .5] }, rectLine(e.x, e.y + e.h - .5 + e.pull * .5, .5, .4)] }), light: e => ({ hue: e.hue, pull: e.pull, knot: e.knot > 0 }) },
  /** Wick's levers. Each works a rod that rings at its own pitch. */
  denLever: { echo: e => ({ hot: e.ring > 0, always: e.ring > 0, lines: [{ p: [e.x, e.y + e.h, e.x + .1, e.y + .9, e.x + .5, e.y + .9, e.x + .6, e.y + e.h] }, { p: [e.x + .3, e.y + .9, e.x + .3 + (e.pull ? .45 : -.3), e.y + .1] }], ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: e.x + .3, ly: e.y - .3 }) }), light: e => ({ pull: e.pull, knot: e.knot > 0 }) },
  denShutter: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }), light: e => ({ hue: e.hue, shake: e.shake }) },
  denPlug: { echo: e => ({ hot: e.ring > 0, always: e.ring > 0, lines: [rectLine(e.x, e.y, e.w, e.h)], sound: { x: e.x + .45, y: e.y + .8, k: 'hum', rate: .6, amp: .3 }, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: e.x + .45, ly: e.y - .35 }) }), light: e => ({ shake: e.shake }) },
  /** A tooth of stone up in the roof. Pom hears it stir; Wick sees only what has already come out. */
  denTooth: { echo: e => ({ hot: e.warn > 0, always: e.warn > 0, lines: [{ p: [e.x, e.y, e.x, e.y + e.h - .7, e.x + e.w * .25, e.y + e.h, e.x + e.w / 2, e.y + e.h - .5, e.x + e.w * .75, e.y + e.h, e.x + e.w, e.y + e.h - .7, e.x + e.w, e.y] }], ...(e.warn > 0 && { label: 'rrr' + (e.warn > .5 ? 'RR!' : ''), lx: e.x + .9, ly: 4.1, sound: { x: e.x + .9, y: 2.3, k: 'rumble', rate: 2 + e.warn * 3, amp: .5 + e.warn * .5 } }) }), light: e => e.out > 0 ? { out: Math.round(e.out * 100) / 100 } : null },
  /** Puffballs make no noise until too late. */
  denPuff: { echo: e => ({ lines: [{ p: [e.x, e.y + .7, e.x + .1, e.y + .25, e.x + .8, e.y, e.x + 1.5, e.y + .25, e.x + 1.6, e.y + .7], smooth: true }] }), light: e => ({ swell: e.swell, burst: e.burst }) },
  heartRoot: { echo: e => ({ sound: { x: e.x + .5, y: 9.2, k: 'heart', rate: 1, amp: .6 }, hot: e.p > 0, always: e.p > 0, lines: [{ p: [e.x + .5, 10.2, e.x - .5, 9.1, e.x - .2, 8.3, e.x + .5, 8.8, e.x + 1.2, 8.3, e.x + 1.5, 9.1, e.x + .5, 10.2], smooth: true }] }), light: e => ({ glow: e.w > 0 ? 1 : 0, open: e.open }) },
  denRootDoor: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }), light: () => ({}) },

  // ---- den-5
  denWeary: {
    echo: (e, g) => { const V = g.s.vars, zz = V.v > 2 && V.done > 2; return { lines: [{ p: grumblePath(e as any), smooth: true }], ...(zz && { always: true, hot: true }), sound: { x: e.x + e.w * .5, y: e.y + (zz ? 2 : e.h * .6), k: 'breath', rate: zz ? .22 : .55 - V.v * .1, amp: zz ? 1 : .35 }, ...((e.wince > 0 || V.pause > 0 || zz) && { label: zz ? 'zzzz…' : e.wince > 0 ? (V.brr > 0 ? 'brrr…' : 'mmf!') : 'haaah…', lx: e.x + e.w * .5, ly: e.y + (zz ? .8 : 2) }) }; },
    light: e => ({ lid: Math.round(e.lid * 100) / 100, look: Math.round(e.look * 100) / 100, mouth: e.mouth, wince: e.wince > 0 ? 1 : 0, cosy: e.cosy }),
  },
  /** A sore place. The sigh is Pom's, the glow is Wick's. */
  furPatch: {
    echo: e => { const m = e.x + .9, y = e.y + .9; return { hot: e.ring > 0, always: e.ring > 0, lines: [{ p: Array.from({ length: 18 }, (_, i) => i).flatMap(i => [m + Math.cos(i * .62) * (.15 + i * .04), y + Math.sin(i * .62) * (.15 + i * .04)]), smooth: true }], sound: { x: m, y, k: 'sigh', rate: .35, amp: .3 }, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: m, ly: y - 1.1 }) }; },
    light: e => ({ glow: Math.round(e.glow * 100) / 100, calm: e.calm > 0 ? 1 : 0, sore: e.sore > 0 ? 1 : 0, n: e.n, tuck: Math.round(e.tuck * 50) / 50 }),
  },
  denArm: { echo: e => ({ lines: [{ p: [e.x, e.y + 8, e.x, e.y + .9, e.x + .9, e.y, e.x + 1.8, e.y + .9, e.x + 1.8, e.y + 8], smooth: true }] }), light: () => ({}) },

  // ---- den-6
  denRide: {
    echo: e => ({ sound: { x: e.x + 3.7 + e.f * 8.6, y: e.y + .2, k: e.sing > 0 ? 'song' : 'purr', rate: e.sing > 0 ? 2 : .6, amp: e.sing > 0 ? 1 : .3 }, ...(e.sing > 0 && { label: 'awoooo!', lx: e.x + 3.7 + e.f * 6, ly: e.y - 3.6, hot: true }) }),
    light: e => ({ f: e.f, lie: e.lie, awake: e.awake, tilt: e.tilt, air: e.air, fall: e.fall ?? 0, run: e.run, sp: e.sp ?? 0, sing: e.sing > 0 ? 1 : 0, got: e.got }),
  },
  /** Fruit that chimes and has no colour at all. */
  bellFruit: { echo: e => { const x = e.x + .6, y = e.y; return { always: true, hot: true, lines: [{ p: [x - .6, y + 1, x - .4, y + .65, x - .34, y + .3, x, y + .05, x + .34, y + .3, x + .4, y + .65, x + .6, y + 1, x - .6, y + 1], smooth: true }, { p: [x, y + 1.05, x, y + 1.25] }], sound: { x, y: y + .7, k: 'chime', rate: e.ring ? 2 : .8, amp: .7 } }; } },
  /** The Grumble's own song. Pom hears which note it asks for; the great lantern overhead blinks how long. */
  howlCue: {
    echo: e => e.on ? { always: true, hot: true, label: e.n > 2 ? 'ALL TOGETHER!' : e.gotP ? 'mmm!' : 'awoo… ' + NOTE_NAME[e.note[e.n]] + '?', lx: e.x + 14.4, ly: e.y + .3, sound: { x: e.x + 14, y: e.y + 3, k: 'song', rate: 1.4, amp: .8 } } : null,
    light: e => ({ on: e.on, n: e.n, flash: Math.round(e.flash * 20) / 20, long: e.n > 2 ? 2 : e.blink[e.n], gotW: e.gotW, glory: Math.round(e.glory * 50) / 50 }),
  },
  sleepLantern: { light: e => ({ hue: e.hue, wake: e.wake }) },
  rideShroom: { light: (e, g) => { const r = g.ent('ride'); return { n: e.n, near: Math.round(Math.max(0, 1 - Math.hypot(r.x + 3.7 - e.x, r.y + 2 - e.y) / 11, g.ent('howl').glory * Math.max(0, 1 - Math.abs(r.y - e.y) / 20)) * 50) / 50 }; } },
  leafHeap: { light: e => ({ hit: e.hit }) },
  homeLight: { light: () => ({}) },
});
void rectLine;