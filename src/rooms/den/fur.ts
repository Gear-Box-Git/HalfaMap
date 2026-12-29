/** Fur, and the creatures made of it. Shared by every picture in the Den. */
import { COL, clamp, disc, hash, hueMark, type C2, type RC } from '../../render/base.ts';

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
  const g = c.createRadialGradient(x + w / 2, y + h * .4, w * .2, x + w / 2, y + h * .4, w * .8); g.addColorStop(0, 'rgba(255,190,140,.5)'); g.addColorStop(1, 'rgba(255,190,140,0)'); c.fillStyle = g; c.fillRect(x - w, y - h * .5, w * 3, h * 2);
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
