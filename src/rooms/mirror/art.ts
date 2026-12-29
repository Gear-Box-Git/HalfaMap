/** Pictures of this place's things, for Wick's half. */
import { COL, HUE, HUE_DARK, brush, clamp, defineArt, stillArt, disc, hash, hueMark, mix, poly, rr, smoothPath, type C2, type Palette, type RC } from '../../render/base.ts';
import { drawPom, drawWick } from '../../render/friends.ts';
import type { Pose } from '../../core/scene.ts';
import { dressPlace } from '../../render/backdrop.ts';

const BRASS = '#c4893a', BRASS_LIT = '#f0c878', BRASS_DARK = '#75491f', GLASS = '#cdeef2', PALE = '#eafcff', SOOT = '#1b2b31', FLAME = '#fff3c4';

export function gear(c: C2, x: number, y: number, r: number, teeth: number, turn: number, fill: string, dark: string, spokes = 5) {
  c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = fill; c.beginPath();
  for (let i = 0; i < teeth; i++) for (const [f, q] of [[-.3, .87], [-.18, 1], [.18, 1], [.3, .87]]) { const a = (i + f) * 2 * Math.PI / teeth; c.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * q); }
  c.closePath(); c.moveTo(r * .68, 0); c.arc(0, 0, r * .68, 0, 7, true); c.fill('evenodd');
  c.strokeStyle = fill; c.lineWidth = r * .13; for (let i = 0; i < spokes; i++) { const a = i * 2 * Math.PI / spokes; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * .72, Math.sin(a) * r * .72); c.stroke(); }
  disc(c, 0, 0, r * .2, fill); disc(c, 0, 0, r * .08, dark);
  c.strokeStyle = dark; c.lineWidth = r * .035; c.globalAlpha *= .6; c.beginPath(); c.arc(0, 0, r * .78, 0, 7); c.stroke(); c.restore();
}
/** A sparkle with four long points. */
function glint(c: C2, x: number, y: number, r: number, a: number, col = '#fff') {
  if (a <= 0) return; c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .16 : r * (i % 4 ? .62 : 1), t = i * Math.PI / 4; c.lineTo(Math.cos(t) * q, Math.sin(t) * q); } c.closePath(); c.fill(); c.restore();
}
function halo(c: C2, x: number, y: number, r: number, col: string, a: number) {
  if (a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.save(); c.globalAlpha *= clamp(a); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
/** Chain from (x, y0) down to y1. `slide` moves the links. */
function chain(c: C2, x: number, y0: number, y1: number, slide = 0, col = BRASS_DARK) {
  c.save(); c.beginPath(); c.rect(x - .3, y0, .6, y1 - y0); c.clip(); c.strokeStyle = col; c.lineWidth = .07;
  for (let y = y0 - 1 + ((slide % .7) + .7) % .7, i = 0; y < y1 + .4; y += .35, i++) { c.beginPath(); if ((i & 1) === 0) c.ellipse(x, y, .11, .22, 0, 0, 7); else { c.moveTo(x, y - .2); c.lineTo(x, y + .2); } c.stroke(); } c.restore();
}
/** The silvered plate itself, in a brass yoke. Used by every honest (and dishonest) mirror here. */
function mirrorPlate(c: C2, x: number, y: number, R: number, ang: number, r: RC, o: { hue?: string; hot?: boolean; ripple?: number; seed?: number } = {}) {
  c.save(); c.translate(x, y);
  c.strokeStyle = BRASS_DARK; c.lineWidth = .3; c.beginPath(); c.arc(0, 0, R + .16, 0, 7); c.stroke();
  c.strokeStyle = o.hue ? HUE[o.hue] : BRASS; c.lineWidth = .19; c.beginPath(); c.arc(0, 0, R + .16, 0, 7); c.stroke();
  c.strokeStyle = o.hue ? '#fff' : BRASS_LIT; c.globalAlpha = .6; c.lineWidth = .05; c.beginPath(); c.arc(0, 0, R + .2, 3.4, 5.4); c.stroke(); c.globalAlpha = 1;
  c.rotate(ang);
  if (o.ripple) for (let i = 1; i < 4; i++) { c.strokeStyle = GLASS; c.globalAlpha = o.ripple * .5; c.lineWidth = .05; c.beginPath(); c.ellipse(0, 0, R * .3 * i, .15 * i + (1 - o.ripple) * .4, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
  c.fillStyle = BRASS_DARK; c.beginPath(); c.ellipse(0, .06, R + .1, .34, 0, 0, 7); c.fill();
  c.fillStyle = BRASS; c.beginPath(); c.ellipse(0, 0, R + .08, .3, 0, 0, 7); c.fill();
  const g = c.createLinearGradient(-R, -.2, R, .2); g.addColorStop(0, '#7fb9c6'); g.addColorStop(.45, PALE); g.addColorStop(.55, '#fff'); g.addColorStop(1, '#6aa6b5');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R - .06, .19, 0, 0, 7); c.fill();
  for (const s of [-1, 1]) { disc(c, s * (R + .16), 0, .17, BRASS_LIT); disc(c, s * (R + .16), 0, .08, BRASS_DARK); }
  c.restore();
  if (!r.calm && !o.hot) glint(c, x + Math.cos(ang) * R * .4, y + Math.sin(ang) * R * .4, .4, Math.sin(r.t * 1.3 + x) * 2 - 1.2);
}
function flame(c: C2, x: number, y: number, s: number, r: RC) {
  const w = r.calm ? 0 : Math.sin(r.t * 9 + x) * .08; halo(c, x, y - s * .4, s * 2.6, '#ffdf8c', .75);
  for (const [k, col] of [[1, '#ffb45e'], [.7, COL.yellow], [.4, '#fff']] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(x + w * s, y - s * 1.35 * k - s * .1); c.bezierCurveTo(x + s * .75 * k, y - s * .3, x + s * .42 * k, y + s * .12, x, y + s * .1); c.bezierCurveTo(x - s * .42 * k, y + s * .12, x - s * .75 * k, y - s * .3, x + w * s, y - s * 1.35 * k - s * .1); c.fill(); }
}

/** A round-backed beetle with a lamp in its tail, seen from above and rather pleased. */
function beetle(c: C2, s: number, wings: number) {
  c.save(); c.scale(s, s); c.lineCap = 'round'; c.strokeStyle = COL.ink; c.lineWidth = .13; c.beginPath(); for (const q of [-1, 1]) for (const k of [-.35, .1, .5]) { c.moveTo(q * .5, k); c.lineTo(q * 1.05, k + .16); } for (const q of [-1, 1]) { c.moveTo(q * .2, -.85); c.quadraticCurveTo(q * .3, -1.3, q * .6, -1.35); } c.stroke();
  halo(c, 0, .75, 1.3, '#ffdf6e', .95); c.fillStyle = '#fff3c4'; c.beginPath(); c.ellipse(0, .72, .42, .4, 0, 0, 7); c.fill();
  disc(c, 0, -.62, .42, '#5b3a2a'); for (const q of [-1, 1]) { disc(c, q * .2, -.76, .16, '#fff'); disc(c, q * .2, -.78, .08, COL.ink); }
  for (const q of [-1, 1]) { c.save(); c.rotate(-q * wings * .7); c.fillStyle = q < 0 ? '#e0764f' : '#ee8a5f'; c.beginPath(); c.moveTo(0, -.45); c.bezierCurveTo(q * .95, -.5, q * .85, .75, q * .06, .75); c.closePath(); c.fill(); disc(c, q * .36, -.02, .13, '#ffe9b0'); disc(c, q * .3, .4, .09, '#ffe9b0'); c.restore(); }
  c.restore();
}

const pose = (who: 'pom' | 'wick', x: number, y: number, face: number, o: Partial<Pose> = {}): Pose => ({ who, x, y, vx: 0, vy: 0, face: face < 0 ? -1 : 1, ground: true, climb: false, glide: false, push: false, poof: 0, say: 0, still: 1, charge: 0, acting: 0, aim: 0, blink: 0, ...o });
/** Silvered glass filling the current path. */
function silver(c: C2, x: number, y: number, w: number, h: number) {
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#3f8494'); g.addColorStop(.5, '#7fbcc7'); g.addColorStop(1, '#3a7486'); c.fillStyle = g; c.fill();
}
function sheen(c: C2, x: number, y: number, w: number, h: number) { c.fillStyle = '#fff'; for (const [a, b] of [[.12, .16], [.34, .05], [.72, .1]]) { c.globalAlpha = .13; c.beginPath(); c.moveTo(x + w * a + h * .3, y); c.lineTo(x + w * (a + b) + h * .3, y); c.lineTo(x + w * (a + b) - h * .1, y + h); c.lineTo(x + w * a - h * .1, y + h); c.fill(); } c.globalAlpha = 1; }

stillArt('glassDoor', 'weightPlaque', 'musicBox');
defineArt({
  beamStar: {
    z: 12, glow: v => ({ x: v.pts[v.pts.length - 2], y: v.pts[v.pts.length - 1], r: 2.4 }),
    draw(c, v, r) {
      const p = v.pts, n = p.length / 2;
      for (let i = 0; i < n; i++) { const x = p[i * 2], y = p[i * 2 + 1], end = i === n - 1, tw = r.calm ? 0 : Math.sin(r.t * 7 + i) * .1; halo(c, x, y, end ? 1.5 : .9, '#fff3c4', end ? .75 : .6); c.save(); c.translate(x, y); c.rotate(r.calm ? 0 : r.t * .5); glint(c, 0, 0, (end ? .75 : .5) + tw, .95, end ? '#fffbe8' : '#fff'); c.restore(); }
    },
  },
  brassWheel: {
    z: -6, draw(c, v, r) { const R = v.w / 2, x = v.x + R, y = v.y + R; c.globalAlpha = .5; gear(c, x + .1, y + .14, R, v.teeth, v.turn, r.pal.rockDark, r.pal.rockDark, R > 2 ? 6 : 5); c.globalAlpha = .62; gear(c, x, y, R, v.teeth, v.turn, R > 2 ? '#7d6a44' : '#97783f', r.pal.rockDark, R > 2 ? 6 : 5); c.globalAlpha = 1; },
  },
  glassDoor: {
    z: -1,
    draw(c, v) {
      const { x, y, w, h } = v; rr(c, x - .06, y, w + .12, h, .12); c.fillStyle = BRASS_DARK; c.fill();
      const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#6fb0bd'); g.addColorStop(.5, '#d5f3f4'); g.addColorStop(1, '#5c9dac');
      const n = Math.max(2, Math.round(h / 1.1)), q = (h - .3) / n;
      for (let i = 0; i < n; i++) { const yy = y + .15 + i * q; rr(c, x + .1, yy, w - .2, q - .12, .08); c.fillStyle = g; c.fill(); c.save(); c.clip(); c.fillStyle = [HUE.teal, HUE.yellow, HUE.coral, HUE.cream][Math.floor(hash(i + x) * 4)]; c.globalAlpha = .5; c.beginPath(); c.moveTo(x, yy + (i % 2 ? 0 : q)); c.lineTo(x + w, yy + (i % 2 ? q : 0)); c.lineTo(x + (i % 2 ? w : 0), yy + (i % 2 ? 0 : q)); c.fill(); c.globalAlpha = .55; c.fillStyle = '#fff'; c.fillRect(x + w * .66, yy, .07, q); c.restore(); }
      c.strokeStyle = BRASS_LIT; c.lineWidth = .06; rr(c, x - .02, y + .04, w + .04, h - .08, .1); c.stroke();
    },
  },
  clickMirror: {
    z: 2, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h / 2, r: 2.2, c: '#cfeff2' }),
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, R = v.w / 2;
      c.strokeStyle = BRASS_DARK; c.lineWidth = .34; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - R - .2); c.lineTo(x, y - R - 2.4); c.stroke(); c.strokeStyle = BRASS; c.lineWidth = .2; c.stroke();
      // the dial of steps round the rim
      for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; c.strokeStyle = i % 2 ? BRASS_DARK : BRASS_LIT; c.lineWidth = .07; c.beginPath(); c.moveTo(x + Math.cos(a) * (R + .34), y + Math.sin(a) * (R + .34)); c.lineTo(x + Math.cos(a) * (R + (i % 2 ? .44 : .54)), y + Math.sin(a) * (R + (i % 2 ? .44 : .54))); c.stroke(); }
      mirrorPlate(c, x, y, R - .06, v.ang + (v.slip && !r.calm ? Math.sin(r.t * 30) * .08 : 0), r);
      if (v.soot > 0) for (let i = 0; i < 22; i++) if (hash(i * 11) < v.soot) { const a = hash(i) * 6.3, q = Math.sqrt(hash(i * 5)) * R * .95; c.globalAlpha = .92; disc(c, x + Math.cos(a) * q, y + Math.sin(a) * q, .16 + hash(i * 3) * .26, i % 3 ? SOOT : '#33464c'); } c.globalAlpha = 1;
      if (v.held) { c.strokeStyle = COL.yellow; c.lineWidth = .1; c.globalAlpha = .9; c.beginPath(); c.arc(x, y, R + .7, 0, 7); c.stroke(); }
    },
  },
  brakeHandle: {
    z: 1, draw(c, v) {
      const x = v.x + v.w / 2, y = v.y + v.h, t = mix(-.24, .34, clamp(v.pull * 3));
      rr(c, v.x - .1, y - .42, v.w + .2, .46, .12); c.fillStyle = BRASS_DARK; c.fill(); rr(c, v.x, y - .42, v.w, .2, .08); c.fillStyle = BRASS; c.fill();
      c.save(); c.translate(x, y - .3); c.rotate(t); c.lineCap = 'round'; c.strokeStyle = COL.wood; c.lineWidth = .2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -1.25); c.stroke(); c.strokeStyle = BRASS_LIT; c.lineWidth = .06; c.beginPath(); c.moveTo(-.04, -.1); c.lineTo(-.04, -1.1); c.stroke(); disc(c, 0, -1.35, .26, COL.coralDark); disc(c, -.04, -1.4, .17, COL.coral); disc(c, -.1, -1.46, .06, '#ffd2c4'); c.restore();
      disc(c, x, y - .32, .15, BRASS_LIT);
    },
  },
  sunBowl: {
    z: -1, glow: v => v.on || v.fill > 0 ? { x: v.x + v.w / 2, y: v.y + .4, r: 1.4 + 1.8 * (v.on ? .5 + v.burn * .5 : v.fill) } : null,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + .35, R = v.w / 2, lit = v.on ? 1 : v.fill;
      // bracket back to the wheel, so that nothing floats
      c.strokeStyle = BRASS_DARK; c.lineWidth = .14; c.globalAlpha = .8; const d = Math.hypot(v.hx, v.hy), ux = -v.hx / d, uy = -v.hy / d; c.beginPath(); c.moveTo(x, y + R * .8); c.lineTo(x + v.hx + ux * 3.2, y + v.hy + uy * 3.2); c.stroke(); c.globalAlpha = 1;
      if (v.touch > 0) halo(c, x, y, 1.9, v.good ? '#ffdf8c' : '#a8c4c8', v.touch * .7);
      const cup = () => { c.beginPath(); c.moveTo(x - R, y); c.bezierCurveTo(x - R * .95, y + R * 1.25, x + R * .95, y + R * 1.25, x + R, y); c.closePath(); };
      cup(); c.fillStyle = v.good ? '#8fd0da' : '#33464c'; c.fill(); c.save(); cup(); c.clip();
      if (v.good) { c.fillStyle = '#e9b553'; c.fillRect(x - R, y + R * mix(.5, .28, lit), R * 2, R); c.fillStyle = '#fff3c4'; c.globalAlpha = .7; c.fillRect(x - R, y + R * mix(.5, .28, lit), R * 2, .06); c.globalAlpha = .6; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - R * .5, y + R * .35, .09, .3, .5, 0, 7); c.fill(); c.globalAlpha = 1; }
      else { for (let i = 0; i < 16; i++) disc(c, x + (hash(i + v.x) - .5) * R * 2, y + hash(i * 3 + v.x) * R, .08 + hash(i * 5) * .24, SOOT); c.strokeStyle = '#7d9aa0'; c.lineWidth = .05; poly(c, [x + .1, y, x + .22, y + .25, x + .05, y + .42, x + .2, y + .75]); c.stroke(); }
      c.restore();
      c.strokeStyle = v.good ? BRASS_LIT : BRASS_DARK; c.lineWidth = .14; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - R - .06, y); c.lineTo(x + R + .06, y); c.stroke(); rr(c, x - .26, y + R * .88, .52, .2, .08); c.fillStyle = BRASS; c.fill();
      if (v.good) { c.strokeStyle = COL.cream; c.lineWidth = .09; c.beginPath(); c.moveTo(x, y + .3); c.lineTo(x, y - .12); c.stroke(); }
      if (lit > .08) flame(c, x, y - .02, .25 + .42 * (v.on ? .35 + v.burn * .65 : lit), r);
      if (v.cough > 0) for (let i = 0; i < 5; i++) { const k = 1 - v.cough / 1.2; c.globalAlpha = (1 - k) * .8; disc(c, x + Math.sin(i * 2.4) * .5 * (.4 + k), y - k * (1 + i * .25), .2 + k * .35, i % 2 ? SOOT : '#40555c'); } c.globalAlpha = 1;
    },
  },
  peepHole: {
    z: -1, glow: v => v.touch > 0 && v.open ? { x: v.x + .75, y: v.y + .75, r: 1.5, c: '#ffe9b0' } : null,
    draw(c, v) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, R = v.w / 2;
      disc(c, x, y, R + .16, BRASS_DARK); disc(c, x, y, R + .08, BRASS); disc(c, x, y, R - .06, '#0d222b');
      if (v.touch > 0) halo(c, x, y, R + .5, v.open ? '#ffdf8c' : '#a8c4c8', v.touch * .8);
      if (v.open) { c.strokeStyle = '#2f5a68'; c.lineWidth = .07; c.beginPath(); c.arc(x, y, R * .66, 2.6, 5.2); c.stroke(); }
      else {                                                          // webbed right over, long ago
        c.save(); c.beginPath(); c.arc(x, y, R + .1, 0, 7); c.clip(); c.globalAlpha = .34; disc(c, x, y, R, '#cfe3e4'); c.globalAlpha = .95; c.strokeStyle = '#dcebea'; c.lineWidth = .045;
        const sp = (i: number, q: number) => [x + Math.cos(i * .785 + v.x) * q, y + Math.sin(i * .785 + v.x) * q] as const;
        for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(...sp(i, R + .1)); c.stroke(); }
        for (const q of [.24, .46, .68]) { c.beginPath(); for (let i = 0; i < 8; i++) { const [a, b] = sp(i, q), m = sp(i + .5, q * .78), e = sp(i + 1, q); if (!i) c.moveTo(a, b); c.quadraticCurveTo(...m, ...e); } c.stroke(); } c.restore();
      }
      for (let i = 0; i < 4; i++) disc(c, x + Math.cos(i * 1.571 + .785) * (R + .1), y + Math.sin(i * 1.571 + .785) * (R + .1), .055, BRASS_LIT);
    },
  },
  stowaway: {
    z: 6, glow: v => ({ x: v.x + .45, y: v.y + .4, r: 1.6 + v.fly, c: '#ffe08a' }),
    draw(c, v, r) {
      const j = r.calm ? 0 : Math.sin(r.t * 22) * .03; c.translate(v.x + .45, v.y + .4 + j); if (v.fly) c.rotate(.3); beetle(c, .5, v.fly > 0 && !r.calm ? Math.abs(Math.sin(r.t * 34)) : 0);
    },
  },
  bugLamp: {
    z: 1, glow: v => v.n ? { x: v.x + v.w / 2, y: v.y + 1.2, r: 1.4 + v.n, c: '#ffe08a' } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v, m = x + w / 2; chain(c, m, 0, y - .1); c.fillStyle = BRASS_DARK; c.beginPath(); c.moveTo(x - .1, y + .42); c.quadraticCurveTo(m, y - .5, x + w + .1, y + .42); c.fill();
      if (v.n) halo(c, m, y + 1.2, 1.6, '#ffdf8c', .6); rr(c, x + .06, y + .4, w - .12, h - .6, .3); c.globalAlpha = .4; c.fillStyle = GLASS; c.fill(); c.globalAlpha = 1; c.strokeStyle = BRASS_LIT; c.lineWidth = .08; c.stroke();
      rr(c, x - .06, y + h - .26, w + .12, .28, .1); c.fillStyle = BRASS; c.fill();
      for (let i = 0; i < 2; i++) { c.save(); c.translate(x + .45 + i * .6, y + 1.45 - i * .35 + (r.calm ? 0 : Math.sin(r.t * 2 + i) * .05)); if (i < v.n) beetle(c, .32, 0); else { c.globalAlpha = .4; c.strokeStyle = GLASS; c.lineWidth = .05; c.setLineDash([.1, .1]); c.beginPath(); c.ellipse(0, 0, .22, .27, 0, 0, 7); c.stroke(); } c.restore(); }
    },
  },
  noteMirror: {
    z: 2, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h / 2, r: 2, c: '#cfeff2' }),
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, R = v.w / 2, [ax, ay] = v.arm, d = Math.hypot(ax, ay) || 1;
      c.lineCap = 'round'; for (const [w, col] of [[.36, BRASS_DARK], [.2, BRASS]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x + ax / d * R, y + ay / d * R); c.lineTo(x + ax, y + ay); c.stroke(); }
      rr(c, x + ax - (ay ? .6 : .14), y + ay - (ay ? .22 : .6), ay ? 1.2 : .28, ay ? .28 : 1.2, .1); c.fillStyle = BRASS; c.fill();
      gear(c, x + ax / d * (R + .25), y + ay / d * (R + .25), .42, 8, v.ang * 2, BRASS_LIT, BRASS_DARK, 4);
      mirrorPlate(c, x, y, R - .06, v.ang + (v.shake && !r.calm ? Math.sin(r.t * 34) * .05 : 0), r);
    },
  },
  waxLamp: {
    z: 1, glow: v => v.burn > 0 || v.fill > 0 ? { x: v.x + v.w / 2, y: v.y + .8, r: 1 + 1.9 * Math.max(v.burn, v.fill * .6) } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v, m = x + w / 2, cw = v.thin ? .22 : .7, full = h - .75, tall = full * (v.kept ? 1 : v.burn > 0 ? .22 + .78 * v.burn : .8), by = y + h - .22;
      chain(c, m, 0, y - .1); c.beginPath(); c.arc(m, y - .02, .17, 0, 7); c.strokeStyle = BRASS; c.lineWidth = .08; c.stroke();
      c.beginPath(); c.moveTo(x + .06, y + h - .15); c.lineTo(x - .04, y + .5); c.quadraticCurveTo(m, y - .3, x + w + .04, y + .5); c.lineTo(x + w - .06, y + h - .15); c.closePath(); c.globalAlpha = .3; c.fillStyle = v.burn > 0 ? '#ffe9b0' : '#9fc9d2'; c.fill(); c.globalAlpha = 1; c.strokeStyle = v.burn > 0 ? BRASS_LIT : BRASS; c.lineWidth = .1; c.stroke();
      rr(c, m - cw / 2, by - tall, cw, tall, .07); c.fillStyle = v.thin ? HUE.coral : COL.cream; c.fill(); c.globalAlpha = .35; c.fillStyle = '#7a4a2a'; c.fillRect(m + cw * .18, by - tall + .05, cw * .3, tall - .05); c.globalAlpha = 1;
      if (v.thin) { c.strokeStyle = COL.cream; c.lineWidth = .05; for (let k = 0; k < 4; k++) { const q = by - .1 - k * .28; if (q - .1 < by - tall) break; c.beginPath(); c.moveTo(m - cw / 2, q); c.lineTo(m + cw / 2, q - .1); c.stroke(); } }
      else { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(m - .2, by - tall + .12, .09, .16, 0, 0, 7); c.fill(); }
      c.strokeStyle = COL.ink; c.lineWidth = .05; c.beginPath(); c.moveTo(m, by - tall); c.lineTo(m, by - tall - .12); c.stroke();
      const s = v.burn > 0 ? .2 + .2 * v.burn : v.fill * .26; if (s > .03) flame(c, m, by - tall - .06, v.burn > 0 && v.burn < .3 && !r.calm ? s * (.8 + Math.sin(r.t * 15) * .25) : s, r);
      rr(c, x - .06, y + h - .24, w + .12, .26, .09); c.fillStyle = BRASS_DARK; c.fill(); rr(c, x - .02, y + h - .24, w + .04, .12, .05); c.fillStyle = BRASS; c.fill();
      if (v.kept) glint(c, m, y + .35, .5, .8, COL.yellow);
    },
  },
  roseWindow: {
    z: -1, glow: v => v.fill > .05 ? { x: v.x + 1, y: v.y + 1, r: 1.2 + v.fill * 2.6, c: HUE[v.hue] } : null,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, R = v.w / 2, j = v.sneeze > .9 && !r.calm ? Math.sin(r.t * 50) * .05 : 0;
      if (v.fill > .02) { const g = c.createLinearGradient(0, y, 0, v.floor); g.addColorStop(0, HUE[v.hue]); g.addColorStop(1, HUE[v.hue] + '30'); c.globalAlpha = .34 * v.fill; c.fillStyle = g; c.beginPath(); c.moveTo(x - R * .8, y); c.lineTo(x + R * .8, y); c.lineTo(x + R * 1.7, v.floor); c.lineTo(x - R * 1.7, v.floor); c.fill(); c.globalAlpha = .5 * v.fill; c.beginPath(); c.ellipse(x, v.floor - .05, R * 1.7, .16, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.translate(x + j, y); disc(c, 0, .06, R + .14, r.pal.rockDark); disc(c, 0, 0, R + .1, BRASS_DARK); disc(c, 0, 0, R, v.fill > 0 ? HUE[v.hue] : HUE_DARK[v.hue]);
      if (v.fill < 1) { c.globalAlpha = .5 * (1 - v.fill); disc(c, 0, 0, R, '#1d4a58'); c.globalAlpha = 1; }
      for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3 + .52); c.fillStyle = i % 2 ? '#fff' : HUE_DARK[v.hue]; c.globalAlpha = i % 2 ? .28 : .5; c.beginPath(); c.ellipse(R * .66, 0, R * .26, R * .2, 0, 0, 7); c.fill(); c.restore(); }
      c.strokeStyle = BRASS_DARK; c.lineWidth = .07; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(Math.cos(i * Math.PI / 3) * R * .5, Math.sin(i * Math.PI / 3) * R * .5); c.lineTo(Math.cos(i * Math.PI / 3) * R, Math.sin(i * Math.PI / 3) * R); c.stroke(); }
      disc(c, 0, 0, R * .52, BRASS_DARK); disc(c, 0, 0, R * .46, v.on ? '#fff8e0' : COL.cream); hueMark(c, v.hue, 0, 0, R * .4, HUE_DARK[v.hue]);
      c.strokeStyle = v.on ? COL.yellow : BRASS; c.lineWidth = .1; c.beginPath(); c.arc(0, 0, R + .06, 0, 7); c.stroke();
    },
  },
  dozyBird: {                                                        // a plump glass finch that would rather be asleep
    z: 1, draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h, up = clamp(v.up * 2), f = up && !r.calm ? Math.sin(r.t * 26) * .12 * up : 0;
      c.strokeStyle = BRASS_DARK; c.lineWidth = .1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - .62, y); c.lineTo(x + .62, y); c.stroke(); c.lineWidth = .035; c.beginPath(); c.moveTo(x - .5, y); c.lineTo(x, y - 2.2); c.lineTo(x + .5, y); c.moveTo(x, y - 2.2); c.lineTo(x, 0); c.stroke();
      c.translate(x, y - .05); c.scale(1 - f * .5, 1 + f + (up ? .08 : Math.sin(r.t * 1.5 + x) * .025));
      c.fillStyle = '#6fa9b4'; c.beginPath(); c.moveTo(.2, -.35); c.lineTo(.72, -.62 - up * .16); c.lineTo(.62, -.3); c.fill();
      c.fillStyle = up ? '#c4ecef' : '#93c4cc'; c.beginPath(); c.ellipse(0, -.42, .44, .42, 0, 0, 7); c.fill(); c.fillStyle = '#f2dfb2'; c.beginPath(); c.ellipse(-.1, -.3, .25, .25, 0, 0, 7); c.fill();
      c.fillStyle = '#6fa9b4'; c.save(); c.translate(.14, -.46); c.rotate(-f * 5 - up * .5); c.beginPath(); c.ellipse(.08, .08, .26, .15, .5, 0, 7); c.fill(); c.restore();
      c.fillStyle = '#e0a94a'; c.beginPath(); c.moveTo(-.4, -.56); c.lineTo(-.6, -.47 + (up ? .03 : .06)); c.lineTo(-.37, -.43); c.fill();
      if (up > .2) { disc(c, -.2, -.6, .115, '#fff'); disc(c, -.23, -.59, .06, COL.ink); c.strokeStyle = COL.ink; c.lineWidth = .04; c.beginPath(); c.moveTo(-.34, -.77); c.lineTo(-.1, -.72); c.stroke(); }
      else { c.strokeStyle = COL.ink; c.lineWidth = .045; c.beginPath(); c.arc(-.21, -.62, .085, .3, 2.8); c.stroke(); }
      c.strokeStyle = '#93c4cc'; c.lineWidth = .05; for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(0, -.8); c.quadraticCurveTo(k * .08, -.95, k * .13 + .05, -.98 - up * .08); c.stroke(); }
    },
  },
  tallPane: {
    z: -5, draw(c, v, r) {
      const { x, y, w, h } = v; rr(c, x - .16, y - .16, w + .32, h + .4, .5); c.fillStyle = '#4b4a35'; c.fill();
      rr(c, x, y, w, h, .4); silver(c, x, y, w, h); c.save(); rr(c, x, y, w, h, .4); c.clip();
      c.globalAlpha = .42; if (v.px > x - 1.5 && v.px < x + w + 1.5) drawPom(c, pose('pom', v.px, y + h, -v.pf), r); c.globalAlpha = .42; if (v.wx > x - 1.5 && v.wx < x + w + 1.5) drawWick(c, pose('wick', v.wx, y + h, -v.wf), r); c.globalAlpha = 1;
      sheen(c, x, y, w, h); c.restore(); c.strokeStyle = '#8d7a48'; c.lineWidth = .07; rr(c, x - .06, y - .06, w + .12, h + .2, .44); c.stroke();
    },
  },
  swingMirror: {
    z: 2, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h / 2, r: 1.8, c: '#cfeff2' }),
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, R = v.w / 2; chain(c, x, 0, y - R - .1);
      if (v.ripple > 0 && !r.calm) { c.translate(x, y); c.transform(1, Math.sin(r.t * 9) * .1 * v.ripple, Math.sin(r.t * 13) * .12 * v.ripple, 1, 0, 0); c.translate(-x, -y); c.globalAlpha = 1 - v.ripple * .45; }
      mirrorPlate(c, x, y, R - .08, v.ang, r, { hue: v.hue, ripple: v.ripple });
      disc(c, x, y - R - .2, .34, HUE_DARK[v.hue]); disc(c, x, y - R - .2, .29, HUE[v.hue]); hueMark(c, v.hue, x, y - R - .2, .24, 'rgba(7,48,47,.8)');
    },
  },
  pullRing: {
    z: 1, draw(c, v) {
      const x = v.x + v.w / 2, d = v.tug > 0 ? .12 : 0; chain(c, x, v.top, v.y + .2 + d); c.strokeStyle = BRASS_DARK; c.lineWidth = .2; c.beginPath(); c.arc(x, v.y + .5 + d, .3, 0, 7); c.stroke(); c.strokeStyle = HUE[v.hue]; c.lineWidth = .11; c.stroke();
    },
  },
  glassTulip: {
    z: -1, glow: v => v.fill > 0 || v.petals.length ? { x: v.x + v.w / 2, y: v.y + .8, r: 1.6 + v.petals.length * .5 + v.fill * 1.4, c: v.fill > 0 ? HUE[v.glow] : '#ffe9b0' } : null,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + 1.55, sn = v.sneeze > .7 && !r.calm ? Math.sin(r.t * 45) * .07 : 0, open = clamp(v.petals.length / v.n);
      c.lineCap = 'round'; c.strokeStyle = '#5f9d7a'; c.lineWidth = .17; c.beginPath(); c.moveTo(x, v.y + v.h); c.quadraticCurveTo(x + .16, y + .5, x, y); c.stroke(); c.fillStyle = '#5f9d7a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, v.y + v.h); c.quadraticCurveTo(x + s * 1.1, v.y + v.h - .3, x + s * 1.25, v.y + v.h - 1.15); c.quadraticCurveTo(x + s * .35, v.y + v.h - .8, x, v.y + v.h); c.fill(); }
      c.translate(x + sn, y); if (v.fill > 0) halo(c, 0, -.8, 2, HUE[v.glow], v.fill * .8);
      const N = v.n === 1 ? 3 : v.n;
      const petal = (a: number, col: string, al: number) => { c.save(); c.rotate(a * (1 + open * .5)); c.globalAlpha = al; c.fillStyle = col; c.beginPath(); c.moveTo(0, .1); c.bezierCurveTo(-.85, -.3, -.62, -1.3, 0, -1.75); c.bezierCurveTo(.62, -1.3, .85, -.3, 0, .1); c.fill(); c.globalAlpha = al * .6; c.strokeStyle = '#fff'; c.lineWidth = .05; c.beginPath(); c.moveTo(-.18, -.2); c.quadraticCurveTo(-.34, -.8, -.06, -1.35); c.stroke(); c.restore(); };
      for (const s of [-1, 1]) petal(s * .95, '#9fd0d8', .5);
      for (let i = 0; i < N; i++) { const q = v.n === 1 ? v.petals[0] : v.petals[i], a = (i - (N - 1) / 2) * .55; petal(a, q ? HUE[q] : '#c9e6ea', q ? .95 : .62); if (q) { c.save(); c.rotate(a * (1 + open * .5)); hueMark(c, q, 0, -.85, .3, 'rgba(7,48,47,.55)'); c.restore(); } }
      c.fillStyle = '#4f8a6c'; c.beginPath(); c.ellipse(0, .06, .42, .24, 0, 0, 7); c.fill();
      if (v.sneeze > 0) for (let i = 0; i < 8; i++) { const k = 1 - v.sneeze / 1.3, a = -2.6 + i * .3; c.globalAlpha = 1 - k; disc(c, Math.cos(a) * k * 2.4, -1.2 + Math.sin(a) * k * 2.2, .09, HUE[v.glow]); } c.globalAlpha = 1;
    },
  },
  truantGlass: {
    z: -3, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h * .6, r: 5.5, c: v.done ? '#ffe9b0' : '#8fc6cf' }),
    draw(c, v, r) {
      const { x, y, w, h } = v, fr = (g: number) => { c.beginPath(); c.moveTo(x - g, y + h); c.lineTo(x - g, y + 1.6); c.bezierCurveTo(x - g, y - g, x + 2.5, y - g, x + w / 2, y - g * 1.4); c.bezierCurveTo(x + w - 2.5, y - g, x + w + g, y - g, x + w + g, y + 1.6); c.lineTo(x + w + g, y + h); c.closePath(); };
      fr(.42); c.fillStyle = BRASS_DARK; c.fill(); fr(.3); c.fillStyle = BRASS; c.fill(); fr(.08); c.fillStyle = BRASS_DARK; c.fill(); fr(0); silver(c, x, y, w, h); c.save(); fr(0); c.clip();
      const f = y + h - 2.5;                                          // the floor in there is not quite our floor
      for (let j = 0; j < 4; j++) for (let i = -9; i < 9; i++) { const a = f - .35 + j * j * .32, b = f - .35 + (j + 1) ** 2 * .32, m = x + w / 2, u = (k: number, q: number) => m + (k + (j % 2)) * (.5 + (q - f) * .34); c.fillStyle = i % 2 ? 'rgba(8,38,50,.5)' : 'rgba(205,238,242,.2)'; c.beginPath(); c.moveTo(u(i, a), a); c.lineTo(u(i + 1, a), a); c.lineTo(u(i + 1, b), b); c.lineTo(u(i, b), b); c.fill(); }
      const L = v.laugh > 0 && !r.calm ? Math.abs(Math.sin(r.t * 12)) * .18 : 0, off = v.done ? 1 : 0, aim = v.note === 3 ? -1 : v.note === 1 ? 1 : 0;
      c.globalAlpha = .9; c.save(); c.translate(x + 2.9 + off * 1, f - L); c.scale(1.45, 1.45); drawPom(c, pose('pom', 0, 0, 1, { acting: v.note ? 1 : 0, aim: aim * 1.6 }), r, { joy: v.done ? .6 : 0 }); c.restore();
      if (v.note) {                                                    // its breath mists the glass: up, level or down
        const a = -aim * -.72, bx = x + 4.15 + off, by = f - 1.75 + aim * .05; c.save(); c.translate(bx, by); c.rotate(a); c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = r.calm ? .5 : (r.t * 1.1 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI) * .9; c.strokeStyle = '#fff'; c.lineWidth = .16; c.beginPath(); c.arc(q * 1.7 - .4, 0, .5 + q * .35, -.62, .62); c.stroke(); } c.globalAlpha = .85; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(2.55, 0); c.lineTo(2, -.36); c.lineTo(2, .36); c.fill(); c.restore();
      }
      c.globalAlpha = .9; c.save(); c.translate(x + 7.3 - off * .8, f - L * .7); c.scale(1.3, 1.3); drawWick(c, pose('wick', 0, 0, v.done ? -1 : 1), r, { closed: !v.done, joy: v.done ? .6 : 0 }); c.restore(); c.globalAlpha = 1;
      sheen(c, x, y, w, h); c.restore();
      for (let i = 0; i < v.n; i++) { const q = x + w / 2 + (i - (v.n - 1) / 2) * 1.1, on = i < v.step; disc(c, q, y - .5, .34, BRASS_DARK); disc(c, q, y - .5, .25, on ? COL.yellow : '#2b5a68'); if (on) halo(c, q, y - .5, .9, '#ffdf8c', .7); }
      if (v.sang) glint(c, x + 2.9, f - 2.7, .5, 1, COL.yellow); if (v.blinked) glint(c, x + 7.3, f - 3.4, .5, 1, COL.yellow);
    },
  },
  organCase: {
    z: -5, glow: v => v.glory > 0 ? { x: v.x + v.w / 2, y: v.y + 5, r: 7 * v.glory, c: '#ffe9b0' } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v, n = 15;
      c.beginPath(); c.moveTo(x - .3, y + h); c.lineTo(x - .3, y + 2.6); c.quadraticCurveTo(x + w * .15, y + .2, x + w / 2, y); c.quadraticCurveTo(x + w * .85, y + .2, x + w + .3, y + 2.6); c.lineTo(x + w + .3, y + h); c.closePath(); c.fillStyle = '#12323d'; c.globalAlpha = .82; c.fill(); c.globalAlpha = 1; c.strokeStyle = '#6d5a34'; c.lineWidth = .18; c.stroke();
      for (let i = 0; i < n; i++) {                                    // ranks of brass pipes
        const px = x + .15 + i * (w - .3) / n, pw = (w - .3) / n - .1, f = Math.abs(i - (n - 1) / 2) / n, top = y + 1 + f * 3.4, j = v.glory > 0 && !r.calm ? Math.sin(r.t * 20 + i) * .02 * v.glory : 0;
        const g = c.createLinearGradient(px, 0, px + pw, 0); g.addColorStop(0, '#4b4327'); g.addColorStop(.35, v.glory > .3 ? '#d9b25e' : '#93824f'); g.addColorStop(1, '#3a3724'); c.fillStyle = g; rr(c, px + j, top, pw, y + h - .9 - top, .16); c.fill();
        c.fillStyle = '#10242b'; c.beginPath(); c.moveTo(px + pw * .2, y + h - 2.1); c.lineTo(px + pw * .8, y + h - 2.1); c.lineTo(px + pw * .5, y + h - 2.6); c.fill();
        if (v.glory > .4 && !r.calm) { const k = (r.t * .5 + hash(i)) % 1; c.globalAlpha = (1 - k) * .5 * v.glory; disc(c, px + pw / 2 + Math.sin(k * 6 + i) * .2, top - k * 1.4, .1 + k * .12, [HUE.teal, HUE.yellow, HUE.coral][i % 3]); c.globalAlpha = 1; }
      }
      c.fillStyle = '#5d4a2a'; rr(c, x - .45, y + h - 1, w + .9, 1, .1); c.fill(); c.fillStyle = '#82693a'; c.fillRect(x - .45, y + h - 1, w + .9, .16); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#f6efdc' : '#caa866'; c.globalAlpha = .55; rr(c, x + 1.2 + i * (w - 2.4) / 9, y + h - .72, (w - 2.4) / 9 - .12, .3, .05); c.fill(); } c.globalAlpha = 1;
    },
  },
  songPane: {
    z: -1, glow: v => v.warm > 0 ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: 2 + Math.min(1, v.warm) * 2.4, c: HUE[v.hue] } : { x: v.x + v.w / 2, y: v.y + v.h / 2, r: 1.8, c: '#5f8f98' },
    draw(c, v, r) {
      const { w, h } = v, x = 0, y = 0, q = clamp(v.warm), sh = (v.shiver > 0 ? Math.sin(r.t * 48) * .06 * v.shiver : v.on ? Math.sin(r.t * 30) * .015 : 0) * (r.calm ? 0 : 1), R = w / 2;
      const lancet = (g: number) => { c.beginPath(); c.moveTo(x - g, y + h + g); c.lineTo(x - g, y + R * 1.1); c.quadraticCurveTo(x - g, y + .2 - g, x + R, y - .15 - g * 1.3); c.quadraticCurveTo(x + w + g, y + .2 - g, x + w + g, y + R * 1.1); c.lineTo(x + w + g, y + h + g); c.closePath(); };
      if (q > 0) { const fl = v.floor - v.y, g = c.createLinearGradient(0, h, 0, fl); g.addColorStop(0, HUE[v.hue]); g.addColorStop(1, HUE[v.hue] + '20'); c.save(); c.translate(v.x, v.y); c.globalAlpha = .5 * Math.min(1, q * 2); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); c.lineTo(w, h); c.lineTo(w + .9, fl); c.lineTo(-.9, fl); c.fill(); c.restore(); }
      c.translate(v.x + sh, v.y);
      lancet(.2); c.fillStyle = BRASS_DARK; c.fill(); lancet(.1); c.fillStyle = v.bloom > 0 ? COL.yellow : BRASS; c.fill(); lancet(0); c.fillStyle = '#0c2a35'; c.fill();
      c.save(); lancet(0); c.clip();
      if (v.broken) {
        c.fillStyle = HUE_DARK[v.hue]; c.globalAlpha = .75; for (const p of [[0, h, 0, h * .55, w * .2, h * .72, w * .42, h * .62, w * .6, h * .84, w, h * .7, w, h], [0, 0, 0, h * .34, w * .25, h * .16, w * .5, h * .26, w * .7, h * .08, w, h * .3, w, 0]]) { poly(c, p, true); c.fill(); } c.globalAlpha = .8; c.strokeStyle = PALE; c.lineWidth = .05; poly(c, [0, h * .55, w * .2, h * .72, w * .42, h * .62, w * .6, h * .84, w, h * .7]); c.stroke(); poly(c, [0, h * .34, w * .25, h * .16, w * .5, h * .26, w * .7, h * .08, w, h * .3]); c.stroke(); c.globalAlpha = 1;
        c.strokeStyle = 'rgba(234,252,255,.45)'; c.lineWidth = .025; const X = w * .72, Y = h * .45; for (let i = 0; i < 7; i++) { const a = i * .9; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * .55, Y + Math.sin(a) * .55); c.stroke(); } for (const k of [.18, .34]) { c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(X + Math.cos(i * .9) * k, Y + Math.sin(i * .9) * k); c.stroke(); }
      } else {
        c.fillStyle = HUE_DARK[v.hue]; c.globalAlpha = .85; c.fillRect(0, -.3, w, h + .5); c.globalAlpha = 1;
        c.fillStyle = HUE[v.hue]; c.fillRect(0, h * (1 - q), w, h * q + .1); if (q > 0 && q < 1) { c.fillStyle = '#fff'; c.globalAlpha = .8; c.fillRect(0, h * (1 - q) - .05, w, .1); c.globalAlpha = 1; }
        c.strokeStyle = 'rgba(7,40,50,.55)'; c.lineWidth = .07; c.beginPath(); c.moveTo(R, 0); c.lineTo(R, h); for (const k of [.3, .62]) { c.moveTo(0, h * k); c.lineTo(R, h * k - .4); c.lineTo(w, h * k); } c.stroke();
        c.fillStyle = '#fff'; c.globalAlpha = .2; c.beginPath(); c.moveTo(w * .1, h); c.lineTo(w * .3, h); c.lineTo(w * .75, 0); c.lineTo(w * .55, 0); c.fill(); c.globalAlpha = 1;
        disc(c, R, h * .46, .56, 'rgba(7,48,47,.5)'); hueMark(c, v.hue, R, h * .46, .46, v.on ? '#fff' : HUE[v.hue]);
      }
      c.restore(); if (v.bloom > 0) for (let i = 0; i < 5; i++) glint(c, R + (hash(i * 3) - .5) * w * 1.3, h * hash(i * 7), .5, v.bloom, '#fff8e0');
    },
  },
  musicBox: {
    z: 1, draw(c, v, r) {
      const { x, y, w, h } = v; rr(c, x, y, w, h, .14); c.fillStyle = '#6b4a24'; c.fill(); rr(c, x, y, w, h, .14); brush(c, x, y, w, h, 7, '#ffdf8c', '#2a1608', 24); rr(c, x - .1, y - .14, w + .2, .26, .1); c.fillStyle = BRASS; c.fill(); c.fillRect(x, y + h - .16, w, .16);
      gear(c, x + .62, y + .82, .42, 9, v.turn, BRASS_LIT, BRASS_DARK, 4);
      c.save(); c.translate(x + 1.3, y + .8); c.rotate(v.turn); c.strokeStyle = BRASS_DARK; c.lineCap = 'round'; c.lineWidth = .13; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.46); c.stroke(); disc(c, 0, -.5, .16, COL.coral); disc(c, 0, 0, .11, BRASS_LIT); c.restore();
    },
  },
  /** Dots are quick touches, bars are held; coloured marks name a pane. */
  lightScore: {
    z: -3, glow: v => v.lit ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: 2.4 } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v, n = v.marks.length; c.strokeStyle = BRASS_DARK; c.lineWidth = .06; c.beginPath(); c.moveTo(x + .4, y); c.lineTo(x + w / 2, y - 1.1); c.lineTo(x + w - .4, y); c.moveTo(x + w / 2, y - 1.1); c.lineTo(x + w / 2, 1); c.stroke();
      rr(c, x, y, w, h, .2); c.fillStyle = v.lit ? '#efe3c2' : r.pal.rockDark; c.fill(); rr(c, x, y, w, h, .2); brush(c, x, y, w, h, x, '#fff', '#6b4a24', 30); c.strokeStyle = BRASS; c.lineWidth = .1; rr(c, x, y, w, h, .2); c.stroke();
      for (let i = 0; i < 4; i++) { c.strokeStyle = v.lit ? '#a99466' : r.pal.rockLit; c.globalAlpha = .5; c.lineWidth = .03; c.beginPath(); c.moveTo(x + .2, y + .4 + i * .3); c.lineTo(x + w - .2, y + .4 + i * .3); c.stroke(); } c.globalAlpha = 1;
      v.marks.forEach((m: any, i: number) => {
        const sw = (w - .4) / n, a = x + .2 + sw * i, cy = y + h / 2; if (i < v.done) { rr(c, a + .06, y + .16, sw - .12, h - .32, .14); c.fillStyle = COL.yellow; c.globalAlpha = v.lit ? .75 : .4; c.fill(); c.globalAlpha = 1; }
        if (!v.lit) { c.globalAlpha = .4; disc(c, a + sw / 2, cy, .14, r.pal.rockLit); c.globalAlpha = 1; return; }
        if (m.hue) {                                             // a horn singing this colour: this one is for Pom's voice, not for light
          const q = a + sw / 2, u = cy + .3; disc(c, q, u, .42, HUE_DARK[m.hue]); disc(c, q, u, .36, HUE[m.hue]); hueMark(c, m.hue, q, u, .3, '#0a3c3b');
          c.fillStyle = COL.coral; c.beginPath(); c.moveTo(q - .4, cy - .22); c.quadraticCurveTo(q - .2, cy - .5, q - .02, cy - .82); c.lineTo(q + .22, cy - .5); c.quadraticCurveTo(q, cy - .3, q - .12, cy - .12); c.closePath(); c.fill(); c.save(); c.translate(q + .1, cy - .66); c.rotate(.93); c.fillStyle = COL.plumDark; c.beginPath(); c.ellipse(0, 0, .2, .09, 0, 0, 7); c.fill(); c.restore();
          c.strokeStyle = '#0a3c3b'; c.lineWidth = .05; c.lineCap = 'round'; for (const k of [.2, .34]) { c.beginPath(); c.arc(q + .12, cy - .68, k, -1.25, .15); c.stroke(); }
        }
        else if (m.long) { rr(c, a + sw * .12, cy - .16, sw * .76, .32, .16); c.fillStyle = '#0a3c3b'; c.fill(); } else disc(c, a + sw / 2, cy, .15, '#0a3c3b');
      });
    },
  },
  chainLift: {
    z: -1, draw(c, v, r) {
      const { x, y, w } = v, j = v.shake > 0 && !r.calm ? Math.sin(r.t * 40) * .05 * v.shake : 0, X = x + w / 2; c.translate(j, 0);
      chain(c, X, v.roof - 1, y - 2.75, y);
      c.lineJoin = 'round'; for (const [q, col] of [[.2, BRASS_DARK], [.11, v.go ? BRASS_LIT : BRASS]] as const) { c.strokeStyle = col; c.lineWidth = q; poly(c, [x + .1, y + .1, x + .1, y - 2.1, X, y - 2.7, x + w - .1, y - 2.1, x + w - .1, y + .1]); c.stroke(); }
      c.fillStyle = 'rgba(205,238,242,.13)'; poly(c, [x + .1, y, x + .1, y - 2.1, X, y - 2.7, x + w - .1, y - 2.1, x + w - .1, y], true); c.fill();
      if (v.flap > 0) { for (const s of [-1, 1]) { c.save(); c.translate(s < 0 ? x : x + w, y + .1); c.rotate(-s * (1.35 + (r.calm ? 0 : Math.sin(r.t * 14) * .1 * v.flap))); rr(c, s < 0 ? 0 : -w / 2, -.08, w / 2, .3, .08); c.fillStyle = BRASS_DARK; c.fill(); rr(c, s < 0 ? 0 : -w / 2, -.08, w / 2, .14, .06); c.fillStyle = GLASS; c.fill(); c.restore(); } return; }
      rr(c, x, y, w, .42, .1); c.fillStyle = BRASS_DARK; c.fill(); rr(c, x + .04, y, w - .08, .2, .08); c.fillStyle = GLASS; c.fill(); for (let i = 0; i < 4; i++) disc(c, x + .2 + i * (w - .4) / 3, y + .31, .05, BRASS_LIT);
    },
  },
  weightPlaque: {
    z: 0, glow: v => v.pips ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: 1 } : null,
    draw(c, v, r) {
      const x = v.x + v.w / 2, y = v.y + v.h / 2, R = v.w * .5; disc(c, x, y + .04, R + .06, BRASS_DARK); disc(c, x, y, R, v.pips ? COL.cream : '#4d6a70');
      if (!v.pips) { for (let i = 0; i < 9; i++) { c.globalAlpha = .3; disc(c, x + (hash(i + v.x) - .5) * R * 1.4, y + (hash(i * 3 + v.x) - .5) * R * 1.4, .08 + hash(i) * .14, i % 2 ? '#8aa3a5' : r.pal.rockDark); } c.globalAlpha = 1; return; }
      const at = [[], [[0, 0]], [[-.23, 0], [.23, 0]], [[0, -.23], [-.23, .17], [.23, .17]]][v.pips] as number[][];
      for (const [a, b] of at) { disc(c, x + a, y + b, .185, '#7c3034'); disc(c, x + a - .02, y + b - .03, .14, COL.coralDark); }
    },
  },
  dumbwaiter: { z: 1, draw(c, v) { const x = v.x + v.w / 2; c.strokeStyle = COL.wood; c.lineWidth = .06; c.beginPath(); c.moveTo(v.x + .15, v.y); c.lineTo(x, v.y - 1.4); c.lineTo(v.x + v.w - .15, v.y); c.moveTo(x, v.y - 1.4); c.lineTo(x, 5.4); c.stroke(); rr(c, v.x + .02, v.y, v.w - .04, .26, .08); c.fillStyle = COL.wood; c.fill(); c.fillStyle = BRASS; c.fillRect(v.x + .02, v.y, v.w - .04, .07); } },
  glassCrate: {
    z: 1, draw(c, v) {
      const { x, y, w, h } = v; rr(c, x, y, w, h, .1); c.fillStyle = '#7fc0cb'; c.fill(); c.save(); c.clip(); c.globalAlpha = .5; c.fillStyle = COL.wood; for (let i = 0; i < 12; i++) { c.save(); c.translate(x + hash(i) * w, y + h - hash(i * 3) * .55); c.rotate(hash(i * 7) * 3); c.fillRect(-.2, -.02, .4, .05); c.restore(); } c.globalAlpha = .35; c.fillStyle = '#fff'; poly(c, [x + w * .15, y, x + w * .4, y, x, y + h * .7, x, y + h * .3], true); c.fill(); c.globalAlpha = 1; c.restore();
      disc(c, x + w / 2 - .18, y + h * .62, .17, '#7c3034'); disc(c, x + w / 2 + .18, y + h * .62, .17, '#7c3034');
      c.strokeStyle = BRASS_DARK; c.lineWidth = .16; rr(c, x + .06, y + .06, w - .12, h - .12, .08); c.stroke(); c.strokeStyle = BRASS_LIT; c.lineWidth = .05; rr(c, x + .04, y + .04, w - .08, h - .08, .08); c.stroke();
    },
  },
  kilnMouth: {
    z: -5, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h * .85, r: 9, c: '#ff9a62' }),
    draw(c, v, r) {
      const { x, y, w, h } = v, R = w / 2, X = x + R, Y = y + R, arch = (g: number) => { c.beginPath(); c.moveTo(x - g, y + h + 1); c.lineTo(x - g, Y); c.arc(X, Y, R + g, Math.PI, 0); c.lineTo(x + w + g, y + h + 1); c.closePath(); };
      arch(1.1); c.fillStyle = '#4a3a3a'; c.fill();
      for (let i = 0; i < 21; i++) { const a = Math.PI + (i + .5) * Math.PI / 21; c.save(); c.translate(X + Math.cos(a) * (R + .55), Y + Math.sin(a) * (R + .55)); c.rotate(a + Math.PI / 2); c.fillStyle = ['#7a5146', '#6a4740', '#85594a'][i % 3]; rr(c, -.57, -.46, 1.14, .92, .1); c.fill(); c.restore(); }
      for (let j = 0; j < 8; j++) for (const s of [0, 1]) { c.fillStyle = ['#7a5146', '#6a4740', '#85594a'][(j + s) % 3]; rr(c, s ? x + w + .06 : x - 1.04, Y + .08 + j * .98, .98, .88, .1); c.fill(); }
      arch(0); const g = c.createRadialGradient(X, y + h, 1, X, y + h, h * 1.05); g.addColorStop(0, '#f2915c'); g.addColorStop(.35, '#a24a45'); g.addColorStop(.75, '#43222f'); g.addColorStop(1, '#1d1822'); c.fillStyle = g; c.fill();
      c.save(); arch(0); c.clip(); for (let i = 0; i < 26; i++) { const k = r.calm ? hash(i) : (r.t * (.05 + hash(i) * .08) + hash(i * 3)) % 1; c.globalAlpha = Math.sin(k * Math.PI) * .8; disc(c, x + hash(i * 7) * w + Math.sin(r.t * .8 + i) * .3, y + h - k * h * .9, .04 + hash(i * 5) * .06, i % 2 ? '#ffc98a' : '#ff8f5a'); } c.restore(); c.globalAlpha = 1;
    },
  },
  glowMoth: {
    z: 11, glow: v => ({ x: v.x + .7, y: v.y + .7, r: 1.8 + v.warm * 2.4, c: v.warm > .1 ? HUE[v.hue] : '#7fa0a0' }),
    draw(c, v, r) {
      const f = r.calm ? .7 : .35 + Math.abs(Math.sin(r.t * (v.warm > .5 ? 5 : 11) + v.x)) * .65, H = HUE[v.hue]; halo(c, v.x + .7, v.y + .7, 1.3 + v.warm * 1.2, H, .35 + v.warm * .5); c.translate(v.x + .7, v.y + .7); c.rotate(Math.sin(r.t * 1.3 + v.x) * .15);
      for (const s of [-1, 1]) { c.save(); c.scale(s * f, 1); c.fillStyle = H; c.beginPath(); c.moveTo(0, -.05); c.bezierCurveTo(.25, -.75, .95, -.72, .86, -.2); c.bezierCurveTo(.8, .08, .4, .1, 0, .08); c.fill(); c.fillStyle = HUE_DARK[v.hue]; c.beginPath(); c.moveTo(0, .05); c.bezierCurveTo(.35, .05, .68, .2, .52, .52); c.bezierCurveTo(.38, .72, .1, .45, 0, .2); c.fill(); disc(c, .52, -.32, .15, COL.cream); c.restore(); }
      c.fillStyle = COL.cream; c.beginPath(); c.ellipse(0, .02, .11, .34, 0, 0, 7); c.fill(); c.strokeStyle = COL.cream; c.lineWidth = .04; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -.3); c.quadraticCurveTo(s * .08, -.55, s * .26, -.62); c.stroke(); }
      disc(c, 0, .62, .27, '#0a3c3b'); hueMark(c, v.hue, 0, .62, .22, H);
      if (v.warm > .5) { c.strokeStyle = '#fff8e0'; c.lineWidth = .06; c.globalAlpha = v.warm * .8; c.beginPath(); c.arc(0, 0, 1.05, 0, 7); c.stroke(); }
    },
  },
  mothBridge: {
    z: 1, glow: v => v.firm > 0 ? { x: v.x + v.w / 2, y: v.y, r: 4.2, c: HUE[v.hue] } : null,
    draw(c, v, r) { panes(c, v, r, 7, v.hue, v.kept ? 1 : clamp(v.firm / .7), v.kept); if (v.snap > 0) shards(c, v, v.snap / 2.4, HUE[v.hue]); disc(c, v.x + .45, v.y - .62, .34, '#0a3c3b'); hueMark(c, v.hue, v.x + .45, v.y - .62, .29, HUE[v.hue]); c.strokeStyle = BRASS; c.lineWidth = .07; c.beginPath(); c.moveTo(v.x + .45, v.y - .28); c.lineTo(v.x + .45, v.y + .05); c.stroke(); },
  },
  sungPlank: {
    z: 1, glow: v => v.firm > 0 ? { x: v.x + v.w / 2, y: v.y, r: 2.2, c: '#d8f4ee' } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v; c.strokeStyle = BRASS_DARK; c.lineWidth = .06; c.beginPath(); c.moveTo(x + .15, y); c.lineTo(x + .15, 0); c.moveTo(x + w - .15, y); c.lineTo(x + w - .15, 0); c.globalAlpha = .55; c.stroke(); c.globalAlpha = 1;
      panes(c, v, r, 2, 'cream', v.kept ? 1 : clamp(v.firm / 1.2), v.kept);
      if (v.cracked) { c.strokeStyle = '#12323d'; c.lineWidth = .075; c.lineJoin = 'round'; for (const [a, s] of [[.22, 1], [.5, -1], [.76, 1]]) { poly(c, [x + w * a, y, x + w * a + .14 * s, y + h * .4, x + w * a - .06 * s, y + h * .6, x + w * a + .1 * s, y + h]); c.stroke(); } c.fillStyle = '#12323d'; poly(c, [x + w * .55, y, x + w * .68, y, x + w * .6, y + h * .55], true); c.fill(); c.strokeStyle = COL.coral; c.lineWidth = .08; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + w / 2 - .17 * s, y - .5); c.lineTo(x + w / 2 + .17 * s, y - .16); c.stroke(); } }
      if (v.snap > 0) shards(c, v, v.snap / 2.4, PALE);
    },
  },
  duetSpan: {
    z: 1, glow: v => v.light || v.firm > 0 ? { x: v.x + v.w / 2, y: v.y, r: 3.4, c: HUE[v.hue] } : null,
    draw(c, v, r) { panes(c, v, r, 3, v.hue, v.kept ? 1 : Math.max(v.light ? .35 : 0, clamp(v.firm / .7)), v.kept); disc(c, v.x + v.w / 2, v.y - .7, .38, '#0a3c3b'); hueMark(c, v.hue, v.x + v.w / 2, v.y - .7, .32, HUE[v.hue]); c.strokeStyle = BRASS; c.lineWidth = .07; c.beginPath(); c.moveTo(v.x + v.w / 2, v.y - .32); c.lineTo(v.x + v.w / 2, v.y + .05); c.stroke(); },
  },
  snoreCue: { z: 12, draw(c, v, r) { c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const k = (r.t * 1.6 + hash(i)) % 1, y = v.y + hash(i * 3) * v.h, x = v.x + v.w * (v.dir > 0 ? k : 1 - k); c.globalAlpha = v.blow * Math.sin(k * Math.PI) * .55; c.strokeStyle = i % 3 ? '#fff' : '#e8c4b4'; c.lineWidth = .07; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .8 * v.dir, y - .25, x + 1.7 * v.dir, y + Math.sin(i) * .2); c.stroke(); } c.globalAlpha = 1; } },
});
/** A brass rail holding glass that comes and goes. `a` 0 empty frames, 1 solid. */
function panes(c: C2, v: { x: number; y: number; w: number; h: number }, r: RC, n: number, hue: string, a: number, kept: boolean) {
  const { x, y, w, h } = v, q = w / n, blink = a < 1 && a > 0 && !r.calm ? .75 + Math.sin(r.t * 24) * .25 : 1;
  for (let i = 0; i < n; i++) { rr(c, x + i * q + .05, y, q - .1, h, .07); if (a > 0) { c.globalAlpha = a * blink * .95; c.fillStyle = HUE[hue]; c.fill(); c.globalAlpha = a * .8; c.fillStyle = '#fff'; c.fillRect(x + i * q + .12, y + .04, q - .24, .07); } c.globalAlpha = .3 + a * .7; c.strokeStyle = a > 0 ? BRASS_LIT : HUE[hue]; c.lineWidth = .055; c.setLineDash(a > 0 ? [] : [.16, .13]); rr(c, x + i * q + .05, y, q - .1, h, .07); c.stroke(); c.setLineDash([]); }
  c.globalAlpha = 1; for (let i = 0; i <= n; i++) disc(c, x + i * q, y + h / 2, .09, kept ? COL.yellow : BRASS);
}
function shards(c: C2, v: { x: number; y: number; w: number }, k: number, col: string) { c.fillStyle = col; for (let i = 0; i < 12; i++) { const t = 1 - k, x = v.x + hash(i) * v.w, y = v.y + t * t * 7 + hash(i * 3) * .4; c.globalAlpha = k * .8; c.save(); c.translate(x, y); c.rotate(i + t * 6); poly(c, [-.16, .1, .02, -.18, .17, .08], true); c.fill(); c.restore(); } c.globalAlpha = 1; }

/** Far off: glasshouse ribs and leaning chimneys, then wheels and hanging panes, then pipes and ferns. */
function glassworks(c: C2, layer: 0 | 1 | 2, w: number, h: number, pal: Palette, ground: (x: number) => number) {
  const F = pal.hills[layer];
  if (layer === 0) for (let i = 0; i < w / 9 + 1; i++) {
    const x = i * 9 + hash(i * 7) * 3, g = ground(x) + 1, R = 2.6 + hash(i * 3) * 1.4;
    c.fillStyle = PALE; c.globalAlpha = .22; c.beginPath(); c.arc(x, g - 1.5, R, Math.PI, 0); c.lineTo(x + R, g + 1); c.lineTo(x - R, g + 1); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = F; c.lineWidth = .14; c.beginPath(); c.arc(x, g - 1.5, R, Math.PI, 0); c.lineTo(x + R, g + 1); c.moveTo(x - R, g - 1.5); c.lineTo(x - R, g + 1); c.moveTo(x - R, g - 1.5); c.lineTo(x + R, g - 1.5); for (const k of [-.5, 0, .5]) { c.moveTo(x + k * R, g + 1); c.quadraticCurveTo(x + k * R * 1.05, g - 1.5 - R * .6, x, g - 1.5 - R); } c.stroke();
    const q = x + R + 1.5, T = g - 6 - hash(i * 11) * 2; c.fillStyle = F; c.beginPath(); c.moveTo(q - .75, g + 2); c.quadraticCurveTo(q - .35, g - 2, q - .42 + .2, T); c.lineTo(q + .55, T); c.quadraticCurveTo(q + .5, g - 2, q + .9, g + 2); c.fill(); c.fillRect(q - .36, T - .3, 1.05, .4);
    c.fillStyle = pal.mist; for (let k = 0; k < 4; k++) { c.globalAlpha = .16; c.beginPath(); c.ellipse(q + .3 + k * .8, T - .8 - k * .55, .5 + k * .3, .35 + k * .16, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
  }
  if (layer === 1) {
    for (let i = 0; i < w / 11 + 1; i++) { const x = i * 11 + hash(i * 5) * 4, y = ground(x) - .2, R = 2 + hash(i * 13) * 1.6; c.globalAlpha = .95; gear(c, x, y, R, 14 + i % 3 * 2, hash(i), '#5c7466', F, 6); gear(c, x + R * 1.45, y - R * .55, R * .52, 9, hash(i * 2), '#6f8068', F); c.globalAlpha = 1; }
    for (let i = 0; i < w / 4.2; i++) {                             // panes on long wires, catching the light
      const x = i * 4.2 + hash(i * 17) * 2, y = 1.5 + hash(i * 23) * 3.6, s = .55 + hash(i * 29) * .55, col = [PALE, HUE.teal, PALE, HUE.yellow, HUE.coral][i % 5];
      c.strokeStyle = F; c.lineWidth = .04; c.beginPath(); c.moveTo(x - s * .7, 0); c.lineTo(x - s * .7, y); c.moveTo(x + s * .7, 0); c.lineTo(x + s * .7, y); c.stroke();
      c.save(); c.translate(x, y + s); c.transform(1, (hash(i) - .5) * .3, 0, 1, 0, 0); c.globalAlpha = .5; c.fillStyle = col; c.fillRect(-s, -s, s * 2, s * 2.6); c.globalAlpha = .55; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-s * .5, -s); c.lineTo(-s * .1, -s); c.lineTo(-s * .8, s * 1.6); c.lineTo(-s, s * 1.6); c.lineTo(-s, s * .3); c.fill(); c.globalAlpha = 1; c.strokeStyle = BRASS_DARK; c.lineWidth = .07; c.strokeRect(-s, -s, s * 2, s * 2.6); c.restore();
      c.save(); const q = c.createLinearGradient(0, y + s * 2, 0, h); q.addColorStop(0, col); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.globalAlpha = .13; c.beginPath(); c.moveTo(x - s, y + s * 2.6); c.lineTo(x + s, y + s * 2.6); c.lineTo(x + s - 2.4, h); c.lineTo(x - s - 3.6, h); c.fill(); c.restore();
    }
  }
  if (layer === 2) for (let i = 0; i < w / 5; i++) {
    const x = i * 5 + hash(i * 31) * 2.5, g = ground(x);
    if (i % 3 === 0) { c.strokeStyle = '#4c6f6d'; c.lineCap = 'round'; c.lineWidth = .5; c.beginPath(); c.moveTo(x, h); c.lineTo(x, g - 1.8); c.quadraticCurveTo(x, g - 2.6, x + .8, g - 2.6); c.lineTo(x + 2.6, g - 2.6); c.quadraticCurveTo(x + 3.4, g - 2.6, x + 3.4, g - 1.8); c.lineTo(x + 3.4, h); c.stroke(); c.fillStyle = '#7d8a62'; for (const [a, b] of [[x - .34, g - 1.3], [x + 3.06, g - 1.3], [x - .34, g + .6], [x + 3.06, g + .6]]) c.fillRect(a, b, .68, .24); }
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * .38, L = 1 + hash(i * 3 + k) * .9; c.strokeStyle = k % 2 ? pal.moss : F; c.globalAlpha = .8; c.lineWidth = .07; c.beginPath(); c.moveTo(x + 1.6, g + .3); c.quadraticCurveTo(x + 1.6 + Math.cos(a) * L * .6, g - L * .8, x + 1.6 + Math.cos(a) * L * 1.5, g + Math.sin(a) * L * .7); c.stroke(); } c.globalAlpha = 1;
  }
}
dressPlace(2, glassworks);
void smoothPath; void brush; void hueMark; void HUE_DARK; void FLAME; void chain;
