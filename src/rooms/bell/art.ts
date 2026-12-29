/** Pictures of this place's things, for Wick's half. */
import { COL, HUE, HUE_DARK, brush, clamp, defineArt, sprite, stillArt, disc, hash, hueMark, rr, type C2 } from '../../render/base.ts';
import { dressPlace } from '../../render/backdrop.ts';
import { DUSK, bellPath, cloud, drawBell, drawFolk, drawHouse, drawVillager, halo, lamp, lampLine, line, rope, village, windowGlow } from './paint.ts';
import { visionLamp } from './kinds.ts';

dressPlace(4, village);

export function plankArt(c: C2, x: number, y: number, w: number, h: number, seed: number) {
  rr(c, x, y, w, h, .1); c.fillStyle = DUSK.beamLit; c.fill(); rr(c, x, y, w, h, .1); brush(c, x, y, w, h, seed, '#ffe2ac', '#3a200c', 14 + w * 3); c.fillStyle = DUSK.beam; c.fillRect(x + .05, y + h * .62, w - .1, h * .38);
  for (let i = .2; i < w; i += 1.3) disc(c, x + i, y + h * .3, .045, DUSK.beam);
}
stillArt('ladder', 'plinth', 'tally', 'parcel');
defineArt({
  villager: {
    z: 3, glow: v => ({ x: v.x + v.w / 2, y: v.y + .3, r: v.hold ? 3 : 1.8 }),
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h; halo(c, x, v.y + v.h * .15, v.h * .55, .45);
      drawVillager(c, { x, y, h: v.h, face: v.face, n: v.n, walk: v.walk, joy: v.joy, no: v.no ? 1 : 0, lamp: v.hold || null, hue: v.done ? 'cream' : 'yellow', shut: v.shut || (v.say.length > 0 && Math.sin(r.t * 9) > .4) }, r.t, r.calm);
      if (v.done) halo(c, x + v.face * .6, v.y, 1.4, .8);
      if (v.say.length) cloud(c, x, v.y - .45, v.say, r.t);
    },
  },
  festoon: { z: -6, draw(c, v, r) { lampLine(c, v.x, v.y, v.x + v.w, v.y, v.h, v.n, v.x, .34 + .12 * v.on, r.calm ? 0 : r.t, .4 + .75 * v.on); } },
  house: { z: -4, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h * .6, r: 4 + v.on * 2 }), draw(c, v, r) { drawHouse(c, v.x, v.y, v.w, v.h, v.style, .4 + .6 * v.on, r.t); const g = v.y + v.h; lamp(c, v.x + v.w * .04 - .1, v.y + v.h * .36, .8, 'yellow', 1, Math.sin(r.t + v.x) * .06); lamp(c, v.x + v.w * .96 + .1, v.y + v.h * .36, .8, 'coral', 1, Math.sin(r.t + 1 + v.x) * .06); if (v.style === 1) { for (const k of [.17, .5, .83]) { const x = v.x + v.w * k; rr(c, x - .3, g - 4.6, .6, .5, .15); c.fillStyle = DUSK.bronzeDark; c.fill(); windowGlow(c, x, g - 3, .5, .5 + v.on * .5, 1); } } } },
  burrow: {
    z: -2,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, j = v.rattle ? Math.sin(r.t * 60) * .06 : 0; windowGlow(c, x + j, y, v.w / 2, v.on ? 1 : v.open ? .8 : .12);
      if (!v.open) { for (const k of [-.36, 0, .36]) { c.fillStyle = k ? DUSK.beam : DUSK.beamLit; rr(c, x + j - .58, y + k - .15, 1.16, .26, .08); c.globalAlpha = v.on ? .55 : 1; c.fill(); } c.globalAlpha = 1; }
    },
  },
  burr: {
    z: 4,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h - .34 - Math.abs(Math.sin(r.t * 5)) * .08; c.save(); c.translate(x, y); c.strokeStyle = '#8a5f86'; c.lineWidth = .07; c.lineCap = 'round';
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28 + Math.sin(r.t * 3 + i) * .05; c.beginPath(); c.moveTo(Math.cos(a) * .24, Math.sin(a) * .24); c.lineTo(Math.cos(a) * (.4 + (i % 2) * .06), Math.sin(a) * (.4 + (i % 2) * .06)); c.stroke(); }
      disc(c, 0, 0, .32, '#a97aa5'); disc(c, .02, .06, .2, '#d9b3d2'); for (const s of [-1, 1]) { disc(c, s * .12, -.04, .08, '#fffbe8'); disc(c, s * .12 + .02, -.03, .04, COL.ink); } c.restore();
    },
  },
  mat: { z: 1, draw(c, v) { rr(c, v.x, v.y, v.w, v.h + .06, .1); c.fillStyle = '#b06a52'; c.fill(); for (let i = .15; i < v.w; i += .28) line(c, .05, '#e6b08a', v.x + i, v.y + .04, v.x + i, v.y + v.h); } },
  tap: {
    z: 1, draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, j = v.dry ? Math.sin(r.t * 50) * .05 : 0; line(c, .2, DUSK.bronzeDark, x, v.y + v.h + .4, x, y); line(c, .3, DUSK.bronze, x - .22, v.y + v.h + .3, x + .22, v.y + v.h + .3);
      c.save(); c.translate(x + j, y); c.rotate(v.turn * Math.PI * 2); for (let i = 0; i < 5; i++) { c.rotate(Math.PI * .4); disc(c, .34, 0, .15, i ? DUSK.bronzeLit : HUE.coral); } disc(c, 0, 0, .33, DUSK.bronzeLit); disc(c, 0, 0, .2, DUSK.bronze); line(c, .07, HUE.coral, .05, 0, .28, 0); c.restore();
      if (v.shut) halo(c, x, y, .9, .7);
    },
  },
  pail: {
    z: 5,
    draw(c, v) {
      const { x, y, w, h } = v; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w * .84, y + h); c.lineTo(x + w * .16, y + h); c.closePath(); c.fillStyle = HUE[v.hue]; c.fill(); c.save(); c.clip(); c.fillStyle = HUE_DARK[v.hue]; c.fillRect(x, y, w * .3, h); brush(c, x, y, w, h, x, '#fff', '#401b10', 12); c.restore();
      c.strokeStyle = DUSK.bronzeDark; c.lineWidth = .07; c.beginPath(); c.moveTo(x + .03, y + .16); c.lineTo(x + w - .03, y + .16); c.moveTo(x + w * .12, y + h * .8); c.lineTo(x + w * .88, y + h * .8); c.stroke();
      c.beginPath(); c.ellipse(x + w / 2, y, w / 2, .1, 0, 0, 7); c.fillStyle = v.full ? '#8fd6e0' : DUSK.bronzeDark; c.fill(); hueMark(c, v.hue, x + w / 2, y + h * .5, .24, 'rgba(60,34,14,.75)');
    },
  },
  plank: { z: 0, draw(c, v) { plankArt(c, v.x, v.y, v.w, v.h, v.x); for (const k of [.35, v.w - .35]) line(c, .12, DUSK.beam, v.x + k, v.y + v.h, v.x + k + (k < 1 ? .5 : -.5), v.y + v.h + .7); } },
  ladder: { z: -1, draw(c, v) { for (const k of [.05, v.w - .05]) rope(c, [v.x + k, v.y - .1, v.x + k + .04, v.y + v.h / 2, v.x + k, v.y + v.h], .1); for (let i = .35; i < v.h; i += .55) { rr(c, v.x - .1, v.y + i, v.w + .2, .15, .06); c.fillStyle = i % 1.1 < .5 ? DUSK.beamLit : DUSK.beam; c.fill(); } } },
  danceFloor: {
    z: 1, glow: v => v.hum > 0 ? { x: v.x + v.w / 2, y: v.y, r: 6 } : null,
    draw(c, v, r) {
      plankArt(c, v.x, v.y + .18, v.w, v.h, 9); if (v.hum > 0) { halo(c, v.x + v.w / 2, v.y + .2, 5, .5 * v.hum); for (let k = 0; k < 3; k++) { c.globalAlpha = v.hum * (.75 - k * .2); c.strokeStyle = COL.yellow; c.lineWidth = .07; c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(v.x + v.w * i / 40, v.y - .05 - k * .2 + Math.sin(i * 1.1 + r.t * 14 + k) * .06); c.stroke(); } c.globalAlpha = 1; }
      for (let k = 0; k < 3; k++) { const x = v.x + v.w * (.35 + k * .15); disc(c, x, v.y + .45, .13, k < v.step ? COL.yellow : DUSK.bronzeDark); if (k < v.step) halo(c, x, v.y + .45, .6, .8); }
    },
  },
  lanternGate: {
    z: 0, glow: v => ({ x: v.x + .5, y: v.y + v.h * .6, r: 1.5 + v.n }),
    draw(c, v, r) {
      const { x, y, w, h } = v; for (const k of [.1, .37, .63, .9]) rope(c, [x + w * k, y - 2, x + w * k, y + h - .1], .12);
      for (let i = 0; i < 9; i++) { const ly = y + .3 + i * (h - 1) / 8; rr(c, x - .12, ly, w + .24, .2, .08); c.fillStyle = i % 2 ? DUSK.beam : DUSK.beamLit; c.fill(); }
      for (let k = 0; k < 3; k++) lamp(c, x + w / 2, y + h - 5.6 + k * 1.75, 1.35, ['yellow', 'teal', 'coral'][k], k < v.n ? 1 : 0, Math.sin(r.t * 1.3 + k) * .04);
    },
  },
  /** Evening haze over the top edge, where open sky meets the picture's frame, and on up for windows taller than the room. */
haze: { z: 1, draw(c, v, r) { for (const [col, a] of [[r.pal.sky[0], 1], ['#7f6568', v.dusk]] as [string, number][]) { if (!a) continue; c.globalAlpha = a; const g = c.createLinearGradient(0, v.y, 0, v.y + v.h); g.addColorStop(0, col); g.addColorStop(.6, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(v.x - 20, v.y - 40, v.w + 40, v.h + 40); } } },
  // ---- bell-2
  timbers: {
    z: -6,
    draw(c, v, r) {
      const { x, y, w, h } = v; for (const k of [x + 1, x + w - 1]) { c.fillStyle = '#5d4a2c'; c.fillRect(k - .7, y, 1.4, h); c.fillStyle = '#7d653a'; c.fillRect(k - .1, y, .45, h); rr(c, k - .7, y, 1.4, h, 0); brush(c, k - .7, y, 1.4, h, k, '#ffe2ac', '#20140a', 60); }
      for (let i = 0; i < h / 6; i++) { const by = y + 1.6 + i * 6; c.fillStyle = '#5d4a2c'; c.fillRect(x, by, w, .8); c.fillStyle = '#7d653a'; c.fillRect(x, by, w, .24); lampLine(c, x + 1, by + .7, x + w * .52, by + .7, 1.5, 9, i * 5, .3, r.calm ? 0 : r.t); lampLine(c, x + w * .52, by + .7, x + w - 1, by + .7, 1.2, 8, i * 9, .3, r.calm ? 0 : r.t); line(c, .3, '#5d4a2c', x + 1, by + 3.4, x + 4, by + .4); line(c, .3, '#5d4a2c', x + w - 1, by + 3.4, x + w - 4, by + .4); }
    },
  },
  creakRope: {
    z: 0, glow: v => v.lamp ? { x: v.x + v.w / 2, y: v.y - 1 + v.fall, r: 2.6 } : null,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.fall, s = r.calm ? 0 : Math.sin(r.t * 1.1 + x) * .08; rope(c, [x, v.y - 5, x, y, x + s, y + v.h * .5, x + s * 1.6, y + v.h], .17);
      for (let i = 1; i < 6; i++) { c.fillStyle = DUSK.ropeDark; c.beginPath(); c.ellipse(x + s * i / 5, y + v.h * i / 6, .15, .1, 0, 0, 7); c.fill(); } c.strokeStyle = DUSK.rope; c.lineWidth = .05; for (const d of [-.12, 0, .12]) { c.beginPath(); c.moveTo(x + s * 1.6, y + v.h); c.lineTo(x + s * 1.6 + d, y + v.h + .35); c.stroke(); }
      if (v.lamp) { const lit = v.fall > .1 ? .25 : 1; rr(c, x - .75, y - 1.5, 1.5, .14, .06); c.fillStyle = DUSK.beam; c.fill(); lamp(c, x - .58, y - 1.4, .85, 'coral', lit, Math.sin(r.t * 1.4) * .05); lamp(c, x + .58, y - 1.4, .85, 'yellow', lit, Math.sin(r.t * 1.4 + 1) * .05); lamp(c, x, y - 1.45, 1.05, 'cream', lit, Math.sin(r.t * 1.2 + 2) * .04); }
    },
  },
  basket: { z: 1, draw(c, v) { const { x, y, w, h } = v; for (const k of [.1, w - .1]) rope(c, [x + k, y - .4, x + w / 2, y - 3, x + w / 2, v.top - 6], .1); c.beginPath(); c.moveTo(x - .05, y - .5); c.lineTo(x + w + .05, y - .5); c.lineTo(x + w - .2, y + h + .2); c.lineTo(x + .2, y + h + .2); c.closePath(); c.fillStyle = DUSK.wallDark; c.fill(); c.save(); c.clip(); for (let j = 0; j < 5; j++) for (let i = 0; i < w * 3; i++) { c.fillStyle = (i + j) % 2 ? '#c89a5a' : '#8f6a38'; c.fillRect(x + i / 3, y - .5 + j * .26, .3, .2); } c.restore(); line(c, .16, DUSK.beamLit, x - .08, y - .5, x + w + .08, y - .5); } },
  winch: { z: 1, draw(c, v) { const x = v.x + v.w / 2, y = v.y + v.h / 2; line(c, .22, DUSK.beam, x - .4, v.y + v.h, x, y, x + .4, v.y + v.h); c.save(); c.translate(x, y); c.rotate(v.turn); disc(c, 0, 0, .46, DUSK.beamLit); disc(c, 0, 0, .3, DUSK.rope); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); line(c, .12, DUSK.beam, 0, 0, .68, 0); disc(c, .7, 0, .1, COL.amber); } c.restore(); disc(c, x, y, .1, DUSK.bronzeDark); } },
  knotPeg: { z: 2, draw(c, v) { const x = v.x + v.w / 2; rr(c, x - .16, v.y, .32, v.h, .1); c.fillStyle = DUSK.beamLit; c.fill(); rr(c, x - .28, v.y, .56, .2, .1); c.fillStyle = DUSK.beam; c.fill(); if (!v.loose) for (let k = 0; k < 3; k++) line(c, .13, k % 2 ? DUSK.rope : DUSK.ropeDark, x - .3, v.y + .4 + k * .13, x + .3, v.y + .48 + k * .13); } },
  tangle: {
    z: 1, glow: v => ({ x: v.x + v.w / 2, y: v.y + 1, r: 5 }),
    draw(c, v, r) {
      const rp = v.ropes as { x0: number; x1: number; my: number; bow: number; lamp: boolean }[];
      rp.forEach((q, i) => { const cols = ['#e8c98c', '#d8a86a', '#f0dcae', '#c99a5e'], yb = v.y + v.h; for (const [w, col] of [[.26, '#2b3b34'], [.15, cols[i]]] as const) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x0, yb); c.bezierCurveTo(q.x0 + q.bow, yb - v.h * .42, q.x1 - q.bow, yb - v.h * .5, q.x1, v.y + .15); c.stroke(); } });
      rp.forEach((q, i) => { disc(c, q.x1, v.y, .3, DUSK.beam); disc(c, q.x1, v.y, .12, DUSK.bronzeLit); const d = v.drop === i ? Math.sin(Math.min(1, v.dropT / 2) * Math.PI) * 1.6 : 0; if (q.lamp) { rope(c, [q.x1 + .3, v.y, q.x1 + .34, v.y + .3 + d], .1); lamp(c, q.x1 + .34, v.y + .2 + d, 1, ['coral', 'teal', 'yellow', 'cream'][i], d > .1 ? .25 : 1, Math.sin(r.t * 1.5 + i) * .06, false); } else { rope(c, [q.x1 + .3, v.y, q.x1 + .34, v.y + .7], .1); line(c, .09, DUSK.bronzeLit, q.x1 + .34, v.y + .65, q.x1 + .34, v.y + .95, q.x1 + .16, v.y + 1.05, q.x1 + .1, v.y + .88); } });
    },
  },
  hoist: { z: 1, draw(c, v) { const { x, y, w, h } = v; c.save(); c.translate(x + w / 2, y); c.rotate(v.tilt); c.translate(-x - w / 2, -y); for (const k of [.25, w - .25]) { rope(c, [x + k, y, x + k, v.top - 7], .13); line(c, .1, DUSK.bronzeLit, x + k - .14, y - 1.3, x + k + .14, y - 1.3); } plankArt(c, x, y, w, h, 4); c.restore(); } },
  swingSeat: { z: 1, draw(c, v, r) { const { x, y, w, h } = v; for (const k of [.2, w - .2]) rope(c, [x + k, y - .5, v.px + (k < 1 ? -.3 : .3), v.py], .16); for (let i = 1; i < 6; i++) for (const s of [0, 1]) lamp(c, x + (s ? w - .2 : .2) + (v.px + (s ? .3 : -.3) - x - (s ? w - .2 : .2)) * i / 7, y - .5 + (v.py - y + .5) * i / 7, .5, ['yellow', 'coral', 'cream', 'teal', 'yellow'][(i + s) % 5], 1, -v.a * 3); plankArt(c, x, y, w, h, 4); for (const k of [.13, w - .13]) { rr(c, x + k - .12, y - .56, .24, .6, .1); c.fillStyle = DUSK.beamLit; c.fill(); disc(c, x + k, y - .56, .16, DUSK.bronzeLit); } c.fillStyle = HUE_DARK.coral; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(x + i * w / 9, y + h); c.lineTo(x + (i + 1) * w / 9, y + h); c.lineTo(x + (i + .5) * w / 9 - v.a * .8, y + h + .45); c.fill(); } void r; } },
  // ---- bell-3
  parcel: {
    z: 5,
    draw(c, v) {
      const { x, y, w, h } = v, [a, b] = [['#d9b987', '#8a5a25'], ['#c7d6b0', '#6b8a5c'], ['#e6bfae', '#a8604f']][v.wrap % 3]; rr(c, x, y, w, h, .14); c.fillStyle = a; c.fill(); c.save(); c.clip(); c.fillStyle = b; c.globalAlpha = .35; c.fillRect(x, y, w * .24, h); c.globalAlpha = 1; c.restore(); rr(c, x, y, w, h, .14); brush(c, x, y, w, h, x, '#fff', '#5a3010', 16);
      line(c, .08, b, x + w * .5, y, x + w * .5, y + h); line(c, .08, b, x, y + h * .42, x + w, y + h * .42); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + w / 2 + s * .16, y - .06, .17, .1, s * .5, 0, 7); c.strokeStyle = b; c.lineWidth = .06; c.stroke(); }
    },
  },
  pan: { z: 0, draw(c, v) { const { x, y, w, h } = v; for (const k of [.1, w - .1]) { line(c, .09, DUSK.bronzeLit, x + k, y, x + w / 2, y - 4.4); } line(c, .16, DUSK.bronzeDark, x + w / 2, y - 4.4, x + w / 2, -1); c.beginPath(); c.moveTo(x - .15, y); c.lineTo(x + w + .15, y); c.quadraticCurveTo(x + w / 2, y + h * 2.4, x - .15, y); c.fillStyle = v.ok ? DUSK.bronzeLit : DUSK.bronze; c.fill(); line(c, .14, DUSK.bronzeLit, x - .15, y, x + w + .15, y); if (v.ok) halo(c, x + w / 2, y - .5, 2, .5); } },
  tally: {
    z: -1, glow: v => v.lit || v.ok ? { x: v.x + v.w / 2, y: v.y + .6, r: 1.8 } : null,
    draw(c, v) { const { x, y, w, h } = v; for (const k of [.3, w - .3]) line(c, .14, DUSK.beam, x + k, y + h, x + k, y + h + 1.7); rr(c, x, y, w, h, .2); c.fillStyle = '#3d2a14'; c.fill(); rr(c, x + .08, y + .08, w - .16, h - .16, .15); c.fillStyle = v.lit || v.ok ? DUSK.wall : '#6d5a3a'; c.fill(); if (v.lit || v.ok) for (let i = 0; i < v.n; i++) { const px = x + w * (i + 1) / (v.n + 1), py = y + h / 2; c.fillStyle = v.ok ? COL.coralDark : '#4a2a18'; c.beginPath(); c.moveTo(px, py - .3); c.quadraticCurveTo(px + .27, py + .05, px + .16, py + .3); c.lineTo(px - .16, py + .3); c.quadraticCurveTo(px - .27, py + .05, px, py - .3); c.fill(); } else for (let i = 0; i < 4; i++) line(c, .05, 'rgba(40,24,10,.4)', x + .3 + i * .5, y + .35 + (i % 2) * .2, x + .6 + i * .5, y + .4); },
  },
  brassLever: { z: 1, draw(c, v) { const x = v.x + v.w / 2, y = v.y + v.h; c.save(); c.translate(x, y); c.rotate(v.throw); line(c, .16, DUSK.bronze, 0, 0, 0, -1.15); disc(c, 0, -1.2, .2, COL.coral); disc(c, -.05, -1.25, .07, '#ffd2c4'); c.restore(); c.beginPath(); c.arc(x, y, .42, Math.PI, 0); c.fillStyle = DUSK.beam; c.fill(); disc(c, x, y - .1, .1, DUSK.bronzeLit); } },
  liftPlate: { z: 1, draw(c, v) { const { x, y, w, h } = v; for (const k of [.2, w - .2]) { rope(c, [x + k, y, x + k, v.top - 7.5], .12); } plankArt(c, x, y, w, h, 3); for (const k of [.2, w - .2]) disc(c, x + k, y + h * .4, .15, v.ok ? COL.yellow : DUSK.bronzeDark); if (v.ok) halo(c, x + w / 2, y, w * .8, .35); } },
  skyLantern: {
    z: 2, glow: v => v.on ? { x: v.x + v.w / 2, y: v.y + .5, r: 2.4 } : null,
    draw(c, v, r) { const x = v.x + v.w / 2 + Math.sin(r.t * .9 + v.x) * .08, y = v.y + (1 - v.up) * .55 + Math.sin(r.t * 1.3 + v.x) * .05; c.strokeStyle = DUSK.rope; c.lineWidth = .06; c.beginPath(); c.moveTo(x, y + v.h); c.quadraticCurveTo((x + v.tx) / 2 + (1 - v.up) * .8, (y + v.ty) / 2 + (1 - v.up) * .8, v.tx, v.ty); c.stroke(); if (v.warm > 0) { c.strokeStyle = COL.cream; c.lineWidth = .1; c.beginPath(); c.arc(x, y + v.h / 2, .85, -Math.PI / 2, -Math.PI / 2 + v.warm * 6.28); c.stroke(); } lamp(c, x, y - .15, 1.3, v.hue, v.on ? 1 : 0, Math.sin(r.t + v.x) * .05); },
  },
  mistBank: { z: 6, draw(c, v, r) { for (let i = 0; i < 9; i++) { const y = v.y + v.h * i / 9, x = v.x + v.w / 2 + Math.sin(r.t * .3 + i * 2.1) * .7; const g = c.createRadialGradient(x, y, 0, x, y, 1.9); g.addColorStop(0, 'rgba(255,240,208,.26)'); g.addColorStop(1, 'rgba(255,240,208,0)'); c.fillStyle = g; c.fillRect(x - 2, y - 2, 4, 4); } } },
  garland: {
    z: 7, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h / 2, r: 2.4 }),
    draw(c, v, r) { const x = v.x + v.w / 2, j = v.hit > 0 ? Math.sin(r.t * 22) * .2 * v.hit : Math.sin(r.t * .8 + v.seed) * .06; line(c, .07, DUSK.ropeDark, x, -1, x + j, v.y); c.save(); c.translate(x, v.y); c.rotate(j * .5); for (let i = 0; i < 7; i++) lamp(c, [-.36, .36, 0, -.42, .42, -.12, .2][i], [.1, .1, .45, .72, .78, 1.05, .5][i], .78, ['coral', 'yellow', 'cream', 'teal', 'coral', 'yellow', 'teal'][(i + v.seed) % 7], 1); c.restore(); },
  },
  bowLamp: { z: 6, glow: v => ({ x: v.x + v.w / 2, y: v.y + .4, r: 1.5 + v.warm * 2.5 }), draw(c, v, r) { const x = v.x + v.w / 2; c.strokeStyle = DUSK.beam; c.lineWidth = .13; c.beginPath(); c.moveTo(x + .45, v.y + v.h + 1.3); c.bezierCurveTo(x + 1.1, v.y + .9, x + .9, v.y - .5, x, v.y - .15); c.stroke(); lamp(c, x, v.y - .15, 1.05, 'coral', .35 + v.warm * .65, Math.sin(r.t * 2) * .06); } },
  ballast: { z: 2, draw(c, v) { const x = v.x + v.w / 2; line(c, .13, DUSK.beam, x - .25, v.y + v.h, x - .25, v.y - .1); rope(c, [x - .25, v.y, x + .12, v.y + .25, x, v.y + .8, x + .1, v.y + v.h], .11); disc(c, x - .25, v.y - .1, .14, DUSK.bronzeLit); } },
  paperBoat: {
    z: 1, glow: v => ({ x: v.x + v.w / 2, y: v.y + .3, r: 2 + v.warm * 2 }),
    draw(c, v, r) {
      const { x, y, w } = v, k = v.bump > 0 ? Math.sin(r.t * 20) * .06 * v.bump : Math.sin(r.t * 1.3) * .015; c.save(); c.translate(x + w / 2, y); c.rotate(k); c.translate(-x - w / 2, -y); halo(c, x + w / 2, y + .5, 2.6, .3 + v.warm * .5);
      c.beginPath(); c.moveTo(x - .35, y - .3); c.quadraticCurveTo(x + .1, y + 1.05, x + w * .4, y + 1.05); c.lineTo(x + w * .65, y + 1.05); c.quadraticCurveTo(x + w, y + 1, x + w + .5, y - .45); c.lineTo(x + w + .1, y); c.lineTo(x + .05, y); c.closePath(); c.fillStyle = COL.cream; c.fill(); c.save(); c.clip(); const g = c.createLinearGradient(0, y, 0, y + 1.1); g.addColorStop(0, 'rgba(255,200,110,.25)'); g.addColorStop(1, `rgba(255,170,80,${.35 + v.warm * .5})`); c.fillStyle = g; c.fillRect(x - 1, y - 1, w + 2, 3); c.strokeStyle = 'rgba(120,80,30,.4)'; c.lineWidth = .05; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + w * i / 6, y); c.quadraticCurveTo(x + w * (i / 6 * .8 + .1), y + .6, x + w * (i / 6 * .5 + .27), y + 1.1); c.stroke(); } c.restore();
      line(c, .13, DUSK.beamLit, x - .35, y - .3, x + .05, y, x + w + .1, y, x + w + .5, y - .45); c.restore();
    },
  },
  // ---- bell-4
  bellInside: {
    z: -9, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h, r: 14 }),
    draw(c, v, r) {
      const cx = v.x + v.w / 2, B = new Path2D(); bellPath(B, cx, v.y, v.w, v.h); const g = c.createLinearGradient(cx - v.w / 2, 0, cx + v.w / 2, 0);
      g.addColorStop(0, '#6b4a22'); g.addColorStop(.18, '#96662c'); g.addColorStop(.38, '#7a5126'); g.addColorStop(.5, '#4f3a22'); g.addColorStop(.62, '#7a5126'); g.addColorStop(.82, '#9c6b30'); g.addColorStop(1, '#6b4a22'); c.fillStyle = g; c.fill(B); c.save(); c.clip(B);
      const d = c.createLinearGradient(0, 0, 0, 12.4); d.addColorStop(0, 'rgba(9,38,38,.86)'); d.addColorStop(.55, 'rgba(20,44,38,.35)'); d.addColorStop(1, `rgba(255,190,96,${.28 + v.warm * .3})`); c.fillStyle = d; c.fillRect(v.x, -42, v.w, 58);
      for (const y of [1.4, 1.75, 10.2, 10.6]) { c.strokeStyle = 'rgba(255,220,150,.16)'; c.lineWidth = .1; c.beginPath(); c.moveTo(v.x, y - .5); c.quadraticCurveTo(cx, y + .7, v.x + v.w, y - .5); c.stroke(); }
      sprite(c, `bellwall ${v.w}`, v.x, -.5, v.w + 6, 13, c => { c.lineCap = 'round'; for (let i = 0; i < 240; i++) { const x = v.x + hash(i * 1.9) * v.w, y = hash(i * 3.7) * 12; c.strokeStyle = i % 3 ? '#ffdc9a' : '#1c1408'; c.globalAlpha = .04 + hash(i * 7) * .07; c.lineWidth = .05 + hash(i) * .2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .6, y - .08, x + .5 + hash(i * 5), y + .05); c.stroke(); } });
      for (const s of [-1, 1]) { const x = cx + s * v.w * .47, q = c.createRadialGradient(x, 12, 0, x, 12, 9); q.addColorStop(0, 'rgba(255,214,130,.6)'); q.addColorStop(1, 'rgba(255,190,96,0)'); c.fillStyle = q; c.fillRect(x - 9, 2, 18, 12); }
      if (v.warm > 0) for (let i = 0; i < 60; i++) { const x = v.x + 3 + hash(i * 4.1) * (v.w - 6), y = 1 + hash(i * 6.3) * 10; halo(c, x, y + Math.sin(r.t * .6 + i) * .3, .5, v.warm * (.4 + .4 * Math.sin(r.t * 1.4 + i * 2))); }
      c.restore(); c.strokeStyle = '#ffd98a'; c.globalAlpha = .55; c.lineWidth = .16; c.stroke(B); c.globalAlpha = 1;
    },
  },
  storyPlate: {
    z: -2, glow: v => v.on || v.told || v.pull ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: 2.4 } : null,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, R = v.w / 2, j = v.pull ? Math.sin(r.t * 18) * .04 : 0; c.save(); c.translate(x + j, y); if (v.told || v.pull) halo(c, 0, 0, R * 1.7, .55);
      disc(c, 0, 0, R + .16, DUSK.bronzeDark); disc(c, -.03, -.05, R + .1, DUSK.bronzeLit); disc(c, 0, 0, R, '#8a5f2c'); c.beginPath(); c.arc(0, 0, R, 0, 7); c.save(); c.clip();
      if (v.n >= 0) sprite(c, `scene ${R} ${v.n} ${v.note}`, -R - .1, -R - .1, R * 2 + .2, R * 2 + .2, q => scene(q, R, v.n, v.note));
      else for (let i = 0; i < 26; i++) { const a = hash(i * 3.1 + v.seed) * 6.28, q = Math.sqrt(hash(i * 5.7 + v.seed)) * R; c.fillStyle = i % 4 ? '#7a5226' : ['#4a8f86', '#c7866a', '#d9b070'][i % 3]; c.globalAlpha = i % 4 ? .5 : .55; c.beginPath(); c.ellipse(Math.cos(a) * q, Math.sin(a) * q, .1 + hash(i) * .16, .05 + hash(i * 2) * .08, a, 0, 7); c.fill(); }
      c.globalAlpha = 1; c.restore();
      if (v.told) { c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip(); c.globalAlpha = .92; drawBell(c, -.12, -.62, .84, .82, .3); c.globalAlpha = 1; for (let i = 0; i < v.n; i++) lamp(c, -.52 + (i % 3) * .4, -.5 + Math.floor(i / 3) * .52, .34, ['yellow', 'coral', 'cream'][(i + Math.floor(i / 3)) % 3], 1); c.restore(); c.strokeStyle = COL.yellow; c.lineCap = 'round'; for (let i = 0; i < v.rings; i++) for (const s of [0, Math.PI]) { c.lineWidth = .055; c.globalAlpha = .9 - i * .1; c.beginPath(); c.arc(0, -.12, .42 + i * .14 + (r.calm ? 0 : Math.sin(r.t * 3 - i) * .015), s - .62, s + .62); c.stroke(); } c.globalAlpha = 1; }
      if (v.on) { c.strokeStyle = COL.cream; c.lineWidth = .07; c.beginPath(); c.arc(0, 0, R + .24, 0, 7); c.stroke(); } c.restore();
      if (v.fixed) for (const a of [.8, 2.34, 3.94, 5.48]) disc(c, x + Math.cos(a) * (R + .08), y + Math.sin(a) * (R + .08), .1, DUSK.bronzeDark);
    },
  },
  plinth: { z: 1, draw(c, v) { const x = v.x + v.w / 2, y = v.y + v.h; c.beginPath(); c.moveTo(x - .5, y); c.lineTo(x - .3, y - .75); c.lineTo(x + .3, y - .75); c.lineTo(x + .5, y); c.closePath(); c.fillStyle = v.fixed ? DUSK.bronzeDark : DUSK.bronze; c.fill(); if (!v.fixed) { line(c, .13, DUSK.bronzeLit, x - .42, y - .8, x + .42, y - .8); disc(c, x - .42, y - .8, .12, COL.coral); disc(c, x + .42, y - .8, .12, COL.yellow); if (v.held) halo(c, x, y - .8, 1.1, .8); } } },
  clapper: {
    z: -1, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h - 1, r: 3.2 }),
    draw(c, v, r) {
      const x = v.x + v.w / 2; c.save(); c.translate(x, v.y); c.rotate(v.a); const h = v.h;
      line(c, .5, '#4d3216', 0, -3, 0, h - 1.4); line(c, .16, '#86602f', -.08, -3, -.08, h - 1.6); const g = c.createLinearGradient(-.9, 0, .9, 0); g.addColorStop(0, '#5c3d1b'); g.addColorStop(.6, '#c08e46'); g.addColorStop(1, '#6e4a22'); c.fillStyle = g; c.beginPath(); c.moveTo(-.25, h - 2.6); c.bezierCurveTo(-.4, h - 1.8, -.95, h - 1.4, -.9, h - .8); c.bezierCurveTo(-.85, h - .1, .85, h - .1, .9, h - .8); c.bezierCurveTo(.95, h - 1.4, .4, h - 1.8, .25, h - 2.6); c.fill();
      const q = 1 - v.free; if (q > 0) { c.globalAlpha = q; c.translate(0, v.free * 5); for (let i = 0; i < 9; i++) line(c, .16, i % 2 ? DUSK.rope : DUSK.ropeDark, -.85 + (i % 3) * .12, h - 2.7 + i * .27, .85 - (i % 2) * .15, h - 2.55 + i * .27 + (i % 2 ? .14 : -.1)); for (let i = 0; i < 6; i++) lamp(c, [-1.05, 1.05, -.6, .65, -.1, 1.2][i], h - 2.4 + [0, .2, .7, .9, 1.5, 1.1][i], .72, ['yellow', 'coral', 'cream', 'teal', 'yellow', 'cream'][i], 1, Math.sin(r.t * 1.3 + i) * .07); c.globalAlpha = 1; }
      c.restore(); if (v.free <= 0) for (const s of [-1, 1]) lampLine(c, x + s * .7, v.y + h - 2, x + s * 13, .3, 1.6, 13, 5 + s, .32, r.calm ? 0 : r.t);
    },
  },
  clapperRope: { z: 0, draw(c, v, r) { const x = v.x + v.w / 2; if (v.free > 0) return; const s = v.pull * Math.sin(r.t * 20) * .05; rope(c, [x, v.y - 3.8, x + s, v.y, x + .1 - s, v.y + v.h], .19); for (let k = 0; k < 3; k++) disc(c, x + s, v.y + .5 + k * .28, .2 - k * .03, k % 2 ? DUSK.ropeDark : DUSK.rope); if (v.ready) halo(c, x, v.y + .8, 1.5, .5 + .3 * Math.sin(r.t * 3)); } },
  /** Sound, at last, as something both can see. */
  storyVision: {
    z: 12, glow: v => ({ x: v.c, y: 5.5, r: 8 }),
    draw(c, v, r) {
      const a = clamp(v.t / 1.2) * clamp((16.5 - v.t) / 1), x = v.c, y = 1.7; if (a <= 0) return; c.globalAlpha = a; c.save(); rr(c, x - 6.55, .9, 13.1, 9.1, 1.6); const g = c.createLinearGradient(0, 1, 0, 10); g.addColorStop(0, '#174a55'); g.addColorStop(.6, v.lamps > 3 ? '#5a8a72' : '#2c6468'); g.addColorStop(1, v.lamps > 3 ? '#e0b070' : '#4b8478'); c.fillStyle = g; c.fill(); c.save(); c.clip();
      c.fillStyle = '#1c4d48'; c.beginPath(); c.moveTo(x - 7, 9.2); c.quadraticCurveTo(x, 8.95, x + 7, 9.2); c.lineTo(x + 7, 11); c.lineTo(x - 7, 11); c.fill();
      for (const m of [-1, 1]) line(c, .34, '#4d3a20', x + m * 3.4, 9.3, x + m * 2.7, 1.5); line(c, .34, '#4d3a20', x - 3, 1.6, x + 3, 1.6);
      if (v.lamps) halo(c, x, y + 3, 4.6, .1 * v.lamps); const sw = r.calm ? 0 : Math.sin(v.t * 2.4) * .2 * (v.rings / 6); c.save(); c.translate(x, y); c.rotate(sw); disc(c, 0, 3.95, .42, DUSK.bronzeDark); drawBell(c, 0, 0, 4.2, 3.9, .25); c.restore();
      c.strokeStyle = COL.yellow; c.lineCap = 'round'; for (let i = 0; i < v.rings; i++) { const q = 1.9 + i * .42 + (r.calm ? 0 : v.t * .9 % .42); c.lineWidth = .1; c.globalAlpha = a * (1 - i * .12); for (const s of [0, Math.PI]) { c.beginPath(); c.arc(x, y + 2.6, q, s - .5, s + .5); c.stroke(); } } c.globalAlpha = a;
      for (let i = 0; i < v.lamps; i++) { const [lx, ly] = visionLamp(i); lamp(c, x + lx, y + ly, .95, ['yellow', 'coral', 'cream', 'teal', 'yellow', 'coral'][i], 1, r.calm ? 0 : Math.sin(r.t * 1.4 + i) * .06); }
      const fx = x - 4.9 - v.lost * .6; drawFolk(c, fx, 9.2, 1.35, v.lost > .5 ? -1 : 1, 1, r.t, v.lost > .05 && v.lost < .95 ? 1 : 0, v.glad ? 1 : 0); if (v.lost > .5) { c.fillStyle = COL.cream; c.font = '700 .9px Grandstander, sans-serif'; c.textAlign = 'center'; c.fillText('?', fx, 7.4); }
      for (const [i, vx, n, h] of [[0, 4.1, 2, 1.7], [1, 5.45, 5, 1.95]]) drawVillager(c, { x: x + vx, y: 9.2, h, face: -1, n, joy: v.glad || (!v.oh && v.lamps < 6 && v.t < 9) ? .8 : 0, no: v.oh ? 1 : 0, lamp: i === 0 && v.t < 8 && v.lamps < 6 ? 2 : i === 0 && v.t > 12.4 ? 1 : null }, r.t, r.calm);
      if (v.oh) cloud(c, x + 4.9, 7.2, ['shake'], r.t); if (v.glad) cloud(c, x + 4.3, 7.3, ['heart'], r.t);
      c.restore(); rr(c, x - 6.55, .9, 13.1, 9.1, 1.6); c.strokeStyle = DUSK.bronzeLit; c.lineWidth = .16; c.stroke(); c.restore(); c.globalAlpha = 1;
    },
  },
  goldRing: { z: 9, glow: v => v.t < 3 ? { x: v.x, y: v.y, r: 6 } : null, draw(c, v) { for (let k = 0; k < 3; k++) { const q = v.t - k * .3, R = q * v.speed; if (q <= 0 || R > v.max) continue; c.globalAlpha = (1 - R / v.max) * .9; c.strokeStyle = COL.yellow; c.lineWidth = .22 - k * .03; c.beginPath(); c.arc(v.x, v.y, R, 0, 7); c.stroke(); c.globalAlpha *= .25; c.lineWidth = .9; c.stroke(); } c.globalAlpha = 1; } },
  // ---- bell-5
  greatBell: {
    z: -5, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h, r: 6 + v.warm * 8 }),
    draw(c, v, r) {
      const cx = v.x + v.w / 2, q = v.rail ? 1.5 : 0; for (const s of [-1, 1]) { c.fillStyle = '#4d3a20'; c.beginPath(); c.moveTo(cx + s * (v.w * .62 + 1.4 + q), 15); c.lineTo(cx + s * (v.w * .5 + 1.2 + q), -2); c.lineTo(cx + s * (v.w * .5 + q), -2); c.lineTo(cx + s * (v.w * .62 + q), 15); c.fill(); }
      c.save(); c.translate(cx, v.y); c.rotate(v.a); if (v.warm > 0) halo(c, 0, v.h, v.w * .8, .5 * v.warm); sprite(c, `bell ${v.w} ${v.h} ${v.warm.toFixed(3)}`, -v.w * .7, -2, v.w * 1.4, v.h * 1.2 + 3, q => drawBell(q, 0, 0, v.w, v.h, v.warm), true); c.restore();
      const rim = (f: number) => [cx + Math.cos(v.a) * f * v.w - Math.sin(v.a) * v.h * .96, v.y + v.h * .96 * Math.cos(v.a) + Math.sin(v.a) * f * v.w];
      if (v.rail) line(c, .3, '#5d4a2c', cx - v.w * .55 - q - .6, v.rail, cx + v.w * .55 + q + .6, v.rail);
      for (const q of v.ropes as { x: number; y: number; f: number; on: number }[]) if (q.on > 0) { const [x, y] = rim(q.f), d = (1 - q.on) * 9; c.globalAlpha = q.on; rope(c, [x, y + d, (x + q.x) / 2, (y + q.y) / 2 + 1.2 + d, q.x, q.y + d], .2); lampLine(c, x, y + d, q.x, q.y + d, 1.5, Math.max(4, Math.round(Math.abs(x - q.x))), q.x, .3, r.calm ? 0 : r.t); c.globalAlpha = 1; }
    },
  },
  hangLantern: { z: 2, glow: v => ({ x: v.x + v.w / 2, y: v.y + .8, r: 1.6 + v.on * 2.4 }), draw(c, v, r) { lamp(c, v.x + v.w / 2, v.y, 1.45, v.hue, .3 + v.on * .7, v.tilt + (r.calm ? 0 : Math.sin(r.t * 1.4 + v.x) * .05), true); if (v.on > .9) for (let i = 0; i < 6; i++) { const a = r.t * .5 + i * 1.05; halo(c, v.x + v.w / 2 + Math.cos(a) * 1.5, v.y + .9 + Math.sin(a) * 1.1, .22, .8); } } },
  oldHook: { z: 0, draw(c, v) { const x = v.x + v.w / 2; line(c, .15, DUSK.bronzeLit, v.x, v.y, x, v.y, x, v.y + .4, x - .15, v.y + .62, x - .35, v.y + .5); disc(c, v.x, v.y, .12, DUSK.bronzeDark); } },
  swingArm: { z: 0, draw(c, v) { const x = v.x + v.w / 2; line(c, .34, DUSK.beam, x, v.y, x, v.y + v.h); line(c, .1, DUSK.beamLit, x - .06, v.y, x - .06, v.y + v.h); line(c, .2, DUSK.bronze, x, v.ly, x + v.dir * 1.5, v.ly); disc(c, x, v.ly, .24, DUSK.bronzeLit); disc(c, x, v.y, .24, DUSK.bronzeLit); } },
  threeWays: {
    z: -3,
    draw(c, v, r) {
      for (let k = 0; k < 3; k++) {
        const lit = k !== v.dark || v.ok, bx = v.x + v.w * (k + .5) / 3, g = v.y + v.h, tx = bx + (k - 1) * .5; c.strokeStyle = lit ? 'rgba(255,226,160,.75)' : 'rgba(18,52,50,.9)'; c.lineWidth = .34; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, g); c.bezierCurveTo(bx + .8, g - .7, tx - .9, g - 1.3, tx, g - 2.1); c.stroke();
        c.fillStyle = lit ? DUSK.wall : '#3c5c52'; c.beginPath(); c.moveTo(tx - .4, g - 2.1); c.lineTo(tx - .4, g - 2.6); c.lineTo(tx - .6, g - 2.55); c.quadraticCurveTo(tx, g - 3.4, tx + .6, g - 2.55); c.lineTo(tx + .4, g - 2.6); c.lineTo(tx + .4, g - 2.1); c.fill();
        if (lit) { halo(c, tx, g - 2.35, .9, .9); disc(c, tx, g - 2.35, .1, '#fff3cf'); for (let i = 0; i < 4; i++) halo(c, bx + Math.sin(i * 1.8) * .3 + (tx - bx) * i / 4, g - .3 - i * .45, .3, .9); } else { disc(c, tx, g - 2.35, .1, '#16302c'); drawVillager(c, { x: bx + .45, y: g, h: .85, face: -1, n: 7, no: Math.sin(r.t * .7) > .8 ? 1 : 0 }, r.t, r.calm); cloud(c, bx + .4, g - .85, ['dark'], r.t); }
      }
    },
  },
  hangMirror: { z: 0, draw(c, v, r) { const x = v.x + v.w / 2, y = v.y + v.h / 2; for (const s of [-.3, .3]) line(c, .06, DUSK.rope, x + s, 7, x + s * .5, y - .2); c.save(); c.translate(x, y); c.rotate(v.ang); rr(c, -v.w / 2 - .1, -.2, v.w + .2, .4, .18); c.fillStyle = DUSK.bronzeLit; c.fill(); rr(c, -v.w / 2, -.11, v.w, .22, .1); c.fillStyle = '#c9f0ea'; c.fill(); const k = (r.t * .35 + x) % 2 - 1; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(k * v.w * .4, -.09, .22, .18); c.restore(); } },
  lampPost: {
    z: 1, glow: v => v.on || v.warm ? { x: v.x + v.w / 2, y: v.y + .6, r: 1.5 + v.on * 2.4 } : null,
    draw(c, v, r) {
      const x = v.x + v.w / 2, g = v.y + v.h; line(c, .2, DUSK.beam, x, g, x, v.y + .3); line(c, .13, DUSK.beam, x - .4, v.y + .1, x + .4, v.y + .1); lamp(c, x, v.y + .05, 1.15, 'cream', Math.max(v.on, v.warm * .7), Math.sin(r.t + x) * .04);
      if (v.way) { c.strokeStyle = v.on ? 'rgba(255,226,160,.9)' : 'rgba(18,48,46,.85)'; for (let i = 0; i < 5; i++) { c.fillStyle = c.strokeStyle; c.beginPath(); c.ellipse(x + .8 + i * .34, g - .06 - (i % 2) * .1, .12, .06, 0, 0, 7); c.fill(); } drawVillager(c, { x: x + 1, y: g, h: .95, face: -1, n: 7, joy: v.on }, r.t, r.calm); if (!v.on) cloud(c, x + 1, g - .95, ['dark'], r.t); }
      else { c.save(); c.translate(x + .7, g - .16); c.fillStyle = '#e6d7b0'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * .14, 0, .18, .12, s * .4, 0, 7); c.fill(); } line(c, .07, DUSK.beam, 0, -.1, 0, .1); c.restore(); }
    },
  },
  tiedKnot: { z: 1, draw(c, v) { const x = v.x + v.w / 2, y = v.y + v.h / 2; line(c, .24, DUSK.beam, x, 12, x, y - .3); rope(c, [x, y, x + (48 - x) * .5, y - 3.4, 48, 5.2], .12); if (!v.loose) { c.lineWidth = .15; for (let k = 0; k < 3; k++) line(c, .15, k % 2 ? HUE_DARK[v.hue] : HUE[v.hue], x - .32, y - .16 + k * .16, x + .32, y - .1 + k * .16); } disc(c, x, y + .62, .3, HUE[v.hue]); hueMark(c, v.hue, x, y + .62, .22, 'rgba(60,34,14,.8)'); } },
  clockPost: { z: 0, draw(c, v, r) { rr(c, v.x, v.y, v.w, v.h, .2); c.fillStyle = DUSK.beam; c.fill(); rr(c, v.x, v.y, v.w, v.h, .2); brush(c, v.x, v.y, v.w, v.h, 5, '#ffe2ac', '#20140a', 24); rr(c, v.x - .15, v.y - .1, v.w + .3, .28, .1); c.fillStyle = DUSK.bronzeLit; c.fill(); line(c, .16, DUSK.bronzeLit, v.x + v.w / 2, v.y, v.x + v.w / 2, 3.4, 48, 3.4, 48, 3.9); if (v.on) halo(c, v.x + v.w / 2, v.y, 1.2, .7); void r; } },
  pullRope: { z: 1, draw(c, v, r) { const x = v.x + v.w / 2; rope(c, [x, -1, x, v.y + v.h * .5, x + Math.sin(r.t) * .05, v.y + v.h], .18); disc(c, x, v.y + v.h, .22, v.held ? COL.yellow : DUSK.beamLit); if (v.held) halo(c, x, v.y + v.h, 1, .6); } },
  napBasket: {
    z: 1, glow: v => ({ x: v.x + v.w / 2, y: v.y, r: 2 + v.on * 2.5 }),
    draw(c, v, r) {
      const { x, y, w, h } = v, m = x + w / 2, br = Math.sin(r.t * 1.8) * .04, up = v.woke > 0; for (const s of [.15, w - .15]) rope(c, [x + s, y, x + s * .8 + w * .1, -1], .12);
      c.fillStyle = COL.plum; c.beginPath(); c.moveTo(x + .3, y + .3); c.bezierCurveTo(x + .3, y - .9 - br, x + w * .3, y - 1.15 - br, m, y - 1.05 - br); c.bezierCurveTo(x + w * .75, y - 1.15, x + w - .25, y - .8, x + w - .3, y + .3); c.fill();
      for (const [a, d] of [[.34, -1], [.62, 1]]) { const ex = x + w * a, tw = v.peek && d < 0 ? Math.sin(r.t * 24) * .14 : 0; c.beginPath(); c.moveTo(ex - .2, y - .95); c.lineTo(ex + d * .12 + tw, y - 1.55); c.lineTo(ex + .22, y - .98); c.fill(); }
      for (const [k, s] of [[.4, 0], [.6, 1]]) { const ex = x + w * k, open = up || (v.peek && !s); if (open) { disc(c, ex, y - .5, .17, COL.yellow); disc(c, ex, y - .48, .08, COL.ink); } else { c.strokeStyle = COL.yellow; c.lineWidth = .06; c.beginPath(); c.arc(ex, y - .56, .14, .5, 2.65); c.stroke(); } }
      if (up) { c.fillStyle = COL.coral; c.beginPath(); c.arc(m, y - .28, .12, 0, 7); c.fill(); }
      c.beginPath(); c.moveTo(x - .1, y); c.lineTo(x + w + .1, y); c.lineTo(x + w - .3, y + h); c.lineTo(x + .3, y + h); c.closePath(); c.fillStyle = DUSK.wallDark; c.fill(); c.save(); c.clip(); for (let j = 0; j < 5; j++) for (let i = 0; i < w * 3; i++) { c.fillStyle = (i + j) % 2 ? '#c89a5a' : '#8f6a38'; c.fillRect(x + i / 3, y + j * .24, .3, .19); } c.restore(); line(c, .17, DUSK.beamLit, x - .12, y, x + w + .12, y);
      if (!up && !v.peek && !r.calm) for (let i = 0; i < 2; i++) { const k = (r.t * .3 + i / 2) % 1; c.globalAlpha = Math.sin(k * 3.14) * .5; disc(c, m + .5 + k * .5, y - 1.1 - k * 1.3, .07 + k * .12, '#e8c4b4'); } c.globalAlpha = 1;
    },
  },
  /** The whole valley floor below the bell: a path of lights for every lantern hung. */
  valley: { z: -6, draw(c, v, r) { for (let k = 0; k < 5; k++) { const on = k < v.n, x0 = v.x + v.w * (.08 + k * .21); for (let i = 0; i < 26; i++) { const f = i / 26, x = x0 + Math.sin(f * 5 + k) * 1.8 + (v.x + v.w / 2 - x0) * f * .35, y = 12.2 - f * 5.2; if (on) halo(c, x, y, .55 - f * .3, .75 + (r.calm ? 0 : .25 * Math.sin(r.t * 2 + i))); disc(c, x, y, .05 - f * .025, on ? '#fff3cf' : 'rgba(150,190,160,.28)'); } } } },
  // ---- bell-6
  gallery: { z: -1, draw(c, v) { for (let x = v.x + 1.2; x < v.x + v.w; x += 4.2) { if (Math.abs(x - 58.6) < 1.9) continue; line(c, .3, DUSK.beam, x, v.y + .3, x, v.y + v.h); line(c, .16, DUSK.beam, x - .8, v.y + .4, x, v.y + 1.2, x + .8, v.y + .4); } plankArt(c, v.x, v.y, v.w, .4, 31); } },
  pomfolk: { z: 4, draw(c, v, r) { drawFolk(c, v.x + v.w / 2, v.y + v.h, v.h, v.face, v.n, r.t, v.walk, v.joy); } },
  emberPot: {
    z: 4, glow: v => v.fl ? { x: v.x + v.w / 2, y: v.y - .2, r: .9 + v.fl * .75 } : null,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + .12, f = v.fl / 3, w = r.calm ? 0 : Math.sin(r.t * 9) * .05;
      if (v.fl) { halo(c, x, y - .25, .7 + f * 1.1, .75); for (const [k, col] of [[1, '#ff9d5c'], [.66, '#ffdf8c'], [.34, '#fffbe8']] as const) { const h = (.28 + f * .78) * k, q = (.13 + f * .2) * k, l = v.lean * h * 1.1 + w; c.fillStyle = col; c.beginPath(); c.moveTo(x - q, y); c.quadraticCurveTo(x - q * 1.3 + l * .3, y - h * .5, x + l, y - h); c.quadraticCurveTo(x + q * 1.3 + l * .3, y - h * .5, x + q, y); c.closePath(); c.fill(); } }
      else for (let i = 0; i < 3; i++) { c.globalAlpha = .4 - i * .1; disc(c, x + Math.sin(r.t * 2 + i) * .12, y - .2 - i * .28, .1 + i * .05, '#cfd8cc'); } c.globalAlpha = 1;
      c.fillStyle = DUSK.roof; c.beginPath(); c.moveTo(v.x + .06, y); c.quadraticCurveTo(v.x - .12, y + .5, v.x + .22, v.y + v.h); c.lineTo(v.x + v.w - .22, v.y + v.h); c.quadraticCurveTo(v.x + v.w + .12, y + .5, v.x + v.w - .06, y); c.closePath(); c.fill(); rr(c, v.x, y - .08, v.w, .17, .08); c.fillStyle = DUSK.roofLit; c.fill(); line(c, .06, '#ffe2ac', v.x + .1, y + .34, x, y + .44, v.x + v.w - .1, y + .34);
    },
  },
  duskLamp: {
    z: 1, glow: v => v.on > 0 ? { x: v.x + v.w / 2, y: v.y + .5, r: 1.6 + v.on * 2.6 } : null,
    draw(c, v, r) { const x = v.x + v.w / 2, g = v.y + v.h, j = v.sneeze > 0 ? Math.sin(v.sneeze * 40) * .12 : 0; line(c, .2, DUSK.beam, x + .55, g, x + .55, v.y - .55); line(c, .14, DUSK.beam, x + .6, v.y - .45, x - .1, v.y - .45); line(c, .05, DUSK.ropeDark, x, v.y - .45, x, v.y - .1); lamp(c, x + j, v.y - .1, 1.25, v.hue, v.on, Math.sin(r.t * 1.4 + x) * .05 + j, true); },
  },
  /** The gust itself, and Wick leaning into it with both wings round the flame. */
  bellBreath: {
    z: 6, draw(c, v, r) {
      const a = Math.sin(Math.PI * Math.min(1, v.t)); c.globalAlpha = a * .8; for (let i = 0; i < 7; i++) { const y = v.y - .3 - i * .55, x = v.x + v.dir * ((v.t * 15 + hash(i * 3) * 9) % 13 - 7), stop = v.safe && y > v.wy - 2.4 && (x - v.wx) * v.dir > 0; if (!stop) line(c, .07, '#eef6df', x - v.dir * 1.6, y, x - v.dir * .7, y - .12, x, y + .06); }
      if (v.safe) { const x = v.wx - v.dir * .5, y = v.wy; c.globalAlpha = a; for (const [s, col] of [[1, '#d9b36a'], [.86, '#f7e2ac']] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(x + v.dir * .7, y - 1.7); c.bezierCurveTo(x - v.dir * .5 * s, y - 2.7 * s, x - v.dir * 1.05 * s, y - 1.2, x - v.dir * .25, y - .15); c.quadraticCurveTo(x + v.dir * .15, y - .9, x + v.dir * .7, y - 1.7); c.fill(); } for (const k of [.25, .5, .75]) line(c, .035, '#b98f4a', x + v.dir * .5, y - 1.6, x - v.dir * (.75 - k * .5), y - 2 + k * 1.7); }
      c.globalAlpha = 1; void r;
    },
  },
  pathLamp: { z: 2, glow: v => v.on > 0 ? { x: v.x + v.w / 2, y: v.y + .4, r: 1.6 + v.on * 1.4 } : null, draw(c, v, r) { const x = v.x + v.w / 2, g = v.y + v.h; c.strokeStyle = DUSK.beam; c.lineWidth = .11; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - .3, g); c.quadraticCurveTo(x - .4, v.y - .3, x, v.y); c.stroke(); lamp(c, x, v.y, .85 + v.on * .12, v.hue, v.on, Math.sin(r.t * 1.6 + x) * .06, v.on > .5); } },
  oldWord: {
    z: 7, draw(c, v, r) {
      const n = v.marks.length, x0 = v.x + v.w / 2, y0 = v.y + v.h / 2, live = r.calm ? 0 : 1; c.globalAlpha = v.show * .62; rr(c, v.x - .5, v.y - .35, v.w + 1, v.h + .7, 1.2); c.fillStyle = '#0b3b3a'; c.fill();
      v.marks.forEach((m: { note?: number; long?: boolean }, i: number) => {
        const done = i < v.got, next = i === v.got, x = x0 + (i - (n - 1) / 2) * 1.2 + (next && v.no ? Math.sin(v.no * 40) * .08 : 0), y = y0 - (m.note ? (m.note - 2) * .5 : 0) - Math.max(0, Math.sin(Math.min(1, v.all / 1.4) * Math.PI)) * .3, s = next ? 1.1 + Math.sin(r.t * 4) * .1 * live : 1, col = m.note ? COL.coral : '#fff0bd';
        c.globalAlpha = v.show; if (done || next) halo(c, x, y, done ? 1 : .7, done ? .8 : .35);
        c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); if (m.note) c.arc(0, 0, .3, 0, 7); else { const h = m.long ? 1.15 : .5; c.roundRect(-.2, -h / 2, .4, h, .2); }
        if (done) { c.fillStyle = col; c.fill(); } else { c.globalAlpha = v.show * (next ? 1 : .55); c.strokeStyle = col; c.lineWidth = .09; c.stroke(); } c.restore();
      }); c.globalAlpha = 1;
    },
  },
  /** Sunset pouring into the valley once the bell has rung, with the road that brings the travellers home. */
  homecoming: {
    z: -7,
    draw(c, v, r) {
      if (v.glow <= 0) return; const n = c.createLinearGradient(0, 0, 0, 12); n.addColorStop(0, `rgba(58,40,84,${.62 * v.glow})`); n.addColorStop(.55, `rgba(150,78,84,${.34 * v.glow})`); n.addColorStop(1, 'rgba(150,90,80,0)'); c.fillStyle = n; c.fillRect(v.x, -1, v.w, 14); const g = c.createRadialGradient(17, 6, 0, 17, 6, 30); g.addColorStop(0, `rgba(255,214,130,${.5 * v.glow})`); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(v.x, 0, v.w, 16);
      for (let i = 0; i < 150; i++) { const d = hash(i * 2.3) * 44, x = 17 + (i % 2 ? 1 : -1) * d, y = 1.5 + hash(i * 4.9) * 9.5 - ((r.calm ? 0 : r.t) * .18 + hash(i)) % 1.4, a = clamp(v.glow * 5 - d / 12); if (a > 0) { halo(c, x, y, .42, a * (.55 + .45 * Math.sin(r.t * 1.6 + i))); disc(c, x, y, .05, '#fff6dc'); } }
    },
  },
});
/** One painted moment of the village's story: `n` lanterns hung so far, and a small neighbour with a lantern held low, middle or high. */
function scene(c: C2, R: number, n: number, note: number) {
  const k = n / 6, g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, k > .5 ? '#d9a860' : '#2a5a66'); g.addColorStop(1, k > .5 ? '#5aa08c' : '#1c4248'); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2);
  if (k < .5) for (let i = 0; i < 9; i++) disc(c, (hash(i * 2.1) - .5) * 2.2, -R + hash(i * 3) * .9, .02, '#cfe6da');
  c.fillStyle = k > .5 ? '#2f7a6c' : '#143538'; c.beginPath(); c.moveTo(-R, .62); c.quadraticCurveTo(-.4, .32, .2, .6); c.quadraticCurveTo(.8, .8, R, .5); c.lineTo(R, R); c.lineTo(-R, R); c.fill();
  c.strokeStyle = '#3f2a14'; c.lineWidth = .11; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.86, .7); c.lineTo(-.62, -.72); c.moveTo(.56, .7); c.lineTo(.38, -.72); c.moveTo(-.86, -.72); c.lineTo(.64, -.72); c.stroke();
  for (let i = 0; i < n; i++) { const x = -.52 + (i % 3) * .4, y = -.62 + Math.floor(i / 3) * .52; lamp(c, x, y, .36, ['yellow', 'coral', 'cream'][(i + Math.floor(i / 3)) % 3], .95); }
  for (let i = 0; i < 1 + Math.floor(n / 2); i++) drawVillager(c, { x: -.72 + i * .36, y: .98, h: .5, face: 1, n: i + 2 }, 0, true);
  const x = .84, y = .98; line(c, .05, '#b98f4a', x - .06, y, x, y - .22); line(c, .05, '#b98f4a', x + .06, y, x, y - .22); line(c, .13, COL.cream, x, y - .24, x, y - .42); disc(c, x, y - .56, .1, COL.amber); const ly = [0, y - .28, y - .62, y - 1.06][note]; line(c, .045, '#b98f4a', x, y - .42, x + .2, (y - .42 + ly) / 2, x + .22, ly); halo(c, x + .22, ly + .08, .4, .9); disc(c, x + .22, ly + .07, .09, '#ffe7a8');
}
