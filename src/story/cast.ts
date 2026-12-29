/** The rest of the cast: Pom's people, Wick's people, the great bell, homes, fog, and drawn notes and blinks. */
import { COL, brush, clamp, disc, hash, hueMark, mix, poly, rr, smoothPath, type C2, type RC } from '../render/base.ts';
import { BODY, FOOT, HORN, SHADE } from '../render/friends.ts';
import type { Pose } from '../core/scene.ts';

// ---- Pom's people --------------------------------------------------------------------
export interface VeluLook { col: string; dark: string; lite: string; s: number; w: number; h: number; horn: number; droop: number; tails: number; wrap?: string }
export const VELU: VeluLook[] = [
  { col: '#d98b63', dark: '#b0653f', lite: '#ffd9b0', s: 1.16, w: 1.24, h: .94, horn: 1.12, droop: .5, tails: 4, wrap: '#f6efdc' },   // grandparent
  { col: '#69a996', dark: '#43796c', lite: '#c4ecdc', s: 1.12, w: .84, h: 1.3, horn: .86, droop: -.1, tails: 2 },                   // tall
  { col: '#e6b566', dark: '#b98238', lite: '#fff0c4', s: .98, w: 1.3, h: .86, horn: .8, droop: .12, tails: 3 },                     // round
  { col: '#ffa892', dark: '#d9776a', lite: '#ffe0d6', s: .58, w: .96, h: .9, horn: 1.42, droop: -.06, tails: 2 },                   // little one
  { col: '#a85c70', dark: '#793d50', lite: '#e6b0ba', s: 1.04, w: 1, h: 1.08, horn: 1.08, droop: .05, tails: 3, wrap: '#ffdf8c' },  // plum
  { col: '#e2cda6', dark: '#b89f74', lite: '#fffbe8', s: .92, w: 1.08, h: 1, horn: 1.2, droop: .22, tails: 5 },                     // pale
  { col: '#7fb9a6', dark: '#4f8f83', lite: '#d8f4ee', s: .5, w: 1.1, h: .84, horn: 1.3, droop: .1, tails: 2 },                      // smallest
];
export function velu(c: C2, p: Pose, k: VeluLook, r: RC, o: { joy?: number; seed?: number } = {}) {
  const t = r.t + (o.seed ?? 0) * 1.7, run = clamp(Math.abs(p.vx) / 2.2), ph = p.x * 5.2 / k.s, sway = r.calm ? .3 : 1, sit = p.sit ?? 0, sing = p.acting > 0 ? 1 : 0;
  c.save(); c.translate(p.x, p.y); c.scale(p.face * k.s / 74, k.s / 74); if (o.joy) c.translate(0, -Math.abs(Math.sin(t * 6)) * 16 * o.joy); if (p.tilt) c.rotate(p.tilt * p.face);
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = k.dark;
  for (let i = 0; i < k.tails; i++) { const u = k.tails > 1 ? i / (k.tails - 1) : .5, y0 = (-32 - u * 20) * k.h, w = Math.sin(t * 2.2 + i) * 5 * sway + Math.sin(ph * .5 + i) * 5 * run, ex = (-62 - u * 16) * k.w - run * 12, ey = (-8 - u * 48) * k.h + w; c.lineWidth = 8.5 - k.tails * .6; c.beginPath(); c.moveTo(-26 * k.w, y0); c.bezierCurveTo(-46 * k.w, y0 - 6 - w * .5, ex + 22, ey - 16, ex, ey); c.stroke(); }
  for (const s of [-1, 1]) { const a = ph + (s > 0 ? Math.PI : 0); c.save(); c.translate(s * 13 * k.w + Math.cos(a) * 11 * run + sit * 16, -5 - Math.max(0, Math.sin(a)) * 13 * run - sit * 3); c.rotate(p.ground ? sit * -.75 : .25); c.fillStyle = s < 0 ? '#5e3238' : '#74404a'; c.fill(FOOT); c.restore(); }
  const breath = 1 + Math.sin(t * 2) * .02;
  c.save(); c.translate(0, -4 + sit * 4 - Math.abs(Math.sin(ph)) * 3 * run); c.rotate(run * .06); c.scale(k.w / Math.sqrt(breath), k.h * breath);
  c.fillStyle = k.col; c.fill(BODY); c.fillStyle = k.dark; c.fill(SHADE); c.strokeStyle = k.lite; c.lineWidth = 4.5; c.beginPath(); c.moveTo(8, -24); c.quadraticCurveTo(20, -24, 28, -32); c.moveTo(8, -36); c.quadraticCurveTo(20, -36, 30, -44); c.stroke();
  c.restore(); c.save(); c.translate(0, -66 * k.h); c.rotate(k.droop + (p.aim || 0) * .3 + Math.sin(t * 1.2) * .04 * sway - sing * .14 - run * .05); c.scale(k.horn * (1 + sing * .06), k.horn * (1 + sing * .06));
  c.fillStyle = k.col; c.fill(HORN); c.fillStyle = k.lite; c.globalAlpha *= .45; c.beginPath(); c.moveTo(-4, -14); c.quadraticCurveTo(4, -34, 26, -50); c.lineTo(31, -44); c.quadraticCurveTo(12, -28, 4, -10); c.fill(); c.globalAlpha /= .45;
  c.translate(45, -40); c.rotate(-.63); c.fillStyle = k.lite; c.beginPath(); c.ellipse(0, 0, 14, 27, 0, 0, 7); c.fill(); c.fillStyle = '#5a2430'; c.beginPath(); c.ellipse(1, 0, 8 + sing * 2, 19 + sing * 2, 0, 0, 7); c.fill(); c.restore();
  if (k.wrap) { c.strokeStyle = k.wrap; c.lineWidth = 10; c.beginPath(); c.moveTo(-17 * k.w, -63 * k.h); c.quadraticCurveTo(0, -54 * k.h, 17 * k.w, -65 * k.h); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(-14 * k.w, -61 * k.h); c.quadraticCurveTo(-26 * k.w, -50 * k.h, (-28 - run * 14) * k.w, -36 * k.h + Math.sin(t * 2) * 3 * sway); c.stroke(); }
  c.restore();
}

// ---- Wick's people -------------------------------------------------------------------
export interface LampLook { s: number; legs: number; head: number; shape: 0 | 1 | 2; body: string; shade: string; wing: string; glow: string; fat: number }
export const LAMPS: LampLook[] = [
  { s: 1.05, legs: 74, head: 23, shape: 0, body: '#f3dfb4', shade: '#cdb27c', wing: '#d7a86a', glow: '#ffd070', fat: .8 },   // long legs
  { s: .92, legs: 34, head: 33, shape: 1, body: '#e9d9c4', shade: '#bfa68c', wing: '#e8a08e', glow: '#ffb48c', fat: 1.35 }, // old and wide
  { s: .56, legs: 40, head: 34, shape: 0, body: '#fff3cf', shade: '#dfc890', wing: '#ffdf8c', glow: '#fff0a8', fat: 1 },     // little one
  { s: 1, legs: 58, head: 25, shape: 2, body: '#cfe2cf', shade: '#93b3a3', wing: '#8fc9b8', glow: '#d8ffe0', fat: 1 },       // square lantern
  { s: .96, legs: 50, head: 27, shape: 1, body: '#e9c4b4', shade: '#bd8d80', wing: '#c9746a', glow: '#ffd9a0', fat: 1.1 },
  { s: .5, legs: 30, head: 36, shape: 2, body: '#e6e0f0', shade: '#b0a8c0', wing: '#c9b0d0', glow: '#fff6cc', fat: 1.2 },
];
export function lamp(c: C2, p: Pose, k: LampLook, r: RC, o: { joy?: number; seed?: number; shut?: boolean } = {}) {
  const t = r.t + (o.seed ?? 0) * 1.3, run = clamp(Math.abs(p.vx) / 2.2), ph = p.x * 3.3 / k.s, sway = r.calm ? .3 : 1, sit = p.sit ?? 0;
  const top = -k.legs - 56, hd = top - k.head - 3;
  c.save(); c.translate(p.x, p.y); c.scale(p.face * k.s / 80, k.s / 80); if (o.joy) c.translate(0, -Math.abs(Math.sin(t * 5.4)) * 16 * o.joy); c.lineCap = c.lineJoin = 'round';
  const drop = sit * (k.legs - 12), bob = Math.abs(Math.sin(ph)) * 4 * run;
  { const g = c.createRadialGradient(8, hd + drop, 0, 8, hd + drop, 105); g.addColorStop(0, k.glow + '66'); g.addColorStop(1, k.glow + '00'); c.fillStyle = g; c.fillRect(-100, hd + drop - 105, 216, 210); }
  for (const s of [-1, 1]) { const a = ph + (s > 0 ? Math.PI : 0), L = k.legs / 60; let fx = s * 10 * k.fat + Math.cos(a) * 20 * run * L, fy = -Math.max(0, Math.sin(a)) * 16 * run; fx = mix(fx, 36 + s * 7, sit); const hx = s * 6 * k.fat, hy = -k.legs - bob + drop, kx = mix((hx + fx) / 2 + 9 * L * (run ? 1 : s), 20 + s * 6, sit), ky = mix((hy + fy) / 2 - 3, -36 - s * 3, sit); c.strokeStyle = s < 0 ? '#8d6a35' : '#ab8344'; c.lineWidth = 6; poly(c, [hx, hy, kx, ky, fx, fy - 3]); c.stroke(); }
  c.translate(0, -bob + drop); if (p.tilt) { c.translate(0, -k.legs); c.rotate(p.tilt * p.face); c.translate(0, k.legs); } c.rotate(run * .05);
  for (const [i, d] of [[1, .28], [0, 0]]) { c.save(); c.translate(-3 * k.fat, top + 10); c.rotate(d + Math.sin(t * 2) * .025 * sway); c.fillStyle = k.wing; c.globalAlpha *= i ? .6 : 1; c.beginPath(); c.moveTo(0, -8); c.bezierCurveTo(-46, -18, -54, 24, -42, 60); c.bezierCurveTo(-28, 54, -10, 42, 2, 28); c.closePath(); c.fill(); c.restore(); }
  c.save(); c.scale(k.fat, 1); c.fillStyle = k.body; c.beginPath(); c.moveTo(-10, top + 4); c.quadraticCurveTo(2, top - 6, 14, top + 4); c.lineTo(12, -k.legs + 4); c.quadraticCurveTo(2, -k.legs + 12, -8, -k.legs + 4); c.fill(); c.fillStyle = k.shade; c.beginPath(); c.moveTo(-10, top + 4); c.lineTo(-8, -k.legs + 4); c.quadraticCurveTo(-4, -k.legs + 8, 0, -k.legs + 8); c.quadraticCurveTo(-4, top + 30, 0, top); c.fill(); c.restore();
  c.translate(8, hd); c.rotate((p.aim || 0) * .5); const H = k.head;
  c.strokeStyle = '#ab8344'; c.lineWidth = 4; for (const s of [0, 1]) { const w = Math.sin(t * 1.9 + s * 2) * 3 * sway; c.beginPath(); c.moveTo(-8 + s * 14, -H + 3); c.quadraticCurveTo(-16 + s * 24 + w, -H - 15, -30 + s * 50 + w, -H - 12 - s * 4); c.stroke(); }
  const face = (q: number, col: string) => { c.fillStyle = col; if (k.shape === 2) { rr(c, -H * q, -H * q, H * 2 * q, H * 2 * q, H * .42 * q); c.fill(); } else { c.beginPath(); c.ellipse(0, 0, H * q * (k.shape ? 1.14 : 1), H * q * (k.shape ? .9 : 1), 0, 0, 7); c.fill(); } };
  face(1, '#ab8344'); const shut = o.shut || p.acting > 0 || (!r.calm && (t + (o.seed ?? 0)) % 4.3 < .14);
  if (shut) { face(.74, '#c99f5e'); c.strokeStyle = '#7a5222'; c.lineWidth = 3; c.beginPath(); c.arc(0, -4, H * .5, .5, 2.6); c.stroke(); } else { face(.74, k.glow); disc(c, 4, 0, H * .32, '#fffdf0'); }
  c.restore();
}

// ---- the great bell ------------------------------------------------------------------
/** Two units across the lip, two and a half high, hanging from (0, 0). */
const BELL = new Path2D('M-.32 .4C-.3 .18 .3 .18 .32 .4C.62 .5 .62 1 .67 1.35C.71 1.75 .85 1.9 1.04 2.16Q1.07 2.3 .9 2.3L-.9 2.3Q-1.07 2.3-1.04 2.16C-.85 1.9-.71 1.75-.67 1.35C-.62 1-.62 .5-.32 .4z');
export function bellGold(c: C2, x: number, y: number, s: number, swing: number, clap = 0, shine = 0) {
  c.save(); c.translate(x, y); c.rotate(swing); c.scale(s, s); c.lineCap = 'round';
  c.save(); c.rotate(-swing * .6 + clap); disc(c, 0, 2.38, .2, '#8a5a25'); disc(c, -.05, 2.34, .1, '#b57c32'); c.restore();
  c.strokeStyle = COL.bronze; c.lineWidth = .1; c.beginPath(); c.arc(0, .14, .16, 0, 7); c.stroke();
  const g = c.createLinearGradient(-1, 0, 1, 0); g.addColorStop(0, '#a56f2c'); g.addColorStop(.3, '#d99f45'); g.addColorStop(.62, '#ffd884'); g.addColorStop(.8, '#efb95a'); g.addColorStop(1, '#c98c3a'); c.fillStyle = g; c.fill(BELL);
  c.save(); c.clip(BELL); for (let i = 0; i < 44; i++) { const px = -1 + hash(i * 2.3) * 2, py = .2 + hash(i * 5.1) * 2; c.strokeStyle = i % 2 ? '#fff3cf' : '#7a4a1c'; c.globalAlpha = .06 + hash(i) * .09; c.lineWidth = .02 + hash(i * 3) * .07; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + .14, py - .02, px + .3, py); c.stroke(); } c.globalAlpha = 1;
  c.strokeStyle = '#9a6426'; c.lineWidth = .045; for (const yy of [.72, 1.78, 1.9]) { c.beginPath(); c.moveTo(-1.1, yy); c.quadraticCurveTo(0, yy + .1, 1.1, yy); c.stroke(); }
  c.fillStyle = 'rgba(255,248,220,.5)'; c.beginPath(); c.moveTo(.3, .5); c.quadraticCurveTo(.5, 1, .5, 1.6); c.quadraticCurveTo(.36, 1.2, .22, .55); c.fill(); c.fillStyle = '#8a5a25'; c.beginPath(); c.ellipse(0, 2.3, .95, .08, 0, 0, 7); c.fill(); c.restore();
  // both peoples are on it: a wave, a joined pair, a sun
  hueMark(c, 'teal', -.4, 1.28, .19, 'rgba(110,66,24,.75)'); hueMark(c, 'yellow', .4, 1.28, .19, 'rgba(110,66,24,.75)'); c.strokeStyle = 'rgba(110,66,24,.75)'; c.lineWidth = .05; for (const q of [-.06, .06]) { c.beginPath(); c.arc(q, 1.3, .085, 0, 7); c.stroke(); }
  if (shine > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = shine * .4; c.fillStyle = '#ffce70'; c.fill(BELL); }
  c.restore();
}
export function bellLine(c: C2, x: number, y: number, s: number, swing: number, clap: number, col: string, lw: number, fillCol?: string) {
  c.save(); c.translate(x, y); c.rotate(swing); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; const a = c.globalAlpha;
  if (fillCol) { c.fillStyle = fillCol; c.fill(BELL); }
  const all = () => { c.stroke(BELL); c.beginPath(); c.arc(0, .14, .16, 0, 7); c.stroke(); c.beginPath(); for (const yy of [.72, 1.78]) { const q = yy < 1 ? .56 : .8; c.moveTo(-q, yy); c.quadraticCurveTo(0, yy + .1, q, yy); } c.stroke(); c.save(); c.rotate(-swing * .6 + clap); c.beginPath(); c.arc(0, 2.38, .2, 0, Math.PI); c.stroke(); c.restore(); };
  c.lineWidth = lw * 4 / s; c.globalAlpha = a * .15; all(); c.lineWidth = lw / s; c.globalAlpha = a; all(); hueMark(c, 'teal', -.4, 1.28, .19, col); hueMark(c, 'yellow', .4, 1.28, .19, col); c.lineWidth = .05; for (const q of [-.06, .06]) { c.beginPath(); c.arc(q, 1.3, .085, 0, 7); c.stroke(); } c.restore();
}

// ---- sound, light, fog ---------------------------------------------------------------
/** One travelling ring of sound, three lines deep. */
export function ring(c: C2, x: number, y: number, age: number, speed: number, reach: number, col: string, lw = .06, a = 1) {
  for (let k = 0; k < 3; k++) { const r = (age - k * .16) * speed; if (r <= .02 || r >= reach) continue; c.strokeStyle = col; c.globalAlpha = a * (.9 - k * .26) * (1 - r / reach) ** .8; c.lineWidth = lw * (1.2 - k * .25); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } c.globalAlpha = 1;
}
/** How brightly a passing ring lights something `d` away, `age` seconds after it was struck. */
export const heard = (age: number, d: number, speed: number, linger = 1.6) => { const q = age - d / speed; return q < 0 ? 0 : Math.min(1, q * 8) * Math.exp(-q / linger); };
export function puff(c: C2, x: number, y: number, rx: number, ry: number, col: string, a: number) { if (a <= .003) return; c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(.45, col + 'aa'); g.addColorStop(1, col + '00'); c.globalAlpha *= a; c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
/** A flat, scalloped bank of fog. Everything below its top edge is filled. */
export function bank(c: C2, x0: number, x1: number, y: number, deep: number, size: number, shift: number, seed: number, col: string, a: number) {
  if (a <= 0) return; c.save(); c.globalAlpha *= a; c.fillStyle = col; c.beginPath(); c.rect(x0 - 1, y, x1 - x0 + 2, deep); const n0 = Math.floor((x0 - shift) / size) - 1, n1 = Math.ceil((x1 - shift) / size) + 1;
  for (let i = n0; i <= n1; i++) { const h = hash(i * 3.7 + seed), x = i * size + shift, r = size * (.62 + h * .5); c.moveTo(x + r, y + size * .2); c.ellipse(x, y + size * .2, r, r * (.5 + hash(i + seed) * .3), 0, 0, 7); } c.fill(); c.restore();
}
/** Fog closing from one side. `edge` is where it has reached; dir 1 comes from the left. */
export function closing(c: C2, edge: number, dir: 1 | -1, y0: number, y1: number, size: number, t: number, seed: number, col: string, a: number) {
  if (a <= 0) return; c.save(); c.globalAlpha *= a; c.fillStyle = col; c.beginPath(); c.rect(dir > 0 ? edge - 40 : edge, y0, 40, y1 - y0);
  for (let i = 0, y = y0; y < y1 + size; i++, y += size * .8) { const r = size * (.75 + hash(i * 2.3 + seed) * .7), x = edge + Math.sin(t * .5 + i * 1.9 + seed) * size * .22 - dir * size * .2; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); c.restore();
}
/** Pom's notes are round, Wick's blinks are bars of light. `n` 1..3 low to high; `b` 0 short, 1 long. */
export function noteMark(c: C2, x: number, y: number, s: number, a: number, col = COL.coral) { if (a <= 0) return; c.save(); c.globalAlpha *= a; puff(c, x, y, s * 3, s * 3, col, .4); disc(c, x, y, s, col); disc(c, x - s * .25, y - s * .3, s * .3, '#ffe4da'); c.restore(); }
export function blinkMark(c: C2, x: number, y: number, s: number, long: boolean, a: number) { if (a <= 0) return; c.save(); c.globalAlpha *= a; const h = long ? s * 3.4 : s * 1.5; puff(c, x, y, s * 3.4, s * 2.4 + h * .5, '#ffdf8c', .55); rr(c, x - s * .62, y - h / 2, s * 1.24, h, s * .62); c.fillStyle = '#fff0bd'; c.fill(); c.restore(); }
export function star(c: C2, x: number, y: number, r: number, a: number) { c.globalAlpha = a; disc(c, x, y, r, COL.cream); c.globalAlpha = 1; }
export function stars(c: C2, x0: number, y0: number, w: number, h: number, n: number, t: number, a: number, seed = 0) { for (let i = 0; i < n; i++) star(c, x0 + hash(i * 1.9 + seed) * w, y0 + hash(i * 4.3 + seed) * h, .012 + hash(i * 7.7) ** 3 * .034, a * (.35 + .65 * hash(i * 3)) * (.75 + .25 * Math.sin(t * (.6 + hash(i)) + i))); }

// ---- painted land --------------------------------------------------------------------
/** Ground from a height function: gradient earth, inner light, dry brush, moss lip and grass. */
export function land(c: C2, x0: number, x1: number, y: (x: number) => number, bottom: number, q: { rock: string; lit: string; dark: string; moss: string; mossLit: string }, seed: number, grass = 1) {
  const edge: number[] = []; for (let x = x0; x <= x1 + .01; x += .3) edge.push(x, y(x));
  const area = () => { c.beginPath(); c.moveTo(x0, bottom); for (let i = 0; i < edge.length; i += 2) c.lineTo(edge[i], edge[i + 1]); c.lineTo(x1, bottom); c.closePath(); };
  const mid = y((x0 + x1) / 2), g = c.createLinearGradient(0, mid - .5, 0, bottom); g.addColorStop(0, q.rock); g.addColorStop(1, q.dark); area(); c.fillStyle = g; c.fill();
  c.save(); area(); c.clip(); c.strokeStyle = q.lit; for (const [w, a] of [[2, .13], [1.1, .18], [.45, .24]]) { c.lineWidth = w; c.globalAlpha = a; poly(c, edge); c.stroke(); }
  for (let i = 0; i < (x1 - x0) * 6; i++) { const x = x0 + hash(seed + i * 1.3) * (x1 - x0), yy = y(x) + .2 + hash(seed + i * 2.9) * (bottom - mid), l = .4 + hash(i * 3.3) * 1.9; c.globalAlpha = .06 + hash(i + seed) * .12; c.strokeStyle = i % 3 ? q.lit : q.dark; c.lineWidth = .04 + hash(i * 7.7) * .16; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + l / 2, yy - .1, x + l, yy); c.stroke(); } c.restore(); c.globalAlpha = 1;
  c.fillStyle = q.moss; c.beginPath(); c.moveTo(x0, y(x0)); for (let i = 0; i < edge.length; i += 2) c.lineTo(edge[i], edge[i + 1]); for (let x = x1; x > x0;) { const w = .3 + hash(x * 3.7 + seed) * .5, d = .1 + hash(x * 9.1) * .22, e = x - w; c.quadraticCurveTo((x + e) / 2, y((x + e) / 2) + d * 2, e, y(e) + .1); x = e; } c.closePath(); c.fill();
  c.strokeStyle = q.mossLit; c.lineWidth = .065; poly(c, edge); c.stroke();
  if (grass) for (let x = x0; x < x1; x += (.35 + hash(x * 5) * 1.3) / grass) { const h = .1 + hash(x * 7) * .26, b = (hash(x * 11) - .5) * .2; c.strokeStyle = hash(x) > .5 ? q.moss : q.mossLit; c.lineWidth = .05; c.beginPath(); c.moveTo(x, y(x) + .03); c.quadraticCurveTo(x + b * .3, y(x) - h * .6, x + b, y(x) - h); c.stroke(); }
}
/** Three misty ranges behind everything. */
export function ranges(c: C2, x0: number, x1: number, y: number, hills: readonly string[], mist: string, seed: number, amp = 1) {
  hills.forEach((col, i) => {
    const f = (x: number) => y + i * 1.15 + (Math.sin(x * .32 + seed + i * 4) * .75 + Math.sin(x * .74 + seed * 2 + i) * .4) * amp; c.fillStyle = col; c.beginPath(); c.moveTo(x0, y + 12); for (let x = x0; x <= x1 + .3; x += .3) c.lineTo(x, f(x)); c.lineTo(x1, y + 12); c.fill();
    for (let k = x0; k < x1; k += 2.6) { const x = k + hash(k * 3 + i + seed) * 2, s = (.5 + hash(k + i) * .8) * amp, top = f(x) - (1 + hash(k * 5 + i) * 2.2) * amp; c.beginPath(); c.moveTo(x - s * 1.2, f(x) + 1); c.bezierCurveTo(x - s * .7, f(x) - .4, x - s * .9, top + .5, x - s * .72, top); c.quadraticCurveTo(x, top - .26, x + s * .78, top + .05); c.bezierCurveTo(x + s * .7, top + 1, x + s * .8, f(x) - .4, x + s * 1.3, f(x) + 1); c.fill(); }
    c.save(); c.globalCompositeOperation = 'source-atop'; c.lineCap = 'round'; for (let k = 0; k < (x1 - x0) * 5; k++) { const x = x0 + hash(k * 1.1 + i + seed) * (x1 - x0), yy = f(x) - 1.4 + hash(k * 2.7) * 4, l = .3 + hash(k * 3.9) * 1.2; if (yy < f(x)) continue; c.globalAlpha = .05 + hash(k) * .05; c.strokeStyle = k % 2 ? '#fff' : COL.deep; c.lineWidth = .04 + hash(k * 4.4) * .14; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + l / 2, yy - .1, x + l, yy); c.stroke(); } c.restore();
    const m = c.createLinearGradient(0, y + i * 1.15 - .5, 0, y + i * 1.15 + 3.5); m.addColorStop(0, mist + '00'); m.addColorStop(1, mist + '66'); c.fillStyle = m; c.fillRect(x0, y + i * 1.15 - .5, x1 - x0, 14);
  });
}
/** Round clay home. In the dark it is only what a sound shows; `lit` is how lately one passed. */
export function home(c: C2, x: number, y: number, s: number, lit: number, lw: number, seed: number) {
  c.save(); c.translate(x, y); c.scale(s, s); const w = 1 + hash(seed) * .3, h = 1.5 + hash(seed * 3) * .5, a = c.globalAlpha;
  const dome = () => { c.beginPath(); c.moveTo(-w, .35); c.bezierCurveTo(-w * 1.15, -h * .8, -w * .55, -h, 0, -h); c.bezierCurveTo(w * .55, -h, w * 1.15, -h * .8, w, .35); }, ear = () => { const d = seed % 2 ? 1 : -1; c.beginPath(); c.moveTo(d * w * .3, -h * .93); c.quadraticCurveTo(d * w * .34, -h - .28, d * w * .62, -h - .46); c.moveTo(d * w * .56, -h * .82); c.quadraticCurveTo(d * w * .64, -h - .02, d * w * .92, -h - .08); }, mouth = () => { const d = seed % 2 ? 1 : -1; c.beginPath(); c.ellipse(d * w * .8, -h - .3, .13, .28, d * .72, 0, 7); };
  ear(); c.strokeStyle = '#0b3a39'; c.lineWidth = .3; c.stroke(); dome(); const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#082f2f'); g.addColorStop(1, '#0f4a48'); c.fillStyle = g; c.fill(); c.save(); dome(); brush(c, -w, -h, w * 2, h, seed * 7, '#7fe0cf', '#021414', 16); c.restore();
  c.beginPath(); c.arc(0, -.42, .42, 0, 7); c.fillStyle = '#052322'; c.fill(); mouth(); c.fillStyle = '#052322'; c.fill();
  c.strokeStyle = COL.teal; const draw = () => { dome(); c.stroke(); ear(); c.stroke(); mouth(); c.stroke(); c.beginPath(); c.arc(0, -.42, .42, 0, 7); c.stroke();};
  c.globalAlpha = a * lit * .16; c.lineWidth = lw * 4 / s; draw(); c.globalAlpha = a * (.13 + lit * .87); c.lineWidth = lw / s; draw(); c.restore();
}
/** String of small lanterns between two posts. */
export function lanterns(c: C2, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, t: number, calm: boolean, s = 1) {
  c.strokeStyle = COL.wood; c.lineWidth = .045 * s; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); c.stroke();
  for (let i = 1; i < n; i++) { const k = i / n, x = mix(x0, x1, k), y = (1 - k) ** 2 * y0 + 2 * k * (1 - k) * ((y0 + y1) / 2 + sag * 2) + k * k * y1, col = ['#ffdf8c', '#ffb48c', '#fff0bd'][i % 3], sw = calm ? 0 : Math.sin(t * 1.4 + i) * .12; c.save(); c.translate(x, y); c.rotate(sw); c.scale(s, s); puff(c, 0, .3, .9, .9, '#ffdf8c', .34); c.strokeStyle = COL.wood; c.lineWidth = .04; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, .14); c.stroke(); c.fillStyle = col; c.beginPath(); c.ellipse(0, .32, .15, .19, 0, 0, 7); c.fill(); c.fillStyle = COL.bronze; c.fillRect(-.08, .11, .16, .05); c.fillRect(-.07, .49, .14, .04); disc(c, 0, .34, .06, '#fffdf0'); c.restore(); }
}
export { smoothPath };
/** An outline lit bit by bit: `v` says how lately sound touched each point, `dim` how strongly it shows at all. */
export function litLine(c: C2, p: number[], v: (x: number, y: number) => number, base: number, lw: number, dim: (x: number) => number = () => 1) {
  const n = p.length / 2, lev: number[] = [], Q = 9; for (let i = 0; i < n - 1; i++) lev.push(Math.round(clamp(v((p[i * 2] + p[i * 2 + 2]) / 2, (p[i * 2 + 1] + p[i * 2 + 3]) / 2)) * Q)); c.save(); c.strokeStyle = COL.teal; c.lineCap = 'butt'; c.lineJoin = 'round';
  for (let i = 0; i < n - 1;) { let j = i + 1; const d = Math.round(dim(p[i * 2]) * 6); while (j < n - 1 && lev[j] === lev[i] && Math.round(dim(p[j * 2]) * 6) === d) j++; const k = lev[i] / Q, a = d / 6; poly(c, p.slice(i * 2, j * 2 + 2)); if (k) { c.globalAlpha = k * .1 * a; c.lineWidth = lw * 5; c.stroke(); c.lineWidth = lw * 2.6; c.stroke(); } c.globalAlpha = clamp((base + k * .85) * a); c.lineWidth = lw; c.stroke(); i = j; }
  c.restore();
}
/** Broad soft wedges of light, turning. */
export function rays(c: C2, x: number, y: number, n: number, rot: number, len: number, a: number, col = '255,223,140') {
  if (a <= 0) return; c.save(); c.translate(x, y); c.globalCompositeOperation = 'screen'; const g = c.createRadialGradient(0, 0, 0, 0, 0, len); g.addColorStop(0, `rgba(${col},.7)`); g.addColorStop(.5, `rgba(${col},.22)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.globalAlpha *= a;
  for (let i = 0; i < n; i++) { const m = rot + i * Math.PI * 2 / n, w = .09 + hash(i * 3.3) * .1; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(m - w) * len, Math.sin(m - w) * len); c.lineTo(Math.cos(m + w) * len, Math.sin(m + w) * len); c.fill(); } c.restore();
}
/** A grumbling: one of the Grumble's pups, round as a loaf. `up` 0 tucked in, 1 head raised. */
export function pup(c: C2, x: number, y: number, s: number, col: string, dark: string, t: number, up = 0, face = 1) {
  const br = 1 + Math.sin(t * 1.4) * .025; c.save(); c.translate(x, y); c.scale(face * s, s * br); c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = dark; c.lineWidth = .16; c.beginPath(); c.moveTo(-.8, -.12); c.quadraticCurveTo(-1.2, -.1, -1.12, -.42); c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(-1, 0); c.bezierCurveTo(-1.12, -.8, -.5, -1.1, 0, -1.05); c.bezierCurveTo(.7, -1.08, 1.1, -.6, 1, 0); c.closePath(); c.fill();
  c.save(); c.clip(); c.strokeStyle = dark; c.globalAlpha *= .4; c.lineWidth = .03; for (let i = 0; i < 22; i++) { const px = -1 + hash(i * 1.7) * 2, py = -1 + hash(i * 3.1); c.beginPath(); c.moveTo(px, py); c.lineTo(px + (hash(i) - .5) * .06, py + .13); c.stroke(); } c.restore();
  c.translate(.42, -.42 - up * .34); c.rotate(.12 - up * .25); c.fillStyle = col; c.beginPath(); c.moveTo(-.5, -.18); c.lineTo(-.44, -.74); c.lineTo(-.12, -.44); c.lineTo(.18, -.44); c.lineTo(.5, -.7); c.lineTo(.52, -.14); c.bezierCurveTo(.6, .34, -.6, .36, -.5, -.18); c.fill(); c.strokeStyle = dark; c.globalAlpha *= .5; c.lineWidth = .03; c.beginPath(); c.arc(0, -.05, .53, .5, 2.7); c.stroke(); c.globalAlpha *= 2;
  c.strokeStyle = COL.yellow; c.lineWidth = .055; for (const e of [-.2, .22]) { c.beginPath(); c.arc(e, -.14, .1, .4, 2.75); c.stroke(); } c.strokeStyle = dark; c.lineWidth = .045; c.beginPath(); c.arc(.01, .03, .06, .3, 2.85); c.stroke(); c.restore();
}
/** Pom's three ribbon tails laid round Wick like an arm, tips curling up at the far side. Feet at y 0, Pom to the right. */
export function ribbons(c: C2, px: number, wx: number, k: number, t: number) {
  if (k <= 0) return; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const u = clamp((k - i * .12) / .76), e = u * u * (3 - 2 * u), o = i * .135, tx = mix(px - .5, wx - .4 - i * .035, e), ty = -.3 - o - Math.sin(e * Math.PI) * .3 + Math.sin(t * 1.6 + i) * .012; c.strokeStyle = i === 1 ? '#d3655a' : COL.coralDark; c.lineWidth = .112 - i * .008; c.beginPath(); c.moveTo(px - .2, -.4 - o * .8); c.bezierCurveTo(mix(px - .3, wx + .3, e), -.18 - o, mix(px - .4, wx - .1, e), -.12 - o, tx, ty); if (e > .6) c.quadraticCurveTo(tx - .1, ty - .06, tx - .06, ty - .17 * (e - .6) / .4); c.stroke(); }
}
