/** Pictures of this place's things, for Wick's half. */
import { COL, HUE, HUE_DARK, brush, clamp, defineArt, disc, hash, hueMark, rr, type C2 } from '../../render/base.ts';
import { dressPlace } from '../../render/backdrop.ts';
import { DUSK, cloud, drawHouse, drawVillager, halo, lamp, lampLine, line, rope, village, windowGlow } from './paint.ts';

dressPlace(4, village);

export function plankArt(c: C2, x: number, y: number, w: number, h: number, seed: number) {
  rr(c, x, y, w, h, .1); c.fillStyle = DUSK.beamLit; c.fill(); rr(c, x, y, w, h, .1); brush(c, x, y, w, h, seed, '#ffe2ac', '#3a200c', 14 + w * 3); c.fillStyle = DUSK.beam; c.fillRect(x + .05, y + h * .62, w - .1, h * .38);
  for (let i = .2; i < w; i += 1.3) disc(c, x + i, y + h * .3, .045, DUSK.beam);
}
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
  festoon: { z: -6, draw(c, v, r) { lampLine(c, v.x, v.y, v.x + v.w, v.y, v.h, v.n, v.x, .34, r.calm ? 0 : r.t, .35 + .65 * v.on); } },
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
  /** Evening haze over the top edge, where open sky meets the picture's frame. */
  haze: { z: 1, draw(c, v, r) { const g = c.createLinearGradient(0, v.y, 0, v.y + v.h); g.addColorStop(0, r.pal.sky[0]); g.addColorStop(.5, r.pal.sky[0]); g.addColorStop(1, r.pal.sky[0] + '00'); c.fillStyle = g; c.fillRect(v.x, v.y, v.w, v.h); } },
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
  pan: { z: 0, draw(c, v) { const { x, y, w, h } = v; for (const k of [.1, w - .1]) { line(c, .09, DUSK.bronzeLit, x + k, y, x + w / 2, y - 4.4); } line(c, .16, DUSK.bronzeDark, x + w / 2, y - 4.4, x + w / 2, y - 9); c.beginPath(); c.moveTo(x - .15, y); c.lineTo(x + w + .15, y); c.quadraticCurveTo(x + w / 2, y + h * 2.4, x - .15, y); c.fillStyle = v.ok ? DUSK.bronzeLit : DUSK.bronze; c.fill(); line(c, .14, DUSK.bronzeLit, x - .15, y, x + w + .15, y); if (v.ok) halo(c, x + w / 2, y - .5, 2, .5); } },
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
  ballast: { z: 2, draw(c, v) { const x = v.x + v.w / 2; rope(c, [x, v.y - 1.2, x, v.y + v.h], .12); disc(c, x, v.y + v.h * .4, .17, DUSK.beamLit); } },
  paperBoat: {
    z: 1, glow: v => ({ x: v.x + v.w / 2, y: v.y + .3, r: 2 + v.warm * 2 }),
    draw(c, v, r) {
      const { x, y, w } = v, k = v.bump > 0 ? Math.sin(r.t * 20) * .06 * v.bump : Math.sin(r.t * 1.3) * .015; c.save(); c.translate(x + w / 2, y); c.rotate(k); c.translate(-x - w / 2, -y); halo(c, x + w / 2, y + .5, 2.6, .3 + v.warm * .5);
      c.beginPath(); c.moveTo(x - .35, y - .3); c.quadraticCurveTo(x + .1, y + 1.05, x + w * .4, y + 1.05); c.lineTo(x + w * .65, y + 1.05); c.quadraticCurveTo(x + w, y + 1, x + w + .5, y - .45); c.lineTo(x + w + .1, y); c.lineTo(x + .05, y); c.closePath(); c.fillStyle = COL.cream; c.fill(); c.save(); c.clip(); const g = c.createLinearGradient(0, y, 0, y + 1.1); g.addColorStop(0, 'rgba(255,200,110,.25)'); g.addColorStop(1, `rgba(255,170,80,${.35 + v.warm * .5})`); c.fillStyle = g; c.fillRect(x - 1, y - 1, w + 2, 3); c.strokeStyle = 'rgba(120,80,30,.4)'; c.lineWidth = .05; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + w * i / 6, y); c.quadraticCurveTo(x + w * (i / 6 * .8 + .1), y + .6, x + w * (i / 6 * .5 + .27), y + 1.1); c.stroke(); } c.restore();
      line(c, .13, DUSK.beamLit, x - .35, y - .3, x + .05, y, x + w + .1, y, x + w + .5, y - .45); c.restore();
    },
  },
});
