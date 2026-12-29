/** Turns the half-unit cell grid into smooth storybook rock: a single path for paint and for echoes. */
import type { Level } from '../core/types.ts';
import { hash, type C2, type Palette } from './base.ts';

export type Loop = number[];
/** How far solid rock carries on past the room, in half units: further than any shape of window can see over the edge. Open sky and shafts carry on too. */
const OVER = 90, SIDE = 60, UNDER = 24;
/** Trace the borders of solid cells into closed loops of corners (rock on the right-hand side). */
export function trace(L: Level): Loop[] {
  const { cw, ch, cells } = L, at = (i: number, j: number) => i < -SIDE || i >= cw + SIDE || j < -OVER || j >= ch + UNDER ? 0 : i < 0 || i >= cw ? 1 : j < 0 ? (cells[i] ? 1 : 0) : j >= ch ? (cells[(ch - 1) * cw + i] ? 1 : 0) : cells[j * cw + i] ? 1 : 0;
  const next = new Map<string, [number, number][]>(), put = (a: number, b: number, c: number, d: number) => { const k = a + ',' + b; next.set(k, [...(next.get(k) ?? []), [c, d]]); };
  for (let j = -OVER; j < ch + UNDER; j++) for (let i = -SIDE; i < cw + SIDE; i++) {
    if (!at(i, j)) continue;
    if (!at(i, j - 1)) put(i, j, i + 1, j);
    if (!at(i + 1, j)) put(i + 1, j, i + 1, j + 1);
    if (!at(i, j + 1)) put(i + 1, j + 1, i, j + 1);
    if (!at(i - 1, j)) put(i, j + 1, i, j);
  }
  const loops: Loop[] = [];
  for (const [k0] of next) while (next.get(k0)?.length) {
    const pts: [number, number][] = []; let k = k0;
    while (next.get(k)?.length) { const [x, y] = next.get(k)!.pop()!; pts.push([x, y]); k = x + ',' + y; }
    const out: Loop = [], n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n]; if ((b[0] - a[0]) * (c[1] - b[1]) !== (b[1] - a[1]) * (c[0] - b[0])) out.push(b[0] / 2, b[1] / 2); }
    if (out.length >= 6) loops.push(out);
  }
  return loops;
}
/** Rounded path. Long sides get a slight hand-drawn wander that never strays far from the true edge. */
export function rockPath(loops: Loop[], wander = .07): Path2D {
  const P = new Path2D();
  for (const l of loops) {
    const n = l.length / 2, q: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const ax = l[((i + n - 1) % n) * 2], ay = l[((i + n - 1) % n) * 2 + 1], bx = l[i * 2], by = l[i * 2 + 1], cx = l[((i + 1) % n) * 2], cy = l[((i + 1) % n) * 2 + 1];
      const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), r = Math.min(.28, l1 * .45, l2 * .45);
      q.push([bx - (bx - ax) / l1 * r, by - (by - ay) / l1 * r], [bx, by], [bx + (cx - bx) / l2 * r, by + (cy - by) / l2 * r]);
    }
    P.moveTo(q[2][0], q[2][1]);
    for (let i = 1; i <= n; i++) {
      const s = q[(i - 1) * 3 + 2], e = q[(i % n) * 3], corner = q[(i % n) * 3 + 1], out = q[(i % n) * 3 + 2];
      const len = Math.hypot(e[0] - s[0], e[1] - s[1]), k = Math.floor(len / 1.4);
      const nx = -(e[1] - s[1]) / (len || 1), ny = (e[0] - s[0]) / (len || 1), flat = Math.abs(ny) > .9 && ny > 0;   // tops of floors stay flat underfoot
      for (let m = 1; m < k; m++) { const f = m / k, h = (hash(s[0] * 3.1 + s[1] * 7.7 + m) - .5) * 2 * (flat ? wander * .25 : wander * 1.6); P.lineTo(s[0] + (e[0] - s[0]) * f + nx * h, s[1] + (e[1] - s[1]) * f + ny * h); }
      P.lineTo(e[0], e[1]); P.quadraticCurveTo(corner[0], corner[1], out[0], out[1]);
    }
    P.closePath();
  }
  return P;
}
/** Paint rock into a context already scaled to units. Climbable faces get handholds. */
export function paintRock(c: C2, L: Level, loops: Loop[], path: Path2D, pal: Palette, seed: number, x0: number, x1: number, y0 = -9, y1 = L.h + 9) {
  c.save(); const g = c.createLinearGradient(0, 0, 0, L.h); g.addColorStop(0, pal.rockDark); g.addColorStop(.35, pal.rock); g.addColorStop(.7, pal.rock); g.addColorStop(1, pal.rockDark);
  c.fillStyle = g; c.fill(path); c.clip(path);
  c.lineCap = 'round';
  // inner light along every edge, then strata and dry-brush
  c.lineJoin = 'round'; for (const [w, a] of [[1.5, .16], [.8, .22], [.3, .3]]) { c.strokeStyle = pal.rockLit; c.lineWidth = w; c.globalAlpha = a; c.stroke(path); }
  c.strokeStyle = pal.moss; c.lineWidth = .09; c.globalAlpha = .5; c.stroke(path);            // a lit rim, so that rock always stands clear of what is behind it
  for (let i = 0; i < L.w * 5; i++) {
    const x = hash(seed + i * 1.3) * L.w, y = hash(seed + i * 2.9) * L.h; if (x < x0 - 3 || x > x1 + 3 || y < y0 - .5 || y > y1 + .5) continue;
    const l = .4 + hash(i * 3.3 + seed) * 2.6; c.globalAlpha = .06 + hash(i + seed) * .13; c.strokeStyle = i % 3 ? pal.rockLit : pal.rockDark; c.lineWidth = .04 + hash(i * 7.7) * .22;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - .12 + hash(i) * .24, x + l, y + (hash(i * 9) - .5) * .3); c.stroke();
  }
  for (let i = 0; i < L.w * .6; i++) { const x = hash(seed + i * 4.1) * L.w, y = hash(seed + i * 6.7) * L.h; if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue; const r = .1 + hash(i * 5.5) * .35; c.globalAlpha = .2; c.fillStyle = pal.rockLit; c.beginPath(); c.ellipse(x, y, r * 1.3, r * .8, hash(i) * 2, 0, 7); c.fill(); }
  c.restore();
  // climbable faces: pale ladder of worn holds
  c.save(); c.lineCap = 'round';
  for (let j = Math.max(0, Math.floor(y0 * 2) - 1); j < Math.min(L.ch, y1 * 2 + 1); j++) for (let i = Math.max(0, Math.floor(x0 * 2) - 2); i < Math.min(L.cw, x1 * 2 + 2); i++) if (L.cells[j * L.cw + i] === 2) for (const s of [-1, 1]) {
    const n = i + s; if (n < 0 || n >= L.cw || L.cells[j * L.cw + n]) continue;
    const x = (s < 0 ? i : i + 1) / 2, y = j / 2 + .25, h = hash(i * 3 + j * 7);
    c.strokeStyle = pal.mossLit; c.globalAlpha = .85; c.lineWidth = .11; c.beginPath(); c.moveTo(x - s * (.08 + h * .1), y); c.lineTo(x - s * (.38 + h * .2), y + .04); c.stroke();
  }
  c.restore();
  // moss lip on floors, drips under ceilings
  c.save(); c.lineCap = 'round';
  for (const l of loops) for (let i = 0; i < l.length; i += 2) {
    const x = l[i], y = l[i + 1], nx = l[(i + 2) % l.length], ny = l[(i + 3) % l.length];
    if (y !== ny || y < y0 - 1 || y > y1 + 1 || Math.max(x, nx) < x0 - 1 || Math.min(x, nx) > x1 + 1) continue;
    if (nx > x) {
      c.fillStyle = pal.moss; c.beginPath(); c.moveTo(x + .06, y + .06); c.lineTo(nx - .06, y + .06); let k = nx - .06;
      while (k > x + .06) { const w = .3 + hash(k * 3.7 + y) * .5, d = .12 + hash(k * 9.1 + y) * .22, e = Math.max(x + .06, k - w); c.quadraticCurveTo((k + e) / 2, y + d * 2, e, y + .1); k = e; } c.fill();
      c.strokeStyle = pal.mossLit; c.lineWidth = .07; c.beginPath(); c.moveTo(x + .14, y + .03); c.lineTo(nx - .14, y + .03); c.stroke();
      for (let k = x + .3; k < nx - .3; k += .35 + hash(k * 5) * 1.3) { const h = .12 + hash(k * 7) * .3, b = (hash(k * 11) - .5) * .2; c.strokeStyle = hash(k) > .5 ? pal.moss : pal.mossLit; c.lineWidth = .055; c.beginPath(); c.moveTo(k, y + .04); c.quadraticCurveTo(k + b * .3, y - h * .6, k + b, y - h); c.stroke(); }
    } else for (let k = nx + .4; k < x - .3; k += .8 + hash(k * 3) * 2.4) { const h = .15 + hash(k * 13) * .5; c.fillStyle = pal.rock; c.beginPath(); c.moveTo(k - .16, y - .06); c.quadraticCurveTo(k, y + h * .3, k + .02, y + h); c.quadraticCurveTo(k + .06, y + h * .3, k + .2, y - .06); c.fill(); }
  }
  c.restore();
}

/** What an echo finds: solid rock with its grain, and a bright edge. Drawn from the rock alone. */
export function paintEcho(c: C2, L: Level, path: Path2D, x0: number, x1: number, y0: number, y1: number, lw: number) {
  c.fillStyle = '#0c4745'; c.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2); c.fillStyle = '#063231'; c.fill(path); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#7fe0cf';
  c.save(); c.clip(path); for (const [w, a] of [[2.2, .05], [1.1, .08]]) { c.globalAlpha = a; c.lineWidth = w; c.stroke(path); }
  c.lineWidth = .05;                                                                          // grain: short strokes that follow the beds of the stone
  for (let j = Math.floor(y0 / .42) - 1; j < y1 / .42 + 1; j++) for (let i = Math.floor(x0 / 1.3) - 2; i < x1 / 1.3 + 1; i++) {
    const n = i * 7.13 + j * 31.7, x = (i + hash(n)) * 1.3, y = j * .42 + (hash(n + 2) - .5) * .3 + Math.sin(x * .4 + j) * .08, l = .25 + hash(n + 5) * .8; if (hash(n + 9) < .35) continue;
    c.globalAlpha = .07 + hash(n + 3) * .13; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - .05, x + l, y + (hash(n + 7) - .5) * .1); c.stroke();
  }
  c.restore(); void L;
  c.globalAlpha = .07; c.lineWidth = lw * 9; c.stroke(path); c.globalAlpha = .17; c.lineWidth = lw * 4; c.stroke(path); c.globalAlpha = 1; c.lineWidth = lw; c.stroke(path);
}
