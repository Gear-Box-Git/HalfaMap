/** What each sense makes of this place's things. */
import { NOTE_NAME, archLine, defineKinds, rectLine } from '../../core/kinds.ts';
import type { Ent } from '../../core/types.ts';

type Line = { p: number[]; close?: boolean; smooth?: boolean; dash?: boolean; w?: number };
const cx = (e: Ent) => e.x + e.w / 2, cy = (e: Ent) => e.y + e.h / 2;
const ringLine = (x: number, y: number, r: number, o: object = {}, n = 14): Line => ({ p: Array.from({ length: n * 2 }, (_, i) => i % 2 ? y + Math.sin((i >> 1) * 2 * Math.PI / n) * r : x + Math.cos((i >> 1) * 2 * Math.PI / n) * r), close: true, smooth: true, ...o });
function cogLine(x: number, y: number, r: number, turn: number, teeth: number): Line {
  const p: number[] = [];
  for (let i = 0; i < teeth; i++) for (const [f, q] of [[-.3, .87], [-.18, 1], [.18, 1], [.3, .87]]) { const a = turn + (i + f) * 2 * Math.PI / teeth; p.push(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q); }
  return { p, close: true };
}
const plate = (e: Ent, a = e.mirror ?? e.ang ?? 0, r = e.w * .42): Line => ({ p: [cx(e) - Math.cos(a) * r, cy(e) - Math.sin(a) * r, cx(e) + Math.cos(a) * r, cy(e) + Math.sin(a) * r], w: .16 });
const r3 = (v: number) => Math.round(v * 1000) / 1000;

defineKinds({
  /** Where Wick's light bends and lands. Light only. */
  beamStar: { light: (_e, g) => { const b = g.s.beam; return b.length < 4 ? null : { x: Math.min(b[0], b[b.length - 2]), w: Math.abs(b[0] - b[b.length - 2]), pts: b.slice(2) }; } },
  /** Great brass wheels in the wall. Scenery for both. */
  brassWheel: {
    echo: (e, g) => ({ lines: [cogLine(cx(e), cy(e), e.w / 2, g.time * e.spin, e.teeth), ringLine(cx(e), cy(e), e.w * .13)] }),
    light: (e, g) => ({ turn: r3(g.time * e.spin), teeth: e.teeth }),
  },
  glassDoor: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), { p: [e.x + e.w / 2, e.y, e.x + e.w / 2, e.y + e.h] }] }), light: e => ({ open: e.open }) },

  /** One. The clockwork mirror. Pom hears whether each step seats firmly in its notch. */
  clickMirror: {
    echo: e => {
      const firm = e.notch.includes(e.at) && !e.slip, at = { lx: cx(e), ly: e.y + e.h + 1 };
      return {
        lines: [ringLine(cx(e), cy(e), e.w / 2 + .12), plate(e), ...(firm && e.ring > 0 ? [ringLine(cx(e), cy(e), e.w / 2 + .45)] : [])],
        ...(e.ring > 0 && { hot: firm, always: true, label: e.slip > 0 ? 'whirr!' : firm ? 'CLACK' : 'tick', ...at }),
        ...(e.soot > 0 && { always: true, label: 'krrsh… stuck', ...at }),
        ...(e.held > 0 && { hot: true, always: true, label: 'held', ...at }),
      };
    },
    light: e => ({ ang: r3(e.mirror!), held: e.held > 0, slip: e.slip > 0, soot: r3(e.soot), hue: e.hue, post: e.post }),
  },
  brakeHandle: {
    echo: e => ({ lines: [{ p: [cx(e), e.y + e.h, cx(e) + (e.pull > 0 ? .5 : -.35), e.y + .25] }, ringLine(cx(e) + (e.pull > 0 ? .5 : -.35), e.y + .1, .26), rectLine(e.x, e.y + e.h - .35, e.w, .35)] }),
    light: e => ({ pull: r3(e.pull ?? 0) }),
  },
  sunBowl: {
    echo: e => ({ lines: [{ p: [e.x, e.y + .3, e.x + .25, e.y + e.h * .8, cx(e), e.y + e.h, e.x + e.w - .25, e.y + e.h * .8, e.x + e.w, e.y + .3], smooth: true }] }),
    light: e => ({ good: e.good, on: e.on, fill: r3(e.fill ?? 0), touch: r3(e.touch ?? 0), cough: r3(e.cough ?? 0), burn: r3(e.burn ?? 0), hx: e.hx - cx(e), hy: e.hy - cy(e) }),
  },

  /** The last bay. Every hole rings alike; the web over it is only thread. */
  peepHole: { echo: e => ({ lines: [ringLine(cx(e), cy(e), e.w / 2), ringLine(cx(e), cy(e), e.w / 2 - .22)] }), light: e => ({ open: e.open, touch: r3(e.touch) }) },
  /** Six hard little feet behind the wall. Wick only meets it when it stops to stare into the light. */
  stowaway: {
    echo: e => e.fly ? null : { always: true, hot: e.t >= 0, lines: [{ p: [e.x + .1, e.y + .6, e.x + .15, e.y + .2, e.x + .45, e.y, e.x + .75, e.y + .2, e.x + .8, e.y + .6], close: true, smooth: true }, { p: [e.x + .45, e.y, e.x + .45, e.y + .6] }, { p: [e.x + .3, e.y + .05, e.x + .15, e.y - .25] }, { p: [e.x + .6, e.y + .05, e.x + .75, e.y - .25] }], label: e.shy > 0 ? 'hee hee' : e.t < 0 ? 'skitter' : 'tik tik', lx: e.x + .45, ly: e.y - .55, sound: { x: e.x + .45, y: e.y + .3, k: 'patter', rate: e.t < 0 ? 6 : 2, amp: e.t < 0 ? .7 : .4 } },
    light: e => e.stare > 0 || e.fly > 0 ? { stare: r3(Math.min(1, e.stare * 4)), fly: r3(e.fly) } : null,
  },
  bugLamp: { echo: e => ({ lines: [archLine(e.x, e.y, e.w, e.h, { close: true })] }), light: e => ({ n: e.n }) },

  /** Two. To an ear a polished disc is a disc: which way it faces is Wick's to say. Its note is Pom's. */
  noteMirror: {
    echo: e => ({ lines: [ringLine(cx(e), cy(e), e.w / 2 + .1), ringLine(cx(e), cy(e), e.w / 2 - .3), { p: [cx(e), cy(e) + Math.sign(e.arm[1]) * 1.25, cx(e) + e.arm[0], cy(e) + e.arm[1]] }], hot: e.ring > 0, always: e.ring > 0, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: cx(e), ly: cy(e) + .2 }) }),
    light: e => ({ ang: r3(e.mirror!), arm: e.arm, shake: e.ring > 1.2 }),
  },
  /** A rod in the rock joining two mirrors. */
  gearRod: { echo: e => { const [[ax, ay], [bx, by]] = e.ends, a = Math.atan2(by - ay, bx - ax), c = Math.cos(a) * 1.3, s = Math.sin(a) * 1.3; return { lines: [{ p: [ax + c, ay + s, bx - c, by - s], w: .14 }, cogLine(ax + c, ay + s, .5, 0, 8), cogLine(bx - c, by - s, .5, 0, 8)] }; } },
  roseWindow: { echo: e => ({ lines: [ringLine(cx(e), cy(e), e.w / 2)] }), light: e => ({ hue: e.hue, fill: r3(e.fill), on: e.on, sneeze: r3(e.sneeze), floor: e.floor }) },
  dozyBird: { echo: e => ({ lines: [ringLine(cx(e), cy(e), .45), { p: [e.x, e.y + e.h, e.x + e.w, e.y + e.h] }] }), light: e => ({ up: r3(e.up) }) },

  /** A hanging lamp. Glass rings the same whatever candle is in it. */
  waxLamp: { echo: e => ({ lines: [archLine(e.x, e.y, e.w, e.h, { close: true }), { p: [cx(e), 0, cx(e), e.y] }] }), light: e => ({ thin: e.thin, burn: r3(e.burn), fill: r3(e.fill), kept: e.kept }) },

  /** Three. A picture of a mirror looks just like one, but nothing comes back when you call to it. */
  swingMirror: {
    echo: e => e.real ? { lines: [ringLine(cx(e), cy(e), e.w / 2 + .1), plate(e, e.ang), { p: [cx(e), e.y - .1, cx(e), 0], dash: true }], hot: !!e.held } : null,
    light: e => ({ ang: r3(e.ang), hue: e.hue, ripple: r3(e.ripple) }),
  },
  pullRing: { echo: e => e.real ? { lines: [ringLine(cx(e), e.y + .5, .32), { p: [cx(e), e.y + .1, cx(e), e.top] }], hot: e.tug > 0 } : null, light: e => ({ hue: e.hue, tug: r3(e.tug), top: e.top }) },
  glassTulip: { echo: e => ({ lines: [{ p: [e.x, e.y + .2, e.x + .3, e.y + 1.2, cx(e), e.y + 1.6, e.x + e.w - .3, e.y + 1.2, e.x + e.w, e.y + .2], smooth: true }, { p: [cx(e), e.y + 1.6, cx(e), e.y + e.h] }] }), light: e => ({ petals: e.petals, n: e.n, fill: r3(e.fill), glow: e.glow, sneeze: r3(e.sneeze) }) },
  /** Looking-glass in the wall. The friends in it walk the wrong way. */
  tallPane: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }), light: (e, g) => { const p = g.s.pom, w = g.s.wick, c = 2 * cx(e); return { px: r3(c - p.x), pf: p.face, wx: r3(c - w.x), wf: w.face }; } },
  /** The last pane. Pom hears what the other Wick's shutter does; Wick sees where the other Pom points. */
  truantGlass: {
    echo: e => ({
      lines: [rectLine(e.x, e.y, e.w, e.h), rectLine(e.x + .25, e.y + .25, e.w - .5, e.h - .5), ...Array.from({ length: e.n }, (_, i) => ringLine(cx(e) + (i - (e.n - 1) / 2) * 1.1, e.y - .5, i < e.step ? .36 : .2))],
      ...(e.ring > 0 && !e.done && { label: e.blink[e.step] ? 'tiiing' : 'tink', lx: e.x + 7.1, ly: e.y + 2.4, sound: { x: e.x + 7.1, y: e.y + 4.4, k: 'ring', rate: e.blink[e.step] ? .8 : 2.5, amp: e.blink[e.step] ? 1 : .3 } }),
      ...(e.laugh > 0 && { label: 'hee hee', lx: cx(e), ly: e.y + 2.2 }),
    }),
    light: e => ({ note: e.t > .2 && e.t < 1.7 && e.laugh <= 0 && !e.done ? e.note[e.step] : 0, step: e.step, n: e.n, laugh: r3(e.laugh), done: e.done, sang: e.sang > 0, blinked: e.blinked > 0 }),
  },

  /** Four. Pom hears a pane's note while it sings; Wick sees its colour and how full of light it is. */
  songPane: {
    echo: e => ({ lines: [archLine(e.x, e.y, e.w, e.h, { close: true }), { p: [cx(e), e.y, cx(e), e.y + e.h] }], hot: e.ring > 0, always: e.ring > 0, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: cx(e), ly: e.y + e.h + .75 }) }),
    light: e => ({ hue: e.hue, broken: e.broken, warm: r3(Math.max(e.warm / e.full, e.blaze ?? 0)), on: e.on, bloom: r3(e.bloom), shiver: r3(e.shiver), floor: e.floor }),
  },
  musicBox: {
    echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), ringLine(e.x + .6, e.y + .75, .38), { p: [e.x + 1.05, e.y + .4, e.x + 1.65, e.y + .4, e.x + 1.05, e.y + .75, e.x + 1.65, e.y + .75, e.x + 1.05, e.y + 1.1, e.x + 1.65, e.y + 1.1] }], hot: e.play > 0, always: e.play > 0, ...(e.ring > 0 && { label: e.notes[e.at].map((n: number) => NOTE_NAME[n]).join(' + '), lx: cx(e), ly: e.y - .5, sound: { x: cx(e), y: cy(e), k: 'ring', rate: 1.2, amp: .8 } }) }),
    light: (e, g) => ({ turn: e.play > 0 ? r3(g.time * 5) : 0 }),
  },
  lightScore: { light: e => ({ marks: e.marks, lit: (e.lit ?? 0) > 0, done: e.done }) },
  organCase: { echo: e => ({ lines: [{ p: [e.x, e.y + e.h, e.x, e.y + 2.4, e.x + 1.4, e.y + .6, e.x + e.w - 1.4, e.y + .6, e.x + e.w, e.y + 2.4, e.x + e.w, e.y + e.h] }] }), light: e => ({ glory: r3(e.glory) }) },

  /** Five. Lifts look alone to Wick; Pom hears the chains that join them, hidden in the rock above. */
  chainLift: { echo: e => ({ lines: [...(e.flap > 0 ? [{ p: [e.x, e.y, e.x + .1, e.y + .9] }, { p: [e.x + e.w, e.y, e.x + e.w - .1, e.y + .9] }] : [rectLine(e.x, e.y, e.w, e.h)]), { p: [e.x + .1, e.y, e.x + .1, e.y - 2.1, cx(e), e.y - 2.6, e.x + e.w - .1, e.y - 2.1, e.x + e.w - .1, e.y] }] }), light: e => ({ roof: e.roof, shake: r3(e.shake), go: e.go, flap: r3(e.flap) }) },
  weightPlaque: { light: e => ({ pips: e.clean || (e.lit ?? 0) > 0 ? e.pips : 0 }) },
  chainRun: {
    echo: (e, g) => { const a = g.ent(e.a), b = g.ent(e.b), ax = cx(a), bx = cx(b), d = Math.sign(bx - ax) * .3; return {
      lines: [{ p: [ax, a.y - 2.6, ax, e.run + .3, ax + d, e.run, bx - d, e.run, bx, e.run + .3, bx, b.y - 2.6] }, ringLine(ax + d, e.run + .3, .3, {}, 8), ringLine(bx - d, e.run + .3, .3, {}, 8)],
      hot: e.sing > 0, always: e.sing > 0, ...(e.sing > 0 && { label: e.groan ? 'grrrk' : 'clink', lx: cx(e.load === 'a' ? b : a), ly: (e.load === 'a' ? b : a).y - 3 }) }; },
  },
  dumbwaiter: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), { p: [cx(e), e.y - 1.4, cx(e), 5.5], dash: true }], sound: { x: cx(e), y: e.y + .2, k: 'creak', rate: .6, amp: .25 } }), light: () => ({}) },
  glassCrate: { echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h), { p: [e.x, e.y, e.x + e.w, e.y + e.h] }, { p: [e.x + e.w, e.y, e.x, e.y + e.h] }] }), light: () => ({}) },

  /** Six. */
  glowMoth: { light: e => ({ hue: e.hue, warm: r3(e.warm) }) },
  /** The rattle is only heard when a hum comes back from it. */
  mothBridge: {
    echo: (e, g) => {
      const heard = e.loose && !e.kept && g.s.echoes.some(o => o.t > .15 && o.t < 2.6 && Math.hypot(Math.max(e.x, Math.min(e.x + e.w, o.x)) - o.x, e.y - o.y) < o.r), n = 7, q = e.w / n;
      return { lines: Array.from({ length: n }, (_, i) => { const j = e.loose ? (i % 2 ? .12 : -.06) : 0; return rectLine(e.x + i * q + .08, e.y + j, q - .16, e.h, { dash: !e.solid }); }), ...(e.firm > 0 || e.kept ? { hot: !!e.solid && e.firm > 0 } : {}), ...(heard && { label: 'rattle', lx: e.x + 2.1, ly: e.y + .1 }) };
    },
    light: e => ({ hue: e.hue, firm: r3(e.kept ? 1.5 : e.firm), kept: e.kept, snap: r3(e.snap) }),
  },
  sungPlank: {
    echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h, { dash: !e.solid })], hot: e.ring > 0, always: e.firm > 0, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: cx(e), ly: e.y - .3 }) }),
    light: e => ({ cracked: e.cracked, firm: r3(e.kept ? 4.5 : e.firm), kept: e.kept, snap: r3(e.snap) }),
  },
  duetSpan: {
    echo: (e, g) => {
      const heard = !e.kept && g.s.echoes.some(o => o.t > .1 && o.t < 2.6 && Math.hypot(Math.max(e.x, Math.min(e.x + e.w, o.x)) - o.x, e.y - o.y) < o.r), j = e.buzz > 0 ? .1 : 0;
      return { lines: Array.from({ length: 3 }, (_, i) => rectLine(e.x + i * e.w / 3 + .06, e.y + (i % 2 ? j : -j), e.w / 3 - .12, e.h, { dash: !e.solid })), hot: e.song > 0, always: e.song > 0 || e.buzz > 0, ...((e.ring > 0 || e.buzz > 0 || heard) && { label: e.buzz > 0 ? 'bzzzzt!' : NOTE_NAME[e.note], lx: cx(e), ly: e.y - .35 }) };
    },
    light: e => ({ hue: e.hue, firm: r3(e.kept ? 1.5 : e.firm), light: e.light > 0, kept: e.kept }),
  },
  snoreCue: {
    echo: (e, g) => e.draw ? { label: 'sniiiiff…', lx: Math.max(g.s.pom.x - 5, Math.min(g.s.pom.x + 6, e.nose[0])), ly: 4.2, sound: { x: e.nose[0], y: e.nose[1], k: 'breath', rate: 1.4, amp: 1 } } : null,
    light: (e, g) => e.blow > .05 ? { x: g.s.wick.x - 9, y: 2, w: 18, h: 8, blow: r3(e.blow), dir: g.s.wick.x < 29 ? -1 : 1 } : null,
  },
  kilnMouth: { echo: e => ({ lines: [archLine(e.x, e.y, e.w, e.h, { dash: true })] }), light: (_e, g) => ({ mood: g.ent('gr').mood }) },
});
export { cogLine, ringLine, plate, cx, cy, r3, NOTE_NAME };
