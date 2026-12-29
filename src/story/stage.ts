/** Theatre machinery for the drawn story: a virtual stage 9 units high, cameras, dissolves and masks. */
import { COL, PALETTES, clamp, ease, mix, type C2, type RC } from '../render/base.ts';
import type { Pose } from '../core/scene.ts';
import type { Who } from '../core/types.ts';

export interface SceneOpts { calm: boolean; contrast: boolean }
/** What a shot draws with. (cx, cy) is the middle of the picture and (vw, vh) its size, in the units now in force. */
export interface Stage { c: C2; calm: boolean; contrast: boolean; cx: number; cy: number; vw: number; vh: number; px: number }

export function stage(c: C2, w: number, h: number, o: SceneOpts, draw: (s: Stage) => void) {
  const u = Math.min(h / 9, w / 13), dpr = Math.hypot(c.getTransform().a, c.getTransform().b) || 1;
  const wide = Math.min(w, u * 23);                     // very wide windows get quiet dark wings
  if (wide < w) { c.fillStyle = COL.ink; c.fillRect(0, 0, w, h); }
  c.save(); c.beginPath(); c.rect((w - wide) / 2, 0, wide, h); c.clip(); c.translate(w / 2, h / 2); c.scale(u, u); c.lineCap = c.lineJoin = 'round';
  draw({ c, ...o, cx: 0, cy: 0, vw: wide / u, vh: h / u, px: u * dpr }); c.restore();
}
/** Look at (x, y), magnified z times. */
export function camera(s: Stage, x: number, y: number, z: number, draw: (s: Stage) => void) {
  s.c.save(); s.c.scale(z, z); s.c.translate(-x, -y); draw({ ...s, cx: x, cy: y, vw: s.vw / z, vh: s.vh / z, px: s.px * z }); s.c.restore();
}
export function fill(s: Stage, style: string | CanvasGradient, a = 1) { const g = s.c.globalAlpha; s.c.globalAlpha = g * a; s.c.fillStyle = style; s.c.fillRect(s.cx - s.vw / 2 - .1, s.cy - s.vh / 2 - .1, s.vw + .2, s.vh + .2); s.c.globalAlpha = g; }
export function down(s: Stage, ...stops: [number, string][]) { const g = s.c.createLinearGradient(0, s.cy - s.vh / 2, 0, s.cy + s.vh / 2); for (const [k, col] of stops) g.addColorStop(k, col); return g; }

/** Spare canvases, one per use. They only ever hold pictures, so nothing here affects play. */
const spare = new Map<string, HTMLCanvasElement>();
/** Draw something on a sheet of its own the size of the picture, then lay it down with `a` and an optional mask. */
export function sheet(s: Stage, name: string, a: number, draw: (s: Stage) => void, mask?: (s: Stage) => void) {
  if (a <= 0) return;
  const m = s.c.getTransform(), W = s.c.canvas.width, H = s.c.canvas.height; let el = spare.get(name);
  if (!el) spare.set(name, el = document.createElement('canvas'));
  if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
  const c = el.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.setTransform(m); c.lineCap = c.lineJoin = 'round';
  c.save(); draw({ ...s, c }); c.restore();
  if (mask) { c.save(); c.globalCompositeOperation = 'destination-in'; mask({ ...s, c }); c.restore(); }
  s.c.save(); s.c.setTransform(1, 0, 0, 1, 0, 0); s.c.globalAlpha *= a; s.c.drawImage(el, 0, 0); s.c.restore();
}
/** Pictures that never move, painted once per size. */
const baked = new Map<string, HTMLCanvasElement>();
export function bake(s: Stage, key: string, x: number, y: number, w: number, h: number, draw: (c: C2) => void, res = 1) {
  const q = Math.min(s.px * res, 3600 / w), k = `${key}|${Math.round(q)}`; let el = baked.get(k);
  if (!el) {
    if (baked.size > 14) baked.delete(baked.keys().next().value!);
    el = document.createElement('canvas'); el.width = Math.ceil(w * q); el.height = Math.ceil(h * q); const c = el.getContext('2d')!; c.scale(q, q); c.translate(-x, -y); c.lineCap = c.lineJoin = 'round'; draw(c); baked.set(k, el);
  }
  s.c.drawImage(el, x, y, w, h);
}

export interface Shot { at: number; fade: number; draw(s: Stage): void }
/** Plays shots in order, each dissolving over the last. */
export function shots(s: Stage, t: number, list: Shot[]) {
  let i = 0; while (i + 1 < list.length && t >= list[i + 1].at) i++;
  const k = list[i].fade ? clamp((t - list[i].at) / list[i].fade) : 1;
  if (i && k < 1) { s.c.save(); list[i - 1].draw(s); s.c.restore(); sheet(s, 'dissolve', ease(k), q => list[i].draw(q)); }
  else { s.c.save(); list[i].draw(s); s.c.restore(); }
}

// ---- timing --------------------------------------------------------------------------
/** 0 before a, 1 after b, eased between. */
export const over = (t: number, a: number, b: number) => ease(clamp((t - a) / (b - a)));
/** In over [a,b], out over [c,d]. */
export const swell = (t: number, a: number, b: number, c: number, d: number) => over(t, a, b) * (1 - over(t, c, d));
/** Arrives with a little overshoot. */
export const spring = (t: number, a: number, d: number) => { const k = clamp((t - a) / d); return k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.cos(k * Math.PI * 2.5) * Math.exp(-k * 5); };
/** Smooth path through keyframes [time, ...values]. */
export function keys(t: number, k: number[][]): number[] {
  if (t <= k[0][0]) return k[0].slice(1); let i = 0; while (i + 1 < k.length && t >= k[i + 1][0]) i++;
  if (i + 1 >= k.length) return k[k.length - 1].slice(1); const f = over(t, k[i][0], k[i + 1][0]); return k[i].slice(1).map((v, j) => mix(v, k[i + 1][j + 1], f));
}
/** Someone walking from x0 to x1 between two times, with a natural start and stop. */
export function stroll(t: number, a: number, b: number, x0: number, x1: number): { x: number; vx: number } {
  const T = b - a, k = clamp((t - a) / T), r = Math.min(.18, .6 / T), v = 1 / (1 - r), p = k < r ? v * k * k / (2 * r) : k > 1 - r ? 1 - v * (1 - k) ** 2 / (2 * r) : v * (k - r / 2);
  return { x: mix(x0, x1, p), vx: (x1 - x0) / T * v * Math.min(1, k / r, (1 - k) / r) };
}
export function pose(who: Who, x: number, y: number, o: Partial<Pose> = {}): Pose { return { who, x, y, vx: 0, vy: 0, face: 1, ground: true, climb: false, glide: false, push: false, poof: 0, say: 0, still: 0, charge: 0, acting: 0, aim: 0, blink: 0, ...o }; }
export const rc = (s: Stage, t: number, place = 0): RC => ({ t, pal: PALETTES[place], calm: s.calm, contrast: s.contrast, place });
/** Position along a hop between two footings. */
export function hop(t: number, a: number, d: number, x0: number, y0: number, x1: number, y1: number, up: number) { const k = clamp((t - a) / d); return { x: mix(x0, x1, k), y: mix(y0, y1, k) - Math.sin(k * Math.PI) * up * (1 - k * .2), air: k > 0 && k < 1, vy: (y1 - y0) / d - Math.cos(k * Math.PI) * up * Math.PI / d, vx: k > 0 && k < 1 ? (x1 - x0) / d : 0 }; }
