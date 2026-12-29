/** What each sense makes of this place's things. */
import { NOTE_NAME, defineKinds, rectLine } from '../../core/kinds.ts';
import { cy, mid, person } from './common.ts';
import { bellPoints } from './shape.ts';

const ring = (x: number, y: number, r: number, o: object = {}, n = 12) => ({ p: Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]).flat(), close: true, smooth: true, ...o });

defineKinds({
  // ---- neighbours: Pom feels a small person; what they say is all light
  villager: {
    echo: e => ({ lines: person(e) }),
    light: e => ({ n: e.look, face: e.face, say: e.talk > 0 ? e.ask : [], no: e.no > 0, joy: Math.min(1, e.joy), walk: e.walk, hold: e.hold, done: !!e.done, shut: !!e.shut }),
  },
  festoon: { light: e => ({ n: e.n, on: e.lit ?? 0 }) },
  // ---- bell-1
  house: { echo: e => ({ lines: [{ p: [e.x - .3, e.y + e.h * .36, e.x + e.w * .45, e.y, e.x + e.w + .3, e.y + e.h * .36] }, { p: [e.x + e.w * .1, e.y + e.h, e.x + e.w * .1, e.y + e.h * .36] }, { p: [e.x + e.w * .9, e.y + e.h, e.x + e.w * .9, e.y + e.h * .36] }] }), light: e => ({ style: e.style, on: e.glow ?? 0 }) },
  burrow: {
    echo: e => ({ lines: [ring(mid(e), cy(e), e.w / 2)], ...(e.in && { sound: { x: mid(e), y: cy(e), k: 'chirr', rate: 1.1, amp: .8 }, label: 'hic!', lx: mid(e), ly: e.y - .3 }) }),
    light: e => ({ on: !!e.on, open: !!e.open, rattle: e.rattle }),
  },
  burr: { echo: e => ({ lines: [ring(mid(e), cy(e), .36)] }), light: () => ({}) },
  mat: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)], ...(e.drip && { sound: { x: mid(e), y: e.y - .5, k: 'drip', rate: .7, amp: .55 }, label: e.flow > .5 ? 'SPLOSH' : e.flow > 0 ? 'plip plip' : 'plip', lx: mid(e), ly: e.y - 1.7 }) }), light: () => ({}) },
  /** A tap on the planks, and the pipe it feeds: the pipe runs inside the wall, where only an echo goes. */
  tap: { echo: e => ({ lines: [ring(mid(e), cy(e), .36), { p: [mid(e), e.y + e.h, mid(e), e.jog, e.foot, e.jog, e.foot, 11.2], w: .06 }] }), light: e => ({ turn: e.turn, shut: !!e.shut, dry: e.wet > 0 }) },
  haze: { light: e => ({ dusk: e.dusk ?? 0 }) },
  pail: { echo: e => ({ always: !!e.held, lines: [{ p: [e.x, e.y, e.x + e.w, e.y, e.x + e.w * .84, e.y + e.h, e.x + e.w * .16, e.y + e.h], close: true }] }), light: e => ({ hue: e.hue, full: e.full }) },
  plank: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }), light: () => ({}) },
  ladder: { light: () => ({}) },
  danceFloor: {
    echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)], hot: e.live && e.strong && e.beat < .5, ...(e.live && { label: e.beat < .55 ? (e.strong ? 'TOK!' : 'tok') : '', lx: mid(e), ly: e.strong ? 9.3 : 10.6, sound: { x: mid(e), y: e.y, k: 'tok', rate: 1.25, amp: .3 } }) }),
    light: e => ({ hum: e.hum, step: e.step ?? 0 }),
  },
  lanternGate: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), { p: [mid(e), e.y, mid(e), e.y + e.h] }] }), light: e => ({ n: e.n }) },
  // ---- bell-2
  /** Hanging rope. `creaky` is Pom's fact, `lamp` is Wick's. */
  creakRope: {
    echo: e => { const x = mid(e), y = e.y + e.fall, p: number[] = []; for (let i = 0; i <= 12; i++) p.push(x + (e.creaky && i > 3 && i < 9 ? (i % 2 ? .17 : -.17) : 0), y + e.h * i / 12); return { lines: [{ p }, ...(e.creaky ? [{ p: [x - .1, y + e.h * .36, x - .55, y + e.h * .4] }, { p: [x + .1, y + e.h * .52, x + .5, y + e.h * .5] }, { p: [x, y + e.h * .64, x - .5, y + e.h * .7] }] : [])], hot: e.creaky && e.slip > 0, always: e.slip > 0, ...(e.creaky && e.slip > 0 && { label: 'crrrk', lx: x, ly: e.y + 2 }) }; },
    light: e => ({ lamp: !!e.lamp, fall: e.fall }),
  },
  basket: { echo: e => ({ lines: [{ p: [e.x, e.y - .5, e.x + .1, e.y + e.h, e.x + e.w - .1, e.y + e.h, e.x + e.w, e.y - .5] }, { p: [e.x, e.y, e.x + e.w, e.y] }] }), light: e => ({ top: e.top }) },
  winch: { echo: e => ({ lines: [ring(mid(e), cy(e), e.w * .45)] }), light: e => ({ turn: e.turn ?? 0 }) },
  /** A peg with a knot. The ropes above are too thin and soft to answer an echo. */
  knotPeg: { echo: e => ({ lines: [rectLine(e.x + .22, e.y, e.w - .44, e.h), ...(e.creaky ? [{ p: [e.x, e.y + .2, e.x + .3, e.y + .45, e.x + .1, e.y + .6, e.x + e.w, e.y + .9] }] : [])], label: e.creaky ? 'crk' : '', lx: mid(e), ly: e.y - .3, ...(e.creaky && { sound: { x: mid(e), y: cy(e), k: 'creak', rate: .6, amp: .35 } }) }), light: e => ({ loose: !!e.loose }) },
  tangle: { light: e => ({ ropes: e.ropes, drop: e.drop, dropT: e.dropT }) },
  hoist: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }), light: e => ({ top: e.top, tilt: e.tilt }) },
  swingSeat: { echo: e => ({ always: e.turn > 0, ...(e.turn > 0 && { hot: true, label: 'creak!', lx: mid(e), ly: e.y - 3.6 }), lines: [rectLine(e.x, e.y, e.w, e.h), { p: [e.x, e.y - .55, e.x, e.y] }, { p: [e.x + e.w, e.y - .55, e.x + e.w, e.y] }, { p: [e.x + .2, e.y, e.px, e.py] }, { p: [e.x + e.w - .2, e.y, e.px, e.py] }] }), light: e => ({ px: e.px, py: e.py, a: e.a }) },
  timbers: { light: e => ({ style: e.style ?? 0 }) },
  // ---- bell-3
  /** A parcel. Pom hears the lumps inside; the wrapping only says whose it is. */
  parcel: {
    echo: e => { const n = e.weight, k = n > 3 ? 3 : n, lines = [rectLine(e.x, e.y, e.w, e.h)]; for (let i = 0; i < n; i++) { const row = i < k ? 0 : 1, m = row ? n - k : k, j = row ? i - k : i; lines.push(ring(e.x + e.w * (j + 1) / (m + 1), e.y + e.h * (n > 3 ? row ? .72 : .32 : .5), .1, { w: .07 }, 6) as any); } return { lines, always: !!e.held }; },
    light: e => ({ wrap: e.wrap }),
  },
  pan: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }), light: e => ({ ok: !!e.ok, dip: e.dip ?? 0 }) },
  tally: { light: e => ({ n: e.n, lit: (e.lit ?? 0) > 0, ok: !!e.ok }) },
  brassLever: { echo: e => ({ lines: [{ p: [mid(e), e.y + e.h, mid(e) + Math.sin(e.throw ?? 0) * .9, e.y + e.h - Math.cos(e.throw ?? 0) * 1.1] }] }), light: e => ({ throw: e.throw ?? 0 }) },
  liftPlate: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }), light: e => ({ top: e.top, ok: !!e.ok }) },
  skyLantern: { light: e => ({ on: !!e.on, warm: e.warm, up: e.up, tx: e.tx, ty: e.ty, hue: e.hue }) },
  paperBoat: { echo: e => ({ lines: [{ p: [e.x - .2, e.y, e.x + e.w + .3, e.y, e.x + e.w - .5, e.y + .55, e.x + .5, e.y + .55], close: true }] }), light: e => ({ warm: e.warm, sink: !!e.sink, bump: e.bump }) },
  bowLamp: { light: e => ({ warm: e.warm ?? 0 }) },
  ballast: { echo: e => ({ lines: [{ p: [mid(e), e.y, mid(e), e.y + e.h] }, ring(mid(e), e.y + e.h * .4, .2)] }), light: () => ({}) },
  /** Old iron in the mist: only an echo finds it. */
  mistIron: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), { p: [e.x, e.y, e.x + e.w, e.y + e.h] }, { p: [e.x + e.w, e.y, e.x, e.y + e.h] }], ...(e.hit > 0 && { hot: true, always: true, label: 'bonk', lx: mid(e), ly: e.y - .2 }) }) },
  mistBank: { light: () => ({}) },
  /** Paper lanterns in a net: far too soft to echo. */
  garland: { light: e => ({ hit: e.hit, seed: e.seed }) },
  // ---- bell-4
  bellInside: { echo: e => ({ lines: [{ p: bellPoints(mid(e), e.y, e.w, e.h) }] }), light: e => ({ warm: e.warm }) },
  /** One moment of one story. The engraving is Pom's, the paint is Wick's, and each is worn away on some plates. */
  storyPlate: {
    echo: (e, g) => {
      if (g.ent('vis').t >= 0) return null;                    // the big picture is up
      const x = mid(e), y = cy(e), R = e.w / 2, sh = e.shut, lines: any[] = [ring(x, y, R, { w: e.pull ? .12 : undefined }, 16)];
      if (e.cut || sh) { lines.push({ p: bellPoints(x, y - .52, .66, .7), close: true, w: .055 }); for (let i = 0; i < 6 - e.stage; i++) for (const s of [0, Math.PI]) lines.push({ p: [-.6, -.3, 0, .3, .6].flatMap(a => [x + Math.cos(s + a) * (.46 + i * .14), y - .12 + Math.sin(s + a) * (.46 + i * .14)]), smooth: true, w: .05 }); }
      else for (let i = 0; i < 4; i++) lines.push({ p: [x - .7 + i * .3, y - .4 + (i % 2) * .5, x - .4 + i * .3, y - .2 + (i % 2) * .5], dash: true, w: .04 });
      if (sh) for (let i = 0; i < e.stage; i++) lines.push(ring(x - .75 + i * .3, y + .82 - Math.abs(i - 2.5) * .06, .1, { w: .05 }, 8));
      const near = e.cut && Math.abs(g.s.pom.x - x) < 1.5;
      return { lines, always: sh || e.pull, hot: sh, ...(near && !sh && { label: NOTE_NAME[e.note], lx: x, ly: e.y - .35 }) };
    },
    light: e => ({ n: e.paint || e.shut ? e.stage : -1, note: e.paint ? e.note : 0, rings: e.shut ? 6 - e.stage : 0, told: !!e.shut, on: !!e.on, pull: !!e.pull, fixed: !!e.fixed, seed: e.seed }),
  },
  plinth: { echo: e => ({ lines: [{ p: [e.x, e.y + e.h, e.x + .2, e.y + .2, e.x + e.w - .2, e.y + .2, e.x + e.w, e.y + e.h] }], hot: !!e.held }), light: e => ({ held: !!e.held, fixed: !!e.fixed }) },
  clapper: { echo: e => { const x = mid(e), y = e.y + e.h, t = (px: number, py: number) => [x + px * Math.cos(e.a) - (py - e.y) * Math.sin(e.a), e.y + px * Math.sin(e.a) + (py - e.y) * Math.cos(e.a)]; return { lines: [{ p: [[-.2, e.y - 3], [-.25, y - 2.6], [-.7, y - 1.6], [-.9, y - .8], [0, y - .2], [.9, y - .8], [.7, y - 1.6], [.25, y - 2.6], [.2, e.y - 3]].flatMap(([a, b]) => t(a, b)), smooth: true }], always: e.free > 0, hot: e.free > 0 }; }, light: e => ({ a: e.a, free: e.free }) },
  clapperRope: { echo: e => ({ lines: [{ p: [mid(e), e.y, mid(e), e.y + e.h] }] }), light: e => ({ free: e.free, pull: e.pull, ready: !!e.ready }) },
  /** What the two halves of the story add up to, played through for both at once. */
  storyVision: { echo: e => {
    if (e.t < 0) return null; const S = visionAt(e.t), c = e.cp, y = 1.7, a = Math.sin(e.t * 2.4) * .2 * (S.rings / 6), ease = Math.min(1, e.t), lines: any[] = [{ p: turned(bellPoints(0, 0, 4.2, 3.9), c, y, a), close: true, w: .05 + .06 * ease }];
    for (let i = 0; i < S.rings; i++) { const q = 1.9 + i * .42 + (e.t * .9 % .42); for (const s of [0, Math.PI]) lines.push({ p: [-.5, -.25, 0, .25, .5].flatMap(k => [c + Math.cos(s + k) * q, y + 2.6 + Math.sin(s + k) * q]), smooth: true, w: .08 }); }
    for (let i = 0; i < S.lamps; i++) { const [lx, ly] = visionLamp(i); lines.push(ring(c + lx, y + ly + .3, .17, { w: .05 }, 8)); }
    const fx = c - 4.9 - S.lost * .6, f = S.lost > .5 ? -1 : 1, fy = 9.2; lines.push({ p: [fx - .35 * f, fy, fx - .5 * f, fy - .6, fx - .1 * f, fy - .95, fx + .4 * f, fy - (S.lost > .5 ? 1.05 : 1.5), fx + .7 * f, fy - (S.lost > .5 ? .75 : 1.1), fx + .4 * f, fy - .6, fx + .35 * f, fy], smooth: true, close: true, w: .07 }, { p: [c - 6.6, 9.25, c + 6.6, 9.25], w: .05 });
    return { lines, always: true, hot: true, ...(S.lost > .5 && { label: '?', lx: fx, ly: fy - 1.9 }) };
  }, light: e => e.t < 0 ? null : { t: e.t, c: e.cw, ...visionAt(e.t) } },
  goldRing: { echo: e => { const lines = []; for (let k = 0; k < 3; k++) { const q = e.t - k * .3, R = q * e.speed; if (q > 0 && R < e.max) lines.push(ring(e.x, e.y, R, { w: .14 * (1 - R / e.max) + .03 }, 28)); } return { lines, always: true, hot: true }; }, light: e => ({ t: e.t, speed: e.speed, max: e.max }) },
  // ---- bell-5
  greatBell: { echo: e => ({ always: !!e.rung, hot: !!e.rung, lines: [{ p: turned(bellPoints(0, 0, e.w, e.h), mid(e), e.y, e.a), close: true }] }), light: e => ({ a: e.a, warm: e.warm, ropes: e.ropes, rail: e.rail ?? 0, t: e.t ?? 0 }) },
  /** A lantern on the move. Paper, so Pom hears nothing of it but its bronze cap. */
  hangLantern: { echo: e => ({ lines: [rectLine(e.x + e.w * .25, e.y, e.w * .5, .2)] }), light: e => ({ hue: e.hue, on: e.on, tilt: e.tilt ?? 0 }) },
  /** Hook that may creak: Pom's fact. */
  oldHook: { echo: e => ({ lines: [{ p: [e.x, e.y, mid(e), e.y, mid(e), e.y + .5, mid(e) - .3, e.y + .6], w: .1 }], ...(e.creaky && { label: 'crk', lx: e.x + 1.9, ly: e.y + .3, sound: { x: mid(e), y: e.y + .2, k: 'creak', rate: .6, amp: .25 } }) }), light: () => ({}) },
  swingArm: { echo: e => ({ lines: [{ p: [mid(e), e.y, mid(e), e.y + e.h] }, { p: [mid(e), e.ly, mid(e) + e.dir * 1.5, e.ly] }] }), light: e => ({ ly: e.ly, dir: e.dir }) },
  /** Three little ways home. One is still dark, and only Wick can see which. */
  threeWays: { light: e => ({ dark: e.dark, ok: !!e.ok }) },
  hangMirror: { echo: e => e.real ? { lines: [{ p: [mid(e) - Math.cos(e.ang) * e.w / 2, cy(e) - Math.sin(e.ang) * e.w / 2, mid(e) + Math.cos(e.ang) * e.w / 2, cy(e) + Math.sin(e.ang) * e.w / 2], w: .14 }, { p: [mid(e), cy(e), mid(e), cy(e) - 1] }] } : null, light: e => ({ ang: e.ang }) },
  lampPost: { echo: e => ({ lines: [{ p: [mid(e), e.y + e.h, mid(e), e.y + 1] }, ring(mid(e), e.y + .5, .4)] }), light: e => ({ way: !!e.way, on: e.on, warm: e.warm }) },
  tiedKnot: { echo: e => ({ lines: [ring(mid(e), cy(e), .3), { p: [mid(e), cy(e) + .3, mid(e), e.y + e.h + .6] }] }), light: e => ({ hue: e.hue, loose: e.loose > 0 }) },
  clockPost: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)], hot: e.live && e.strong && e.beat < .5, ...(e.live && { label: e.beat < .55 ? (e.strong ? 'CLUNK!' : 'tick') : '', lx: mid(e), ly: e.strong ? e.y - .9 : e.y - .4, sound: { x: mid(e), y: e.y + .5, k: 'click', rate: 1, amp: .25 } }) }), light: e => ({ on: e.on }) },
  pullRope: { echo: e => ({ lines: [{ p: [mid(e), e.y, mid(e), e.y + e.h], w: .09 }], hot: !!e.held }), light: e => ({ held: !!e.held }) },
  napBasket: {
    echo: e => ({ lines: [{ p: [e.x, e.y, e.x + .3, e.y + e.h, e.x + e.w - .3, e.y + e.h, e.x + e.w, e.y] }, { p: [e.x + .4, e.y, e.x + .7, e.y - .7, mid(e), e.y - .95, e.x + e.w - .7, e.y - .7, e.x + e.w - .4, e.y], smooth: true }], ...(!e.ok && { sound: { x: mid(e), y: e.y - .3, k: 'breath', rate: .3, amp: .4 } }), ...(e.snort > 0 && { label: 'snrk?!', lx: mid(e), ly: e.y - 1.5, hot: true, always: true }) }),
    light: e => ({ peek: e.peek > 0, woke: e.woke, ok: !!e.ok, on: e.on }),
  },
  valley: { light: e => ({ n: e.n }) },
  /** A clay pot with a flame in it. How the flame is doing is Wick's to see. */
  emberPot: { echo: e => ({ always: !!e.held, lines: [{ p: [e.x + .1, e.y, e.x - .02, e.y + .45, e.x + .2, e.y + e.h, e.x + e.w - .2, e.y + e.h, e.x + e.w + .02, e.y + .45, e.x + e.w - .1, e.y], close: true, smooth: true }] }), light: e => ({ fl: Math.ceil(e.fl), lean: e.lean, held: !!e.held }) },
  duskLamp: { echo: e => ({ lines: [{ p: [mid(e), e.y + e.h, mid(e), e.y + .8] }, ring(mid(e), e.y + .4, .4)] }), light: e => ({ hue: e.hue, on: e.on, sneeze: e.sneeze }) },
  /** The bell breathing. Pom hears it draw in on one side; Wick sees only the gust itself, too late to move. */
  bellBreath: {
    echo: e => { if (!e.dir) return null; const lines: any[] = [], k = e.blow ? 1 : e.warn; for (let i = 0; i < 3; i++) { const y = e.y - .7 - i * .75, far = 5.4 - k * 3.2 + (i % 2) * .7; lines.push({ p: [0, .5, 1, 1.5, 2].flatMap(q => [e.x - e.dir * (far - q), y + Math.sin(q * 3 + i + k * 9) * .16]), smooth: true, w: .06 + .05 * k }); } return { lines, always: true, hot: !!e.blow, label: e.blow ? 'WHOOO' : 'hooo…', lx: e.x - e.dir * 4.2, ly: e.y - 3.2, sound: { x: e.x - e.dir * 4.2, y: e.y - 1.4, k: 'wind', rate: .5, amp: .4 + k * .6 } }; },
    light: (e, g) => e.blow ? { dir: e.dir, t: e.blow, safe: !!e.safe, wx: g.s.wick.x, wy: g.s.wick.y } : null,
  },
  // ---- bell-6
  /** Where the bell keeps its voice. Only Pom can hear it. */
  bellHeart: { echo: e => e.asleep ? { sound: { x: e.x, y: e.y, k: 'hum', rate: .5, amp: 1 }, label: 'hmmm', lx: e.x, ly: e.y - 1.1 } : null },
  /** Pom's people, coming home. */
  pomfolk: { echo: e => ({ lines: [{ p: [e.x + e.w * .1, e.y + e.h, e.x, e.y + e.h * .55, e.x + e.w * .4, e.y + e.h * .25, e.x + e.w * (e.face > 0 ? .9 : .1), e.y - e.h * .1, e.x + e.w * (e.face > 0 ? 1.1 : -.1), e.y + e.h * .2, e.x + e.w * .95, e.y + e.h * .6, e.x + e.w * .85, e.y + e.h], smooth: true }] }), light: e => ({ n: e.n, face: e.face, walk: e.walk, joy: e.joy }) },
  pathLamp: { echo: e => e.on > 0 ? { lines: [ring(mid(e), e.y + .45, .3)], hot: true, always: true } : null, light: e => ({ hue: e.hue, on: e.on }) },
  /** The last word, half notes and half blinks. Shown only once there is no line down the middle. */
  oldWord: { light: e => e.show > 0 ? { marks: e.marks, got: e.got, show: e.show, all: e.all, no: e.no } : null },
  gallery: { echo: e => ({ lines: [{ p: [e.x, e.y, e.x + e.w, e.y], w: .05 }] }), light: () => ({}) },
  homecoming: { light: e => ({ glow: e.glow }) },
});
/** Seconds into the vision → lanterns up, rings left, how lost Pom's people are, and whether the neighbours have understood. */
export const VISION = 16.5;
export function visionAt(t: number) { const up = Math.max(0, Math.min(6, Math.floor((t - 1.6) / 1.15) + 1)), down = t > 12.4 ? Math.min(3, Math.floor((t - 12.4) / .8) + 1) : 0, lamps = up - down; return { lamps, rings: 6 - lamps, lost: Math.max(0, Math.min(1, (t - 6.5) / 2.5)) * (1 - Math.max(0, Math.min(1, (t - 12.8) / 1.2))), oh: t > 9.8 && t < 12.4, glad: t > 13.6 }; }
export const visionLamp = (i: number): [number, number] => [[-1.5, 3.3], [1.5, 3.3], [-.55, 4], [.6, 4], [-1.15, 1.6], [1.2, 1.6]][i] as [number, number];
/** Points turned about (0, 0) then moved to (x, y). */
function turned(p: number[], x: number, y: number, a: number) { const o: number[] = [], C = Math.cos(a), S = Math.sin(a); for (let i = 0; i < p.length; i += 2) o.push(x + p[i] * C - p[i + 1] * S, y + p[i] * S + p[i + 1] * C); return o; }
