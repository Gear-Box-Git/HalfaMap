/** Pictures of this place's things, for Wick's half. */
import { COL, HUE, HUE_DARK, brush, clamp, defineArt, stillArt, disc, ease, hash, hueMark, mix, rr, smoothPath, type C2, type RC } from '../../render/base.ts';

const TAU = Math.PI * 2;
const line = (c: C2, p: number[], col: string, w: number, smooth = false) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (smooth) smoothPath(c, p); else { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); } c.stroke(); };
const sway = (r: RC, k: number, a: number) => r.calm ? 0 : Math.sin(r.t * k) * a;

/** Curled-up doorkeeper with a painted shell. */
function snail(c: C2, x: number, y: number, w: number, h: number, eye: number, up: boolean, r: RC) {
  c.save(); c.translate(x + w / 2, y + h / 2); if (up) c.scale(1, -1); const s = Math.min(w, h) / 2.8, b = 1 + sway(r, 1.4, .015); c.scale(s, s * b);
  // foot and face
  c.fillStyle = '#c9a56a'; c.beginPath(); c.moveTo(-1.5, 1.4); c.bezierCurveTo(-1.75, .7, -1.35, .15, -.95, .45); c.quadraticCurveTo(-.7, 1, 1.1, 1.02); c.quadraticCurveTo(1.6, 1.1, 1.62, 1.4); c.closePath(); c.fill();
  c.fillStyle = '#a07d48'; c.beginPath(); c.moveTo(-1.5, 1.4); c.quadraticCurveTo(0, 1.12, 1.62, 1.4); c.closePath(); c.fill();
  // shell
  disc(c, .2, -.12, 1.28, '#b9594f'); c.save(); c.beginPath(); c.arc(.2, -.12, 1.28, 0, TAU); c.clip();
  disc(c, .42, -.3, 1.2, COL.coral); for (let i = 0; i < 9; i++) { const a = i * .7 + .3; line(c, [.2 + Math.cos(a) * .55, -.12 + Math.sin(a) * .55, .2 + Math.cos(a + .25) * 1.4, -.12 + Math.sin(a + .25) * 1.4], i % 3 ? '#ffb39c' : COL.yellow, .13); }
  c.restore(); c.beginPath(); c.arc(.2, -.12, 1.28, 0, TAU); brush(c, -1.1, -1.4, 2.6, 2.6, 5, '#fff', '#401b10', 34);
  const q: number[] = []; for (let i = 0; i <= 24; i++) { const a = -.6 + i * .44, R = 1.02 * (1 - i / 27); q.push(.2 + Math.cos(a) * R, -.12 + Math.sin(a) * R); } line(c, q, '#7c3034', .13, true);
  // eye stalks: folded lids while asleep
  for (const k of [0, 1]) {
    const ex = -1.42 + k * .52 + (eye ? 0 : .08), ey = mix(.42, -.55 - k * .16, eye) + sway(r, 2 + k, .05); line(c, [-1.2 + k * .22, .75, ex - .05, (ey + .75) / 2, ex, ey], '#c9a56a', .16, true);
    disc(c, ex, ey, .24, '#d9b87c'); if (eye) { disc(c, ex, ey, .19, COL.cream); disc(c, ex - .05, ey + (up ? -.03 : .03), .09, COL.ink); } else line(c, [ex - .13, ey + .02, ex, ey + .08, ex + .13, ey + .02], '#6d4a20', .06, true);
  }
  line(c, eye ? [-1.4, .98, -1.24, 1.08, -1.06, .98] : [-1.34, 1.02, -1.14, 1.02], '#6d4a20', .06, true);
  c.restore();
}

/** The same family, only bigger, with a plank to sit on and its eyes out in front. It looks round at its riders when it stops. */
function snailRide(c: C2, v: any, r: RC) {
  const { x, y, w, h } = v, B = y + h, X = x + w, m = x + w * .46, my = y + 1.85, R = 1.72, inn = clamp(Math.min(v.tuck, 2.4 - v.tuck) * 5), g = v.gait * 2.4, S = '#c9a56a';
  // the foot ripples as it goes
  c.fillStyle = S; c.beginPath(); c.moveTo(x - .1, B); c.quadraticCurveTo(x + .5, B - .75, x + 1.2, B - .8); c.lineTo(X - .9, B - .8); c.bezierCurveTo(X - .5, B - 1.1, X - .2, y + 1.5 + inn, X + .15, y + 1.45 + inn); c.bezierCurveTo(X + .85, y + 1.5 + inn, X + .7, y + 2.4, X + .5 - inn * .5, B); c.closePath(); c.fill();
  for (let i = 0; i < 11; i++) disc(c, x + .2 + i * (w + .1) / 10.4, B - .03 - Math.max(0, Math.sin(g * 2 - i * .8)) * .1, .16, '#a07d48');
  disc(c, m, my, R, '#8d4a3f'); c.save(); c.beginPath(); c.arc(m, my, R, 0, TAU); c.clip(); disc(c, m + .2, my - .2, R * .95, '#d98a4e'); for (let i = 0; i < 11; i++) { const a = i * .571 + .3; line(c, [m + Math.cos(a) * .7, my + Math.sin(a) * .7, m + Math.cos(a + .25) * 1.9, my + Math.sin(a + .25) * 1.9], i % 3 ? COL.yellow : COL.cream, .15); } c.restore();
  c.beginPath(); c.arc(m, my, R, 0, TAU); brush(c, m - R, my - R, R * 2, R * 2, 8, '#fff', '#401b10', 44);
  const q: number[] = []; for (let i = 0; i <= 26; i++) { const a = -.6 + i * .44, k = R * .82 * (1 - i / 29); q.push(m + Math.cos(a) * k, my + Math.sin(a) * k); } line(c, q, '#7c3034', .15, true);
  // plank, straps and a string of flags
  for (const k of [-1, 1]) line(c, [m + k * 1.95, y + .15, m + k * 1.55, y + 1.1], COL.wood, .1); rr(c, x, y, w, .26, .1); c.fillStyle = COL.wood; c.fill(); rr(c, x, y, w, .26, .1); brush(c, x, y, w, .26, 3, '#ffe0a8', '#2a1405', 14); line(c, [x + .1, y + .05, X - .1, y + .05], COL.bronze, .06);
  for (let i = 0; i < 7; i++) { const fx = x + .35 + i * (w - .7) / 6, s = sway(r, 2 + i * .1, .06); c.fillStyle = HUE[['cream', 'coral', 'yellow', 'teal'][i % 4]]; c.beginPath(); c.moveTo(fx - .2, y + .24); c.lineTo(fx + .2, y + .24); c.lineTo(fx + s, y + .68); c.fill(); }
  // eyes
  const lid = v.shut ? 1 : v.squint ? .55 : r.calm || (r.t % 4.3) > .14 ? 0 : 1;
  for (const k of [0, 1]) {
    const bx = X + .1 + k * .3, ex = bx + .1 + k * .28 + Math.sin(g + k) * .05, ey = mix(y - 1.78 + k * .22 + sway(r, 1.6 + k, .05) + (v.shut ? .35 : 0), y + 1.7, inn); line(c, [bx, y + 1.9, bx + .16, (ey + y + 1.9) / 2, ex, ey], S, .21, true);
    disc(c, ex, ey, .34, '#d9b87c'); if (lid < 1) { disc(c, ex, ey, .27, COL.cream); const lx = v.still ? -.04 : .08, ly = v.still ? -.1 : .02; disc(c, ex + lx, ey + ly, .13, COL.ink); disc(c, ex + lx + .04, ey + ly - .06, .04, '#fff'); }
    if (lid > 0) { c.save(); c.beginPath(); c.arc(ex, ey, .3, 0, TAU); c.clip(); c.fillStyle = '#b98f52'; c.fillRect(ex - .4, ey - .4, .8, .78 * lid); c.restore(); if (lid === 1) line(c, [ex - .2, ey + .06, ex, ey + .16, ex + .2, ey + .06], '#5c3d18', .07, true); }
  }
  line(c, v.shut ? [X + .3, y + 2.2 + inn * .4, X + .56, y + 2.2 + inn * .4] : [X + .22, y + 2.12 + inn * .4, X + .42, y + 2.27 + inn * .4, X + .62, y + 2.1 + inn * .4], '#6d4a20', .08, true);
}

/** Peeling paint on the wall that shows a thing to try. */
const PICS: Record<string, (c: C2, r: RC) => void> = {
  hop: c => { line(c, [-.6, .5, .05, .5, .05, .15, .65, .15], COL.cream, .09); line(c, [-.35, .35, -.2, -.25, .1, -.42, .38, -.08], COL.yellow, .08, true); line(c, [.2, -.18, .39, -.05, .46, -.28], COL.yellow, .08); },
  shine: (c, r) => { c.globalAlpha = .45 + sway(r, 2, .12); c.fillStyle = COL.yellow; c.beginPath(); c.moveTo(-.28, .02); c.lineTo(.66, -.5); c.lineTo(.66, .3); c.fill(); c.globalAlpha = 1; line(c, [-.42, .2, -.42, .55], COL.cream, .1); disc(c, -.4, .02, .22, COL.bronze); disc(c, -.36, .02, .14, COL.yellow); },
  glide: c => { line(c, [-.62, .5, -.62, .1], COL.cream, .1); line(c, [.62, .5, .62, .26], COL.cream, .1); line(c, [-.5, -.05, -.2, -.42, .15, -.28, .55, .06], COL.yellow, .07, true); c.fillStyle = COL.cream; c.beginPath(); c.moveTo(-.22, -.3); c.quadraticCurveTo(0, -.66, .3, -.34); c.quadraticCurveTo(.02, -.36, -.22, -.3); c.fill(); },
};

function cloth(c: C2, v: any, r: RC) {
  const { x, y, w, h } = v, un = ease(v.un), x0 = x + w * (1 - un), W = w * un; if (W < .05) return;
  const N = Math.max(4, Math.round(W * 2)), k0 = v.sx || .5, wob = r.calm ? 0 : .04;
  const top = (k: number) => y + .02 + Math.sin(k * Math.PI) * .1 + (v.sag || 0) * (k < k0 ? k / k0 : (1 - k) / (1 - k0 || 1)) + (v.flap > 0 ? Math.sin(k * 9 + r.t * 22) * .16 * v.flap : 0) + (v.torn ? 1.15 * Math.max(0, 1 - Math.abs(k - .5) / .32) ** 1.6 : 0);
  // rope rail behind
  const rail: number[] = []; for (let i = 0; i <= 10; i++) rail.push(x0 + W * i / 10, y - .95 + Math.sin(i / 10 * Math.PI) * .42 * un + (v.sag || 0) * .5); line(c, rail, COL.wood, .05, true); for (let i = 1; i < 10; i += 2) line(c, [rail[i * 2], rail[i * 2 + 1], x0 + W * i / 10, top(i / 10)], COL.wood, .035);
  c.save(); c.beginPath(); c.moveTo(x0 - .15, top(0)); for (let i = 0; i <= N; i++) c.lineTo(x0 + W * i / N, top(i / N));
  for (let i = N; i >= 0; i--) { const k = i / N; c.lineTo(x0 + W * k, top(k) + h + (i % 2 ? .2 : 0) + Math.sin(r.t * 2 + i) * wob); } c.closePath();
  const holes = v.torn ? [.17, .5, .85] : [];
  for (const [i, k] of holes.entries()) { const hx = x0 + W * k, hy = top(k) + h * .4, R = [.34, 1.05, .28][i], M = i === 1 ? 14 : 8; for (let q = M; q >= 0; q--) { const a = q / M * TAU, s = q % 2 ? .66 : 1; const px = hx + Math.cos(a) * R * s, py = hy + Math.sin(a) * (i === 1 ? 1.5 : R * .8) * s; q === M ? c.moveTo(px, py) : c.lineTo(px, py); } }
  c.fillStyle = HUE[v.hue]; c.fill('evenodd'); c.clip('evenodd');
  for (let i = 0; i < N; i += 2) { c.fillStyle = HUE_DARK[v.hue]; c.globalAlpha = .55; c.fillRect(x0 + W * i / N, y - .2, W / N, h + 1.2); } c.globalAlpha = 1;
  c.beginPath(); c.rect(x0, y - .1, W, h + .8); brush(c, x0, y, W, h + .3, x, '#fff', '#501b10', 50);
  c.setLineDash([.16, .14]); c.strokeStyle = COL.cream; c.globalAlpha = .7; c.lineWidth = .05; c.beginPath(); for (let i = 0; i <= N; i++) c.lineTo(x0 + W * i / N, top(i / N) + .12); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; c.restore();
  if (v.torn) for (const [i, k] of holes.entries()) for (let q = 0; q < 3; q++) { const e = k === .5 ? (q - 1) * .8 : (q - 1) * .2, hx = x0 + W * k + e, hy = top(k + e / W) + h * .8; line(c, [hx, hy, hx + sway(r, 2 + q, .07), hy + .28 + hash(i * 3 + q) * .32], HUE_DARK[v.hue], .05); }
  for (const px of [x0 - .1, x0 + W + .1]) { line(c, [px, y + .35, px, y - 1.05], COL.wood, .17); line(c, [px + .04, y + .3, px + .04, y - 1], COL.bronze, .05); disc(c, px, y - 1.12, .15, COL.yellow); }
}

const PUP = ['#8d4152', '#7a4a6a', '#a8604a'];
/** Small round relative of the big sleepers. */
function pup(c: C2, x: number, y: number, s: number, r: RC, n: number, o: { asleep?: boolean; cross?: boolean } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s * (1 + sway(r, o.asleep ? 1.6 : 3, .03)));
  c.fillStyle = PUP[n % 3]; c.beginPath(); c.moveTo(-.55, 0); c.bezierCurveTo(-.72, -.5, -.55, -.85, -.42, -.9); c.lineTo(-.4, -1.25); c.lineTo(-.14, -1); c.quadraticCurveTo(0, -1.04, .14, -1); c.lineTo(.4, -1.25); c.lineTo(.42, -.9); c.bezierCurveTo(.55, -.85, .72, -.5, .55, 0); c.closePath(); c.fill();
  for (let i = 0; i < 12; i++) { const a = hash(i) * 1 - .5, b = -.1 - hash(i * 3) * .75; line(c, [a, b, a + .02, b + .1], 'rgba(255,200,190,.25)', .03); }
  for (const e of [-1, 1]) { if (o.asleep || o.cross) line(c, o.cross ? [e * .34, -.74, e * .12, -.62] : [e * .32, -.64, e * .22, -.57, e * .12, -.64], COL.yellow, .06, !o.cross); else { disc(c, e * .22, -.64, .13, COL.yellow); disc(c, e * .22 + .03, -.63, .06, COL.ink); } }
  line(c, o.cross ? [-.1, -.36, 0, -.42, .1, -.36] : [-.1, -.42, 0, -.36, .1, -.42], COL.plumDark, .05, true); c.restore();
}
const cross = (c: C2, x: number, y: number, R: number) => { for (const s of [-1, 1]) line(c, [x - R, y - R * s, x + R * .1, y + .05, x + R, y + R * s], '#a3202c', .15, true); };

stillArt('span', 'frieze', 'archway', 'shutter', 'lever', 'landing', 'perch');
defineArt({
  flags: {
    z: -5, draw(c, v, r) {
      const { x, y, w, h } = v, n = Math.max(3, Math.round(w / .95)), at = (k: number) => y + Math.sin(k * Math.PI) * h * v.dip; const p: number[] = []; for (let i = 0; i <= 14; i++) p.push(x + w * i / 14, at(i / 14)); line(c, p, COL.wood, .05, true);
      for (let i = 0; i < n; i++) { const k = (i + .5) / n, fx = x + w * k, fy = at(k), s = sway(r, 1.7, .08) + Math.sin(i * 2 + (r.calm ? 0 : r.t)) * .05; c.fillStyle = HUE[['coral', 'yellow', 'cream', 'teal'][(i + v.s) % 4]]; c.beginPath(); c.moveTo(fx - .27, fy); c.lineTo(fx + .27, fy); c.lineTo(fx + s, fy + .78); c.fill(); c.fillStyle = 'rgba(80,30,16,.16)'; c.beginPath(); c.moveTo(fx - .27, fy); c.lineTo(fx - .05, fy); c.lineTo(fx + s, fy + .78); c.fill(); }
    },
  },
  painting: {
    z: -3, draw(c, v, r) {
      c.save(); c.translate(v.x + v.w / 2, v.y + v.h / 2); c.scale(v.w / 1.6, v.w / 1.6); c.globalAlpha = .55; c.fillStyle = r.pal.rockDark; c.beginPath(); const p: number[] = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, R = .86 + hash(i * 7 + v.x) * .16; p.push(Math.cos(a) * R, Math.sin(a) * R * .9); } smoothPath(c, p, true); c.fill(); c.globalAlpha = 1;
      PICS[v.pic]?.(c, r); c.restore();
    },
  },
  snail: { z: 1, glow: v => v.eye ? { x: v.x + v.w * .2, y: v.y + v.h * .4, r: 2 } : null, draw: (c, v, r) => snail(c, v.x, v.y, v.w, v.h, v.eye, v.up, r) },
  snailRide: { z: 1, glow: v => ({ x: v.x + v.w * .5, y: v.y + 1, r: 3 }), draw: snailRide },
  roll: {
    z: 2, draw(c, v, r) {
      const cx = v.x + v.w / 2, cy = v.y + v.h / 2 + .05, R = v.w * .48, y = v.y + v.h; line(c, [v.x - .2, y, v.x - .2, y - 1.5], COL.wood, .17); disc(c, v.x - .2, y - 1.55, .15, COL.yellow);
      disc(c, cx, cy, R, HUE_DARK[v.hue]); disc(c, cx + .04, cy - .03, R * .86, HUE[v.hue]); const q: number[] = []; for (let i = 0; i <= 18; i++) { const a = i * .55, s = R * .8 * (1 - i / 20); q.push(cx + Math.cos(a) * s, cy + Math.sin(a) * s); } line(c, q, HUE_DARK[v.hue], .07, true);
      line(c, [cx - R * .2, cy - R, cx - R * .2 + sway(r, 2, .04), cy + R], COL.wood, .06);
    },
  },
  span: { z: 1, draw: cloth },
  puff: {
    z: 3, draw(c, v, r) {
      const { x, y, w } = v, b = clamp(v.burst / 1.2), s = b > 0 ? .35 + (1 - b) * .65 : 1, d = sway(r, .9 + hash(x + y) * .4, .05);
      const cx = x + w / 2, cy = y + .42 + d; c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha = 1 - b * .6;
      for (const [ox, oy, R] of [[-.95, .2, .45], [-.5, -.02, .62], [.12, -.08, .7], [.72, .06, .55], [1.1, .24, .36], [-.1, .34, .6], [.5, .36, .5]]) disc(c, ox + b * ox * 1.6, oy + .08, R, '#a9d6ca');
      for (const [ox, oy, R] of [[-.92, .12, .36], [-.48, -.1, .54], [.12, -.18, .62], [.7, -.02, .47], [1.06, .16, .28]]) disc(c, ox + b * ox * 1.6, oy + .04, R, '#fbfff6');
      c.globalAlpha *= .7; line(c, [-.5, -.38, -.3, -.48, -.1, -.42], '#fff', .08, true); line(c, [.3, .24, .5, .32, .75, .22], '#b7dccf', .07, true); c.restore();
    },
  },
  perch: {
    z: 1, draw(c, v, r) {
      if (v.drop > 2) return; const { x, y, w, h } = v, f = v.drop > 0 ? 1 - v.drop / 2 : 1, j = v.jolt ? Math.sin(v.jolt * 70) * .05 : 0; c.globalAlpha = f; c.translate(j, (1 - f) * .5);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w * .86, y + h * 1.1); c.quadraticCurveTo(x + w * .6, y + h * 2.6, x + w * .48, y + h * 3); c.quadraticCurveTo(x + w * .3, y + h * 2, x + w * .1, y + h * 1.1); c.closePath(); c.fillStyle = r.pal.rockLit; c.fill(); brush(c, x, y, w, h * 3, x + y, '#dff', '#000', 26);
      line(c, [x + .06, y + .05, x + w - .06, y + .05], r.pal.mossLit, .11); for (let i = 0; i < 5; i++) line(c, [x + .3 + i * .36, y, x + .3 + i * .36 + (hash(i + y) - .5) * .2, y - .1 - hash(i * 3 + y) * .16], r.pal.moss, .05);
    },
  },
  // ---- The Pipe Gate
  frieze: {
    z: -3, glow: v => v.lit ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: v.w * .6 } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v; rr(c, x, y, w, h, .28); c.fillStyle = r.pal.rockDark; c.fill(); rr(c, x, y, w, h, .28); brush(c, x, y, w, h, x + y, '#cfe', '#000', 34); rr(c, x + .1, y + .1, w - .2, h - .2, .22); c.globalAlpha = .55; c.strokeStyle = v.lit ? COL.cream : r.pal.rockLit; c.lineWidth = .06; c.stroke(); c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {
        const cx = x + w * (i + .5) / 4, cy = y + h / 2, R = h * .32, q = v.hues[i >> 1];
        if (i % 2 && v.lit) { disc(c, cx, cy, R, HUE[q]); c.beginPath(); c.arc(cx, cy, R, 0, TAU); brush(c, cx - R, cy - R, R * 2, R * 2, i + x, '#fff', '#401b10', 14); hueMark(c, q, cx, cy, R * .72, 'rgba(7,48,47,.7)'); }
        else if (i % 2) { c.globalAlpha = .35; disc(c, cx, cy, R, r.pal.rockLit); c.globalAlpha = 1; }
        else { c.globalAlpha = .8; disc(c, cx, cy, R, '#051f1f'); c.globalAlpha = 1; if (v.lit) { c.font = '700 .8px Grandstander, sans-serif'; c.textAlign = 'center'; c.fillStyle = r.pal.moss; c.fillText('?', cx, cy + .27); } }   // a dark hollow: something is there, but not for eyes
        if (i < v.done) { c.strokeStyle = COL.yellow; c.lineWidth = .09; c.beginPath(); c.arc(cx, cy, R + .1, 0, TAU); c.stroke(); }
      }
    },
  },
  singers: {
    z: -3, glow: v => v.lit ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: v.w * .5 } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v, R = h * .37; let k = 0; rr(c, x, y, w, h, .28); c.fillStyle = r.pal.rockDark; c.fill(); rr(c, x, y, w, h, .28); brush(c, x, y, w, h, x + y, '#cfe', '#000', 34); rr(c, x + .1, y + .1, w - .2, h - .2, .22); c.globalAlpha = .55; c.strokeStyle = v.lit ? COL.cream : r.pal.rockLit; c.lineWidth = .06; c.stroke(); c.globalAlpha = 1;
      for (let i = 0; i < 5; i++) {
        const cx = x + w * (i + .5) / 5, cy = y + h / 2, off = v.hush.includes(i); if (!v.lit) { c.globalAlpha = .35; disc(c, cx, cy, R, r.pal.rockLit); c.globalAlpha = 1; continue; }
        const b = off ? 0 : sway(r, 3 + i * .3, .03); disc(c, cx, cy + b, R, off ? '#6f9c90' : COL.cream); c.beginPath(); c.arc(cx, cy + b, R, 0, TAU); brush(c, cx - R, cy - R, R * 2, R * 2, i + x, '#fff', '#401b10', 12);
        for (const s of [-1, 1]) line(c, [cx + s * .38, cy - .14 + b, cx + s * .26, cy - (off ? .14 : .24) + b, cx + s * .14, cy - .14 + b], COL.ink, .07, true);
        if (off) { line(c, [cx - .16, cy + .3, cx + .16, cy + .3], COL.ink, .08); cross(c, cx, cy, R * 1.02); }
        else { c.fillStyle = '#7c3034'; c.beginPath(); c.ellipse(cx, cy + .28 + b, .17, .21, 0, 0, TAU); c.fill(); if (k++ < v.done) { c.strokeStyle = COL.yellow; c.lineWidth = .1; c.beginPath(); c.arc(cx, cy, R + .1, 0, TAU); c.stroke(); } }
      }
    },
  },
  puffer: {
    z: 2, draw(c, v, r) {
      if (v.puff > 0) { const k = 1 - v.puff; c.globalAlpha = (1 - k) * .8; c.strokeStyle = COL.cream; c.lineWidth = .1; for (const d of [0, .5]) { c.beginPath(); c.ellipse(v.x, v.y - .1 - k * 1.3 - d * .8, .3 + k * .5, .13 + k * .14, 0, 0, TAU); c.stroke(); } }
      if (v.bad > 0) { const k = 1 - v.bad / 1.4; c.globalAlpha = (1 - k) * .75; for (let i = 0; i < 7; i++) disc(c, v.x + (hash(i + v.x) - .5) * (.5 + k * 1.8), v.y - .1 - k * (.7 + hash(i * 3)) * 1.4, .14 + hash(i * 7) * .16 + k * .16, i % 2 ? '#20403f' : '#36605c'); } void r;
    },
  },
  // ---- Hollow Doors
  odoor: {
    z: -2, glow: v => v.open > .3 && v.what === 'way' ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: 3.4, c: '#ffe9b0' } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v, R = w / 2, arch = (g: number) => { c.beginPath(); c.moveTo(x - g, y + h); c.lineTo(x - g, y + R); c.arc(x + R, y + R, R + g, Math.PI, 0); c.lineTo(x + w + g, y + h); c.closePath(); }, j = v.pull > 0 && !v.open && !r.calm ? Math.sin(r.t * 40) * .025 : 0;
      arch(.24); c.fillStyle = r.pal.rockLit; c.fill(); arch(.24); brush(c, x - .3, y - .3, w + .6, h + .3, x, '#fff', '#000', 26);
      arch(0); c.fillStyle = '#07201f'; c.fill();
      if (v.open > 0) {
        c.save(); arch(0); c.clip(); const cx = x + R, fy = y + h;
        if (v.what === 'rock') { c.fillStyle = r.pal.rock; c.fillRect(x, y, w, h); for (let j2 = 0; j2 < 7; j2++) for (let i = 0; i < 3; i++) { rr(c, x + i * .8 - (j2 % 2) * .4 + .03, y + j2 * .42, .74, .37, .08); c.fillStyle = i + j2 & 1 ? r.pal.rockLit : '#2a6b63'; c.fill(); } line(c, [cx - .28, y + 1.3, cx - .28, y + 1.42], COL.cream, .1); line(c, [cx + .28, y + 1.3, cx + .28, y + 1.42], COL.cream, .1); line(c, [cx - .3, y + 1.8, cx, y + 1.72, cx + .3, y + 1.8], COL.cream, .08, true); }
        else if (v.what === 'pots') { for (const [ox, oy, q, h2] of [[-.45, .02, .34, 'coral'], [.4, .04, .38, 'teal'], [-.02, .62, .36, 'yellow'], [-.3, 1.12, .24, 'cream'], [.3, 1.2, .22, 'coral']] as const) { const wob = sway(r, 14, .03) * v.open; rr(c, cx + ox - q + wob, fy - oy - q * 1.5, q * 2, q * 1.5, q * .5); c.fillStyle = HUE[h2]; c.fill(); rr(c, cx + ox - q * 1.1 + wob, fy - oy - q * 1.6, q * 2.2, q * .36, .08); c.fillStyle = HUE_DARK[h2]; c.fill(); } line(c, [cx + .75, fy, cx + .3, y + .5], COL.wood, .09); }
        else { if (v.what === 'way' || !v.cross) { const g = c.createLinearGradient(0, y, 0, fy); g.addColorStop(0, '#fff3cf'); g.addColorStop(1, '#ffc98a'); c.fillStyle = g; c.fillRect(x, y, w, h); for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(200,120,90,' + (.18 + i * .1) + ')'; c.fillRect(x, fy - .22 * (4 - i), w, .22); } } if (v.what === 'rimPup') pup(c, cx, fy, .95, r, Math.round(x), { cross: v.cross }); }
        c.restore();
      }
      // the door itself swings away on its left edge
      const o = ease(clamp(v.open)); c.save(); c.translate(x + j, 0); c.scale(1 - o * .84, 1); c.translate(-x, 0); arch(-.04); c.fillStyle = HUE[v.hue]; c.fill();
      c.save(); arch(-.04); c.clip(); c.fillStyle = HUE_DARK[v.hue]; c.fillRect(x, y, w * .26, h); c.strokeStyle = HUE_DARK[v.hue]; c.lineWidth = .05; for (const k of [.5, .75]) { c.beginPath(); c.moveTo(x + w * k, y); c.lineTo(x + w * k, y + h); c.stroke(); } c.fillStyle = COL.wood; for (const k of [.36, .8]) c.fillRect(x, y + h * k, w, .16); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y, w, o * h); c.restore();
      arch(-.04); brush(c, x, y, w, h, x + 3, '#fff', '#401b10', 34); disc(c, x + R, y + h * .56, .46, 'rgba(255,255,255,.28)'); hueMark(c, v.hue, x + R, y + h * .56, .4, 'rgba(7,48,47,.75)');
      for (const [hy, k] of [[.7, 0], [.24, 1]]) { c.strokeStyle = COL.bronze; c.lineWidth = .09; c.beginPath(); c.arc(x + w * .82, y + h * hy + .1, .15, 0, TAU); c.stroke(); void k; } c.restore();
    },
  },
  doorsign: {
    z: -3, glow: v => v.lit ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: v.w * .7 } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v, n = v.sleeper ? 2 : 1, R = h * .32; line(c, [x + .5, y - .9, x + .5, y + .2], COL.wood, .07); line(c, [x + w - .5, y - .9, x + w - .5, y + .2], COL.wood, .07);
      rr(c, x, y, w, h, .3); c.fillStyle = r.pal.rockDark; c.fill(); rr(c, x, y, w, h, .3); brush(c, x, y, w, h, x + y, '#cfe', '#000', 30); rr(c, x + .1, y + .1, w - .2, h - .2, .24); c.globalAlpha = .6; c.strokeStyle = v.lit ? COL.cream : r.pal.rockLit; c.lineWidth = .06; c.stroke(); c.globalAlpha = 1;
      for (let i = 0; i < n; i++) {
        const cx = x + w * (i + .5) / n, cy = y + h / 2; if (!v.lit) { c.globalAlpha = .35; disc(c, cx, cy, R, r.pal.rockLit); c.globalAlpha = 1; continue; }
        if (i === 0) { rr(c, cx - R * .75, cy - R, R * 1.5, R * 2, R * .7); c.fillStyle = HUE[v.cross]; c.fill(); hueMark(c, v.cross, cx, cy, R * .62, 'rgba(7,48,47,.75)'); cross(c, cx, cy, R * 1.12); }
        else { disc(c, cx, cy, R * 1.1, v.sleeper > 0 ? '#ffe9b0' : '#9fc7bb'); pup(c, cx, cy + R * .72, R * 1.25, r, 0, { asleep: true }); if (v.sleeper > 0) { c.fillStyle = COL.coral; const hx = cx + R * .95, hy = cy - R * .8; c.beginPath(); c.moveTo(hx, hy + .26); c.bezierCurveTo(hx - .5, hy - .05, hx - .22, hy - .38, hx, hy - .1); c.bezierCurveTo(hx + .22, hy - .38, hx + .5, hy - .05, hx, hy + .26); c.fill(); } else cross(c, cx, cy, R * 1.12); }
      }
    },
  },
  rimPup: { z: 2, draw(c, v, r) { const hop = r.calm ? 0 : Math.abs(Math.sin(r.t * 3 + v.n)) * .25; pup(c, v.x + v.w / 2, v.y + v.h - hop, v.w * .8, r, v.n); } },
  archway: { z: -2, draw(c, v, r) { const { x, y, w, h } = v, R = w / 2; for (const [g, f] of [[.24, r.pal.rockLit], [0, '#07201f']] as const) { c.beginPath(); c.moveTo(x - g, y + h); c.lineTo(x - g, y + R); c.arc(x + R, y + R, R + g, Math.PI, 0); c.lineTo(x + w + g, y + h); c.closePath(); c.fillStyle = f; c.fill(); if (g) brush(c, x - .3, y - .3, w + .6, h + .3, x, '#fff', '#000', 24); } } },
  // ---- The Two Levers
  lever: {
    z: 2, glow: v => v.on ? { x: v.x + v.w / 2, y: v.y, r: 1.6 } : null,
    draw(c, v, r) { const cx = v.x + v.w / 2, y = v.y + v.h, a = v.on ? .75 : -.6, hx = cx + Math.sin(a) * 1.05, hy = y - .28 - Math.cos(a) * 1.05; line(c, [cx, y - .25, hx, hy], COL.wood, .17); line(c, [cx + .03, y - .3, hx + .03, hy], COL.bronze, .06); disc(c, hx, hy, .23, v.on ? COL.yellow : COL.coral); disc(c, hx - .06, hy - .07, .07, '#fff'); c.fillStyle = r.pal.rockLit; c.beginPath(); c.arc(cx, y, .5, Math.PI, 0); c.fill(); c.beginPath(); c.arc(cx, y, .5, Math.PI, 0); brush(c, cx - .5, y - .5, 1, .5, cx, '#fff', '#000', 10); line(c, [cx - .5, y - .03, cx + .5, y - .03], COL.bronze, .09); disc(c, cx, y - .22, .1, COL.bronze); },
  },
  lift: {
    z: 1, draw(c, v, r) {
      const { x, y, w, h } = v; for (const k of [x + .25, x + w - .25]) { line(c, [k, y + .1, k, 0], COL.wood, .07); line(c, [k + .03, y, k + .03, 0], 'rgba(255,230,180,.25)', .03); } line(c, [x + .25, y - 1.1, x + w - .25, y - 1.1], COL.bronze, .07);
      rr(c, x, y, w, h, .12); c.fillStyle = COL.wood; c.fill(); rr(c, x, y, w, h, .12); brush(c, x, y, w, h, 3, '#ffe0a8', '#2a1405', 30); rr(c, x, y, w, .14, .07); c.fillStyle = COL.amber; c.fill(); c.fillStyle = COL.bronze; c.beginPath(); c.arc(x + w / 2, y + h, .34, 0, Math.PI); c.fill(); disc(c, x + w / 2, y + h + .1, .1, COL.yellow); void r;
    },
  },
  shutter: {
    z: -1, draw(c, v, r) {
      const { x, y, w, h, top } = v; rr(c, x - .1, y, w + .1, h, .1); c.fillStyle = HUE_DARK[v.hue]; c.fill(); rr(c, x - .1, y, w + .1, h, .1); brush(c, x - .1, y, w, h, y, '#fff', '#401b10', 16); line(c, [x - .1, y + .08, x - .1, y + h - .08], HUE[v.hue], .12);
      // painted plate hung on the wall beside the opening
      disc(c, x + 1.3, top + 1.2, .74, r.pal.rockDark); disc(c, x + 1.3, top + 1.2, .62, HUE[v.hue]); hueMark(c, v.hue, x + 1.3, top + 1.2, .5, 'rgba(7,48,47,.75)');
      if (v.peep > 0) { const k = clamp(v.peep * 3); rr(c, x - .55, y + .85, .8, .5, .2); c.fillStyle = COL.ink; c.fill(); for (const e of [-.36, .02]) { disc(c, x + e, y + 1.1, .15 * k, COL.yellow); disc(c, x + e - .04, y + 1.12, .07 * k, COL.ink); } }
    },
  },
  prank: {
    z: 1, draw(c, v, r) {
      const cx = v.x + v.w / 2, y = v.y + v.h, u = v.up; if (u > .03) {
        if (v.v === 0) { const p: number[] = []; for (let i = 0; i <= 8; i++) p.push(cx + (i % 2 ? .22 : -.22), y - i / 8 * u * 1); line(c, p, COL.bronze, .07); c.save(); c.translate(cx, y - u * 1.05); c.rotate(sway(r, 9, .12) * u); c.fillStyle = '#7c3034'; c.beginPath(); c.moveTo(-.3, .1); c.lineTo(-.3, -.75); c.lineTo(.22, -.75); c.lineTo(.25, -.25); c.quadraticCurveTo(.85, -.25, .82, .1); c.closePath(); c.fill(); c.fillStyle = COL.coral; c.fillRect(-.36, -.86, .64, .2); line(c, [-.3, .1, .82, .1], COL.ink, .09); c.restore(); }
        else { for (let i = 0; i < 7; i++) { const k = (r.t * .9 + i / 7) % 1, a = (i - 3) * .22; c.globalAlpha = (1 - k) * u; c.save(); c.translate(cx + Math.sin(a) * k * 2.4, y - .1 - k * 2.4 * Math.cos(a)); c.rotate(i + k * 5); c.fillStyle = HUE[['coral', 'yellow', 'cream', 'teal'][i % 4]]; c.beginPath(); c.moveTo(-.2, 0); c.quadraticCurveTo(0, -.2, .2, 0); c.quadraticCurveTo(0, .2, -.2, 0); c.fill(); c.restore(); } c.globalAlpha = 1; }
      }
      rr(c, v.x, y - .14, v.w, .24, .08); c.fillStyle = COL.wood; c.fill(); line(c, [v.x + .1, y - .1, v.x + v.w - .1, y - .1], COL.amber, .05); line(c, [cx, y - .13, cx, y + .06], COL.ink, .05);
    },
  },
  pin: {
    z: 1, draw(c, v, r) {
      const cx = v.x + v.w / 2, y = v.y + v.h, u = v.up; if (u > .02) { const t = y - 1.7 * u; const g = c.createLinearGradient(cx - .3, 0, cx + .3, 0); g.addColorStop(0, '#a26f28'); g.addColorStop(.6, COL.yellow); g.addColorStop(1, COL.amber); c.fillStyle = g; c.fillRect(cx - .27, t, .54, y - t); disc(c, cx, t, .4, COL.amber); disc(c, cx + .06, t - .06, .28, COL.yellow); c.globalAlpha = u; const p: number[] = []; for (let i = 0; i <= 8; i++) p.push(cx + (44 - cx) * i / 8, t + .1 - (i / 8) * 1 + Math.sin(i / 8 * Math.PI) * .7); c.setLineDash([.24, .1]); line(c, p, COL.bronze, .13, true); c.setLineDash([]); c.globalAlpha = 1; }
      c.fillStyle = r.pal.rockLit; c.beginPath(); c.ellipse(cx, y + .02, .56, .18, 0, 0, TAU); c.fill(); c.fillStyle = COL.ink; c.beginPath(); c.ellipse(cx, y, .36, .1, 0, 0, TAU); if (u < .1) c.fill();
    },
  },
  cogdoor: {
    z: -1, glow: v => v.open ? { x: v.x + v.w / 2, y: v.y + v.h - 1.2, r: 3 } : null,
    draw(c, v, r) {
      const cx = v.x + v.w / 2, cy = v.y + v.h / 2, R = v.h / 2, j = v.shake && !r.calm ? Math.sin(v.shake * 50) * .04 * v.shake : 0; c.save(); c.translate(cx, cy); c.rotate(v.turn * Math.PI / 2 + j);
      c.beginPath(); const n = 16; for (let i = 0; i < n * 4; i++) { const a = (i + .5) / (n * 4) * TAU, q = i % 4 < 2 ? R : R * .92; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = COL.bronze; c.fill(); brush(c, -R, -R, R * 2, R * 2, 9, '#ffe6b0', '#2a1405', 110);
      disc(c, 0, 0, R * .86, '#8d5f24'); for (let i = 0; i < 4; i++) { c.save(); c.rotate((i + .5) * TAU / 4); rr(c, R * .26, -.2, R * .62, .4, .1); c.fillStyle = COL.amber; c.fill(); disc(c, R * .8, 0, .13, COL.yellow); c.restore(); }
      for (let i = 0; i < 4; i++) {                             // door i stands at the bottom when the wheel has gone round i places
        c.save(); c.rotate(-i * TAU / 4); const y0 = R - 2.6, y1 = R - .02, W = .95, arch = (d: number) => { c.beginPath(); c.moveTo(-W + d, y1); c.lineTo(-W + d, y0 + W); c.arc(0, y0 + W, W - d, Math.PI, 0); c.lineTo(W - d, y1); c.closePath(); };
        arch(-.14); c.fillStyle = '#5d3b17'; c.fill();
        if (v.open && ((Math.round(v.turn) - i) % 4 + 4) % 4 === 0) { arch(0); const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#ffe2a0'); g.addColorStop(1, '#f2a56b'); c.fillStyle = g; c.fill(); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * W, y1); c.lineTo(k * W, y0 + W); c.lineTo(k * W * .72, y0 + W * .8); c.lineTo(k * W * .72, y1 - .12); c.fillStyle = HUE_DARK[v.hues[i]]; c.fill(); } }
        else {
          arch(0); c.fillStyle = HUE[v.hues[i]]; c.fill(); arch(0); brush(c, -W, y0, W * 2, 2.6, i * 3, '#fff', '#401b10', 22); line(c, [0, y0 + .05, 0, y1], HUE_DARK[v.hues[i]], .06); for (const q of [.3, .78]) line(c, [-W + .06, mix(y0, y1, q) + .25, W - .06, mix(y0, y1, q) + .25], HUE_DARK[v.hues[i]], .07);
          disc(c, 0, y0 + 1.1, .4, HUE_DARK[v.hues[i]]); hueMark(c, v.hues[i], 0, y0 + 1.1, .25, COL.cream);
          if (v.nailed.includes(i)) for (const k of [-1, 1]) { line(c, [-1.12, y0 + 1.25 - k * .62, 1.12, y0 + 1.25 + k * .62], '#3d2510', .4); line(c, [-1.1, y0 + 1.23 - k * .62, 1.1, y0 + 1.23 + k * .62], '#b98a4e', .3); for (const q of [-1, 1]) disc(c, q * .98, y0 + 1.24 + q * k * .56, .06, '#3d2510'); }
        }
        c.restore();
      }
      disc(c, 0, 0, R * .3, COL.amber); disc(c, 0, 0, R * .2, r.pal.rockDark); hueMark(c, 'cream', 0, 0, R * .16, COL.yellow); c.restore();
    },
  },
  // ---- Cracked and Icy
  slab: {
    z: 1, draw(c, v, r) {
      if (v.drop > 1.6) return; const { x, y, w, h } = v, f = v.drop > 0 ? 1 - v.drop / 1.6 : 1, j = v.jolt > 0 ? Math.sin(v.jolt * 70) * .05 : 0; c.globalAlpha = f; c.translate(j, (1 - f) * -.4);
      rr(c, x, y, w, h * 1.5, .13); c.fillStyle = r.pal.rockLit; c.fill(); rr(c, x, y, w, h * 1.5, .13); brush(c, x, y, w, h * 1.5, 7, '#dff', '#000', 26); line(c, [x + .1, y + .05, x + w - .1, y + .05], v.icy ? '#f2fffb' : r.pal.mossLit, .11);
      line(c, [x + .3, y + h * .8, x + w - .3, y + h * .8], r.pal.rockDark, .05);
      if (v.icy) {
        const g = c.createLinearGradient(0, y - .12, 0, y + h * 1.3); g.addColorStop(0, '#f4fffd'); g.addColorStop(.5, '#a9e4ea'); g.addColorStop(1, 'rgba(130,205,220,.55)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - .06, y - .05); c.lineTo(x + w + .06, y - .05); let k = x + w + .06, i = 0; while (k > x) { const s = .2 + hash(i * 3.1) * .16; c.lineTo(k - s * .5, y + h * .9 + hash(i * 7.7) * .85); k -= s; c.lineTo(Math.max(x - .06, k), y + h * .7); i++; } c.closePath(); c.fill();
        line(c, [x + .3, y + .12, x + .95, y + .12], '#fff', .07); const tw = r.calm ? .7 : (Math.sin(r.t * 3 + x) + 1) / 2; for (const [sx, s] of [[.55, .22], [1.6, .15]]) { c.globalAlpha = tw * f; hueMark(c, 'cream', x + sx, y - .16, s, '#fff'); }
      }
    },
  },
  landing: {
    z: 1, draw(c, v, r) {
      const { x, y, w, h } = v; for (let i = 0; i < w / 1.1; i++) { const px = x + i * 1.1, pw = Math.min(1.06, x + w - px); if (pw < .1) break; rr(c, px, y + (hash(i + y) - .5) * .05, pw, h, .08); c.fillStyle = i % 2 ? '#7d5327' : COL.wood; c.fill(); rr(c, px, y, pw, h, .08); brush(c, px, y, pw, h, i + y, '#ffe0a8', '#2a1405', 6); }
      line(c, [x + .05, y + .04, x + w - .05, y + .04], COL.amber, .07); for (let i = 1; i < w / 3; i++) { const px = x + i * 3; line(c, [px - .3, y + h + .5, px, y + h, px + .3, y + h + .5], COL.wood, .1); } void r;
    },
  },
  icefall: {
    z: -4, glow: v => ({ x: v.x + v.w / 2, y: v.y + 4, r: 6, c: '#8fd8dc' }), draw(c, v, r) {
      const { x, y, w, h } = v, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#d9f6f0'); g.addColorStop(.5, '#8fcfd0'); g.addColorStop(1, 'rgba(110,180,185,.15)');
      if (v.thaw > 0) {                                                  // it lets go at last, and falls
        const q = ease(v.thaw), H = 19.5 * q, wg = c.createLinearGradient(0, y, 0, y + 19.5); wg.addColorStop(0, '#e9fffb'); wg.addColorStop(1, '#5fb9bd'); c.fillStyle = wg;
        for (const [a, inset] of [[.3, 0], [.35, .7], [.4, 1.7]]) {
          c.globalAlpha = a * q; const edge = (k: number, s: number) => inset + Math.sin(k * 1.1 + s * 2 + inset * 3 + (r.calm ? 0 : r.t * -3)) * .16 + (1 - k / 10) * .5; c.beginPath(); c.moveTo(x + edge(0, 0), y);
          for (let k = 0; k <= 10; k++) c.lineTo(x + edge(k, 0), y + H * k / 10); for (let k = 10; k >= 0; k--) c.lineTo(x + w - edge(k, 1), y + H * k / 10); c.fill();
        }
        c.globalAlpha = .8 * q;
        for (let i = 0; i < 26; i++) { const lx = x + .5 + hash(i * 3.7) * (w - 1), ly = y + ((hash(i * 9.1) * 19 + (r.calm ? 0 : r.t * (7 + hash(i) * 5))) % 19) * q; line(c, [lx, ly, lx, Math.min(y + H, ly + 1.1 + hash(i * 2))], '#fff', .07); }
        for (let i = 0; i < 9; i++) disc(c, x + w * (i + .5) / 9, y + H - .1 + sway(r, 5 + i % 3, .12), .55 + hash(i) * .35, '#e9fffb'); c.globalAlpha = 1;
      }
      for (let i = 0; i < 9; i++) { if (v.thaw > i * 7 % 9 / 9) continue; const k = i / 9, px = x + k * w, pw = w / 9 * 1.35, l = h * (.62 + hash(i * 5.3) * .38); c.globalAlpha = .34 + (i % 3) * .1; c.fillStyle = g; c.beginPath(); c.moveTo(px, y); c.lineTo(px + pw, y); c.bezierCurveTo(px + pw * 1.05, y + l * .5, px + pw * .7, y + l * .8, px + pw * .5, y + l); c.bezierCurveTo(px + pw * .3, y + l * .8, px - pw * .05, y + l * .5, px, y); c.fill(); c.globalAlpha = .5; line(c, [px + pw * .35, y + .4, px + pw * .3, y + l * .4, px + pw * .45, y + l * .72], '#fff', .05, true); }
      for (let i = 0; i < 12; i++) { const t = r.calm ? .5 : (Math.sin(r.t * 1.8 + i * 2.4) + 1) / 2; c.globalAlpha = t * .8; hueMark(c, 'cream', x + hash(i * 3) * w, y + hash(i * 7) * h * .8, .1 + hash(i) * .14, '#fff'); } c.globalAlpha = 1;
    },
  },
});
