/**
 * The hush: what Pom's half is made of between calls. Soft weather and drifting dust that know only the place, the time and Pom's own echoes.
 * Nothing here has an edge, sits still against the room, or changes with a clue. When a call goes by, the dust lights up and remembers it for a while.
 */
import { ECHO_LIFE, FOG_CONE, RING_SPEED } from '../core/game.ts';
import type { Echo } from '../core/types.ts';
import { mist } from './backdrop.ts';
import { COL, canvas, clamp, halo, hash, type C2 } from './base.ts';

const W = 320, H = 180, GLOW = '#3fb3a3', NONE = 'rgba(63,179,163,0)', skies: (HTMLCanvasElement | undefined)[] = [];
/** One kind of weather per place, all in the same teal: wind, strands, shafts, round breaths, and rings from below. */
function weather(place: number): HTMLCanvasElement {
  const [el, c] = canvas(W, H), puff = (x: number, y: number, r: number, ry: number, a: number, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.globalAlpha = a; halo(c, 0, 0, r, GLOW, NONE, ry); c.restore(); };
  if (place === 0) for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) { const u = i / 25, y = 250 - k * 44 - u * 170 + Math.sin(u * 6 + k * 1.7) * 14; puff(u * W, y, 34, 19 + 9 * Math.sin(u * 5 + k), .075 * Math.sin(u * Math.PI) + .02, -.5 + Math.cos(u * 6 + k * 1.7) * .22); }
  else if (place === 1) for (let i = 0; i < 26; i++) { const x = (i + hash(i)) / 26 * W, l = 50 + hash(i * 3) * 70; for (let k = 0; k < 5; k++) puff(x + Math.sin(k * .7 + i) * 7, H * .5 + (k - 2) * l * .3 + (hash(i * 7) - .5) * 50, 6 + hash(i * 5) * 9, l * .36, .09); }
  else if (place === 2) for (let i = 0; i < 15; i++) { const s = i % 3 ? 1 : -1, x = (i + hash(i * 2)) / 15 * W; puff(x, H * (.3 + hash(i * 3) * .4), 7 + hash(i * 5) * 13, 130, .13, s * (.42 + hash(i) * .12)); }
  else if (place === 3) for (let i = 0; i < 17; i++) { const r = 24 + hash(i * 3) * 36; puff(hash(i * 1.3 + 2) * W, hash(i * 2.9) * H, r, r * .85, .13); puff(hash(i * 1.3 + 2) * W, hash(i * 2.9) * H, r * .5, r * .42, .06); }
  else for (let k = 0; k < 6; k++) { const R = 50 + k * 36, n = 14 + k * 7; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 + i / n); puff(W / 2 + Math.cos(a) * R * 1.1, H * 1.16 + Math.sin(a) * R, 16, 13, .13 - k * .012); } }
  return el;
}
export interface HushLook { place: number; t: number; calm: boolean; contrast: boolean; fog: boolean }
let small: [HTMLCanvasElement, C2] | undefined;
/** Fill the view (w by h units, origin at its corner). `camX` slides the weather a little; `px, py` is Pom within the view. */
export function hushBack(c: C2, w: number, h: number, camX: number, px: number, py: number, o: HushLook) {
  // all of it is soft, so it is composed at a quarter of the size and copied up in one opaque go
  const big = c.getTransform().a, W = Math.ceil(w * big / 4), H = Math.ceil(h * big / 4), [el, q] = small ??= canvas(1, 1); if (el.width !== W || el.height !== H) { el.width = W; el.height = H; } q.setTransform(W / w, 0, 0, H / h, 0, 0);
  q.globalAlpha = 1; q.fillStyle = COL.ink; q.fillRect(0, 0, w, h); const R = h * .85, t = o.calm ? 3 : o.t, k = o.contrast ? .4 : 1; halo(q, px, py, R, 'rgba(12,64,62,.95)', 'rgba(6,34,34,0)');
  const sky = skies[o.place] ??= weather(o.place), sw = Math.max(w, h * 1.2) * 1.45, room = sw - w, at = (f: number, d: number) => -room * (.5 + .5 * Math.sin(camX * f + t * .035 + d)), sh = h * 1.16;
  q.globalAlpha = k * (.62 + .16 * Math.sin(t * .31)); q.drawImage(sky, at(.03, o.place), -h * .08 + Math.sin(t * .13) * h * .05, sw, sh);
  q.save(); q.globalAlpha = k * (.4 + .16 * Math.sin(t * .23 + 2)); q.translate(w, 0); q.scale(-1, 1); q.drawImage(sky, at(.055, o.place + 2), -h * .08 + Math.sin(t * .17 + 1) * h * .06, sw, sh); q.restore();
  if (o.fog && !o.calm) mist(q, w, h, h * .45, t * .25 + 4, '#5f9d95', .16);
  c.drawImage(el, 0, 0, w, h);
}
/** Dust in the air. (cx, cy) is the view's corner in the room, so that the dust knows when a call reaches it. */
export function hushDust(c: C2, w: number, h: number, cx: number, cy: number, echoes: Echo[], o: HushLook) {
  const t = o.calm ? 0 : o.t, p = o.place, n = Math.round(w * h * .36), WW = w + 2, HH = h + 2, wrap = (v: number, m: number) => ((v % m) + m) % m - 1;
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.3), b = hash(i * 7.1), d = hash(i * 9.7), depth = .25 + d * .45, s = 1 + i % 3; let x = a * WW * 7, y = b * HH * 7, tw = 1;
    if (p === 0) { x += t * .22 * s; y += Math.sin(t * .4 + i) * .3 - t * .03 * s; }
    else if (p === 1) { x += Math.sin(t * .5 + i * 2) * .35; y -= t * .09 * s; }
    else if (p === 2) { y += t * .07 * s; tw = .55 + 1.5 * Math.max(0, Math.sin(t * .8 + i * 2.4)) ** 10; }
    else if (p === 3) { const q = Math.sin(t * .62); x += (a - .5) * q * .9; y += (b - .5) * q * .9; }
    else { x += Math.sin(t * .3 + i) * .3; y -= t * .13 * s; }
    x = wrap(x - cx * depth, WW); y = wrap(y - cy * depth, HH);
    let lit = 0, ox = 0, oy = 0;
    for (const e of echoes) {
      const dx = x + cx - e.x, dy = y + cy - e.y, D = Math.hypot(dx, dy); if (D > e.r || D < .01) continue; const past = e.t - D / RING_SPEED; if (past < 0) continue;
      if (e.aim !== undefined) { const q = Math.atan2(dy, dx) - e.aim; if (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > FOG_CONE) continue; }
      const f = Math.exp(-past * 1.1) * clamp((ECHO_LIFE - e.t) * 2); if (f > lit) { lit = f; const k = o.calm ? 0 : .5 * Math.exp(-past * 1.6) * Math.min(1, past * 9); ox = dx / D * k; oy = dy / D * k; }
    }
    x += ox; y += oy; const r = .025 + d * d * .05, A = (.1 + hash(i) * .16) * tw * (o.contrast ? .5 : 1);
    c.globalAlpha = Math.min(1, A * .55 + lit * .3); const R = r * (p === 4 ? 7 : 4.5) * (1 + lit * .9); halo(c, x, y, p === 0 ? R * 1.9 : R, '#7fe0cf', 'rgba(127,224,207,0)', R);
    c.globalAlpha = Math.min(1, A + lit * .75); c.fillStyle = lit > .25 ? '#d8fff6' : COL.teal; const q = r * (1 + lit * .5); c.fillRect(x - q * .5, y - q * .5, q, q);
  }
  c.globalAlpha = 1;
}
