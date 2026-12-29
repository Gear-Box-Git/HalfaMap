/** Brushes shared by the Bell's pictures: lanterns, villagers, travellers, houses and the bell itself. */
import { COL, HUE, HUE_DARK, brush, canvas, clamp, disc, hash, hueMark, rr, smoothPath, sprite as keep, type C2, type Palette } from '../../render/base.ts';

export const DUSK = { night: '#0b3b3a', roof: '#8a4a3c', roofLit: '#c9705a', wall: '#d9b987', wallDark: '#a8824f', beam: '#6e4a22', beamLit: '#a8743a', rope: '#caa468', ropeDark: '#7d5c2c', glow: '#ffd98a', bronze: '#a87436', bronzeLit: '#e6b868', bronzeDark: '#5f3f1c' };

let sprite: HTMLCanvasElement | null = null;
/** Soft round light, cheap enough to use by the hundred. */
export function halo(c: C2, x: number, y: number, r: number, a = .5) {
  if (!sprite) { const [el, q] = canvas(128, 128), g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,226,150,1)'); g.addColorStop(.35, 'rgba(255,205,120,.45)'); g.addColorStop(1, 'rgba(255,190,100,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); sprite = el; }
  const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(sprite, x - r, y - r, r * 2, r * 2); c.globalAlpha = o;
}
export function line(c: C2, w: number, col: string, ...p: number[]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
/** A two-strand rope through points. */
export function rope(c: C2, p: number[], w = .13) {
  c.lineCap = c.lineJoin = 'round'; c.beginPath(); smoothPath(c, p); c.strokeStyle = DUSK.ropeDark; c.lineWidth = w * 1.35; c.stroke(); c.strokeStyle = DUSK.rope; c.lineWidth = w * .8; c.stroke();
  c.setLineDash([.09, .15]); c.strokeStyle = DUSK.ropeDark; c.lineWidth = w * .4; c.stroke(); c.setLineDash([]);
}
/** Paper lantern hanging from (x, y). `s` is its height. `lit` 0..1. */
export function lamp(c: C2, x: number, y: number, s: number, hue: string, lit = 1, tilt = 0, mark = false) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  if (lit > 0) halo(c, 0, s * .6, s * 1.9, .6 * lit);
  const L = Math.round(clamp(lit) * 20) / 20; keep(c, `lamp ${s.toFixed(3)} ${hue} ${L} ${mark}`, -s * .7, -s * .1, s * 1.4, s * 1.45, q => lampBody(q, s, hue, L, mark)); c.restore();
}
function lampBody(c: C2, s: number, hue: string, lit: number, mark: boolean) {
  c.save(); line(c, s * .06, DUSK.ropeDark, 0, 0, 0, s * .2);
  c.beginPath(); c.moveTo(-s * .2, s * .2); c.bezierCurveTo(-s * .56, s * .36, -s * .5, s * .86, -s * .18, s * .98); c.lineTo(s * .18, s * .98); c.bezierCurveTo(s * .5, s * .86, s * .56, s * .36, s * .2, s * .2); c.closePath();
  c.fillStyle = lit > .05 ? HUE[hue] : '#7f8f82'; c.fill();
  c.save(); c.clip(); c.fillStyle = lit > .05 ? HUE_DARK[hue] : '#55685f'; c.globalAlpha *= .75; c.fillRect(-s * .6, 0, s * .32, s * 1.2); c.globalAlpha /= .75;
  if (lit > .05) { const g = c.createRadialGradient(s * .04, s * .62, 0, s * .04, s * .62, s * .42); g.addColorStop(0, 'rgba(255,251,226,.95)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.globalAlpha *= lit; c.fillStyle = g; c.fillRect(-s, 0, s * 2, s * 1.2); c.globalAlpha /= lit; }
  c.strokeStyle = 'rgba(60,30,10,.28)'; c.lineWidth = s * .025; for (const k of [.4, .58, .76]) { c.beginPath(); c.moveTo(-s * .5, s * k); c.quadraticCurveTo(0, s * (k + .07), s * .5, s * k); c.stroke(); }
  c.restore();
  if (mark) hueMark(c, hue, 0, s * .6, s * .26, 'rgba(60,34,14,.72)');
  c.fillStyle = DUSK.bronze; rr(c, -s * .22, s * .13, s * .44, s * .11, s * .04); c.fill(); rr(c, -s * .2, s * .94, s * .4, s * .09, s * .04); c.fill();
  line(c, s * .035, DUSK.rope, 0, s * 1.02, 0, s * 1.2);
  c.restore();
}
/** Sagging line of tiny lamps from a to b. */
export function lampLine(c: C2, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, seed: number, s = .2, t = 0, lit = 1) {
  const at = (f: number) => [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * sag];
  c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i <= 12; i++) { const [x, y] = at(i / 12); c.lineTo(x, y); } c.strokeStyle = DUSK.ropeDark; c.lineWidth = s * .16; c.stroke();
  for (let i = 1; i < n; i++) {
    const [x, y] = at(i / n), q = hash(seed + i * 3.3), f = lit * (.72 + .28 * Math.sin(t * (1 + q) + q * 20));
    halo(c, x, y + s * .55, s * 2.3, .7 * f); c.fillStyle = lit > .05 ? ['#ffdf8c', '#ffb48c', '#fff3cf', '#ffdf8c', '#bfeede'][Math.floor(q * 5)] : '#6f8278'; c.beginPath(); c.ellipse(x, y + s * .55, s * .34, s * .46, 0, 0, 7); c.fill();
  }
}
/** Traces the outline of a bell: (cx, y) is the top of its crown. */
export function bellPath(c: C2 | Path2D, cx: number, y: number, w: number, h: number) {
  const X = (f: number) => cx + f * w, Y = (f: number) => y + f * h;
  c.moveTo(X(-.5), Y(1)); c.bezierCurveTo(X(-.47), Y(.86), X(-.35), Y(.8), X(-.32), Y(.5)); c.bezierCurveTo(X(-.3), Y(.28), X(-.29), Y(.06), X(-.1), Y(.02));
  c.quadraticCurveTo(X(0), Y(-.01), X(.1), Y(.02)); c.bezierCurveTo(X(.29), Y(.06), X(.3), Y(.28), X(.32), Y(.5)); c.bezierCurveTo(X(.35), Y(.8), X(.47), Y(.86), X(.5), Y(1));
  c.quadraticCurveTo(X(0), Y(1.055), X(-.5), Y(1)); c.closePath();
}
/** The bell in full: bronze, engraved bands, a hundred years of weather. `warm` 0..1 is how much light it holds. */
export function drawBell(c: C2, cx: number, y: number, w: number, h: number, warm: number, seed = 5) {
  c.beginPath(); bellPath(c, cx, y, w, h); const g = c.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  g.addColorStop(0, '#54391a'); g.addColorStop(.22, '#94652e'); g.addColorStop(.46, '#d9a856'); g.addColorStop(.56, '#efca80'); g.addColorStop(.7, '#b98140'); g.addColorStop(1, '#5a3c1b'); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  const d = c.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, 'rgba(18,58,54,.62)'); d.addColorStop(.5, 'rgba(18,58,54,.16)'); d.addColorStop(1, 'rgba(60,30,10,.18)'); c.fillStyle = d; c.fillRect(cx - w, y, w * 2, h * 1.1);
  for (let i = 0; i < 90; i++) { const a = hash(seed + i) - .5, b = hash(seed + i * 2.7); c.strokeStyle = i % 3 ? '#fff0c4' : '#3a2410'; c.globalAlpha = .05 + hash(i * 3.3) * .08; c.lineWidth = w * (.002 + hash(i) * .008); c.beginPath(); c.moveTo(cx + a * w, y + b * h); c.quadraticCurveTo(cx + a * w * 1.04, y + b * h + h * .04, cx + a * w * 1.06, y + (b + .09) * h); c.stroke(); }
  c.globalAlpha = 1;
  const band = (f: number, t: number) => { c.strokeStyle = 'rgba(70,42,16,.6)'; c.lineWidth = h * t; c.beginPath(); c.moveTo(cx - w * .5, y + f * h); c.quadraticCurveTo(cx, y + (f + .05) * h, cx + w * .5, y + f * h); c.stroke(); c.strokeStyle = 'rgba(255,232,176,.4)'; c.lineWidth = h * t * .3; c.beginPath(); c.moveTo(cx - w * .5, y + (f - t * .6) * h); c.quadraticCurveTo(cx, y + (f + .05 - t * .6) * h, cx + w * .5, y + (f - t * .6) * h); c.stroke(); };
  band(.2, .012); band(.24, .006); band(.62, .012); band(.66, .006); band(.88, .02);
  c.strokeStyle = 'rgba(70,42,16,.5)'; c.lineWidth = h * .008; for (let i = -6; i <= 6; i++) { const x = cx + Math.sin(i / 6.5 * 1.45) * w * .33, k = Math.cos(i / 6.5 * 1.45); for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(x, y + h * (.445 + (1 - Math.abs(i) / 8) * .03), w * (.006 + j * .009) * (.4 + k), 0, 7); c.stroke(); } }
  if (warm > 0) { const q = c.createRadialGradient(cx, y + h, 0, cx, y + h, h * 1.05); q.addColorStop(0, `rgba(255,226,150,${.75 * warm})`); q.addColorStop(1, 'rgba(255,200,110,0)'); c.fillStyle = q; c.fillRect(cx - w, y - h * .1, w * 2, h * 1.2); }
  c.restore();
}

export interface Look { h: number; wing: [string, string]; ant: number; body: string; scarf: string | null; stout: number; point: number }
const WINGS: [string, string][] = [['#f3d9a0', '#d6ae6b'], ['#ffb9a4', '#d9806c'], ['#a9e4d3', '#5fae9d'], ['#e9c1cf', '#a8667c'], ['#fff0cf', '#d9b987'], ['#c9d98a', '#8ba34f'], ['#ffcf7a', '#d69440']];
/** Each villager is a Wick of their own: size, wings, antennae, scarf. */
export function look(n: number): Look {
  return { h: [2, 1.45, 2.35, 1.2, 1.8, 2.15, 1.6, 1.05][n % 8], wing: WINGS[(n * 3 + 1) % 7], ant: (n * 5 + 1) % 5, body: ['#f6efdc', '#efdcb8', '#e6ead2', '#f3dfd0'][n % 4], scarf: [null, '#cc6257', null, '#4fae9f', '#8d4152', null, '#cfa552'][n % 7], stout: [1, 1.35, .85, 1.2, 1.5, 1, 1.1][(n * 2 + 1) % 7], point: (n * 7) % 3 };
}
export interface VillagerPose { x: number; y: number; h: number; face: number; n: number; walk?: number; joy?: number; shut?: boolean; no?: number; lamp?: number | null; hue?: string }
/** Origin between the feet; `h` is the height to the crown of the head. `lamp` holds a lantern up: 1 low, 2 mid, 3 high. */
export function drawVillager(c: C2, v: VillagerPose, t: number, calm = false) {
  const L = look(v.n), s = v.h / 163, q = calm ? 0 : 1, w = v.walk ?? 0, ph = v.x * 4 + v.n, joy = v.joy ?? 0, bob = Math.sin(t * (1.5 + v.n % 3 * .2) + v.n) * 1.5 * q;
  c.save(); c.translate(v.x, v.y - Math.abs(Math.sin(t * 6 + v.n * 1.3)) * .22 * joy * q); c.scale(v.face * s, s); c.lineCap = c.lineJoin = 'round';
  for (const d of [-1, 1]) { const a = ph + (d > 0 ? Math.PI : 0), fx = d * 10 + Math.cos(a) * 18 * w, fy = -Math.max(0, Math.sin(a)) * 14 * w; c.strokeStyle = d < 0 ? '#9c773b' : '#b98f4a'; c.lineWidth = 6.5; c.beginPath(); c.moveTo(d * 6, -56); c.lineTo((d * 6 + fx) / 2 + 8 * d, -30); c.lineTo(fx, fy - 3); c.stroke(); }
  c.translate(0, bob);
  const flap = joy * Math.sin(t * 16 + v.n) * .35 * q + Math.sin(t * 2 + v.n) * .03 * q;
  for (const [f, d] of [[L.wing[1], .3], [L.wing[0], 0]] as const) {
    c.save(); c.translate(-3, -104); c.rotate(joy * .7 + flap + d); c.fillStyle = f; c.beginPath(); c.moveTo(0, -8);
    if (L.point === 0) { c.bezierCurveTo(-48, -20, -58, 26, -46, 68); c.bezierCurveTo(-30, 60, -10, 46, 2, 30); }
    else if (L.point === 1) { c.bezierCurveTo(-60, -30, -70, 40, -34, 58); c.bezierCurveTo(-14, 64, -4, 46, 2, 30); }
    else { c.bezierCurveTo(-34, -30, -60, 4, -52, 20); c.bezierCurveTo(-60, 40, -44, 78, -22, 66); c.bezierCurveTo(-8, 58, 0, 44, 2, 30); }
    c.closePath(); c.fill(); c.strokeStyle = 'rgba(90,60,20,.3)'; c.lineWidth = 1.8; c.beginPath(); for (const k of [0, 1, 2]) { c.moveTo(-4, 2 + k * 4); c.quadraticCurveTo(-24, 4 + k * 14, -40 + k * 8, 30 + k * 10); } c.stroke();
    if (L.point === 1) disc(c, -40, 26, 7, 'rgba(255,255,255,.4)'); c.restore();
  }
  const b = L.stout; c.fillStyle = L.body; c.beginPath(); c.moveTo(-11 * b, -110); c.quadraticCurveTo(2, -122, 13 * b, -110); c.quadraticCurveTo(18 * b, -80, 12 * b, -54); c.quadraticCurveTo(2, -46, -9 * b, -54); c.quadraticCurveTo(-16 * b, -80, -11 * b, -110); c.fill();
  c.fillStyle = 'rgba(120,90,40,.25)'; c.beginPath(); c.moveTo(-11 * b, -110); c.quadraticCurveTo(-16 * b, -80, -9 * b, -54); c.quadraticCurveTo(-4, -49, 0, -50); c.quadraticCurveTo(-6 * b, -80, -2, -115); c.fill();
  if (L.scarf) { c.strokeStyle = L.scarf; c.lineWidth = 9; c.beginPath(); c.moveTo(-9 * b, -110); c.quadraticCurveTo(2, -102, 12 * b, -110); c.moveTo(-8 * b, -108); c.lineTo(-16 * b - w * 10, -86 + Math.sin(t * 3 + v.n) * 3 * q); c.stroke(); }
  if (v.lamp) { const ay = v.lamp === 3 ? -172 : v.lamp === 2 ? -104 : -44; c.strokeStyle = '#b98f4a'; c.lineWidth = 5.5; c.beginPath(); c.moveTo(8, -96); c.lineTo(28, (-96 + ay) / 2 - 6); c.lineTo(48, ay); c.stroke(); c.save(); c.translate(48, ay); c.scale(1 / s, 1 / s); lamp(c, 0, 0, .62, v.hue ?? 'yellow', 1, Math.sin(t * 2 + v.n) * .08 * q); c.restore(); }
  c.save(); c.translate(8, -138); c.rotate((v.no ? Math.sin(t * 13) * .3 : 0) + Math.sin(t * .9 + v.n * 2) * .05 * q);
  c.strokeStyle = '#b98f4a'; c.lineWidth = 4.2; const aw = Math.sin(t * 1.9 + v.n) * 3 * q; c.beginPath();
  if (L.ant === 0) { c.moveTo(-8, -22); c.quadraticCurveTo(-16 + aw, -40, -32 + aw, -38); c.moveTo(6, -22); c.quadraticCurveTo(8 + aw, -42, 22 + aw, -42); }
  else if (L.ant === 1) { for (const d of [-1, 1]) { c.moveTo(d * 8, -22); c.quadraticCurveTo(d * 10 + aw, -44, d * 22 + aw, -46); c.quadraticCurveTo(d * 32 + aw, -44, d * 26 + aw, -36); } }
  else if (L.ant === 2) { for (const d of [-1, 1]) { c.moveTo(d * 9, -20); c.lineTo(d * 18 + aw, -50); } }
  else if (L.ant === 3) { c.moveTo(0, -24); c.quadraticCurveTo(-6 + aw, -46, 12 + aw, -52); }
  else for (const d of [-1, 1]) { c.moveTo(d * 9, -20); c.lineTo(d * 20 + aw, -46); for (const k of [.4, .65, .9]) { c.moveTo(d * (9 + 11 * k) + aw * k, -20 - 26 * k); c.lineTo(d * (20 + 9 * k) + aw * k, -22 - 24 * k); } }
  c.stroke(); if (L.ant === 2) for (const d of [-1, 1]) disc(c, d * 18 + aw, -51, 5, COL.coral); if (L.ant === 3) disc(c, 12 + aw, -53, 6, COL.yellow);
  disc(c, 0, 0, 25, '#b98f4a'); disc(c, 3, 0, 18.5, COL.yellow);
  const shut = v.shut || (!calm && (t + v.n * 1.7) % (3.9 + v.n % 3) < .13);
  if (joy > .3) { c.fillStyle = '#e9bd62'; c.beginPath(); c.arc(3, 0, 18.5, 0, 7); c.fill(); c.strokeStyle = '#8a5a25'; c.lineWidth = 3.5; c.beginPath(); c.arc(3, 6, 12, Math.PI + .4, -.4); c.stroke(); }
  else if (shut) { c.fillStyle = '#d6ae6b'; c.beginPath(); c.arc(3, 0, 18.5, 0, 7); c.fill(); c.strokeStyle = '#8a5a25'; c.lineWidth = 3; c.beginPath(); c.arc(3, -5, 13, .5, 2.6); c.stroke(); }
  else disc(c, 6, Math.sin(t * .7 + v.n) * 2, 8, '#fffbe8');
  c.restore(); c.restore();
}
/** Pom's people: horn-headed, ribbon-tailed, every colour of dusk. */
export function drawFolk(c: C2, x: number, y: number, h: number, face: number, n: number, t: number, walk = 0, joy = 0) {
  const [a, b, d] = [['#ff8f7d', '#c9574c', '#ffc2b0'], ['#e9a0b4', '#a8667c', '#ffd9e2'], ['#f0b46a', '#b87a34', '#ffe0b0'], ['#9fcfb8', '#5b9a84', '#d9f4e6'], ['#c79ad0', '#83608e', '#ecd5f0']][n % 5], ph = x * 5 + n;
  c.save(); c.translate(x, y - Math.abs(Math.sin(t * 6.5 + n)) * .2 * joy - Math.abs(Math.sin(ph)) * .05 * walk); c.scale(face * h / 118, h / 118); c.lineCap = 'round'; c.strokeStyle = b;
  for (let i = 0; i < 2 + n % 2; i++) { const w = Math.sin(t * 2.4 + i + n) * 6; c.lineWidth = 8 - i; c.beginPath(); c.moveTo(-26, -34 - i * 9); c.bezierCurveTo(-46, -42 - i * 9 - w, -44 - i * 8, -26 - i * 22, -64 - i * 8, -12 - i * 22 + w); c.stroke(); }
  for (const s of [-1, 1]) { c.fillStyle = '#6e2b30'; c.beginPath(); c.ellipse(s * 14 + Math.cos(ph + (s > 0 ? 3.14 : 0)) * 9 * walk, -4, 12, 6, 0, 0, 7); c.fill(); }
  c.fillStyle = a; c.beginPath(); c.moveTo(-36, -34); c.bezierCurveTo(-36, -64, -14, -78, 0, -78); c.bezierCurveTo(20, -76, 38, -58, 36, -32); c.bezierCurveTo(34, -8, 18, -2, 0, -2); c.bezierCurveTo(-18, -2, -36, -8, -36, -34); c.fill();
  c.fillStyle = b; c.globalAlpha *= .7; c.beginPath(); c.moveTo(-36, -34); c.bezierCurveTo(-36, -8, -18, -2, 0, -2); c.bezierCurveTo(14, -2, 26, -6, 32, -18); c.bezierCurveTo(8, -10, -20, -14, -30, -54); c.fill(); c.globalAlpha /= .7;
  c.save(); c.translate(0, -66); c.rotate(-joy * .35 + Math.sin(t * 1.4 + n) * .06); c.fillStyle = a; c.beginPath(); c.moveTo(-14, -4); c.bezierCurveTo(-12, -32, 4, -40, 30, -60); c.lineTo(56, -22); c.bezierCurveTo(34, -16, 20, -14, 14, -2); c.fill();
  c.translate(43, -41); c.rotate(-.63); c.fillStyle = d; c.beginPath(); c.ellipse(0, 0, 13, 25, 0, 0, 7); c.fill(); c.fillStyle = '#7a2b32'; c.beginPath(); c.ellipse(1, 0, 8, 17, 0, 0, 7); c.fill(); c.restore(); c.restore();
}

/** Lantern-village house. (x, y) top left of the box it fills. */
export function drawHouse(c: C2, x: number, y: number, w: number, h: number, seed: number, lit: number, t: number) {
  c.save(); c.translate(x, y); keep(c, `house ${w} ${h} ${seed}`, -.6, -.4, w + 1.2, h + 1, q => house(q, 0, 0, w, h, seed), true); c.restore(); const ry = y + h * .34;
  void t; if (lit > 0) halo(c, x + w / 2, ry + (y + h - ry) * .45, w * .6, .3 * lit);
}
function house(c: C2, x: number, y: number, w: number, h: number, seed: number) {
  const g = y + h, wx = x + w * .1, ww = w * .8, ry = y + h * .34, st = Math.floor(seed) % 3, wall = st === 1 ? '#c98f72' : st === 2 ? '#9db58f' : DUSK.wall, dark = st === 1 ? '#94604a' : st === 2 ? '#6c8a69' : DUSK.wallDark;
  for (const k of [.16, .84]) line(c, .2, DUSK.beam, x + w * k, ry, x + w * k, g + .2);
  rr(c, wx, ry - .2, ww, g - ry + .2 - .5, .3); c.fillStyle = wall; c.fill(); c.save(); c.clip(); c.fillStyle = dark; c.fillRect(wx, ry - 1, ww * .22, h); c.restore(); rr(c, wx, ry - .2, ww, g - ry - .3, .3); brush(c, wx, ry, ww, g - ry, seed, '#fff', '#5a3010', 46);
  c.fillStyle = DUSK.beam; rr(c, x + w * .04, g - .62, w * .92, .24, .1); c.fill();
  // drooping shell-shaped roof
  c.beginPath(); c.moveTo(x - .3, ry + .25); c.bezierCurveTo(x + w * .16, ry - .1, x + w * (.3 + st * .06), y + .5, x + w * (.42 + st * .08), y); c.bezierCurveTo(x + w * (.6 + st * .05), y + .6, x + w * .84, ry - .15, x + w + .3, ry + .25); c.quadraticCurveTo(x + w / 2, ry - .25, x - .3, ry + .25); c.fillStyle = [DUSK.roof, '#3f6f66', '#7c4c62'][st]; c.fill();
  c.save(); c.clip(); c.strokeStyle = ['#c9705a', '#7fb5a2', '#b98098'][st]; c.globalAlpha *= .55; c.lineWidth = .07; for (let j = 0; j < 7; j++) for (let i = -1; i < w * 1.6; i++) { c.beginPath(); c.arc(x + i * .8 + (j % 2) * .4, y + j * h * .06 + .2, .4, .3, 2.84); c.stroke(); } c.restore();
}
export function windowGlow(c: C2, x: number, y: number, r: number, lit: number, shape = 0) {
  const p = (q: number) => { c.beginPath(); if (shape === 0) c.arc(x, y, r + q, 0, 7); else c.roundRect(x - r - q, y - r * 1.2 - q, (r + q) * 2, (r * 1.2 + q) * 2, r * .5); };
  if (lit > 0) halo(c, x, y, r * 3, .55 * lit); p(.12); c.fillStyle = DUSK.beam; c.fill(); p(0); c.fillStyle = lit > .05 ? '#ffe7a8' : '#2c4a42'; c.fill();
  line(c, .07, DUSK.beam, x - r, y, x + r, y); line(c, .07, DUSK.beam, x, y - r, x, y + r);
}

/** What someone is blinking: a paper cloud of small pictures. Items: 'n1' 'n2' 'n3' lantern held low, mid, high; a hue is a pail; others are signs. */
export function cloud(c: C2, x: number, y: number, items: string[], t: number, done = 0) {
  const n = items.length, w = n * 1.05 + .5, now = Math.floor(t * 1.4) % (n + 1);
  c.save(); c.translate(x - w / 2, y - 1.5); rr(c, 0, 0, w, 1.4, .5); c.fillStyle = '#fff6dc'; c.fill(); c.beginPath(); c.moveTo(w / 2 - .22, 1.35); c.lineTo(w / 2, 1.8); c.lineTo(w / 2 + .22, 1.35); c.fill();
  items.forEach((k, i) => {
    const px = .78 + i * 1.05, py = .7, sc = i === now ? 1.12 : 1; c.save(); c.translate(px, py); c.scale(sc, sc); if (i < done) c.globalAlpha *= .3;
    if (k[0] === 'n') { const l = +k[1]; line(c, .05, 'rgba(90,60,20,.35)', -.36, .5, .36, .5); line(c, .08, '#b98f4a', -.2, .5, -.2, -.42); const yy = [0, .16, -.1, -.4][l]; line(c, .06, '#b98f4a', -.2, yy, .14, yy); disc(c, .16, yy + .16, .17, COL.amber); disc(c, .16, yy + .16, .09, '#fffbe8'); }
    else if (HUE[k]) { c.beginPath(); c.moveTo(-.34, -.22); c.lineTo(.34, -.22); c.lineTo(.24, .4); c.lineTo(-.24, .4); c.closePath(); c.fillStyle = HUE_DARK[k]; c.fill(); hueMark(c, k, 0, .1, .22, '#fff6dc'); c.strokeStyle = DUSK.beam; c.lineWidth = .06; c.beginPath(); c.arc(0, -.22, .3, Math.PI, 0); c.stroke(); }
    else if (k === 'tap') { for (let i = 0; i < 5; i++) disc(c, Math.cos(i * 1.257) * .3, Math.sin(i * 1.257) * .3, .13, '#a87436'); disc(c, 0, 0, .28, '#a87436'); disc(c, 0, 0, .12, '#fff3cf'); }
    else if (k === 'drop') { c.fillStyle = '#4a9aa8'; c.beginPath(); c.moveTo(0, -.42); c.bezierCurveTo(.4, .1, .26, .42, 0, .42); c.bezierCurveTo(-.26, .42, -.4, .1, 0, -.42); c.fill(); }
    else if (k === 'shake') for (const d of [-1, 0, 1]) { c.strokeStyle = '#cc6257'; c.lineWidth = .08; c.beginPath(); c.moveTo(d * .24 - .05, -.35); c.quadraticCurveTo(d * .24 + .14, -.1, d * .24, .05); c.quadraticCurveTo(d * .24 - .14, .2, d * .24 + .05, .38); c.stroke(); }
    else if (k === 'dance') { disc(c, 0, -.28, .13, '#b98f4a'); c.strokeStyle = '#b98f4a'; c.lineWidth = .09; c.beginPath(); c.moveTo(0, -.12); c.lineTo(0, .16); c.lineTo(-.2, .42); c.moveTo(0, .16); c.lineTo(.26, .3); c.moveTo(-.3, -.2); c.lineTo(0, 0); c.lineTo(.3, -.24); c.stroke(); }
    else if (k === 'heart') { c.fillStyle = COL.coralDark; c.beginPath(); c.moveTo(0, .4); c.bezierCurveTo(-.7, -.05, -.32, -.6, 0, -.18); c.bezierCurveTo(.32, -.6, .7, -.05, 0, .4); c.fill(); }
    else if (k === 'dark') { disc(c, 0, 0, .4, '#1c4248'); lamp(c, 0, -.34, .58, 'cream', 0); }
    else if (k === 'both') for (const d of [-1, 1]) { c.fillStyle = d < 0 ? COL.coral : COL.amber; c.beginPath(); c.arc(d * .18, 0, .24, 0, 7); c.fill(); }
    c.restore();
  });
  c.restore();
}

/** Scenery behind every room of the Bell: Wick's village at golden dusk, and the bell coming nearer. */
export function village(c: C2, layer: 0 | 1 | 2, w: number, h: number, pal: Palette, ground: (x: number) => number, room: number) {
  const near = clamp((room - 1) / 5), tiny = (x: number, y: number, r: number, k: number) => { halo(c, x, y, r * 4.5, .75); disc(c, x, y, r, ['#ffe7a8', '#ffcf8a', '#fff6dc'][k % 3]); };
  if (layer === 0 && room < 4) {                               // the bell on its frame, far off
    const s = [2.9, 5, 7.6][room - 1] ?? 5, bx = w * (.62 - near * .1), by = ground(bx) - s * .82, col = '#a98a4e';
    c.globalAlpha = .9; c.fillStyle = col;
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(bx + d * s * (.7 + (h - by) / s * .16), h); c.lineTo(bx + d * s * .56, by - s * .16); c.lineTo(bx + d * s * .46, by - s * .16); c.lineTo(bx + d * s * (.52 + (h - by) / s * .16), h); c.fill(); }
    c.fillRect(bx - s * .7, by - s * .2, s * 1.4, s * .07);
    c.beginPath(); bellPath(c, bx, by - s * .1, s * .86, s * .84); const g = c.createLinearGradient(bx - s * .4, 0, bx + s * .4, 0); g.addColorStop(0, '#8f7a48'); g.addColorStop(.6, '#dcb765'); g.addColorStop(1, '#9a7f48'); c.fillStyle = g; c.fill();
    for (let k = 0; k < 7; k++) { const a = (k / 6 - .5) * 2; lampLine(c, bx + a * s * .6, by - s * .15, bx + a * s * (.36 + (k % 2) * .5), by + s * (.45 + (k % 3) * .22), s * .06, 5 + room * 2, k * 9, .1 + near * .09); }
    c.globalAlpha = 1;
  }
  const n = [w / 1.7, w / 2.4, w / 5][layer];
  for (let i = 0; i < n; i++) {
    const s = [.42, .85, 1.7][layer] * (.8 + hash(i * 7 + layer) * .5), x = (i + hash(i * 3 + layer * 5)) * [1.7, 2.4, 5][layer], y = ground(x) + s * .5, tall = 1 + hash(i * 11 + layer) * .8;
    c.fillStyle = pal.hills[layer]; c.beginPath(); c.moveTo(x - s * .5, y + s); c.lineTo(x - s * .5, y - s * tall * .6); c.lineTo(x - s * .8, y - s * tall * .52); c.bezierCurveTo(x - s * .5, y - s * tall * .72, x - s * .42, y - s * tall * 1.02, x - s * .06, y - s * tall * 1.04); c.lineTo(x, y - s * tall * 1.22); c.lineTo(x + s * .06, y - s * tall * 1.04); c.bezierCurveTo(x + s * .42, y - s * tall * 1.02, x + s * .5, y - s * tall * .72, x + s * .8, y - s * tall * .52); c.lineTo(x + s * .5, y - s * tall * .6); c.lineTo(x + s * .5, y + s); c.fill();
    for (let k = 0; k < 2; k++) if (hash(i * 5 + k + layer) > .25) { const wx = x + (k - .5) * s * .4, wy = y - s * tall * (.15 + hash(i + k) * .22); halo(c, wx, wy, s * .5, .8); c.fillStyle = '#ffe2a0'; rr(c, wx - s * .08, wy - s * .1, s * .16, s * .22, s * .06); c.fill(); }
    if (hash(i * 13 + layer) > .35) { const x2 = x + [2.6, 4, 7][layer] * (.7 + hash(i) * .5); lampLine(c, x, y - s * tall * 1.2, x2, ground(x2) - s * .8, s * .6, 7 + Math.floor(hash(i * 2) * 5), i * 7 + layer, [.11, .17, .26][layer]); }
  }
  for (let i = 0; i < w * 2.2; i++) { const x = hash(i * 2.3 + layer * 7) * w, y = ground(x) + .3 + hash(i * 5.9) * [2.2, 2.4, 1.5][layer]; tiny(x, y, [.028, .045, .06][layer], i); }
}
