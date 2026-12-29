/** What each sense makes of this place's things. */
import { archLine, defineKinds, rectLine } from '../../core/kinds.ts';
import type { EchoView, Ent } from '../../core/types.ts';

type Line = NonNullable<EchoView['lines']>[number];
const ring = (x: number, y: number, r: number, n = 10): Line => ({ p: Array.from({ length: n * 2 }, (_, i) => i % 2 ? y + Math.sin((i >> 1) / n * 6.283) * r : x + Math.cos((i >> 1) / n * 6.283) * r), close: true, smooth: true });
/** A snail shell: outline and one curl. */
const curl = (e: Ent): Line[] => {
  const cx = e.x + e.w * .46, cy = e.y + e.h * .52, r = Math.min(e.w, e.h) * .47, p: number[] = [];
  for (let i = 0; i <= 26; i++) { const a = i * .42, q = r * (1 - i / 30); p.push(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  return [{ p, smooth: true }, { p: [e.x + .1, e.y + e.h, e.x + e.w - .1, e.y + e.h] }];
};
/** Where a gear train runs: down from its lever, along one lane, up to what it drives. */
export const trainPath = (e: Ent) => [e.x, e.y, e.x, e.lane, e.tx, e.lane, e.tx, e.ty];

defineKinds({
  // ---- The Cloth Bridge ------------------------------------------------------------
  /** Sleepy doorkeeper. Ears are Pom's to notice, eyes are Wick's. */
  snail: {
    echo: e => {
      const x = e.x + e.w * .25, y = e.y + .35, up = e.ear > 0 || e.up ? 1 : .25, ears: Line[] = [-1, 1].map(s => ({ p: [x + s * .18, y + .2, x + s * .34, y - .5 * up, x + s * .62, y - .95 * up], smooth: true }));
      return { lines: [...curl(e), ...ears], hot: e.ear > 0 && !e.up, always: e.ear > 0 && !e.up, sound: { x: e.x + e.w * .3, y: e.y + .2, k: e.up ? 'chime' : 'snore', rate: e.ear > 0 ? .9 : .35, amp: e.up ? .3 : .6 } };
    },
    light: e => ({ eye: e.eye > 0 || e.up ? 1 : 0, up: !!e.up }),
  },
  /** The big one that carries people. Humming is Pom's to hear; closed eyes are Wick's to see; both see it stop, or tuck itself in. */
  snailRide: {
    echo: e => {
      const x = e.x + e.w, y = e.y, m = e.x + e.w * .46, r = 1.62, p: number[] = [], out = e.tuck > 0 ? .1 : 1;
      for (let i = 0; i <= 26; i++) { const a = -1.2 + i * .42, q = r * (1 - i / 30); p.push(m + Math.cos(a) * q, y + 1.8 + Math.sin(a) * q); }
      return { lines: [rectLine(e.x, y, e.w, .22), { p, smooth: true }, { p: [e.x, y + e.h, x + .4, y + e.h] }, ...[0, .42].map(d => ({ p: [x - .1 + d, y + 2.6, x + .1 + d, y + 2.6 - 2 * out, x + .1 + d, y + 2.6 - 4.1 * out], smooth: true })), ...[0, .42].map(d => ring(x + .1 + d * 1.3, y + 2.6 - 4.4 * out + d * .4, .3))],
        ...(e.hums && { always: true, hot: true, label: 'hm hm hmm', lx: x + .3, ly: y - 2.3 }), sound: { x: x + .2, y: y + 1, k: e.hums ? 'hum' : 'breath', rate: e.hums ? 1.2 : .4, amp: e.hums ? .8 : .2 } };
    },
    light: e => ({ shut: !!e.shut, tuck: Math.round(e.tuck * 50) / 50, squint: !!e.squint, still: !!e.still, gait: Math.round(e.gait * 100) / 100 }),
  },
  /** Carved picture. Pom feels the cuts; from Wick's side it is only scratches in the dark. */
  carving: { echo: e => ({ always: true, lines: carve(e.pic, e.x, e.y, e.w) }) },
  /** Painted picture for Wick. */
  painting: { light: e => ({ pic: e.pic }) },
  roll: { light: e => ({ hue: e.hue }) },
  /** Cloth bridge. Only Wick has any idea it is there. */
  span: { light: e => ({ hue: e.hue, un: Math.round(e.un * 100) / 100, torn: !!e.torn, sag: e.sag ?? 0, sx: e.sx ?? 0, flap: e.flap ?? 0 }) },
  /** A stone inside a cloud, or just a cloud. Pom hears stone; Wick sees cloud. */
  puff: {
    echo: e => e.real ? { lines: [{ p: [e.x, e.y, e.x + e.w, e.y, e.x + e.w - .3, e.y + .55, e.x + e.w * .55, e.y + .8, e.x + .35, e.y + .5], close: true }] } : null,
    light: e => ({ burst: e.burst ?? 0 }),
  },
  /** Landing stone. `hollow` is Pom's; it looks as good as any other to Wick. */
  perch: {
    echo: e => e.drop > 0 ? null : { lines: [rectLine(e.x, e.y, e.w, e.h, { dash: !!e.hollow }), ...(e.hollow ? [ring(e.x + e.w / 2, e.y + e.h / 2, .16)] : [])] },
    light: e => ({ drop: e.drop ?? 0, jolt: e.jolt ?? 0 }),
  },
  // ---- The Pipe Gate
  /** Four places in a row: carved, painted, carved, painted. Each friend finds only half of it. */
  frieze: {
    echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), ...[0, 1, 2, 3].flatMap(i => { const cx = e.x + e.w * (i + .5) / 4, cy = e.y + e.h / 2; return i % 2 ? [{ p: [cx - .3, cy, cx + .3, cy], dash: true }] : [...[1, 2, 3].map(n => ({ p: [cx - .42, cy + (2 - n) * .5, cx + .42, cy + (2 - n) * .5], w: .04 })), ring(cx, cy + (2 - e.cuts[i / 2]) * .5, .2), ring(cx, cy + (2 - e.cuts[i / 2]) * .5, .09)]; })] }),
    light: e => ({ hues: e.hues, lit: (e.lit ?? 0) > 0, done: e.done ?? 0 }),
  },
  /** A row of carved faces. Their notes are cut into the rock; who has been hushed is only paint. */
  singers: {
    echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), ...[1, 2, 3].map(n => ({ p: [e.x + .3, e.y + e.h / 2 + (2 - n) * .55, e.x + e.w - .3, e.y + e.h / 2 + (2 - n) * .55], w: .04 })), ...e.choir.flatMap((n: number, i: number) => [.24, .11].map(r => ring(e.x + e.w * (i + .5) / 5, e.y + e.h / 2 + (2 - n) * .55, r)))] }),
    light: e => ({ lit: (e.lit ?? 0) > 0, hush: e.hush, done: e.done ?? 0 }),
  },
  /** Breath from the top of a pipe. */
  puffer: { light: e => ({ puff: Math.round(e.puff * 30) / 30, bad: Math.round(e.bad * 30) / 30 }) },
  // ---- Hollow Doors ----------------------------------------------------------------
  /** `inside`: 0 rock, 1 empty, 2 someone asleep. Pom's to hear; Wick sees paint until it is open. */
  odoor: {
    echo: e => {
      const { x, y, w, h } = e, lines: Line[] = [archLine(x, y, w, h)];
      if (e.open > .3) lines.push(archLine(x + .15, y + .15, w - .3, h - .15));
      else if (e.inside === 0) for (let i = 1; i < 6; i++) lines.push({ p: [x + .12, y + .2 + i * .42, x + w - .12, y + .2 + i * .42] }, { p: [x + w * (i % 2 ? .35 : .65), y + .2 + i * .42, x + w * (i % 2 ? .35 : .65), y + Math.min(h, .62 + i * .42)] });
      else { lines.push(archLine(x + .32, y + .4, w - .64, h - .4, { dash: true })); if (e.inside === 2) lines.push({ p: [x + .45, y + h, x + .5, y + h - .7, x + w / 2, y + h - 1.05, x + w - .5, y + h - .7, x + w - .45, y + h], smooth: true }); }
      return { lines, ...(e.inside === 2 && e.heard > 0 && { sound: { x: x + w / 2, y: y + .8, k: 'breath', rate: .45, amp: .45 } }), ...(e.pull > 0 && { hot: true, always: true }) };
    },
    light: e => ({ hue: e.hue, open: e.open, pull: Math.round((e.pull ?? 0) * 20) / 20, what: e.open > 0 ? e.right ? e.inside === 2 ? 'rimPup' : 'way' : ['rock', 'pots', 'rimPup'][e.inside] : '', cross: !!(e.open > 0 && !e.right) }),
  },
  doorsign: { light: e => ({ lit: (e.lit ?? 0) > 0, cross: e.cross, sleeper: e.sleeper }) },
  rimPup: { echo: e => ({ lines: [ring(e.x + e.w / 2, e.y + e.h / 2, e.w / 2)], sound: { x: e.x + e.w / 2, y: e.y, k: 'chime', rate: .8, amp: .3 } }), light: e => ({ n: e.n ?? 0 }) },
  archway: { echo: e => ({ lines: [archLine(e.x, e.y, e.w, e.h)] }), light: () => ({}) },
  // ---- The Two Levers --------------------------------------------------------------
  lever: { echo: e => ({ lines: [ring(e.x + e.w / 2, e.y + e.h - .25, .25), { p: [e.x + e.w / 2, e.y + e.h - .3, e.x + e.w / 2 + (e.on ? .55 : -.45), e.y + .15] }], hot: !!e.on, always: !!e.on }), light: e => ({ on: !!e.on }) },
  /** Gears buried in rock. Wick never sees them. */
  train: {
    echo: (e, g) => {
      const p = trainPath(e), n = 6, cog = (x: number, y: number, r: number): Line => { const q: number[] = [], a0 = e.on ? g.time * 3 : 0; for (let i = 0; i < n * 4; i++) { const a = a0 + i / (n * 4) * 6.283, R = i % 4 < 2 ? r : r * .7; q.push(x + Math.cos(a) * R, y + Math.sin(a) * R); } return { p: q, close: true, w: .055 }; };
      return { lines: [{ p, w: .06 }, cog(e.x, e.lane, .3), cog((e.x + e.tx) / 2, e.lane, .24), cog(e.tx, e.lane, .3)], hot: !!e.on, always: !!e.on, ...(e.on && { sound: { x: e.tx, y: e.ty, k: 'click', rate: 2, amp: .5 } }) };
    },
  },
  lift: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), { p: [e.x + .3, e.y + e.h, e.x + e.w - .3, e.y + e.h + .35] }] }), light: () => ({}) },
  shutter: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)], ...(e.peep > 0 && { sound: { x: e.x, y: e.y + e.h * .4, k: 'giggle', rate: 2, amp: .5 } }) }), light: e => ({ hue: e.hue, top: e.top, peep: e.peep ?? 0 }) },
  prank: { echo: e => ({ lines: [rectLine(e.x, e.y + e.h - .2, e.w, .2), ...(e.up > .1 ? [{ p: [e.x + e.w / 2, e.y + e.h, e.x + e.w / 2, e.y + e.h - e.up * 1.2] }] : [])] }), light: e => ({ v: e.v, up: Math.round((e.up ?? 0) * 100) / 100 }) },
  /** Floor pin. Pom hears a socket; only Wick sees whether it is holding the door. */
  pin: { echo: e => ({ lines: [ring(e.x + e.w / 2, e.y + e.h, .4)] }), light: e => ({ up: Math.round(e.up * 100) / 100 }) },
  /** The great wheel, with four doors in its rim. Pom hears whether the lowest is hollow; Wick sees colours, and nails. */
  cogdoor: {
    echo: e => {
      const cx = e.x + e.w / 2, cy = e.y + e.h / 2, k = Math.round(e.turn), near = Math.abs(e.turn - k) < .26, hollow = e.hollow.includes(k % 4), x = cx - .95, y = e.y + e.h - 2.6, lines: Line[] = [ring(cx, cy, e.h / 2, 18), ring(cx, cy, .8)];
      for (let i = 0; i < 4; i++) { const a = (i + .5 + e.turn % 1) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); lines.push({ p: [cx + c * .8, cy + s * .8, cx + c * e.h / 2, cy + s * e.h / 2], w: .05 }); }
      if (near) lines.push(archLine(x, y, 1.9, 2.6), ...(e.open ? [] : hollow ? [archLine(x + .3, y + .35, 1.3, 2.25, { dash: true })] : [.5, 1, 1.5, 2].map(q => ({ p: [x + .15, y + q, x + 1.75, y + q] }))));
      return { lines, ...(e.knock > 0 && !e.open && { hot: true, always: true, label: hollow ? 'hollow' : 'solid', lx: cx, ly: y - .35 }) };
    },
    light: e => ({ turn: Math.round(e.turn * 1000) / 1000, hues: e.hues, nailed: e.nailed, open: !!e.open, shake: Math.round((e.shake ?? 0) * 50) / 50 }),
  },
  /** Unseen body of the wheel door. */
  stopper: {},
  // ---- Cracked and Icy -------------------------------------------------------------
  /** Stair slab. `cracked` is Pom's, `icy` is Wick's. */
  slab: {
    echo: e => e.drop > 0 ? null : { lines: [rectLine(e.x, e.y, e.w, e.h), ...(e.cracked ? crack(e.x, e.y, e.w, e.h) : [])], hot: e.jolt > 0 },
    light: e => ({ icy: !!e.icy, drop: e.drop ?? 0, jolt: e.jolt ?? 0 }),
  },
  landing: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }), light: () => ({}) },
  icefall: {                                                // silent while frozen; a roar of falling lines once it lets go
    echo: (e, g) => e.thaw > .05 ? { always: true, hot: true, lines: Array.from({ length: 11 }, (_, i) => { const x = e.x + .7 + i * (e.w - 1.4) / 10, y = e.y + 1 + ((i * 5.3 + g.time * 9) % 17) * e.thaw; return { p: [x, y, x, y + 1.5], w: .06 }; }) } : null,
    light: e => ({ thaw: Math.round(e.thaw * 50) / 50 }),
  },
  flags: { light: e => ({ dip: e.dip ?? 1, s: e.s ?? 0 }) },
});

/** A jagged split right through, with a bite out of the lower edge. */
function crack(x: number, y: number, w: number, h: number): Line[] {
  const u = (p: number[]) => p.map((v, i) => i % 2 ? y + v * h : x + v * w);
  return [{ p: u([.36, -.35, .44, .3, .36, .62, .5, 1.1, .46, 1.7]) }, { p: u([.64, -.3, .57, .4, .7, .7, .62, 1.5]) }, { p: u([.12, 0, .2, .55, .15, 1]), w: .055 }, { p: u([.86, 0, .8, .45, .88, 1]), w: .055 }];
}
/** Little carved diagrams: a horn sending rings, or a hop over a step. */
function carve(pic: string, x: number, y: number, w: number): Line[] {
  const u = (p: number[]) => p.map((v, i) => i % 2 ? y + v * w : x + v * w), arc = (r: number): Line => ({ p: u(Array.from({ length: 14 }, (_, i) => { const a = -.75 + (i >> 1) * .2; return i % 2 ? .5 + Math.sin(a - .15) * r : .36 + Math.cos(a - .15) * r; })), smooth: true, w: .055 });
  if (pic === 'hop') return [{ p: u([0, .9, .5, .9, .5, .55, 1, .55]), w: .055 }, { p: u([.2, .75, .32, .25, .55, .1, .76, .4]), smooth: true, w: .055 }, { p: u([.62, .3, .76, .42, .84, .24]), w: .055 }];
  return [{ p: u([.04, .85, .02, .62, .14, .5, .3, .34, .42, .6, .28, .72, .26, .88]), close: true, smooth: true, w: .055 }, arc(.24), arc(.4), arc(.58)];
}
