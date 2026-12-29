/** What each sense makes of this place's things. */
import { NOTE_NAME, defineKinds, rectLine } from '../../core/kinds.ts';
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
        ...(e.held > 0 && { hot: true, always: true, label: 'held', ...at }),
      };
    },
    light: e => ({ ang: r3(e.mirror!), held: e.held > 0, slip: e.slip > 0, hue: e.hue, post: e.post }),
  },
  brakeHandle: {
    echo: e => ({ lines: [{ p: [cx(e), e.y + e.h, cx(e) + (e.pull > 0 ? .5 : -.35), e.y + .25] }, ringLine(cx(e) + (e.pull > 0 ? .5 : -.35), e.y + .1, .26), rectLine(e.x, e.y + e.h - .35, e.w, .35)] }),
    light: e => ({ pull: r3(e.pull ?? 0) }),
  },
  sunBowl: {
    echo: e => ({ lines: [{ p: [e.x, e.y + .3, e.x + .25, e.y + e.h * .8, cx(e), e.y + e.h, e.x + e.w - .25, e.y + e.h * .8, e.x + e.w, e.y + .3], smooth: true }] }),
    light: e => ({ good: e.good, on: e.on, fill: r3(e.fill ?? 0), touch: r3(e.touch ?? 0), cough: r3(e.cough ?? 0), burn: r3(e.burn ?? 0), hx: e.hx - cx(e), hy: e.hy - cy(e) }),
  },

  /** Two. To an ear a polished disc is a disc: which way it faces is Wick's to say. Its note is Pom's. */
  noteMirror: {
    echo: e => ({ lines: [ringLine(cx(e), cy(e), e.w / 2 + .1), ringLine(cx(e), cy(e), e.w / 2 - .3), { p: [cx(e), cy(e) + Math.sign(e.arm[1]) * 1.25, cx(e) + e.arm[0], cy(e) + e.arm[1]] }], hot: e.ring > 0, always: e.ring > 0, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: cx(e), ly: cy(e) + .2 }) }),
    light: e => ({ ang: r3(e.mirror!), arm: e.arm, shake: e.ring > 1.2 }),
  },
  /** A rod in the rock joining two mirrors. */
  gearRod: { echo: e => { const [[ax, ay], [bx, by]] = e.ends, a = Math.atan2(by - ay, bx - ax), c = Math.cos(a) * 1.3, s = Math.sin(a) * 1.3; return { lines: [{ p: [ax + c, ay + s, bx - c, by - s], w: .14 }, cogLine(ax + c, ay + s, .5, 0, 8), cogLine(bx - c, by - s, .5, 0, 8)] }; } },
  roseWindow: { echo: e => ({ lines: [ringLine(cx(e), cy(e), e.w / 2)] }), light: e => ({ hue: e.hue, fill: r3(e.fill), on: e.on, sneeze: r3(e.sneeze), floor: e.floor }) },
  dozyBird: { echo: e => ({ lines: [ringLine(cx(e), cy(e), .45), { p: [e.x, e.y + e.h, e.x + e.w, e.y + e.h] }] }), light: e => ({ up: r3(e.up) }) },
});
export { cogLine, ringLine, plate, cx, cy, r3, NOTE_NAME };
