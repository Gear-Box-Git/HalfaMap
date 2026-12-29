/** Pom and Wick, rigged from code. Origin is between the feet; Pom is one unit wide. */
import type { Pose } from '../core/scene.ts';
import { COL, clamp, disc, halo, type C2, type RC } from './base.ts';

export const BODY = new Path2D('M-36-34C-36-64-14-76 0-78 20-76 38-58 36-32 34-8 18-2 0-2S-36-8-36-34z');
export const SHADE = new Path2D('M-36-34C-36-8-18-2 0-2 14-2 26-6 32-18 8-10-20-14-30-54-34-48-36-42-36-34z');
export const HORN = new Path2D('M-14-6C-12-32 4-40 30-60L58-20C34-16 20-14 14-4z');
export const FOOT = new Path2D('M-9-9h13v5q11 0 11 11h-24q-9 0-6-7h6z');

export function drawPom(c: C2, p: Pose, r: RC, o: { joy?: number; sleepy?: boolean; tails?: number } = {}) {
  const t = r.t, run = clamp(Math.abs(p.vx) / 4), walk = p.ground ? run : 0, ph = p.x * 5.2;
  const breath = Math.sin(t * 2.1) * .02, air = p.ground ? 0 : clamp(p.vy / 12, -.12, .16);
  const chg = clamp(p.charge / .85), sing = p.acting > 0 ? 1 : 0, joy = o.joy ?? 0, sit = p.sit ?? 0;
  c.save(); c.translate(p.x, p.y); c.scale(p.face / 74, 1 / 74);
  if (p.poof > 0) c.globalAlpha *= p.poof > .35 ? (p.poof - .35) / .35 : 1 - p.poof / .35;
  if (joy) c.translate(0, -Math.abs(Math.sin(t * 7)) * 18 * joy);
  if (p.tilt) c.rotate(p.tilt * p.face);
  // three ribbon tails, trailing behind
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = COL.coralDark;
  const drag = clamp(p.vx * p.face / 4, -1, 1) * 16, lift = clamp(-p.vy * 2.2, -22, 22), sway = r.calm ? 0 : 1;
  const reach = o.tails ?? 1;
  if (reach > .02) for (let i = 0; i < 3; i++) {
    const y0 = -34 - i * 9 + sit * 5, w = Math.sin(t * 2.4 + i * .9) * 5 * sway + Math.sin(ph * .5 + i) * 5 * walk;
    const ex = -26 + (-40 - i * 9 - drag) * reach, ey = -10 - i * 24 + w - lift * (.6 + i * .2);
    c.lineWidth = 8 - i * .8; c.beginPath(); c.moveTo(-26 + i, y0); c.bezierCurveTo(-46, y0 - 6 - w * .5, ex + 22, ey - 16, ex, ey); c.stroke();
  }
  // feet
  for (const s of [-1, 1]) {
    const a = ph + (s > 0 ? Math.PI : 0), fx = s * 13 + Math.cos(a) * 11 * walk, fy = -Math.max(0, Math.sin(a)) * 13 * walk + (p.ground ? 0 : 5 + s * 3);
    c.save(); c.translate(fx + sit * 17, fy - 5 - sit * 3); c.rotate(p.ground ? sit * -.75 : .25); c.fillStyle = s < 0 ? '#7c3034' : '#8f3a3c'; c.fill(FOOT); c.restore();
  }
  // velvety body
  const squash = 1 + breath - air * .8 - sing * .04, lean = p.push ? .16 : run * .06;
  c.save(); c.translate(0, -4 + sit * 4 - Math.abs(Math.sin(ph)) * 3 * walk); c.rotate(lean); c.scale(1 / Math.sqrt(squash) * (1 + chg * .07), squash);
  c.fillStyle = COL.coral; c.fill(BODY); c.fillStyle = '#dd6a5f'; c.fill(SHADE);
  c.save(); c.clip(BODY); c.strokeStyle = '#ffb3a2'; c.lineWidth = 2; c.globalAlpha *= .4;           // nap of the velvet
  for (let i = 0; i < 9; i++) { const x = -20 + i * 6; c.beginPath(); c.moveTo(x, -66 + Math.abs(i - 4) * 3); c.lineTo(x + 3, -58 + Math.abs(i - 4) * 3); c.stroke(); }
  c.restore();
  c.strokeStyle = '#ffd2c4'; c.lineWidth = 5; c.beginPath(); c.moveTo(8, -24); c.quadraticCurveTo(20, -24, 28, -32); c.moveTo(8, -36); c.quadraticCurveTo(20, -36, 30, -44); c.stroke();
  // horn head
  c.save(); c.translate(0, -64); c.rotate((p.aim || 0) * .22 + Math.sin(t * 1.3) * .03 * sway - air - (o.sleepy ? -.5 : 0) - sing * .1); const hs = 1 + chg * .16 + sing * .08; c.scale(hs, hs);
  c.fillStyle = COL.coral; c.fill(HORN); c.fillStyle = '#ff9f8d'; c.beginPath(); c.moveTo(-4, -14); c.quadraticCurveTo(4, -34, 26, -50); c.lineTo(32, -42); c.quadraticCurveTo(12, -28, 4, -10); c.fill();
  c.translate(45, -40); c.rotate(-.63); c.fillStyle = '#ffc2b0'; c.beginPath(); c.ellipse(0, 0, 14 + chg * 4, 27 + chg * 4, 0, 0, 7); c.fill();
  c.fillStyle = '#7a2b32'; c.beginPath(); c.ellipse(1, 0, 8 + chg * 4 + sing * 2, 19 + chg * 4 + sing * 2, 0, 0, 7); c.fill();
  c.restore(); c.restore(); c.restore();
}

export function drawWick(c: C2, p: Pose, r: RC, o: { joy?: number; closed?: boolean; dimBeam?: boolean; bent?: number } = {}) {
  const t = r.t, run = clamp(Math.abs(p.vx) / 4.4), walk = p.ground ? run : 0, ph = p.x * 3.3, sway = r.calm ? 0 : 1, joy = o.joy ?? 0, sit = p.sit ?? 0;
  c.save(); c.translate(p.x, p.y); c.scale(p.face / 80, 1 / 80);
  if (p.poof > 0) c.globalAlpha *= p.poof > .35 ? (p.poof - .35) / .35 : 1 - p.poof / .35;
  if (joy) c.translate(0, -Math.abs(Math.sin(t * 6 + 1)) * 16 * joy);
  c.lineCap = c.lineJoin = 'round';
  const bob = Math.abs(Math.sin(ph)) * 4 * walk + Math.sin(t * 1.7) * 1.2 * sway;
  // stalk legs
  for (const s of [-1, 1]) {
    const a = ph + (s > 0 ? Math.PI : 0); let fx = s * 10 + Math.cos(a) * 20 * walk, fy = -Math.max(0, Math.sin(a)) * 16 * walk;
    if (p.climb) { fy = -18 + Math.sin(p.y * 6 + s * 1.6) * 14; fx = 16; } else if (!p.ground) { fx = s * 7 - 10; fy = -8 + s * 6; }
    if (sit) fx += (36 + s * 7 - fx) * sit;
    const hx = s * 6, hy = -60 - bob + sit * 47; let kx = (hx + fx) / 2 + (p.climb ? -14 : 9 * (walk ? 1 : s)), ky = (hy + fy) / 2 - 3;
    if (sit) { kx += (20 + s * 6 - kx) * sit; ky += (-37 - s * 3 - ky) * sit; }
    c.strokeStyle = s < 0 ? '#9c773b' : '#b98f4a'; c.lineWidth = 6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, fy - 3); c.stroke();
  }
  c.translate(0, -bob + sit * 47); c.translate(0, -56); c.rotate((p.tilt ?? 0) * p.face); c.translate(0, 56); c.rotate(run * .05 + (p.glide ? .22 : 0));
  // papery wings
  const spread = p.glide ? 1 : clamp(-p.vy / 14) * (p.ground ? 0 : .7), flap = Math.sin(t * (p.glide ? 9 : 2)) * (p.glide ? .1 : .025) * sway;
  for (const [i, f, d] of [[1, '#d6ae6b', .28], [0, '#f3d9a0', 0]] as const) {
    c.save(); c.translate(-3, -106); if (o.bent && !i) c.scale(1, 1 - o.bent * .28); c.rotate(spread * 1.05 + flap + d * (1 - spread) - i * .1 + (o.bent && !i ? o.bent * 1.15 : 0)); c.scale(1 + spread * .5, 1 + spread * .1);
    c.fillStyle = f; c.beginPath(); c.moveTo(0, -8); c.bezierCurveTo(-48, -20, -58, 26, -46, 68); c.bezierCurveTo(-30, 60, -10, 46, 2, 30); c.closePath(); c.fill();
    c.strokeStyle = '#b98f4a'; c.globalAlpha *= .35; c.lineWidth = 1.6; c.beginPath(); for (const k of [0, 1, 2]) { c.moveTo(-4, 2 + k * 4); c.quadraticCurveTo(-26, 6 + k * 14, -42 + k * 6, 40 + k * 8); } c.stroke(); c.restore();
  }
  // body
  c.fillStyle = COL.cream; c.beginPath(); c.moveTo(-10, -112); c.quadraticCurveTo(2, -122, 14, -112); c.lineTo(12, -56); c.quadraticCurveTo(2, -48, -8, -56); c.fill();
  c.fillStyle = COL.paper; c.beginPath(); c.moveTo(-10, -112); c.lineTo(-8, -56); c.quadraticCurveTo(-4, -52, 0, -52); c.quadraticCurveTo(-4, -80, 0, -116); c.fill();
  // lantern head
  c.save(); c.translate(8, -138); c.rotate((p.aim || 0) * .5);
  c.strokeStyle = '#b98f4a'; c.lineWidth = 4; for (const s of [0, 1]) { const w = Math.sin(t * 1.9 + s * 2) * 3 * sway - p.vx * p.face * 1.2; c.beginPath(); c.moveTo(-8 + s * 14, -22); c.quadraticCurveTo(-16 + s * 24 + w, -40, -32 + s * 54 + w, -38 - s * 4); c.stroke(); }
  disc(c, 0, 0, 25, '#b98f4a'); disc(c, 3, 0, 18, COL.yellow);
  const shut = o.closed || p.acting > 0 ? 1 : (t % 4.7 < .13 && !r.calm ? 1 : 0);
  if (shut) { c.fillStyle = '#d6ae6b'; c.beginPath(); c.arc(3, 0, 18, 0, 7); c.fill(); c.strokeStyle = '#8a5a25'; c.lineWidth = 3; c.beginPath(); c.arc(3, -5, 13, .5, 2.6); c.stroke(); }
  else disc(c, 6 + clamp(p.vx * p.face, 0, 3), clamp(p.vy * .5, -3, 3), 8, '#fffbe8');
  c.restore(); c.restore();
}
/** Sitting folds the legs and leaning tips the back: where that puts a head that would stand at (x, y - up). */
export function headAt(p: Pose, up: number): [number, number] { const sit = p.sit ?? 0, hip = .7 - sit * .59, r = up - .7, a = (p.tilt ?? 0) * (sit ? 1 : 0); return p.who === 'wick' ? [p.x + Math.sin(a) * r, p.y - hip - Math.cos(a) * r] : [p.x + Math.sin(a) * up, p.y - Math.cos(a) * up]; }
/** Warm halo behind Wick's head. */
export function wickHalo(c: C2, x: number, y: number, k = 1) {
  halo(c, x, y - 1.72, 1.6 * k, 'rgba(255,223,140,.42)', 'rgba(255,223,140,0)');
}
/** Outline-only versions for the echo half. */
export function outlinePom(c: C2, p: Pose) { c.save(); c.translate(p.x, p.y); c.scale(p.face / 74, 1 / 74); c.lineWidth *= 74; c.stroke(BODY); c.translate(0, -64); c.stroke(HORN); c.restore(); }
export function outlineWick(c: C2, p: Pose) {
  c.save(); c.translate(p.x, p.y); c.scale(p.face / 80, 1 / 80); c.lineWidth *= 80; const w = Math.sin(p.x * 3.3) * 12 * clamp(Math.abs(p.vx) / 4);
  c.beginPath(); c.arc(8, -138, 25, 0, 7); c.moveTo(-10, -112); c.lineTo(-8, -56); c.quadraticCurveTo(2, -48, 12, -56); c.lineTo(14, -112);
  c.moveTo(-6, -56); c.lineTo(-16 + w, -28); c.lineTo(-10 + w, 0); c.moveTo(8, -56); c.lineTo(20 - w, -28); c.lineTo(12 - w, 0);
  if (p.glide) { c.moveTo(-6, -108); c.quadraticCurveTo(-60, -150, -90, -100); c.lineTo(-10, -84); }
  c.stroke(); c.restore();
}
