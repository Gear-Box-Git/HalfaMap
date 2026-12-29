/** Fur, and the creatures made of it. Shared by every picture in the Den. */
import { COL, clamp, disc, halo, hash, hueMark, sprite, type C2, type RC } from '../../render/base.ts';

/** Smooth curve through points, sampled finely: used both to fill and to grow tufts on. */
export function curve(p: number[], per = 5, close = false): number[] {
  const n = p.length / 2, out: number[] = [], at = (i: number, k: number) => p[(close ? (i + n) % n : clamp(i, 0, n - 1)) * 2 + k];
  for (let i = 0; i < (close ? n : n - 1); i++) for (let j = 0; j < per; j++) {
    const t = j / per; for (const k of [0, 1]) { const a = at(i - 1, k), b = at(i, k), c = at(i + 1, k), d = at(i + 2, k); out.push(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); }
  }
  if (!close) out.push(p[2 * n - 2], p[2 * n - 1]);
  return out;
}
export interface Fur { base?: string; light?: string; dark?: string; rim?: string; hairs?: number; tuft?: number; seed?: number; bristle?: number; hang?: boolean }
/** Paint a furry shape from a finely sampled outline. */
export function fur(c: C2, q: number[], o: Fur = {}) {
  const base = o.base ?? COL.plum, light = o.light ?? '#8d4152', dark = o.dark ?? COL.plumDark, seed = o.seed ?? 1, tuft = o.tuft ?? .22;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < q.length; i += 2) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]); }
  // the same shape again and again is copied; one that is moving is drawn
  let sum = 0; for (let i = 0; i < q.length; i += 2) sum = (sum * 31 + Math.round((q[i] - x0) * 500) * 7 + Math.round((q[i + 1] - y0) * 500)) % 1000000007;
  const m = tuft * 2.4 * (1 + (o.bristle ?? 0)); c.save(); c.translate(x0, y0); sprite(c, `fur ${sum} ${q.length} ${base}${light}${dark}${o.rim} ${seed} ${tuft} ${o.hairs} ${o.bristle}`, -m, -m, x1 - x0 + m * 2, y1 - y0 + m * 2, d => pelt(d, q.map((n, i) => n - (i % 2 ? y0 : x0)), o, x1 - x0, y1 - y0)); c.restore(); c.globalAlpha = 1;
}
function pelt(c: C2, q: number[], o: Fur, x1: number, y1: number) {
  const base = o.base ?? COL.plum, light = o.light ?? '#8d4152', dark = o.dark ?? COL.plumDark, seed = o.seed ?? 1, tuft = o.tuft ?? .22, x0 = 0, y0 = 0;
  const P = new Path2D(); P.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) P.lineTo(q[i], q[i + 1]); P.closePath();
  // tufts along the outline first, so the body covers their roots
  c.lineCap = 'round'; let run = 0, k = 0; const gap = tuft * .62, B = o.bristle ?? 0;
  c.fillStyle = base; c.beginPath();
  for (let i = 0; i + 3 < q.length; i += 2) {
    const dx = q[i + 2] - q[i], dy = q[i + 3] - q[i + 1], d = Math.hypot(dx, dy); if (d < 1e-5) continue; const back = run; run += d; let far = gap - back;
    const ux = dx / d, uy = dy / d;
    for (; run > gap; run -= gap, far += gap) {                                    // little curved locks that lie along the body, or stand up when it bristles
      k++; const l = tuft * (.45 + hash(k * 3.3 + seed) * .75) * (1 + B), s = (.75 + hash(k + seed) * .5) * (1 - B * .8), px = q[i] + ux * far - uy * tuft * .1, py = q[i + 1] + uy * far + ux * tuft * .1, w = tuft * .5;
      c.moveTo(px - ux * w, py - uy * w); c.quadraticCurveTo(px + uy * l * .7, py - ux * l * .7, px + uy * l + ux * l * s, py - ux * l + uy * l * s); c.quadraticCurveTo(px + uy * l * .3 + ux * w, py - ux * l * .3 + uy * w, px + ux * w, py + uy * w);
    }
  }
  c.fill();
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, light); g.addColorStop(.3, base); g.addColorStop(1, dark); c.fillStyle = g; c.fill(P);
  c.save(); c.clip(P);
  const w = x1 - x0, h = y1 - y0, L = tuft * 1.7;
  for (const [col, off] of [[light, 0], [dark, 7]] as const) {
    c.strokeStyle = col; c.globalAlpha = .4; c.lineWidth = tuft * .2; c.beginPath();
    for (let i = off; i < (o.hairs ?? 60); i += 2) { const x = x0 + hash(i * 1.7 + seed) * w, y = y0 + hash(i * 3.1 + seed + off) * h, b = (hash(i * 5.3) - .5) * L * .7; c.moveTo(x, y); c.quadraticCurveTo(x + b * .2, y + L * .6, x + b, y + L); }
    c.stroke();
  }
  if (o.rim !== '') { c.globalAlpha = .55; c.strokeStyle = o.rim ?? '#b9606a'; c.lineWidth = tuft * .5; c.stroke(P); }
  c.restore(); c.globalAlpha = 1;
}
/** A tapering tail or limb: outline around a cubic from (ax, ay) to (dx, dy). */
export function limb(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number, w: (t: number) => number, n = 18): number[] {
  const L: number[] = [], R: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * u * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t * t * t * dx, y = u * u * u * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t * t * t * dy;
    const vx = 3 * u * u * (bx - ax) + 6 * u * t * (cx - bx) + 3 * t * t * (dx - cx), vy = 3 * u * u * (by - ay) + 6 * u * t * (cy - by) + 3 * t * t * (dy - cy), d = Math.hypot(vx, vy) || 1, r = w(t);
    L.push(x + vy / d * r, y - vx / d * r); R.unshift(x - vy / d * r, y + vx / d * r);
  }
  return [...L, ...R];               // out along one side and home along the other
}

export interface PupPose { x: number; y: number; s?: number; face?: number; walk?: number; hue?: string; mood?: 'awake' | 'stare' | 'asleep' | 'tilt' | 'joy'; seed?: number }
/** A small lost grumbling: all ears and eyes. (x, y) is between its feet. */
export function drawPup(c: C2, p: PupPose, r: RC) {
  const s = p.s ?? 1, t = r.t + (p.seed ?? 0) * 1.7, still = r.calm ? 0 : 1, asleep = p.mood === 'asleep', walk = p.walk ?? 0;
  c.save(); c.translate(p.x, p.y); c.scale((p.face ?? 1) * s, s);
  const hop = Math.abs(Math.sin(t * 9)) * .09 * walk + (p.mood === 'joy' ? Math.abs(Math.sin(t * 6)) * .22 : 0), br = Math.sin(t * (asleep ? 1.6 : 3)) * .02 * still;
  c.strokeStyle = COL.plumDark; c.lineCap = 'round'; c.lineWidth = .15;
  if (!asleep) for (const k of [-1, 1]) { const q = Math.sin(t * 9 + k * 1.6) * .1 * walk; c.beginPath(); c.moveTo(k * .17, -.2 - hop); c.lineTo(k * .18 + q, -.05); c.stroke(); }
  c.translate(0, -hop); if (p.mood === 'tilt') c.rotate(-.2); c.scale(1 + br, (asleep ? .74 : 1) - br);
  // tail, ears, body
  c.strokeStyle = COL.plumLight; c.lineWidth = .17; c.beginPath(); c.moveTo(-.35, -.25); c.quadraticCurveTo(-.7, -.2 + Math.sin(t * 5) * .1 * still, -.68, -.55 + Math.sin(t * 5) * .12 * still); c.stroke();
  const ear = asleep ? .16 : p.mood === 'stare' ? -.1 : Math.sin(t * 2.3) * .04 * still;
  for (const k of [-1, 1]) { c.fillStyle = COL.plumLight; c.beginPath(); c.moveTo(k * .12, -.78); c.quadraticCurveTo(k * .32, -1.18 + ear, k * .46, -1.16 + ear * 2); c.quadraticCurveTo(k * .5, -.85, k * .38, -.6); c.fill(); c.fillStyle = '#c9707a'; c.beginPath(); c.moveTo(k * .24, -.8); c.quadraticCurveTo(k * .34, -1.02 + ear, k * .42, -1.02 + ear * 2); c.quadraticCurveTo(k * .42, -.84, k * .35, -.68); c.fill(); }
  const q: number[] = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; q.push(Math.sin(a) * .47, -.45 - Math.cos(a) * .43); }
  fur(c, q, { base: '#a8505f', light: '#d98a84', dark: '#6b2735', tuft: .1, hairs: 30, seed: p.seed ?? 1, rim: '#e09a92' });
  // face
  for (const k of [-1, 1]) {
    const ex = .1 + k * .17, ey = -.55;
    if (asleep || p.mood === 'joy') { c.strokeStyle = COL.yellow; c.lineWidth = .05; c.beginPath(); if (p.mood === 'joy') c.arc(ex, ey + .05, .085, 3.5, 5.9); else c.arc(ex, ey - .02, .085, .4, 2.7); c.stroke(); }
    else { const R = p.mood === 'stare' ? .135 : .115, shut = !r.calm && (t * .37 + (p.seed ?? 0)) % 1.4 < .035; c.fillStyle = COL.yellow; c.beginPath(); c.ellipse(ex, ey, R, shut ? .02 : R, 0, 0, 7); c.fill(); if (!shut) { disc(c, ex + .03, ey + (p.mood === 'stare' ? -.03 : 0), R * .52, COL.ink); disc(c, ex - .01, ey - .045, R * .24, '#fff'); } }
  }
  c.strokeStyle = COL.plumDark; c.lineWidth = .04; c.beginPath(); if (p.mood === 'tilt') c.arc(.12, -.34, .04, 0, 7); else c.arc(.1, -.4, .07, .5, 2.6); c.stroke();
  // a scrap of dyed wool round its neck, in the colour of its bed
  if (p.hue) { const H = { teal: '#7fe0cf', yellow: '#ffdf8c', coral: '#ff8f7d', cream: '#f6efdc' }[p.hue] ?? '#fff'; c.strokeStyle = H; c.lineWidth = .15; c.beginPath(); c.moveTo(-.4, -.27); c.quadraticCurveTo(0, -.09, .42, -.27); c.stroke(); disc(c, .02, -.12, .2, H); hueMark(c, p.hue, .02, -.12, .17, 'rgba(40,14,20,.8)'); }
  c.restore();
}

export interface WearyPose { lid: number; look?: number; mouth?: 'sad' | 'yawn' | 'smile' | 'flat'; mood?: number; patches?: (c: C2) => void }
/** The Grumble as it really is: huge, soft, and worn out. `lid` 0 wide awake … 1 asleep. */
export function drawWeary(c: C2, v: { x: number; y: number; w: number; h: number }, r: RC, o: WearyPose) {
  const { x, y, w, h } = v, br = r.calm ? 0 : Math.sin(r.t * 1.1) * .012, lid = clamp(o.lid);
  c.save(); c.translate(x + w / 2, y + h); c.scale(1, 1 + br); c.translate(-x - w / 2, -y - h);
  halo(c, x + w / 2, y + h * .4, w * .8, 'rgba(255,190,140,.6)', 'rgba(255,190,140,0)');
  const P = [0, 1.02, .005, .8, .035, .58, .085, .38, .13, .22, .115, .02, .14, -.02, .24, .075, .34, .07, .5, .045, .66, .07, .76, .075, .86, -.02, .885, .02, .87, .22, .915, .38, .965, .58, .995, .8, 1, 1.02].map((n, i) => i % 2 ? y + n * h : x + n * w);
  fur(c, curve(P, 7), { tuft: h * .03, hairs: 260, seed: 21 });
  for (const s of [-1, 1]) { const ex = x + w * (.5 + s * .345); c.fillStyle = '#c9707a'; c.globalAlpha = .75; c.beginPath(); c.moveTo(ex - w * .045, y + h * .16); c.quadraticCurveTo(ex - w * .01, y + h * .05, ex + s * w * .012, y + h * .04); c.quadraticCurveTo(ex + w * .04, y + h * .09, ex + w * .04, y + h * .15); c.fill(); c.globalAlpha = 1; }
  // paler muzzle, heavy eyes, the bags of a hundred bad nights
  c.fillStyle = 'rgba(217,144,128,.16)'; c.beginPath(); c.ellipse(x + w / 2, y + h * .49, w * .2, h * .13, 0, 0, 7); c.fill();
  const R = w * .062;
  for (const s of [-1, 1]) {
    const ex = x + w * (.5 + s * .145), ey = y + h * .33;
    c.fillStyle = 'rgba(30,8,18,.45)'; c.beginPath(); c.ellipse(ex, ey + R * .55, R * 1.35, R * 1.25, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(201,112,122,.6)'; c.lineCap = 'round'; c.lineWidth = R * .11; for (const k of [1.45, 1.8]) { c.beginPath(); c.arc(ex, ey + R * (k - 1.35), R * 1.12, .55, 2.6); c.stroke(); }
    c.save(); c.beginPath(); c.arc(ex, ey, R, 0, 7); c.clip(); c.fillStyle = COL.yellow; c.fillRect(ex - R, ey - R, R * 2, R * 2); c.strokeStyle = 'rgba(255,143,125,.75)'; c.lineWidth = R * .05; for (let k = 0; k < 6; k++) { const a = k * 1.05 + s; c.beginPath(); c.moveTo(ex + Math.cos(a) * R, ey + Math.sin(a) * R); c.quadraticCurveTo(ex + Math.cos(a + .2) * R * .8, ey + Math.sin(a + .2) * R * .8, ex + Math.cos(a) * R * .62, ey + Math.sin(a) * R * .62); c.stroke(); }
    disc(c, ex + (o.look ?? 0) * R * .38, ey + R * .16, R * .46, COL.ink); disc(c, ex + (o.look ?? 0) * R * .38 - R * .16, ey, R * .14, '#fff');
    const L = ey - R + 2 * R * lid; c.fillStyle = '#6b2735'; c.beginPath(); c.moveTo(ex - R * 1.1, ey - R * 1.2); c.lineTo(ex + R * 1.1, ey - R * 1.2); c.lineTo(ex + R * 1.1, L + s * R * .12); c.quadraticCurveTo(ex, L + R * .28 * (1 - lid) + R * .1, ex - R * 1.1, L - s * R * .12); c.fill(); c.restore();
    if (lid > .9) { c.strokeStyle = COL.yellow; c.globalAlpha = .9; c.lineWidth = R * .2; c.beginPath(); c.arc(ex, ey - R * .25, R * .85, .45, 2.7); c.stroke(); c.globalAlpha = 1; }
    c.strokeStyle = '#8d4152'; c.lineWidth = R * .34; c.beginPath(); c.moveTo(ex - R * .9, ey - R * (1.45 - (s < 0 ? 0 : .35) * (1 - lid))); c.lineTo(ex + R * .9, ey - R * (1.45 - (s < 0 ? .35 : 0) * (1 - lid))); c.stroke();
  }
  const mx = x + w / 2, my = y + h * .5, m = o.mouth ?? 'sad'; c.strokeStyle = COL.plumDark; c.lineWidth = w * .013; c.lineCap = 'round';
  c.fillStyle = COL.plumDark; c.beginPath(); c.ellipse(mx, my - h * .05, w * .026, h * .017, 0, 0, 7); c.fill();
  c.beginPath(); if (m === 'yawn') { c.ellipse(mx, my + h * .045, w * .055, h * .055, 0, 0, 7); c.fill(); c.fillStyle = COL.coralDark; c.beginPath(); c.ellipse(mx, my + h * .075, w * .036, h * .022, 0, 0, 7); c.fill(); } else { if (m === 'smile') c.arc(mx, my - h * .02, w * .06, .5, 2.64); else if (m === 'flat') { c.moveTo(mx - w * .04, my + h * .02); c.lineTo(mx + w * .04, my + h * .02); } else c.arc(mx, my + h * .07, w * .055, 3.75, 5.67); c.stroke(); }
  o.patches?.(c);
  c.restore();
}

export interface RidePose { x: number; y: number; w: number; f: number; lie: number; awake: number; tilt: number; air: number; fall: number; run: number; sp: number; sing: number; got: string[] }
/** The Grumble as nobody has seen it in years: awake, rested, and galloping. (x, y) is the left of its broad back. */
export function drawRide(c: C2, v: RidePose, r: RC) {
  const HU: Record<string, string> = { teal: '#7fe0cf', yellow: '#ffdf8c', coral: '#ff8f7d', bell: '#ffe9b0' };
  const G = 3.4 - 2 * v.lie, up = v.air > 0 || v.fall > 0, go = clamp(v.sp / 4), ph = v.run * 1.35, breath = r.calm ? 0 : Math.sin(r.t * 1.8) * .05 * v.lie, asleep = v.awake < .5;
  c.save(); c.translate(v.x + v.w / 2, v.y); c.scale(v.f, 1);
  // a warm bloom behind it, brighter with every lantern
  c.globalAlpha = .4 + v.got.length * .024; halo(c, 0, .5, 9, 'rgb(255,200,140)', 'rgba(255,200,140,0)'); c.globalAlpha = 1;
  const rot = v.lie > .5 ? 0 : v.tilt * .035 - (v.air ? .05 : 0) + (v.fall ? .16 * Math.sin(v.fall * 6) : 0) + Math.sin(ph) * .018 * go; c.rotate(rot);
  const leg = (hx: number, hy: number, k: number, far: boolean) => {
    const a = ph + k, sw = go * (up ? 0 : 1), px = hx + (up ? (hx > 0 ? 1.7 : -1.7) : Math.cos(a) * 1.35 * sw) + (v.lie > .3 ? .5 : 0), py = up ? 2.5 + (hx > 0 ? -.3 : .3) : G - .42 - Math.max(0, Math.sin(a)) * .95 * sw, kx = (hx + px) / 2 + (hx > 0 ? -.35 : .45), ky = (hy + py) / 2;
    if (v.lie < .45) fur(c, limb(hx, hy, kx, ky, kx, ky + .4, px, py, t => .92 - t * .38, 9), { base: far ? '#4a1a25' : '#6b2735', light: far ? '#5a1f2a' : '#8d4152', dark: COL.plumDark, tuft: .2, hairs: far ? 0 : 26, seed: 40 + k, rim: '' });
    c.fillStyle = far ? '#5a1f2a' : '#8d4152'; c.beginPath(); c.ellipse(px + .25, py + .1, .78, .42, 0, 0, 7); c.fill(); if (!far) { c.fillStyle = '#d9a090'; for (const q of [0, .3, .6]) { c.beginPath(); c.ellipse(px + .2 + q, py + .3, .12, .09, 0, 0, 7); c.fill(); } }
  };
  // tail, with somebody holding on to the end of it
  const wv = r.calm ? 0 : Math.sin(r.t * 4.2) * (.35 + go * .4), tx = -8.2 - go * .8, ty = v.lie > .5 ? G - 1.05 : -1.1 + wv + v.air * .3;
  fur(c, limb(-3.6, v.lie > .5 ? .45 : 1, -5.4, v.lie > .5 ? .3 : 1.5 - go, -6.4, v.lie > .5 ? ty : ty + 1.2 - wv, tx, ty, t => .62 + Math.sin(t * 2.9) * .42 - Math.max(0, t - .85) * 3, 16), { base: '#6b2735', light: '#a14c5a', tuft: .26, hairs: 70, seed: 50, rim: '' });
  fur(c, limb(tx + 1.1, ty + .28, tx + .4, ty + .1, tx - .3, ty, tx - 1, ty - .2 + wv * .3, t => .74 * Math.sqrt(Math.min(1, t * 5 + .12)) * Math.sqrt(1 - t * .95), 14), { base: '#d9a090', light: '#f3cdb6', dark: '#b9606a', rim: '', tuft: .22, hairs: 14, seed: 51 });
  leg(-2.5, 1.5, 2.2, true); leg(3.1, 1.5, .4 + Math.PI, true);
  const body = curve([-4.3, 1.5, -4.2, .55, -3.4, .08, -1.8, .03, .4, .04, 2.6, .02, 3.8, .1, 4.8, .8, 4.7, 2, 3.3, 2.7 + breath, .6, 2.55 + breath, -2.2, 2.65 + breath, -3.8, 2.4].map((n, i) => i % 2 && n > 1 ? Math.min(n, G - .05) : n), 6, true);
  fur(c, body, { tuft: .27, hairs: 170, seed: 44 });
  c.fillStyle = 'rgba(201,112,122,.28)'; c.beginPath(); c.ellipse(.3, Math.min(2.2, G - .3), 3, .42, 0, 0, 7); c.fill();
  leg(-3.1, 1.5, 0, false); leg(2.5, 1.6, .4, false);
  // lanterns and bell-fruit strung along its side
  c.strokeStyle = '#f3cdb6'; c.lineWidth = .06; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24; c.lineTo(-3.9 + u * 7.9, .72 + Math.abs(Math.sin(u * Math.PI * 3)) * .62); } c.stroke();
  v.got.forEach((h, i) => { const n = 18, u = (i + .5) / n, x = -3.9 + u * 7.9, y = .86 + Math.abs(Math.sin(u * Math.PI * 3)) * .62 + (r.calm ? 0 : Math.sin(r.t * 7 + i) * .04 * go), _ = halo(c, x, y + .1, .9, HU[h] + 'cc', HU[h] + '00'); void _; c.fillStyle = HU[h]; c.beginPath(); if (h === 'bell') { c.moveTo(x - .2, y + .24); c.quadraticCurveTo(x - .16, y - .16, x, y - .18); c.quadraticCurveTo(x + .16, y - .16, x + .2, y + .24); } else c.ellipse(x, y + .06, .17, .22, 0, 0, 7); c.fill(); });
  // head
  const hy = v.lie > .5 && asleep ? G - 1.55 : -.35 + Math.sin(ph + 1) * .13 * go - (v.sing ? .35 : 0), hx = 5.4; c.save(); c.translate(hx, hy); c.scale(1.22, 1.22); c.rotate((v.sing ? -.32 : 0) - rot * .5);
  const flap = r.calm ? 0 : Math.sin(r.t * 9) * .12 * go;
  for (const k of [0, 1]) { const ex = -.15 - k * 1.05, S = asleep ? .35 : 0; c.fillStyle = k ? '#7d3040' : '#6b2735'; c.beginPath(); c.moveTo(ex - .55, -.95); c.quadraticCurveTo(ex - 1 - go * .7, -2 + S + flap, ex - 1 - go * 1.1, -2.45 + go * .5 + S + flap); c.quadraticCurveTo(ex + .3, -2.2 + S, ex + .55, -1.15); c.fill(); c.fillStyle = '#c9707a'; c.beginPath(); c.moveTo(ex - .25, -1.1); c.quadraticCurveTo(ex - .6 - go * .6, -1.8 + S + flap, ex - .75 - go * .9, -2.1 + go * .45 + S + flap); c.quadraticCurveTo(ex + .1, -1.85 + S, ex + .25, -1.15); c.fill(); }
  const hd: number[] = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; hd.push(Math.sin(a) * 1.75, -Math.cos(a) * 1.42); } fur(c, hd, { tuft: .24, hairs: 60, seed: 47, base: '#6b2735', light: '#a14c5a' });
  c.fillStyle = 'rgba(217,144,128,.35)'; c.beginPath(); c.ellipse(.62, .5, .95, .62, 0, 0, 7); c.fill();
  for (const ex of [-.12, 1.02]) {
    if (asleep) { c.strokeStyle = COL.yellow; c.lineCap = 'round'; c.lineWidth = .11; c.beginPath(); c.arc(ex, -.36, .3, .4, 2.7); c.stroke(); }
    else if (v.sing || v.air || v.fall) { c.strokeStyle = COL.yellow; c.lineCap = 'round'; c.lineWidth = .13; c.beginPath(); c.arc(ex, -.1, .31, 3.5, 5.9); c.stroke(); }
    else { disc(c, ex, -.26, .38, COL.yellow); disc(c, ex + .1, -.24, .2, COL.ink); disc(c, ex + .02, -.36, .09, '#fff'); }
  }
  c.fillStyle = COL.plumDark; c.beginPath(); c.ellipse(.72, .16, .22, .15, 0, 0, 7); c.fill(); c.strokeStyle = COL.plumDark; c.lineWidth = .1; c.lineCap = 'round';
  if (v.sing || v.air) { c.beginPath(); c.ellipse(.66, .72, .38, v.sing ? .42 : .3, 0, 0, 7); c.fill(); c.fillStyle = COL.coral; c.beginPath(); c.ellipse(.62, .92, .24, .16, 0, 0, 7); c.fill(); }
  else { c.beginPath(); c.arc(.62, .34, .5, .35, 2.75); c.stroke(); if (!asleep && go > .4) { c.fillStyle = COL.coral; c.beginPath(); c.moveTo(.42, .82); c.quadraticCurveTo(.1 - go * .3, 1.35 + flap, -.15 - go * .3, 1.05 + flap); c.quadraticCurveTo(.05, .85, .3, .8); c.fill(); } }
  c.fillStyle = 'rgba(255,143,125,.4)'; for (const ex of [-.62, 1.4]) { c.beginPath(); c.ellipse(ex, .2, .26, .17, 0, 0, 7); c.fill(); }
  // the smallest one rides between the ears
  drawPup(c, { x: -.55, y: -1.12, s: .72, face: 1, seed: 6, hue: 'coral', mood: asleep ? 'asleep' : 'joy' }, r); c.restore();
  for (let k = 0; k < 4; k++) drawPup(c, { x: [-3.6, -2.75, -.35, 3.5][k], y: .14, s: [.78, .68, .62, .7][k], face: k % 2 ? 1 : -1, seed: k + 1, hue: ['teal', 'yellow', 'coral', 'teal'][k], mood: asleep ? 'asleep' : up || v.sing ? 'joy' : 'awake' }, r);
  drawPup(c, { x: tx + .3, y: ty - .35, s: .74, face: 1, seed: 5, hue: 'yellow', mood: asleep ? 'asleep' : 'joy' }, r);
  c.restore();
}
