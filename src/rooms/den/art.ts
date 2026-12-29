/** Pictures of this place's things, for Wick's half. */
import { COL, HUE, HUE_DARK, brush, clamp, defineArt, stillArt, disc, hash, hueMark, rr, type C2, type Palette, type RC } from '../../render/base.ts';
import { dressPlace } from '../../render/backdrop.ts';
import { drawGrumble } from '../../render/things.ts';
import { curve, drawPup, drawRide, drawWeary, fur, limb } from './fur.ts';

const BONE = '#c9b08e', BONE_DARK = '#8f7462', FUNGUS = ['#7fe0cf', '#ffdf8c', '#ff9f8d'];

// ---- far away -------------------------------------------------------------------------
/** A warm burrow: hanging roots, the ribs of boats that never got home, fungus lamps, and round fur-lined hollows. */
function den(c: C2, layer: 0 | 1 | 2, w: number, h: number, pal: Palette, ground: (x: number) => number) {
  const H = pal.hills, step = [9, 8, 7][layer];
  // a rounded roof, so that it reads as inside
  c.fillStyle = H[layer]; c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= w + .4; x += .4) c.lineTo(x, [.9, 1.7, 2.3][layer] * (1 + Math.sin(x * .33 + layer * 2) * .35 + Math.sin(x * .9 + layer) * .18)); c.lineTo(w, 0); c.fill();
  for (let i = 0; i * step < w; i++) {
    const x = i * step + hash(i * 7 + layer * 13) * step * .5 + 1, gy = ground(x), pick = (i + layer * 2) % 4, s = 1 + layer * .25 + hash(i + layer) * .4;
    if (pick === 0) {                                                              // boat ribs
      c.strokeStyle = layer === 0 ? '#7d6668' : layer === 1 ? '#6b5558' : '#54474c'; c.lineCap = 'round';
      c.lineWidth = .3 * s; c.beginPath(); c.moveTo(x - 2.6 * s, gy + .4); c.quadraticCurveTo(x, gy + 1.2, x + 2.8 * s, gy + .2); c.stroke();
      for (let k = 0; k < 6; k++) { const bx = x + (k - 2.5) * .95 * s, t = (2.6 + Math.sin(k * 1.1) * .7) * s * (k === 4 ? .45 : 1); c.lineWidth = .2 * s; c.beginPath(); c.moveTo(bx, gy + .7); c.bezierCurveTo(bx - .5 * s, gy - t * .4, bx - .5 * s, gy - t * .8, bx + .25 * s, gy - t); c.stroke(); }
    } else if (pick === 1) {                                                       // fur-lined hollow with a warm heart
      const y = gy - 1.6 * s, R = 1.5 * s, g = c.createRadialGradient(x, y + R * .3, 0, x, y, R);
      g.addColorStop(0, '#f0b07c'); g.addColorStop(.55, '#a65c58'); g.addColorStop(1, '#4a2a34'); c.globalAlpha = .5 + layer * .12; c.fillStyle = g; c.beginPath(); c.ellipse(x, y, R, R * .82, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = H[layer]; c.lineWidth = .13; c.fillStyle = H[layer]; c.beginPath(); for (let k = 0; k < 44; k++) { const a = k / 44 * 6.283, l = .7 + hash(k * 3 + i) * .2; c.moveTo(x + Math.cos(a - .11) * R * 1.05, y + Math.sin(a - .11) * R * .87); c.quadraticCurveTo(x + Math.cos(a) * R * .9, y + Math.sin(a) * R * .75, x + Math.cos(a + .2) * R * l, y + Math.sin(a + .2) * R * .82 * l); c.lineTo(x + Math.cos(a + .11) * R * 1.05, y + Math.sin(a + .11) * R * .87); } c.fill();
    } else if (pick === 2) {                                                       // fungus lamps on a ledge
      for (let k = 0; k < 4; k++) { const fx = x + (k - 1.5) * .75 * s, th = (.7 + hash(k * 5 + i) * 1.5) * s, col = FUNGUS[(k + i) % 3], q = c.createRadialGradient(fx, gy - th, 0, fx, gy - th, 1.5 * s); q.addColorStop(0, col); q.addColorStop(1, col + '00'); c.globalAlpha = .3; c.fillStyle = q; c.fillRect(fx - 2 * s, gy - th - 2 * s, 4 * s, 4 * s); c.globalAlpha = .75; c.strokeStyle = '#a58a80'; c.lineWidth = .1 * s; c.beginPath(); c.moveTo(fx, gy + .5); c.lineTo(fx, gy - th); c.stroke(); c.fillStyle = col; c.beginPath(); c.ellipse(fx, gy - th, .42 * s, .32 * s, 0, Math.PI, 0); c.fill(); c.globalAlpha = 1; }
    }
    // roots from the roof
    c.strokeStyle = H[layer]; c.lineCap = 'round'; const rx = x + step * .45;
    for (let k = 0; k < 4; k++) { const l = (2.5 + hash(i * 3 + k * 7 + layer) * 5) * (layer === 2 ? .85 : 1), o = (k - 1.5) * .5; c.lineWidth = (.42 - k * .07) * s; c.beginPath(); c.moveTo(rx + o, 0); c.bezierCurveTo(rx + o + .5, l * .4, rx + o * 1.8 - .6, l * .6, rx + o * 2.2 + (hash(k + i) - .5), l); c.stroke(); }
  }
  void h;
}
dressPlace(3, den);

// ---- near by --------------------------------------------------------------------------
export function shroom(c: C2, x: number, y: number, h: number, col: string, t: number) {
  const w = h * .42, b = Math.sin(t * 1.3 + x) * .015;
  c.strokeStyle = '#d9bfae'; c.lineWidth = h * .13; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + h * .08, y - h * .4, x + b, y - h * .72); c.stroke();
  c.save(); c.translate(x + b, y - h * .7); c.fillStyle = col; c.beginPath(); c.moveTo(-w, .02); c.bezierCurveTo(-w * .9, -h * .42, w * .9, -h * .42, w, .02); c.quadraticCurveTo(0, h * .1, -w, .02); c.fill();
  c.fillStyle = 'rgba(255,255,255,.55)'; for (const [a, d, r] of [[-.45, -.13, .07], [.1, -.2, .09], [.5, -.09, .05]]) { c.beginPath(); c.ellipse(a * w, d * h, r * h, r * h * .7, 0, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(70,20,30,.35)'; c.beginPath(); c.moveTo(-w, .02); c.quadraticCurveTo(0, h * .1, w, .02); c.quadraticCurveTo(0, h * .02, -w, .02); c.fill(); c.restore();
}
function bone(c: C2, p: number[], w: number) { c.lineCap = c.lineJoin = 'round'; for (const [col, k, o] of [[BONE_DARK, 1, .05], [BONE, .62, -.02]] as const) { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); c.moveTo(p[0] + o, p[1]); c.bezierCurveTo(p[2] + o, p[3], p[4] + o, p[5], p[6] + o, p[7]); c.stroke(); } }
function decor(c: C2, v: any, r: RC) {
  const { x, y, w, h } = v;
  if (v.type === 'shroom') { for (const [k, f, s] of [[.2, 0, .7], [.52, 1, 1], [.84, 2, .55]] as const) shroom(c, x + w * k, y + h, h * s, FUNGUS[(f + v.n) % 3], r.calm ? 0 : r.t); }
  else if (v.type === 'ribs') { for (let i = 0; i < 4; i++) { const f = i / 3; bone(c, [x + w * f, y + h + .1, x + w * (f - .22), y + h * .6, x + w * (f - .2), y + h * .25, x + w * (f + .16), y + (i % 2) * h * .12], .26); } bone(c, [x - .3, y + h * .92, x + w * .3, y + h * 1.02, x + w * .7, y + h * 1.02, x + w + .4, y + h * .88], .3); }
  else if (v.type === 'hull') {
    c.beginPath(); c.moveTo(x, y + h * .4); c.quadraticCurveTo(x + w * .08, y + h, x + w * .35, y + h); c.lineTo(x + w * .72, y + h); c.quadraticCurveTo(x + w * .98, y + h * .85, x + w, y + h * .22); c.quadraticCurveTo(x + w * .5, y + h * .62, x, y + h * .4); c.fillStyle = '#5b4038'; c.fill(); brush(c, x, y, w, h, x, '#d9a57c', '#1c0f10', 44);
    c.strokeStyle = '#38241f'; c.lineWidth = .06; for (const k of [.58, .72, .86]) { c.beginPath(); c.moveTo(x + w * (.02 + (k - .5) * .2), y + h * k); c.quadraticCurveTo(x + w * .5, y + h * (k + .1), x + w * (.99 - (k - .5) * .2), y + h * (k - .06)); c.stroke(); }
    bone(c, [x + w * .46, y + h * .6, x + w * .45, y + h * .3, x + w * .5, y + h * .2, x + w * .52, y - h * .05], .2);
    c.fillStyle = '#a65c58'; c.globalAlpha = .8; c.beginPath(); c.moveTo(x + w * .53, y); c.quadraticCurveTo(x + w * .85, y + h * .12, x + w * .78, y + h * .42); c.lineTo(x + w * .7, y + h * .34); c.lineTo(x + w * .62, y + h * .46); c.lineTo(x + w * .52, y + h * .36); c.fill(); c.globalAlpha = 1;
  } else if (v.type === 'buried') {                                                 // things lost in the ground long ago
    c.globalAlpha = .34; c.lineCap = 'round'; c.strokeStyle = '#7a5f62'; c.fillStyle = '#7a5f62'; const q = v.n % 4; c.translate(x + w / 2, y + h / 2); c.rotate((hash(v.n * 3) - .5) * .8);
    if (q === 0) { c.lineWidth = .14; c.beginPath(); c.arc(0, .2, .75, 3.3, 6.1); c.stroke(); for (let k = 0; k < 5; k++) { const a = 3.5 + k * .58; c.lineWidth = .1; c.beginPath(); c.moveTo(Math.cos(a) * .7, .2 + Math.sin(a) * .7); c.lineTo(Math.cos(a) * .25, .4 + Math.sin(a) * .15); c.stroke(); } }
    else if (q === 1) { c.lineWidth = .13; c.beginPath(); for (let k = 0; k < 40; k++) { const a = k * .33, R = .05 + k * .018; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.stroke(); }
    else if (q === 2) { c.lineWidth = .12; c.beginPath(); c.moveTo(0, -.7); c.lineTo(0, .6); c.moveTo(-.55, .15); c.quadraticCurveTo(-.4, .65, 0, .62); c.quadraticCurveTo(.4, .65, .55, .15); c.moveTo(-.28, -.42); c.lineTo(.28, -.42); c.stroke(); c.beginPath(); c.arc(0, -.86, .15, 0, 7); c.stroke(); }
    else { for (let k = 0; k < 4; k++) { c.lineWidth = .16 - k * .03; c.beginPath(); c.moveTo(-1.4 + k * .8, -.9); c.bezierCurveTo(-1.1 + k * .8, -.1, -1.6 + k * .9, .2, -1.2 + k * .9, .9); c.stroke(); } }
  } else if (v.type === 'roots') { c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const l = h * (.45 + hash(k * 3 + x) * .55), o = x + w * (k + .5) / 6, sw = r.calm ? 0 : Math.sin(r.t * .7 + k) * .05; c.strokeStyle = k % 2 ? '#4a3a44' : '#5d4650'; c.lineWidth = .3 - k * .03; c.beginPath(); c.moveTo(o, y - .4); c.bezierCurveTo(o + .4, y + l * .35, o - .5, y + l * .6, o + sw + (hash(k) - .5) * .7, y + l); c.stroke(); if (k % 3 === 0) { disc(c, o + sw + (hash(k) - .5) * .7, y + l + .08, .11, '#ffdf8c'); } } }
}

stillArt('denBuried', 'denFur', 'denShells', 'denTooth', 'denRootDoor');
defineArt({
  denBuried: { z: 1, draw: decor },
  denDecor: { z: -2, draw: decor, glow: v => v.type === 'shroom' ? { x: v.x + v.w / 2, y: v.y + v.h * .3, r: 1.6 + v.h, c: '#ffd9a8' } : null },
  denFur: { z: 2, draw(c, v) { c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.strokeStyle = ['#6b3340', '#a65c58', '#d08a80'][k]; c.lineWidth = .11 - k * .02; c.beginPath(); for (let i = 0; i < v.w * 6; i++) { const q = v.x + .1 + hash(i * 2.3 + k * 9 + v.x) * (v.w - .2), l = .16 + hash(i * 4.1 + k) * .24; c.moveTo(q, v.y + .1); c.quadraticCurveTo(q + .02, v.y - l * .5, q + (hash(i * 7 + k) - .5) * .3, v.y - l); } c.stroke(); } } },

  // ---- den-1
  denBack: {
    z: -6, draw(c, v) {
      const { x, y } = v, P = [0, 11.5, 1.6, 6, 7, 1.6, 15, .1, 24, .3, 31, 1.2, 37, 3.6, 41.5, 7, 43, 11.5].map((n, i) => i % 2 ? y + n : x + n);
      const g = c.createRadialGradient(x + 22, y + 5, 3, x + 22, y + 5, 23); g.addColorStop(0, 'rgba(240,176,124,.5)'); g.addColorStop(1, 'rgba(240,176,124,0)'); c.fillStyle = g; c.fillRect(x - 6, y - 5, 56, 17);
      fur(c, [...curve(P, 9), x + 43, y + 13, x, y + 13], { tuft: .34, hairs: 520, seed: 4, bristle: v.mood === 2 ? .9 : v.mood === 1 ? .3 : 0 });
    },
  },
  denHead: { z: -4, draw: (c, v, r) => drawGrumble(c, v as any, r) },
  denShells: { z: 2, draw(c, v) { for (let i = 0; i < v.w * 4; i++) { const q = v.x + .15 + hash(i * 3.1 + v.x) * (v.w - .3), s = .09 + hash(i * 5.7) * .12, a = hash(i * 9) * 6; c.save(); c.translate(q, v.y + .02 - s * .3); c.rotate((a % 1) - .5); c.fillStyle = ['#e8d6bc', '#c9a08a', '#a7c4bb'][i % 3]; c.beginPath(); c.moveTo(-s, s * .5); c.quadraticCurveTo(-s, -s, 0, -s); c.quadraticCurveTo(s, -s, s, s * .5); c.closePath(); c.fill(); c.strokeStyle = 'rgba(60,24,30,.5)'; c.lineWidth = .022; c.beginPath(); for (const k of [-.5, 0, .5]) { c.moveTo(0, s * .4); c.lineTo(k * s, -s * .7); } c.stroke(); c.restore(); } } },
  denHump: {
    z: -1, draw(c, v, r) {
      const { x, y, w } = v, j = v.jolt && !r.calm ? Math.sin(r.t * 40) * v.jolt * .1 : 0, d = 14 - y;
      const P = [x - .7, y + d, x - .3, y + 1.4, x + .15, y + .25, x + .9, y + .04, x + w / 2, y + .02, x + w - .9, y + .04, x + w - .15, y + .25, x + w + .3, y + 1.4, x + w + .7, y + d].map((n, i) => i % 2 ? n : n + j);
      fur(c, [...curve(P, 6), x + w + .7, y + d + 1, x - .7, y + d + 1], { base: '#6b2735', light: '#a14c5a', tuft: .2, hairs: 170, seed: 9 });
      // one half shivers: pale goose-flesh with every hair on end
      const tx = x + (v.tick ? w / 2 : 0) + .25, tw = w / 2 - .5; c.strokeStyle = '#ffd2c4'; c.lineCap = 'round'; c.lineWidth = .075; c.beginPath();
      for (let i = 0; i < 17; i++) { const q = tx + tw * i / 16, sh = r.calm ? 0 : Math.sin(r.t * 22 + i * 2.2) * .05, l = .42 + (i % 3) * .13; c.moveTo(q + j, y + .12); c.lineTo(q + j + sh + (i % 2 ? .05 : -.05), y - l); } c.stroke();
      c.globalAlpha = .28; c.fillStyle = '#ffb3a2'; c.beginPath(); c.ellipse(tx + tw / 2 + j, y + .75, tw / 2, .6, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      const ox = x + (v.tick ? 0 : w / 2) + .5; c.strokeStyle = '#a14c5a'; c.lineWidth = .07; c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(ox + i * .38, y + .08); c.quadraticCurveTo(ox + i * .38 + .2, y + .02, ox + i * .38 + .42, y + .16); } c.stroke();
    },
  },
  denTail: {
    z: 5, draw(c, v, r) {
      const wag = r.calm ? 0 : Math.sin(r.t * 1.4) * .12, up = v.lift * 3.2, y = v.y - .72 - up, tx = v.x, len = v.bx - tx;
      // it comes over the shoulder, drops, and lies along the whole stretch of shells
      fur(c, limb(v.bx, v.by, v.bx - Math.min(5, len * .4), v.by - 4 - v.lift, tx + 4.4, y - 3.4, tx + 1.2, y - .1 + wag * v.lift, t => .55 + t * .3, 16), { base: '#6b2735', light: '#a14c5a', tuft: .26, hairs: 110, seed: 3, rim: '' });
      fur(c, limb(tx + 1.9, y - .75, tx + 1, y + .1, tx - .2, y + .12, tx - 1.5, y + wag * .5, t => .8 + Math.sin(t * 2.8) * .18, 12), { base: '#6b2735', light: '#a14c5a', tuft: .26, hairs: 60, seed: 5, rim: '' });
      fur(c, limb(tx - .9, y + .06, tx - 1.5, y, tx - 2, y + wag * .6, tx - 2.7, y + .2 + wag, t => .86 * Math.sqrt(Math.min(1, t * 5 + .12)) * Math.sqrt(1 - t * .96), 14), { base: '#d9a090', light: '#f3cdb6', dark: '#b9606a', rim: '', tuft: .24, hairs: 30, seed: 6 });
    },
  },
  denPaw: {
    z: 5, draw(c, v, r) {
      const y = v.y - v.lift * 2.4, x = v.x, k = r.calm ? 0 : Math.max(0, Math.sin(r.t * 1.9)) * .1;
      fur(c, limb(x + (54.2 - x) * .5, 6.4, x + (54.2 - x) * .3, 7.5, x + .4, y - 3, x + .2, y - .8, t => 1.15 - t * .25, 12), { base: '#6b2735', light: '#8d4152', tuft: .22, hairs: 70, seed: 7, rim: '' });
      const q: number[] = []; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; q.push(x + Math.sin(a) * 1.95, y - .78 - Math.cos(a) * (Math.cos(a) > 0 ? .85 : .72)); }
      { const g = c.createRadialGradient(x, y - .8, .5, x, y - .8, 3.6); g.addColorStop(0, 'rgba(255,190,140,.4)'); g.addColorStop(1, 'rgba(255,190,140,0)'); c.fillStyle = g; c.fillRect(x - 4, y - 4.4, 8, 5); }
      fur(c, q, { base: '#a8505f', light: '#d98a84', dark: '#6b2735', tuft: .18, hairs: 50, seed: 8, rim: '#f3cdb6' });
      c.fillStyle = '#f3cdb6'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x - 1.2 + i * .8, y - .3 - (i === 1 || i === 2 ? .06 + k : 0), .3, .22, 0, 0, 7); c.fill(); } c.beginPath(); c.ellipse(x, y - .86, .62, .34, 0, 0, 7); c.fill();
    },
  },

  denReach: {
    z: -3, draw(c, v, r) {
      const { x, y } = v, j = v.jolt && !r.calm ? Math.sin(r.t * 44) * v.jolt * .12 : 0, u = v.up * v.up * (3 - 2 * v.up), hx = x + 10.45, hy = y + 2.1 - u * 7;
      // the forearm lies along the floor behind the friends and the hand stands up at the end of it, across the way out
      fur(c, limb(hx, y + 8.8 - u * 10, hx + .1, y + 5.4 - u * 9, hx - .1, y + 4 - u * 8, hx + j, hy + .3, t => 1.02 - t * .12, 14), { base: '#6b2735', light: '#a14c5a', tuft: .24, hairs: 70, seed: 14 });
      const P = [x - 2.4, y + 9.4, x - .9, y + 7.3, x + 1.4, y + 5.9, x + 5, y + 5.5, x + 8.6, y + 5.9, x + 10.8, y + 7.2, x + 11.3, y + 9.4].map((n, i) => i % 2 ? n - (i > 7 ? u * 1.2 : 0) : n + j);
      fur(c, [...curve(P, 7)], { base: '#6b2735', light: '#a14c5a', tuft: .26, hairs: 260, seed: 13 });
      // toes: shut like a bud, or spread as wide as they will go
      c.save(); c.translate(hx + j, hy + .2); c.lineCap = 'round';
      for (let i = 0; i < 4; i++) { const a = (i - 1.5) * (.2 + v.spread * .42), l = .95 + v.spread * .45; for (const [w, col] of [[.78, '#6b2735'], [.6, '#a8505f']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(Math.sin(a) * .3, -.1); c.lineTo(Math.sin(a) * (l + .4), -Math.cos(a) * (l + .1)); c.stroke(); } disc(c, Math.sin(a) * (l + .42), -Math.cos(a) * (l + .12), .2 + v.spread * .05, '#f3cdb6'); }
      c.fillStyle = '#f3cdb6'; c.beginPath(); c.ellipse(0, .15, .62, .46, 0, 0, 7); c.fill();
      if (v.spread > .3) { c.strokeStyle = '#ffdf8c'; c.globalAlpha = v.spread * .9; c.lineWidth = .08; for (let i = 0; i < 5; i++) { const a = (i - 2) * .5, q = 2.15 + (r.calm ? 0 : Math.sin(r.t * 7) * .1); c.beginPath(); c.moveTo(Math.sin(a) * q, -Math.cos(a) * q); c.lineTo(Math.sin(a) * (q + .35), -Math.cos(a) * (q + .35)); c.stroke(); } }
      c.restore();
    }, glow: v => v.spread > .1 ? { x: v.x + 10.4, y: v.y + 1.4, r: 1 + v.spread * 2, c: '#ffd9a8' } : null,
  },
  denItch: {
    z: -2, draw(c, v, r) {
      const x = v.x + .7, y = v.y + .7; c.lineCap = 'round'; const sh = v.goose && !r.calm ? Math.sin(r.t * 24) * .05 : 0;
      if (v.goose) { const g = c.createRadialGradient(x, y, 0, x, y, 1.3); g.addColorStop(0, 'rgba(255,179,162,.75)'); g.addColorStop(1, 'rgba(255,179,162,0)'); c.fillStyle = g; c.fillRect(x - 1.4, y - 1.4, 2.8, 2.8); }
      for (let i = 0; i < 19; i++) {
        const a = i * 2.4, R = Math.sqrt(i / 19) * .72, px = x + Math.cos(a) * R, py = y + Math.sin(a) * R * .8, l = v.goose ? .42 : .26;
        c.strokeStyle = v.goose ? '#ffd2c4' : i % 2 ? '#c9707a' : '#a14c5a'; c.lineWidth = v.goose ? .08 : .07; c.beginPath(); c.moveTo(px, py); if (v.goose) c.lineTo(px + sh + Math.cos(a) * .08, py - l); else c.quadraticCurveTo(px + .12, py + .02, px + l, py + .14); c.stroke();
      }
      if (v.rub > 0) { c.strokeStyle = '#ffdf8c'; c.lineWidth = .1; c.beginPath(); c.arc(x, y, .98, -1.571, -1.571 + 6.283 * v.rub); c.stroke(); }
    }, glow: v => v.goose ? { x: v.x + .7, y: v.y + .7, r: 1.2, c: '#ffb3a2' } : null,
  },

  // ---- den-2
  shellTile: {
    z: 1, draw(c, v, r) {
      const { x, w } = v, d = v.snap && !r.calm ? Math.sin(v.snap * 50) * .05 * v.snap : 0, y = v.y + d, H = ['#e6d2b8', '#cfae9a', '#b7c4ba'][(v.n * 2 + Math.round(x)) % 3], m = x + w / 2, by = y + .52;
      c.beginPath(); c.moveTo(m - .22, by); c.quadraticCurveTo(x + .02, by - .04, x + .05, y + .12); for (let i = 0; i <= 6; i++) { const a = x + .05 + (w - .1) * i / 6; if (i) c.quadraticCurveTo(a - (w - .1) / 12, y - .07, a, y + .06); } c.quadraticCurveTo(x + w - .02, by - .04, m + .22, by); c.closePath();
      c.fillStyle = H; c.fill(); c.save(); c.clip(); c.strokeStyle = 'rgba(90,40,46,.42)'; c.lineWidth = .045; c.beginPath(); for (let i = 1; i < 6; i++) { c.moveTo(m + (i - 3) * .09, by); c.lineTo(x + .05 + (w - .1) * i / 6, y - .05); } c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y - .1, w, .16); c.fillStyle = 'rgba(70,25,35,.28)'; c.fillRect(x, y + .34, w, .3); c.restore();
      // tally dots so that the friends can count along together
      c.fillStyle = COL.plumDark; for (let i = 0; i < v.n; i++) disc(c, m + ((i % 5) - (Math.min(v.n - Math.floor(i / 5) * 5, 5) - 1) / 2) * .17, y + .82 + Math.floor(i / 5) * .17, .055, '#c9a08a');
      if (v.wet) {
        c.fillStyle = '#7df0c8'; c.beginPath(); c.moveTo(x + .12, y - .02); for (let i = 0; i <= 8; i++) c.quadraticCurveTo(x + .12 + (w - .24) * (i - .5) / 8, y - .2 - (i % 2) * .05, x + .12 + (w - .24) * i / 8, y - .06);
        for (let i = 8; i >= 0; i--) { const q = x + .12 + (w - .24) * i / 8, l = i % 3 === 1 ? .5 + Math.sin(r.t * 1.2 + i) * .06 : .16; c.lineTo(q + .05, y + l * .7); c.quadraticCurveTo(q, y + l + .1, q - .07, y + l * .7); } c.fill();
        c.fillStyle = 'rgba(255,255,255,.75)'; for (const k of [.3, .55, .78]) { c.beginPath(); c.ellipse(x + w * k, y - .02, .13, .035, 0, 0, 7); c.fill(); }
        c.strokeStyle = '#0d5f4e'; c.lineWidth = .06; c.lineCap = 'round'; c.beginPath(); for (const o of [-.28, .1]) { c.moveTo(m + o, y + .22); c.quadraticCurveTo(m + o + .1, y + .08, m + o + .2, y + .22); } c.stroke();
      } else if (v.lit) { c.strokeStyle = 'rgba(255,246,220,.8)'; c.lineWidth = .04; c.beginPath(); c.moveTo(x + .2, y); c.lineTo(x + w - .2, y); c.stroke(); }
    },
    glow: v => v.wet ? { x: v.x + v.w / 2, y: v.y, r: 1.7, c: '#7df0c8' } : null,
  },
  denMat: {
    z: 4, draw(c, v, r) {
      const { x, y, w, h } = v, A = '#a65c58', B = '#ffb48c', D = '#6b3340';
      if (!v.flat) {
        const q: number[] = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; q.push(x + .6 + Math.sin(a) * .58, y + .6 - Math.cos(a) * .58); }
        c.save(); c.translate(x + .6, y + .6); c.rotate(x / .6); c.translate(-x - .6, -y - .6); fur(c, q, { base: A, light: '#c9776c', dark: D, tuft: .1, hairs: 24, rim: B });
        c.strokeStyle = B; c.lineWidth = .09; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .36, R = .06 + i * .0115; c.lineTo(x + .6 + Math.cos(a) * R, y + .6 + Math.sin(a) * R); } c.stroke(); c.restore();
      } else {
        const L = w * v.open, x0 = v.from > 0 ? x : x + w - L; c.fillStyle = A; rr(c, x0, y - .03, L, h + .1, .08); c.fill();
        c.save(); rr(c, x0, y - .03, L, h + .1, .08); c.clip(); c.fillStyle = B; for (let i = 0; i < 9; i++) c.fillRect(x + .3 + i * .44, y - .1, .16, .4); c.restore();
        c.strokeStyle = '#d99a86'; c.lineWidth = .05; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < L * 7; i++) { const q = x0 + .05 + i / 7; c.moveTo(q, y); c.lineTo(q + (hash(i) - .5) * .12, y - .08 - hash(i * 3) * .08); } c.stroke();
        for (const e of [x0, x0 + L]) { c.strokeStyle = B; c.lineWidth = .045; c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(e, y + k * .05); c.lineTo(e + (e === x0 ? -.2 : .2), y + .04 + k * .05); } c.stroke(); }
        if (v.open < 1) disc(c, v.from > 0 ? x0 + L : x0, y - .3 * (1 - v.open), .1 + .5 * (1 - v.open), A);
      } void r;
    },
  },
  hideShell: {
    z: 5, draw(c, v, r) {
      const { x, w } = v, m = x + w / 2, B = v.y + 1.7;
      if (v.pup) drawPup(c, { x: m, y: B + .02, s: 1.1, face: 1, mood: 'joy', seed: 4 }, r);
      const up = v.lift * 1.5, tip = v.peek && !r.calm ? .1 + Math.sin(r.t * 2.2) * .03 : v.peek ? .1 : 0;
      if (v.peek) { c.fillStyle = '#1c0f16'; c.beginPath(); c.ellipse(m + .55, B - .22, .8, .3, 0, 0, 7); c.fill(); const shut = !r.calm && r.t % 2.6 < .12; for (const k of [0, .42]) { disc(c, m + .45 + k, B - .24, shut ? .03 : .14, COL.yellow); if (!shut) disc(c, m + .48 + k, B - .23, .07, COL.ink); } }
      c.save(); c.translate(x, B - up); c.rotate(-tip * 1.6 - v.lift * .12); c.translate(-x, -B);
      if (v.move) { c.lineCap = 'round'; c.strokeStyle = '#6b3340'; c.lineWidth = .16; for (const k of [-.5, .5]) { const q = r.calm ? 0 : Math.sin(r.t * 18 + k * 3) * .12; c.beginPath(); c.moveTo(m + k, B - .1); c.lineTo(m + k + q, B + .16); c.stroke(); } }
      c.beginPath(); c.moveTo(x, B - .06); c.bezierCurveTo(x - .02, B - 1.2, x + .7, B - 1.72, m, B - 1.72); c.bezierCurveTo(x + w - .7, B - 1.72, x + w + .02, B - 1.2, x + w, B - .06);
      for (let i = 6; i > 0; i--) c.quadraticCurveTo(x + w * (i - .5) / 6, B + .12, x + w * (i - 1) / 6, B - .06); c.closePath();
      c.fillStyle = '#e0b99c'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f3d9bf'; c.beginPath(); c.ellipse(m - .4, B - 1.3, .9, .55, -.3, 0, 7); c.fill(); c.fillStyle = 'rgba(107,51,64,.3)'; c.fillRect(x, B - .5, w, .6);
      c.strokeStyle = 'rgba(107,51,64,.55)'; c.lineWidth = .07; c.beginPath(); for (let i = 1; i < 6; i++) { c.moveTo(m + (i - 3) * .07, B - 1.7); c.quadraticCurveTo(m + (i - 3) * .42, B - 1, x + w * i / 6, B); } c.stroke(); c.restore();
      c.strokeStyle = '#6b3340'; c.lineWidth = .06; c.stroke(); disc(c, m, B - 1.72, .15, '#a65c58'); c.restore();
    },
    glow: v => v.peek ? { x: v.x + 1.7, y: v.y + 1.4, r: 1.4, c: '#ffdf8c' } : null,
  },
  cupHush: {
    z: 8, draw(c, v, r) {                                                    // a great scuffle of dust, with now and then an ear or a tail
      for (let i = 0; i < 28; i++) { const t = r.calm ? 0 : r.t, a = hash(i * 3) * 6.283 + t * (.8 + hash(i) * .8) * (i % 2 ? 1 : -1), x = v.x + .7 + (v.w - 1.4) * hash(i * 7) + Math.cos(a) * .5, y = v.y + 1.5 + (v.h - 1.9) * hash(i * 11) + Math.sin(a) * .35; c.globalAlpha = .94; disc(c, x, y, .8 + hash(i * 5) * .6, ['#7a5a5c', '#8f6d6a', '#a98379'][i % 3]); }
      c.globalAlpha = 1; for (let i = 0; i < 4; i++) { const q = r.calm ? .5 : (r.t * .9 + i * .37) % 1, x = v.x + 1.4 + i * 1.9, y = v.y + 1.3 - Math.sin(q * Math.PI) * .7; c.fillStyle = '#a8505f'; c.beginPath(); c.moveTo(x - .22, y + .7); c.quadraticCurveTo(x - .1, y - .1, x + .12, y - .2); c.quadraticCurveTo(x + .34, y + .2, x + .3, y + .7); c.fill(); }
      c.strokeStyle = '#f3d9bf'; c.lineWidth = .07; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = v.x + .9 + i * 1.5, y = v.y + 2 + hash(i) * 1.2; c.beginPath(); for (let k = 0; k < 14; k++) c.lineTo(x + Math.cos(k * .7) * k * .03, y + Math.sin(k * .7) * k * .03); c.stroke(); }
    },
  },
  pupDrum: {
    z: 3, draw(c, v, r) {
      const { x, y, h } = v, hit = v.beat > 0 ? Math.abs(Math.sin(v.beat * 25)) * .2 : v.ready && !r.calm ? Math.max(0, Math.sin(r.t * 5)) * .1 : 0;
      drawPup(c, { x: x - .1, y: y + h, s: 1.05, face: 1, mood: v.beat > 0 || v.done ? 'joy' : v.ready ? 'awake' : 'stare', seed: 7, hue: 'yellow' }, r);
      c.fillStyle = '#7a4a3a'; c.beginPath(); c.moveTo(x + .2, y + .62); c.quadraticCurveTo(x + .24, y + 1.4, x + .72, y + 1.4); c.quadraticCurveTo(x + 1.2, y + 1.4, x + 1.24, y + .62); c.fill();
      c.strokeStyle = '#ffdf8c'; c.lineWidth = .06; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(x + .28 + i * .25, y + .7); c.lineTo(x + .4 + i * .2, y + 1.26); c.lineTo(x + .52 + i * .23, y + .7); } c.stroke();
      c.fillStyle = '#f3d9bf'; c.beginPath(); c.ellipse(x + .72, y + .62, .54, .16 + hit * .1, 0, 0, 7); c.fill(); c.strokeStyle = '#a65c58'; c.lineWidth = .07; c.stroke();
      c.strokeStyle = '#d9bfae'; c.lineWidth = .09; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + .25, y + .2 - hit); c.lineTo(x + .62, y + .5 - hit * 1.6); c.stroke(); disc(c, x + .64, y + .5 - hit * 1.6, .1, '#ff9f8d');
    },
    glow: v => v.ready ? { x: v.x + .7, y: v.y + .7, r: 1.7, c: '#ffd9a8' } : null,
  },
  pupHole: {
    z: 1, draw(c, v, r) {
      const x = v.x + .9, y = v.y + .85, R = .92, g = c.createRadialGradient(x, y + .3, 0, x, y, R); g.addColorStop(0, '#e59a70'); g.addColorStop(.6, '#8a4a4e'); g.addColorStop(1, '#3a1f2a');
      c.fillStyle = '#4a3a44'; c.beginPath(); c.ellipse(x, y, R + .2, R * .9 + .2, 0, 0, 7); c.fill(); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, R, R * .9, 0, 0, 7); c.fill();
      c.save(); c.beginPath(); c.ellipse(x, y, R, R * .9, 0, 0, 7); c.clip(); if (v.here > .02) drawPup(c, { x: x, y: y + 1.95 - v.here * 1.05, s: 1.35, face: v.look, mood: v.mood, seed: 3 }, r); c.restore();
      c.fillStyle = '#6b4a50'; c.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; c.moveTo(x + Math.cos(a - .15) * (R + .12), y + Math.sin(a - .15) * (R * .9 + .12)); c.lineTo(x + Math.cos(a + .1) * R * (.8 + hash(k + v.n) * .1), y + Math.sin(a + .1) * R * .74); c.lineTo(x + Math.cos(a + .15) * (R + .12), y + Math.sin(a + .15) * (R * .9 + .12)); } c.fill();
    },
    glow: v => ({ x: v.x + .9, y: v.y + .9, r: 2.2, c: '#ffb98a' }),
  },

  // ---- den-3
  pup: { z: 6, draw: (c, v, r) => drawPup(c, { x: v.x + .45 + (v.brr && !r.calm ? Math.sin(r.t * 38) * .035 : 0), y: v.y + .95, face: v.face, walk: v.walk, hue: v.hue, mood: v.mood, seed: v.n + 1, s: 1.12 }, r), glow: v => v.mood === 'stare' ? { x: v.x + .45, y: v.y + .4, r: 1.6 } : null },
  nest: {
    z: 5, draw(c, v, r) {
      const { x, y } = v, sh = v.shake && !r.calm ? Math.sin(r.t * 30) * .04 * v.shake : 0, H = v.hue ? HUE[v.hue] : '#8a6f6c', D = v.hue ? HUE_DARK[v.hue] : '#6b5558';
      c.translate(sh, 0);
      c.fillStyle = D; c.beginPath(); c.ellipse(x + 1.1, y + .16, 1.08, .3, 0, Math.PI, 0); c.fill();                       // wool at the back
      c.beginPath(); c.moveTo(x - .22, y - .12); c.quadraticCurveTo(x + .05, y + .8, x + .6, y + .84); c.lineTo(x + 1.6, y + .84); c.quadraticCurveTo(x + 2.15, y + .8, x + 2.42, y - .12); c.quadraticCurveTo(x + 1.1, y + .42, x - .22, y - .12); c.fillStyle = '#6b4a3e'; c.fill(); brush(c, x - .2, y - .1, 2.6, 1, x, '#e0b088', '#1c0f10', 26);
      c.strokeStyle = '#3d2822'; c.lineWidth = .045; for (const k of [.36, .58]) { c.beginPath(); c.moveTo(x + .02 + k * .2, y + k - .06); c.quadraticCurveTo(x + 1.1, y + k + .24, x + 2.18 - k * .2, y + k - .06); c.stroke(); }
      c.fillStyle = H; c.beginPath(); c.moveTo(x - .1, y - .02); for (let i = 0; i <= 9; i++) c.quadraticCurveTo(x + .02 + (i - .5) * .24, y + .02 + Math.sin(i / 9 * Math.PI) * .12, x + .02 + i * .24, y + .06 + Math.sin(i / 9 * Math.PI) * .18); for (let i = 9; i >= 0; i--) c.quadraticCurveTo(x + .14 + i * .24, y + .48 + Math.sin(i / 9 * Math.PI) * .22, x + .02 + i * .24, y + .24 + Math.sin(i / 9 * Math.PI) * .2); c.fill();
      if (v.hue) { disc(c, x + 1.1, y + .52, .3, H); hueMark(c, v.hue, x + 1.1, y + .52, .26, 'rgba(40,14,20,.85)'); } else { disc(c, x + 1.1, y + .52, .26, D); }
      const k = Math.max(v.warm, v.heat * .7);                                    // warmth curls up out of the wool; a cold bed has rime along its edge
      if (k > .02 && !v.full) { const g = c.createRadialGradient(x + 1.1, y + .1, 0, x + 1.1, y + .1, 1.9); g.addColorStop(0, 'rgba(255,200,120,.85)'); g.addColorStop(1, 'rgba(255,160,90,0)'); c.globalAlpha = k * .8; c.fillStyle = g; c.fillRect(x - .9, y - 1.8, 4, 2.6); c.strokeStyle = '#fff0c8'; c.lineWidth = .09; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = r.calm ? .5 : (r.t * .5 + i / 3) % 1, X = x + .45 + i * .65; c.globalAlpha = k * Math.sin(q * Math.PI); c.beginPath(); c.moveTo(X, y - q * 1.1); c.quadraticCurveTo(X + .22, y - .22 - q * 1.1, X, y - .42 - q * 1.1); c.quadraticCurveTo(X - .2, y - .6 - q * 1.1, X + .04, y - .78 - q * 1.1); c.stroke(); } c.globalAlpha = 1; }
      else if (!v.full) { c.strokeStyle = '#d5f3f4'; c.lineWidth = .05; c.lineCap = 'round'; c.globalAlpha = .75; c.beginPath(); for (let i = 0; i < 7; i++) { const X = x + .1 + i * .33, Y = y + .02 + Math.sin(i / 6 * Math.PI) * .14; c.moveTo(X - .09, Y); c.lineTo(X + .09, Y); c.moveTo(X, Y - .09); c.lineTo(X, Y + .09); } c.stroke(); c.globalAlpha = 1; }
    },
    glow: v => v.full ? { x: v.x + 1.1, y: v.y, r: 2.6, c: '#ffcf9a' } : v.warm > 0 ? { x: v.x + 1.1, y: v.y, r: 1.8 + v.warm * 1.4, c: '#ffb46d' } : v.hue ? { x: v.x + 1.1, y: v.y + .3, r: 1.3 } : null,
  },
  denWatcher: { z: -5, draw: (c, v, r) => drawWeary(c, v, r, { lid: v.lid, look: v.look, mouth: v.lid > .8 ? 'smile' : 'sad' }) },

  // ---- den-4
  denPlank: { z: 2, draw(c, v, r) { const { x, y, w } = v, j = v.t && !r.calm ? Math.sin(r.t * 50) * .04 : 0; for (let i = 0; i < 5; i++) { const q = x + i * w / 5, d = Math.sin((i + .5) / 5 * Math.PI) * (.1 + v.t * .5); rr(c, q + .03, y + d + j, w / 5 - .06, .3, .07); c.fillStyle = i % 2 ? '#8f6a4e' : '#a37b5a'; c.fill(); rr(c, q + .03, y + d + j, w / 5 - .06, .3, .07); brush(c, q, y + d, w / 5, .3, i, '#f0cfa8', '#2a1512', 6); } c.strokeStyle = '#4a2f28'; c.lineWidth = .06; c.beginPath(); c.moveTo(x, y + .15); c.quadraticCurveTo(x + w / 2, y + .5 + v.t, x + w, y + .15); c.stroke(); } },
  denCord: {
    z: 3, draw(c, v, r) {
      const x = v.x + .25, y = v.y, l = v.h - .5 + v.pull * .5, sw = r.calm ? 0 : Math.sin(r.t * 1.3 + x) * .04;
      c.lineCap = 'round'; c.strokeStyle = '#8f7462'; c.lineWidth = .1; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sw, y + l * .5, x + sw, y + l - .3); c.stroke();
      c.fillStyle = HUE_DARK[v.hue]; rr(c, x + sw - .36, y + l - .42, .72, .78, .2); c.fill(); c.fillStyle = HUE[v.hue]; rr(c, x + sw - .32, y + l - .42, .64, .68, .18); c.fill(); hueMark(c, v.hue, x + sw, y + l - .08, .26, 'rgba(40,14,20,.85)');
      if (v.knot) { c.strokeStyle = '#d9bfae'; c.lineWidth = .1; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x + sw, y + l - .75); c.bezierCurveTo(x + sw + s * .7, y + l - 1.3, x + sw + s * .8, y + l - .5, x + sw, y + l - .75); } c.stroke(); }
      c.strokeStyle = HUE[v.hue]; c.lineWidth = .06; c.beginPath(); for (const k of [-.2, 0, .2]) { c.moveTo(x + sw + k, y + l + .34); c.lineTo(x + sw + k * 1.3, y + l + .56); } c.stroke();
    }, glow: v => ({ x: v.x + .25, y: v.y + v.h - .5, r: 1.3 }),
  },
  denLever: {
    z: 2, draw(c, v) {
      const x = v.x + .3, y = v.y + v.h; c.lineCap = 'round'; c.save(); c.translate(x, y - .3); c.rotate(v.pull ? .55 : -.4); c.strokeStyle = '#8f7462'; c.lineWidth = .15; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.95); c.stroke(); disc(c, 0, -1.02, .2, '#d9bfae'); disc(c, -.05, -1.08, .07, '#fff3e0'); if (v.knot) { c.strokeStyle = '#d9bfae'; c.lineWidth = .08; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(0, -.55); c.bezierCurveTo(s * .6, -1, s * .7, -.3, 0, -.55); } c.stroke(); } c.restore();
      c.fillStyle = '#5d4650'; c.beginPath(); c.moveTo(x - .5, y); c.quadraticCurveTo(x - .4, y - .5, x, y - .52); c.quadraticCurveTo(x + .4, y - .5, x + .5, y); c.fill(); c.strokeStyle = '#8a6f76'; c.lineWidth = .05; c.beginPath(); c.arc(x, y, .32, 3.6, 5.8); c.stroke();
    },
  },
  denShutter: {
    z: -1, draw(c, v, r) {
      const { x, y, w, h } = v, j = v.shake && !r.calm ? Math.sin(r.t * 45) * .05 * v.shake : 0; rr(c, x + j, y, w, h, .1); c.fillStyle = HUE[v.hue]; c.fill(); c.save(); c.clip(); c.fillStyle = HUE_DARK[v.hue]; c.fillRect(x + j, y, w * .3, h); c.fillStyle = 'rgba(60,24,30,.3)'; for (let k = .8; k < h; k += .8) c.fillRect(x + j, y + k, w, .07); c.restore(); rr(c, x + j, y, w, h, .1); brush(c, x, y, w, h, x, '#fff', '#401b10', 30);
      disc(c, x + j + w / 2, y + h - 1.5, .42, 'rgba(60,24,30,.35)'); hueMark(c, v.hue, x + j + w / 2, y + h - 1.5, .34, '#2b1210'); rr(c, x + j - .08, y + h - .3, w + .16, .3, .08); c.fillStyle = '#5b4038'; c.fill();
    }, glow: v => ({ x: v.x + .4, y: v.y + v.h - 1.5, r: 1.6 }),
  },
  denPlug: { z: -1, draw(c, v, r) { const { x, y, w, h } = v, j = v.shake && !r.calm ? Math.sin(r.t * 45) * .05 * v.shake : 0; rr(c, x + j - .05, y - .05, w + .1, h + .1, .32); c.fillStyle = '#7d6a70'; c.fill(); rr(c, x + j - .05, y - .05, w + .1, h + .1, .32); brush(c, x, y, w, h, x, '#fff', '#1c0f18', 24); c.strokeStyle = '#4e4048'; c.lineWidth = .06; for (const q of [.24, .38]) { c.beginPath(); c.arc(x + j + w / 2, y + h / 2, q, .4, 5.6); c.stroke(); } } },
  denTooth: { z: -1, draw(c, v) { const { x, y, w, h } = v, b = y + h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + .02, b - .8); c.quadraticCurveTo(x + w * .1, b - .1, x + w * .25, b); c.quadraticCurveTo(x + w * .42, b - .1, x + w * .5, b - .55); c.quadraticCurveTo(x + w * .58, b - .1, x + w * .75, b); c.quadraticCurveTo(x + w * .9, b - .1, x + w - .02, b - .8); c.lineTo(x + w, y); c.closePath(); const g = c.createLinearGradient(0, y, 0, b); g.addColorStop(0, '#4a3f48'); g.addColorStop(1, '#a8959a'); c.fillStyle = g; c.fill(); brush(c, x, y, w, h, x, '#fff', '#1c0f18', 40); } },
  denPuff: {
    z: 3, draw(c, v, r) {
      const x = v.x + .8, y = v.y + .7, k = v.swell, S = 1 + k * .55, j = k > .6 && !r.calm ? Math.sin(r.t * 40) * .03 : 0;
      c.strokeStyle = '#d9bfae'; c.lineWidth = .22; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - .25); c.stroke();
      c.save(); c.translate(x + j, y - .12); c.scale(S, S * (v.burst ? .6 : 1)); const g = c.createRadialGradient(-.1, -.4, .05, 0, -.3, .75); g.addColorStop(0, k > .05 ? '#fff0b8' : '#ead3c0'); g.addColorStop(1, k > .05 ? '#ff9f6d' : '#b48a86'); c.fillStyle = g; c.beginPath(); c.moveTo(-.72, 0); c.bezierCurveTo(-.85, -.85, .85, -.85, .72, 0); c.quadraticCurveTo(0, .14, -.72, 0); c.fill();
      c.fillStyle = 'rgba(110,50,60,.45)'; for (const [a, b, q] of [[-.4, -.3, .08], [-.05, -.48, .1], [.35, -.28, .09], [.05, -.16, .06]]) disc(c, a, b, q, 'rgba(110,50,60,.45)'); c.restore();
      if (v.burst) for (let i = 0; i < 16; i++) { const a = hash(i * 3.3) * 6.28, q = (1.15 - v.burst * .35) * (.4 + hash(i * 7) * 1.1); c.globalAlpha = .5 * v.burst; disc(c, x + Math.cos(a) * q, y - .75 + Math.sin(a) * q * .7 - (1 - v.burst) * .5, .2 + hash(i) * .28, i % 3 ? '#ffcf8c' : '#ff9f8d'); } c.globalAlpha = 1;
    }, glow: v => v.swell || v.burst ? { x: v.x + .8, y: v.y + .1, r: 1.4 + v.swell, c: '#ffb46d' } : null,
  },
  denRootDoor: { z: -1, draw(c, v, r) { const { x, y, w, h } = v; c.lineCap = 'round'; for (let k = 0; k < 7; k++) { c.strokeStyle = ['#6b4f55', '#53404a', '#7d5f5c'][k % 3]; c.lineWidth = .3 - (k % 3) * .06; c.beginPath(); for (let i = 0; i <= 10; i++) c.lineTo(x + w * (.5 + Math.sin(i * .8 + k * 1.7) * .48), y - .1 + (h + .2) * i / 10); c.stroke(); } void r; } },
  heartRoot: {
    z: 4, draw(c, v, r) {
      const x = v.x + .55, y = 9.2, b = r.calm ? 1 : 1 + Math.max(0, Math.sin(r.t * 3.1)) * .07, o = v.open, lit = v.glow || o > 0;
      c.lineCap = 'round'; for (let k = 0; k < 6; k++) { c.strokeStyle = k % 2 ? '#6b4f55' : '#53404a'; c.lineWidth = .24; const a = (k - 2.5) * .5; c.globalAlpha = 1 - o * .7; c.beginPath(); c.moveTo(x + a * 1.2, y - 2.4); c.quadraticCurveTo(x + a * 2.4 * (1 + o), y, x + a * 1.2, y + 2.3); c.stroke(); } c.globalAlpha = 1;
      if (lit) { const g = c.createRadialGradient(x, y, 0, x, y, 2.6 + o * 3); g.addColorStop(0, 'rgba(255,190,140,.75)'); g.addColorStop(1, 'rgba(255,190,140,0)'); c.fillStyle = g; c.fillRect(x - 6, y - 6, 12, 12); }
      c.save(); c.translate(x, y); c.scale(b * (1 + o * .4), b * (1 + o * .4)); c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-1.6, -.1, -.9, -1.3, 0, -.55); c.bezierCurveTo(.9, -1.3, 1.6, -.1, 0, 1); c.fillStyle = lit ? '#ff9f8d' : '#8a4a52'; c.fill(); brush(c, -1, -1, 2, 2, 4, '#fff', '#300', 16); c.restore();
    }, glow: v => ({ x: v.x + .55, y: 9.2, r: v.open ? 5 : 2.2, c: '#ff9f8d' }),
  },

  // ---- den-5
  denWeary: {
    z: -5, draw(c, v, r) {
      const j = v.wince && !r.calm ? Math.sin(r.t * 34) * .06 : 0;
      drawWeary(c, { x: v.x + j, y: v.y, w: v.w, h: v.h }, r, { lid: v.lid, look: v.look, mouth: v.mouth });
      const y = v.y + v.h - .6;                                    // forepaws folded in front, with the sore pads up
      for (const k of [-1, 1]) { const x = v.x + v.w / 2 + k * v.w * .41, q: number[] = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; q.push(x + Math.sin(a) * 2, y - 1.5 - Math.cos(a) * (Math.cos(a) > 0 ? 1.4 : 1.1)); } fur(c, q, { base: '#6b2735', light: '#a14c5a', tuft: .24, hairs: 50, seed: 30 + k }); }
      const q: number[] = []; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; q.push(v.x + v.w / 2 + Math.sin(a) * 3.1, y - 1.7 - Math.cos(a) * 1.75); } c.globalAlpha = .55; fur(c, q, { base: '#8d4152', light: '#c9707a', dark: '#6b2735', tuft: .22, hairs: 50, seed: 35, rim: '' }); c.globalAlpha = 1;
      if (v.cosy > 0) for (let k = 0; k < 6; k++) {                   // and here they all come
        const to = v.x + v.w * (.27 + k * .092), f = clamp(v.cosy * 1.9 - k * .16), x = v.x + v.w + 9 + (to - v.x - v.w - 9) * f; drawPup(c, { x, y: v.y + v.h - 1.5, face: f < 1 ? -1 : k % 2 ? 1 : -1, walk: f < 1 ? 1 : 0, mood: f < 1 ? 'awake' : 'asleep', hue: ['teal', 'yellow', 'coral'][k % 3], seed: k + 1, s: 1.35 }, r); }
    }, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h * .4, r: 9, c: v.cosy ? '#e0906a' : '#8a5a58' }),
  },
  furPatch: {
    z: -3, draw(c, v, r) {
      const x = v.x + .9, y = v.y + .9, g = v.glow, j = v.sore && !r.calm ? Math.sin(r.t * 40) * .06 : 0; c.translate(x + j, y); c.lineCap = 'round';
      if (g > .02) { const q = c.createRadialGradient(0, 0, 0, 0, 0, 2.3); q.addColorStop(0, 'rgba(255,240,190,.9)'); q.addColorStop(.4, 'rgba(255,190,120,.5)'); q.addColorStop(1, 'rgba(255,170,110,0)'); c.globalAlpha = g * (.85 + Math.sin(r.t * 5) * .15); c.fillStyle = q; c.fillRect(-2.4, -2.4, 4.8, 4.8); c.globalAlpha = 1; }
      // a whorl of fur: tangled when sore, combed when calm
      for (let k = 0; k < 22; k++) { const a = k * .72, R = .16 + k * .036, l = .3, s = v.calm ? 1.35 : 1.35 + (hash(k * 3 + v.n) - .5) * 1.5; c.strokeStyle = g > .4 ? (k % 2 ? '#fff6d8' : '#ffdf8c') : v.calm ? '#f0b8a0' : k % 2 ? '#c9707a' : '#a14c5a'; c.lineWidth = .085; c.beginPath(); c.moveTo(Math.cos(a) * R, Math.sin(a) * R); c.quadraticCurveTo(Math.cos(a) * R + Math.cos(a + s) * l * .6, Math.sin(a) * R + Math.sin(a + s) * l * .6, Math.cos(a + .25) * R + Math.cos(a + s + .5) * l, Math.sin(a + .25) * R + Math.sin(a + s + .5) * l); c.stroke(); }
      if (v.tuck > 0) {                                             // snug: a ring of warmth that draws in as it cools, and shivers when it is nearly gone
        const low = v.tuck < .35, sh = low && !r.calm ? Math.sin(r.t * 30) * .05 : 0; c.translate(sh, 0); c.strokeStyle = low ? '#ff8f7d' : '#ffcf8c'; c.lineWidth = .13; c.globalAlpha = low && !r.calm ? .65 + Math.sin(r.t * 9) * .3 : .85; c.beginPath(); c.arc(0, 0, 1.08, -Math.PI / 2, -Math.PI / 2 + 6.283 * v.tuck); c.stroke(); c.globalAlpha = 1;
      }
      if (v.calm) for (let k = 0; k < 5; k++) { const t = (r.t * .6 + k * .2) % 1; c.globalAlpha = Math.sin(t * Math.PI) * .8; disc(c, Math.sin(k * 2.4) * .8, .4 - t * 2, .07, '#ffdf8c'); }
    }, glow: v => v.glow > .05 ? { x: v.x + .9, y: v.y + .9, r: 1 + v.glow * 3, c: '#ffd08a' } : null,
  },
  denArm: { z: -1, draw(c, v) { const { x, y } = v; fur(c, [...curve([x - .1, y + 10, x - .1, y + 5, x + .05, y + 1.2, x + .9, y + .05, x + 1.75, y + 1.2, x + 1.9, y + 5, x + 1.9, y + 10], 6)], { base: '#6b2735', light: '#a14c5a', tuft: .24, hairs: 90, seed: 12 }); c.fillStyle = '#d9a090'; for (const [a, b, q] of [[.4, 1.4, .2], [.9, 1.1, .22], [1.4, 1.4, .2], [.9, 1.95, .36]]) { c.beginPath(); c.ellipse(x + a, y + b, q, q * .8, 0, 0, 7); c.fill(); } } },

  // ---- den-6
  denRide: { z: 3, draw: (c, v, r) => drawRide(c, v as any, r), glow: v => ({ x: v.x + v.w / 2, y: v.y, r: 7 + v.got.length * .35, c: '#ffc890' }) },
  howlCue: {                                                       // a great old lantern, unlit since the bell stopped
    z: -1, glow: v => v.flash > .05 || v.glory ? { x: v.x + 1, y: v.y + 1.6, r: 2 + v.flash * 5 + v.glory * 9, c: '#ffd59a' } : { x: v.x + 1, y: v.y + 1.6, r: 1.6, c: '#8a6f76' },
    draw(c, v, r) {
      const x = v.x + 1, y = v.y + 1.6, k = Math.max(v.flash, v.glory), sw = r.calm ? 0 : Math.sin(r.t * 1.1) * .06; c.lineCap = 'round'; c.strokeStyle = '#8f7462'; c.lineWidth = .09; c.beginPath(); c.moveTo(x, y - 1.3); c.lineTo(x, y - 5); c.stroke();
      if (k > .02) { const R = 4.2 + v.glory * 5, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,240,190,.95)'); g.addColorStop(.35, 'rgba(255,200,120,.45)'); g.addColorStop(1, 'rgba(255,170,110,0)'); c.globalAlpha = k; c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); c.globalAlpha = 1; }
      c.save(); c.translate(x, y); c.rotate(sw); c.fillStyle = k > .3 ? '#ffe9b0' : '#8a6a58'; c.beginPath(); c.ellipse(0, 0, 1.05, 1.25, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(60,24,30,.45)'; c.lineWidth = .07; for (const o of [-.75, -.38, 0, .38, .75]) { c.beginPath(); c.ellipse(0, o, 1.03 * Math.sqrt(1 - (o / 1.25) ** 2), .12, 0, 0, 3.15); c.stroke(); }
      c.fillStyle = '#6b4a3e'; rr(c, -.42, -1.42, .84, .26, .08); c.fill(); rr(c, -.42, 1.16, .84, .24, .08); c.fill();
      // its sign: a dot is a quick blink, a bar is a long one, a sunburst is everybody at once
      if (v.on || v.glory) { const col = '#4a1a25'; if (v.long === 0) disc(c, 0, 0, .2, col); else if (v.long === 1) { rr(c, -.55, -.17, 1.1, .34, .17); c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = .1; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(Math.cos(a) * .24, Math.sin(a) * .24); c.lineTo(Math.cos(a) * .52, Math.sin(a) * .52); } c.stroke(); disc(c, 0, 0, .17, col); } if (v.gotW) { c.strokeStyle = COL.yellow; c.lineWidth = .12; c.beginPath(); c.arc(0, 0, 1.42, 0, 7); c.stroke(); } }
      c.restore(); if (v.on || v.glory) for (let i = 0; i < 4; i++) disc(c, x - .75 + i * .5, y + 1.85, .16, i < v.n ? COL.yellow : '#5d4650');
    },
  },
  sleepLantern: {
    z: 4, draw(c, v, r) {
      const x = v.x + .6, y = v.y + .7, k = v.wake, H = HUE[v.hue], b = r.calm ? 0 : Math.sin(r.t * (k ? 6 : 1.2) + x) * .08; c.translate(x, y + b); c.lineCap = 'round';
      if (!k) { c.strokeStyle = '#8f7462'; c.lineWidth = .05; c.beginPath(); c.moveTo(0, -.5); c.quadraticCurveTo(.2, -1.4, -.1, -2.4); c.stroke(); }
      if (k) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 2.2); g.addColorStop(0, H + 'dd'); g.addColorStop(1, H + '00'); c.globalAlpha = k; c.fillStyle = g; c.fillRect(-2.2, -2.2, 4.4, 4.4); c.globalAlpha = 1; }
      const flap = k ? Math.sin(r.t * 16) * .5 : -.9; for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(flap); c.fillStyle = k ? '#fff3d6' : '#a58a80'; c.beginPath(); c.moveTo(.2, -.2); c.bezierCurveTo(.7, -.8, 1.15, -.4, .95, .1); c.quadraticCurveTo(.6, .15, .2, .05); c.fill(); c.restore(); }
      c.fillStyle = k ? H : HUE_DARK[v.hue]; c.beginPath(); c.ellipse(0, 0, .4, .52, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(60,24,30,.4)'; c.lineWidth = .05; for (const o of [-.22, 0, .22]) { c.beginPath(); c.ellipse(0, o, .39 * Math.sqrt(1 - (o / .52) ** 2), .05, 0, 0, 3.15); c.stroke(); }
      hueMark(c, v.hue, 0, 0, .26, 'rgba(40,14,20,.75)'); c.fillStyle = '#6b4a3e'; rr(c, -.18, -.62, .36, .14, .05); c.fill(); rr(c, -.18, .48, .36, .12, .05); c.fill();
    }, glow: v => ({ x: v.x + .6, y: v.y + .7, r: v.wake ? 3.4 : 1.2, c: HUE[v.hue] }),
  },
  rideShroom: {                                                    // the whole cave lights up as it goes by
    z: -2, draw(c, v, r) { const x = v.x + .7, y = v.y + v.h, col = FUNGUS[v.n], k = v.near; if (k > .02) { const g = c.createRadialGradient(x, y - v.h * .75, 0, x, y - v.h * .75, 1 + v.h * 1.1); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = k * .75; c.fillStyle = g; c.fillRect(x - 5, y - v.h - 5, 10, 10); c.globalAlpha = 1; } c.save(); c.translate(x, y); c.scale(1 + k * .1, 1 + Math.sin(r.t * 9 + x) * .07 * k); c.translate(-x, -y); shroom(c, x, y, v.h, k > .15 ? col : ['#4f8a84', '#a08a5c', '#a0665f'][v.n], r.calm ? 0 : r.t); c.restore(); },
    glow: v => v.near > .05 ? { x: v.x + .7, y: v.y + v.h * .3, r: 1 + v.near * 4, c: FUNGUS[v.n] } : null,
  },
  leafHeap: { z: 5, draw(c, v) { const n = 26, C = ['#ff8f7d', '#e0a94a', '#c9574c', '#ffdf8c']; for (let i = 0; i < n; i++) { const a = hash(i * 3.7 + v.x), q = 1 - v.hit, fly = v.hit > 0 ? q : 0, h = v.hit > 0 ? 1 - Math.min(1, q * 1.2) * .0 : 1; const x = v.x + .1 + a * 2.2 + (a - .5) * fly * 5, y = v.y + .75 - hash(i * 5) * (1 - Math.abs(a - .5) * 1.7) * .62 - (fly ? Math.sin(Math.min(1, fly * 1.25) * Math.PI) * (1.5 + hash(i) * 2.6) : 0) * h; c.save(); c.translate(x, y); c.rotate(hash(i * 7) * 6 + fly * 9); c.fillStyle = C[i % 4]; c.beginPath(); c.moveTo(-.24, 0); c.quadraticCurveTo(0, -.2, .24, 0); c.quadraticCurveTo(0, .16, -.24, 0); c.fill(); c.restore(); } } },
  homeLight: { z: -7, draw(c, v) { const g = c.createRadialGradient(v.x + 3.7, v.y + 7, .5, v.x + 3.7, v.y + 7, 13); g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(.35, 'rgba(255,190,120,.5)'); g.addColorStop(1, 'rgba(255,170,110,0)'); c.fillStyle = g; c.fillRect(v.x - 1, v.y - 6, 20, 17); }, glow: v => ({ x: v.x + 3.7, y: v.y + 6, r: 13, c: '#ffd59a' }) },
});
void clamp;
