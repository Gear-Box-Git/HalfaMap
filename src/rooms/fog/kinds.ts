/** Things met in the fog. There is one shared view here, so everything is an echo: lines and sounds, never colour. */
import { defineKinds, grumblePath } from '../../core/kinds.ts';
import type { Ent } from '../../core/types.ts';

const ring = (x: number, y: number, r: number, o: object = {}, n = 12) => ({ p: Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]).flat(), close: true, smooth: true, ...o });
const arc = (x: number, y: number, r: number, a: number, b: number, o: object = {}, n = 8) => ({ p: Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a + (b - a) * i / n) * r, y + Math.sin(a + (b - a) * i / n) * r]).flat(), smooth: true, ...o });
const LID: [number, number] = [.35, Math.PI - .35];          // a closed, contented eye

defineKinds({
  /** Pom's breath: three puffs that come back slowly. */
  fogBreath: { echo: (e, g) => {
    const p = g.s.pom, n = g.s.vars.breath ?? 3, lines = [];
    for (let i = 0; i < 3; i++) { const k = Math.max(0, Math.min(1, n - i)), x = p.x + (i - 1) * .5, y = p.y - 3.3; lines.push(ring(x, y, .17, { w: .035 })); if (k > 0) lines.push(ring(x, y, .02 + .07 * k, { w: .02 + .15 * k }, 8)); }
    return { lines, always: true, ...(g.s.vars.pff > 0 && { label: 'pff…', lx: p.x, ly: p.y - 3.8 }) };
  } },
  // ---- fog-1: someone enormous
  /** A foot you could picnic on, and a leg that goes up out of sight. */
  bigFoot: { echo: e => {
    const { x, y, w } = e, m = x + w / 2, wig = e.tickle > 0 ? Math.sin(e.tickle * 22) * .16 : 0;
    const lines: any[] = [{ p: [x + .1, y, x - .5, y + .35, x - .6, y + .8, x - .2, y + 1.05, x + w * .55, y + 1.05], smooth: true }, { p: [x, y, x + w, y] }];     // a round heel, a flat top, three fat toes
    for (let i = 0; i < 3; i++) { const tx = x + w * (.62 + i * .24), r = .42 + i * .03; lines.push(arc(tx, y + .66 - (i % 2 ? wig : -wig), r, -1.9, 2.2), arc(tx + r * .55, y + .5 - (i % 2 ? wig : -wig), .13, -1.8, 1.2, { w: .05 }, 4)); }
    const kx = m + (e.knee ?? 0), top = -4, bend = (s: number) => ({ p: [m + s * .55, y, m + s * .5, y - 2.4, kx + s * .85, (y + top) / 2, kx + s * 1.1, (y + top) / 2 - 3.5, m + (e.lean ?? 0) + s * 1.5, top], smooth: true });
    lines.push(bend(-1), bend(1)); for (let i = 0; i < 3; i++) lines.push(arc(kx, (y + top) / 2 - .5 + i * .4, .55, .5, Math.PI - .5, { w: .05 }, 4));
    return { lines, ...(e.tickle > 0 && { label: 'hee hee', lx: m, ly: y - .5, always: true, hot: true }) };
  } },
  /** The face it belongs to. `eye` 0 shut … 1 open. */
  bigFace: { echo: e => {
    const { x, y, w } = e, far = x + w, lines: any[] = [
      { p: [x + .2, y, x + w * .5, y - .02, far - .2, y, far + .7, y + .7, far + .8, y + 1.8, far - .4, y + 2.6, x + .5, y + 2.7, x - 1.1, y + 1.8, x - 1.6, y - .6, x - 1.5, y - 3], smooth: true },
      { p: [x + .1, y, x - .6, y - .5, x - .65, y - 3], smooth: true }, { p: [far - .3, y + 1.8, far - 1.4, y + 2.05, far - 2.4, y + 1.75], smooth: true, w: .06 }, ring(far + .25, y + .9, .13, { w: .06 }, 8), arc(x - .9, y - .5, .8, 2.4, 4.4)];
    if (e.eye > .5) lines.push(ring(x + .7, y + .95, .42), ring(x + .8, y + .98, .13, { w: .16 }, 8)); else lines.push(arc(x + .7, y + .75, .42, ...LID));
    const snoot = e.eye < .5 ? { sound: { x: far, y: y + 1, k: 'breath', rate: .22, amp: .9 } } : {};
    return { lines, always: e.eye > .05, ...snoot, ...(e.sniff > 0 && { label: 'snff?', lx: far + .4, ly: y - .5 }) };
  } },
  // ---- fog-2: islands that wander
  /** Sleepy shell-backs. An echo only says where one was, so it leaves a drawing there that fades. */
  wanderer: { echo: (e, g) => {
    const p = g.s.pom, on = g.standing(p, e), near = on || Math.abs(p.x - e.x - e.w / 2) < e.w / 2 + 1.3 && Math.abs(p.y - e.y) < 2, lines: any[] = [];
    if (near) lines.push(...shell(e, e.x, e.y, on, .09));
    else if (e.ghost > 0) { const k = e.ghost / 3.2, s = Math.sign(e.gd || 1); lines.push(...shell(e, e.gx, e.gy, false, .025 + .06 * k)); for (let i = 1; i < 4; i++) lines.push({ p: [e.gx + (s > 0 ? -.35 * i : e.w + .35 * i), e.gy + .15, e.gx + (s > 0 ? -.35 * i : e.w + .35 * i), e.gy + .75 - i * .12], w: .05 * k }); }
    return { lines, always: true, hot: on, ...(e.plip > 0 && { label: e.mum ? 'BLOOP' : 'blup', lx: e.x + e.w / 2, ly: e.y - .5, sound: { x: e.x + e.w / 2, y: e.y - .2, k: 'drip', rate: 1.2, amp: .5 } }) };
  } },
  // ---- fog-3: the path shown once
  /** A pane lying flat in the dark. True ones and false ones look just the same. */
  hushPane: { echo: e => {
    const { x, y, w } = e, L = e.ring > 0, k = Math.min(1, e.ring / e.full), j = e.crack > 0 ? Math.sin(e.crack * 60) * .07 : 0, lines: any[] = [{ p: [x + j, y, x + w + j, y, x + w - .35 + j, y + .38, x + .35 + j, y + .38], close: true }];
    if (L) lines.push({ p: [x + w / 2 - w * .42 * k, y - .16, x + w / 2 + w * .42 * k, y - .16], w: .1 }); if (e.crack > 0) lines.push({ p: [x + w * .4, y, x + w * .5, y + .2, x + w * .42, y + .38] }, { p: [x + w * .5, y + .2, x + w * .7, y + .3] });
    return { lines, always: L || e.crack > 0 || e.show > 0, hot: L || e.show > 0, ...(e.crack > .4 && { label: 'tink!', lx: x + w / 2, ly: y - .4 }) };
  } },
  /** Asked with a hum, it plays the crossing back: two little reflections go over ahead of you. */
  glassBell: { echo: e => ({ lines: [{ p: [e.x + e.w / 2, e.y + e.h, e.x + e.w / 2, e.y + 1.1] }, arc(e.x + e.w / 2, e.y + .6, .5, Math.PI, Math.PI * 2, {}), { p: [e.x - .1, e.y + 1.05, e.x + e.w + .1, e.y + 1.05] }, { p: [e.x + e.w / 2 - .5, e.y + .6, e.x - .1, e.y + 1.05] }, { p: [e.x + e.w / 2 + .5, e.y + .6, e.x + e.w + .1, e.y + 1.05] }], always: true, hot: e.play >= 0, sound: { x: e.x + e.w / 2, y: e.y + .7, k: 'chime', rate: .35, amp: e.play >= 0 ? 0 : .4 } }) },
  twins: { echo: e => {
    if (!(e.on > 0)) return null; const { x, y } = e, l = .06;   // a small Pom, and a small Wick behind
    return { always: true, hot: true, watch: x, lines: [{ p: [x - .4, y - .35, x - .28, y - .75, x, y - .85, x + .1, y - 1.15, x + .42, y - 1.5, x + .72, y - 1.1, x + .32, y - .8, x + .42, y - .4, x + .2, y, x - .25, y], close: true, smooth: true, w: l }, { p: [x - .4, y - .4, x - .75, y - .55 + Math.sin(e.on * 9) * .1], w: l }, { p: [x - .4, y - .25, x - .8, y - .2], w: l },
      ring(x - 1, y - 1.75, .24, { w: l }, 10), { p: [x - 1.12, y - 1.45, x - 1.14, y - .7, x - 1.25, y], w: l }, { p: [x - .9, y - 1.45, x - .88, y - .7, x - .78, y], w: l }, { p: [x - 1.1, y - 1.35, x - 1.6, y - .75, x - 1.14, y - .75], w: l }] };
  } },
  // ---- fog-4: someone behind us
  shyPup: { echo: (e, g) => {
    if (e.away) return null; const u = e.mode, lines: any[] = [], p = g.s.pom, face = e.x + e.w / 2 < p.x ? 1 : -1, ex = e.x + e.w * (face > 0 ? .66 : .34), look = e.mood === 'glad';
    lines.push({ p: grumblePath({ ...e, h: e.h } as any), smooth: true });
    for (const s of [-1, 1]) lines.push(e.seen > 0 || look ? arc(ex + s * .3, e.y + .45, .15, ...LID, { w: .06 }, 5) : ring(ex + s * .3, e.y + .5, .13, { w: .06 }, 8));
    if (u !== 'bridge') lines.push(arc(ex, e.y + .82, .12, look ? .2 : Math.PI + .2, look ? Math.PI - .2 : Math.PI * 2 - .2, { w: .05 }, 4));
    const on = g.standing(p, e), say = e.say > 0 ? e.word : '';
    return { lines, always: e.ready || on, hot: on, ...(say && { label: say, lx: e.x + e.w / 2, ly: e.y - .5 }), ...(e.pat > 0 && { sound: { x: e.x + e.w / 2, y: e.y + e.h - .2, k: 'tok', rate: 2, amp: .35 } }) };
  } },
  /** Far off, and it answers. `t` runs once it has. */
  farBell: { echo: e => {
    const h = { x: e.x, y: e.y + 6, k: 'hum', rate: .4, amp: e.near }; if (e.t < 0) return { sound: { ...h, x: e.hx, y: e.hy }, ...(e.near > .3 && { label: 'hmmm', lx: e.hx, ly: e.hy - .9 }) };
    const k = Math.min(1, e.t / 1.6), lines: any[] = []; if (k > .05) { const s = (v: number[], o: object = {}) => ({ p: v.map((q, i) => i % 2 ? e.y + q * 10.5 : e.x + q * 10.5), smooth: true, w: .04 + .1 * k, ...o }); lines.push(s([-.5, 1, -.4, .84, -.34, .6, -.31, .3, -.2, .06, 0, 0, .2, .06, .31, .3, .34, .6, .4, .84, .5, 1]), s([-.5, 1, 0, 1.05, .5, 1]), s([-.42, .86, 0, .91, .42, .86], { w: .06 }), s([-.32, .3, 0, .35, .32, .3], { w: .06 }), s([-.1, 1.03, -.09, 1.1, 0, 1.13, .09, 1.1, .1, 1.03]), s([-.62, 1.25, -.5, -.1, 0, -.2, .5, -.1, .62, 1.25], { w: .06 })); for (let i = 0; i < 4; i++) { const q = (e.t * .5 + i / 4) % 1; lines.push(ring(e.x, e.y + 7.5, 1 + q * 17, { w: .12 * (1 - q) + .01 }, 28)); } }
    return { lines, always: true, hot: true, label: 'HMMMM', lx: e.x, ly: e.y + 3 };
  } },
});
function shell(e: Ent, x: number, y: number, awake: boolean, w: number): any[] {
  const W = e.w, d = e.mum ? 2.4 : 1.1, s = Math.sign(e.gd || 1), hx = s > 0 ? x + W : x, out = [{ p: [x, y, x + W, y], w: w * 1.3 }, { p: [x, y, x + W * .12, y + d * .7, x + W * .5, y + d, x + W * .88, y + d * .7, x + W, y], smooth: true, w }];
  for (let i = 1; i < (e.mum ? 7 : 3); i++) out.push({ p: [x + W * i / (e.mum ? 7 : 3), y, x + W * (.5 + (i / (e.mum ? 7 : 3) - .5) * .7), y + d * .75], w: w * .5 });
  for (const f of [.24, .76]) out.push({ p: [x + W * (f - .06), y + d * .82, x + W * (f - .1), y + d + (e.mum ? .75 : .4), x + W * (f + .02), y + d + (e.mum ? .8 : .42), x + W * (f + .07), y + d * .9], smooth: true, w } as any);     // idle flippers
  const r = e.mum ? .7 : .4, cx = hx + s * r * 1.1, cy = y + d * .35; out.push(ring(cx, cy, r, { w }) as any, (awake ? ring(cx + s * r * .3, cy - r * .2, r * .22, { w: .06 }, 8) : arc(cx + s * r * .2, cy - r * .2, r * .35, ...LID, { w: w * .7 }, 5)) as any);
  return out;
}
