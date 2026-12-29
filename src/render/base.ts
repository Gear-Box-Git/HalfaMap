/** Drawing helpers and registries. Everything is drawn in world units; the camera sets the transform. */
import type { LightView } from '../core/types.ts';

export type C2 = CanvasRenderingContext2D;
export const COL = {
  ink: '#041b1c', deep: '#07302f', dark: '#0a3c3b', mid: '#28635e', sea: '#3b958a', teal: '#7fe0cf', coral: '#ff8f7d', coralDark: '#c9574c',
  yellow: '#ffdf8c', amber: '#e0a94a', bronze: '#b57c32', wood: '#8a5a25', cream: '#f6efdc', paper: '#d9c9a4', plum: '#5a1f2a', plumLight: '#7d3040', plumDark: '#3a121b',
};
export const HUE: Record<string, string> = { teal: '#7fe0cf', yellow: '#ffdf8c', coral: '#ff8f7d', cream: '#f6efdc', plum: '#8d4152' };
export const HUE_DARK: Record<string, string> = { teal: '#4fae9f', yellow: '#cfa552', coral: '#cc6257', cream: '#c9bb95', plum: '#5a1f2a' };

export interface Palette {
  sky: [string, string]; hills: [string, string, string]; rock: string; rockLit: string; rockDark: string; moss: string; mossLit: string; accent: string;
  ambient: string;       // multiplied over the picture where no light falls
  mist: string;
}
/** One per place, top of the canyon to the bottom. */
export const PALETTES: Palette[] = [
  { sky: ['#5fb3a4', '#3b958a'], hills: ['#429587', '#2f8177', '#256e66'], rock: '#103d3b', rockLit: '#1f625a', rockDark: '#062b2b', moss: '#4fa58a', mossLit: '#8fd3a8', accent: '#ff8f7d', ambient: '#b4cfc8', mist: '#cfeee2' },
  { sky: ['#b7c489', '#5c9c7f'], hills: ['#5f9a72', '#3d7d62', '#275f50'], rock: '#1f4a3a', rockLit: '#2f6449', rockDark: '#0d3029', moss: '#86a84f', mossLit: '#d3d977', accent: '#ffdf8c', ambient: '#c2cda6', mist: '#eef0c4' },
  { sky: ['#6fb6c0', '#2f7f8b'], hills: ['#3b8592', '#2a6a78', '#1d5260'], rock: '#173f4d', rockLit: '#2b6070', rockDark: '#0a2a35', moss: '#7fc3c9', mossLit: '#d8f4ee', accent: '#f6efdc', ambient: '#a5c4cc', mist: '#d9f4f4' },
  { sky: ['#6d4a55', '#33505a'], hills: ['#4f4350', '#3a3c46', '#28353b'], rock: '#2b2a33', rockLit: '#4a3a44', rockDark: '#141b20', moss: '#8a5560', mossLit: '#d08a80', accent: '#ff8f7d', ambient: '#a99aa0', mist: '#e8c4b4' },
  { sky: ['#f0c98a', '#4a9a8c'], hills: ['#5a9f8c', '#317a70', '#1c5f59'], rock: '#164a46', rockLit: '#2c6a60', rockDark: '#07302f', moss: '#c79a4e', mossLit: '#ffdf8c', accent: '#ffdf8c', ambient: '#c8c3a4', mist: '#ffe9b8' },
];

export interface RC { t: number; pal: Palette; calm: boolean; contrast: boolean; place: number; from?: number; to?: number }   // calm = reduced motion; from..to is the stretch of room in view, so long pictures can skip the rest
export interface Art { z?: number; draw(c: C2, v: LightView, r: RC): void; glow?(v: LightView): { x: number; y: number; r: number; c?: string } | null }
/** Pictures of light views by kind. z < 0 is behind the rock, 0..9 in front of it, 10+ in front of the friends. */
export const ART: Record<string, Art> = {};
/** Pictures that depend only on their view (never on time): kept and copied while the view stays the same. */
export const STILL = new Set<string>();   // they must stay within 3 units of their box
export function stillArt(...k: string[]) { for (const n of k) STILL.add(n); }
export function defineArt(a: Record<string, Art>) { for (const k in a) { if (ART[k] && ART[k] !== a[k]) throw new Error(`art ${k} defined twice`); ART[k] = a[k]; } }

export function hash(n: number): number { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => t * t * (3 - 2 * t);

export function rr(c: C2, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
export function disc(c: C2, x: number, y: number, r: number, fill: string) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
export function poly(c: C2, p: number[], close = false) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); if (close) c.closePath(); }
export function smoothPath(c: C2 | Path2D, p: number[], close = false) {
  const n = p.length / 2, at = (i: number) => { i = close ? (i + n) % n : clamp(i, 0, n - 1); return [p[i * 2], p[i * 2 + 1]]; };
  c.moveTo(p[0], p[1]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [ax, ay] = at(i - 1), [bx, by] = at(i), [cx, cy] = at(i + 1), [dx, dy] = at(i + 2);
    c.bezierCurveTo(bx + (cx - ax) / 6, by + (cy - ay) / 6, cx - (dx - bx) / 6, cy - (dy - by) / 6, cx, cy);
  }
  if (close) c.closePath();
}
/** Shape that goes with each hue, so colour is never the only cue. */
export function hueMark(c: C2, hue: string, x: number, y: number, r: number, col: string) {
  c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = col; c.lineWidth = r * .32; c.lineCap = c.lineJoin = 'round';
  if (hue === 'teal') { for (const d of [-.38, .38]) { c.beginPath(); c.moveTo(-r * .75, d * r); c.quadraticCurveTo(-r * .37, d * r - r * .5, 0, d * r); c.quadraticCurveTo(r * .37, d * r + r * .5, r * .75, d * r); c.stroke(); } }
  else if (hue === 'yellow') { disc(c, 0, 0, r * .36, col); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(Math.cos(a) * r * .6, Math.sin(a) * r * .6); c.lineTo(Math.cos(a) * r * .82, Math.sin(a) * r * .82); c.stroke(); } }
  else if (hue === 'coral') { c.beginPath(); c.moveTo(0, -r * .8); c.quadraticCurveTo(r * .85, 0, 0, r * .8); c.quadraticCurveTo(-r * .85, 0, 0, -r * .8); c.fill(); }
  else if (hue === 'cream') { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .32 : r * .85; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); }
  else { c.beginPath(); c.arc(0, 0, r * .55, 0, 7); c.stroke(); }
  c.restore();
}
/**
 * Pictures that keep coming out the same are painted once and then copied. `key` must name everything the picture depends on;
 * it is painted live until the same key has been asked for a few times, so shapes that change every frame never fill the store.
 */
interface Sprite { el: HTMLCanvasElement; x: number; y: number; w: number; h: number }
const sprites = new Map<string, Sprite>(), seen = new Map<string, number>(), SPRITE_PIXELS = 7e6; let spritePixels = 0;
export function sprite(c: C2, key: string, x: number, y: number, w: number, h: number, paint: (c: C2) => void, trim = false, patience = 2) {
  const m = c.getTransform(), step = (v: number) => 1.12 ** Math.ceil(Math.log(Math.max(v, .01)) / Math.log(1.12)), sx = step(Math.hypot(m.a, m.b)), sy = step(Math.hypot(m.c, m.d));
  const id = `${key}|${sx.toFixed(2)}|${sy.toFixed(2)}`; let s = sprites.get(id);
  if (!s) {
    const n = (seen.get(id) ?? 0) + 1, pw = Math.ceil(w * sx), ph = Math.ceil(h * sy); if (seen.size > 3000) seen.clear(); seen.set(id, n);
    if (n <= patience || pw * ph > SPRITE_PIXELS / 2 || pw < 1 || ph < 1) { paint(c); return; }
    const [el, q] = canvas(pw, ph); q.setTransform(sx, 0, 0, sy, -x * sx, -y * sy); q.save(); paint(q); q.restore(); s = { el, x: 0, y: 0, w: pw / sx, h: ph / sy };
    if (trim) { const [X, Y, W, H] = inked(el), [e2, q2] = canvas(W, H); if (W && H) q2.drawImage(el, -X, -Y); el.width = 0; s = { el: e2, x: X / sx, y: Y / sy, w: e2.width / sx, h: e2.height / sy }; }
    spritePixels += s.el.width * s.el.height;
    for (const [k, o] of sprites) { if (spritePixels <= SPRITE_PIXELS) break; spritePixels -= o.el.width * o.el.height; o.el.width = 0; sprites.delete(k); }
  } else sprites.delete(id);
  sprites.set(id, s);                                       // newest last, so the oldest goes first
  c.drawImage(s.el, x + s.x, y + s.y, s.w, s.h);
}
/** The box that holds everything painted on a canvas, read once from a thumbnail and rounded outwards. */
function inked(el: HTMLCanvasElement): [number, number, number, number] {
  const n = 64, [, q] = canvas(n, n); q.imageSmoothingQuality = 'high'; q.drawImage(el, 0, 0, n, n); const a = q.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let i = 0; i < n * n; i++) if (a[i * 4 + 3]) { const x = i % n, y = i / n | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return [0, 0, 0, 0]; const w = el.width / n, h = el.height / n, X = Math.floor(Math.max(0, x0 - 1) * w), Y = Math.floor(Math.max(0, y0 - 1) * h); return [X, Y, Math.min(el.width, Math.ceil((x1 + 2) * w)) - X, Math.min(el.height, Math.ceil((y1 + 2) * h)) - Y];
}
/** Forget every kept picture (on entering a room). */
export function dropSprites() { for (const s of sprites.values()) s.el.width = 0; sprites.clear(); seen.clear(); spritePixels = 0; }
export const spriteMemory = () => spritePixels * 4;
const halos = new Map<string, HTMLCanvasElement>();
/** A round glow with a soft rim, copied from a small kept picture instead of making a gradient every frame. `far` is the same colour at no strength. */
export function halo(c: C2, x: number, y: number, r: number, col: string, far = 'rgba(0,0,0,0)', ry = r) {
  const k = col + far; let el = halos.get(k);
  if (!el) { if (halos.size > 60) halos.clear(); const [e, q] = canvas(128, 128), g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, col); g.addColorStop(1, far); q.fillStyle = g; q.fillRect(0, 0, 128, 128); if (far !== 'rgba(0,0,0,0)') { const e2 = q.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) e2.addColorStop(i / 8, `rgba(0,0,0,${1 - (i / 8) ** 2 * .9})`); q.globalCompositeOperation = 'destination-in'; q.fillStyle = e2; q.fillRect(0, 0, 128, 128); } halos.set(k, el = e); }
  c.drawImage(el, x - r, y - ry, r * 2, ry * 2);
}
/** Soft dry-brush texture clipped to the current path. */
export function brush(c: C2, x: number, y: number, w: number, h: number, seed: number, light: string, dark: string, n = 26) {
  const L = Math.max(w, .8), strokes = (q: C2) => {
    q.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const px = hash(seed + i) * w, py = hash(seed + i * 3.7) * h, l = (.06 + hash(seed + i * 1.9) * .22) * L;
      q.strokeStyle = i % 2 ? light : dark; q.globalAlpha = .05 + hash(seed + i * 5.1) * .09; q.lineWidth = .04 + hash(seed + i * 2.3) * .16;
      q.beginPath(); q.moveTo(px, py); q.quadraticCurveTo(px + l * .5, py - .06, px + l, py + (hash(i + seed * 2) - .5) * .12); q.stroke();
    }
  };
  c.save(); c.clip(); c.translate(x, y); c.globalAlpha = 1;
  sprite(c, `brush ${w.toFixed(3)} ${h.toFixed(3)} ${seed} ${light} ${dark} ${n}`, -.12, -.2, w + L * .28 + .24, h + .4, strokes); c.restore();
}
export function canvas(w: number, h: number): [HTMLCanvasElement, C2] {
  const el = document.createElement('canvas'); el.width = Math.max(1, Math.ceil(w)); el.height = Math.max(1, Math.ceil(h));
  return [el, el.getContext('2d')!];
}
