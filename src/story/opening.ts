/**
 * The opening, without a word. For its first half the world is only what the bell's sound shows,
 * so when the bell stops, the picture itself goes dark. Colour arrives with Wick's light.
 */
import { COL, PALETTES, clamp, hash, mix, poly, disc } from '../render/base.ts';
import { drawPom, drawWick } from '../render/friends.ts';
import { drawGrumble } from '../render/things.ts';
import { bake, camera, down, fill, hop, keys, over, pose, rc, sheet, shots, spring, stage, stroll, swell, type Stage } from './stage.ts';
import { VELU, bank, bellGold, bellLine, blinkMark, closing, heard, home, land, litLine, noteMark, puff, ranges, ring, stars, velu } from './cast.ts';
import type { StoryScene } from './scenes.ts';

const BX = 3.9, BY = -5.1, BS = 1.55, LIP = BY + 2.3 * BS, SPEED = 5, STRIKES = [7.2, 10.2, 13.2, 16.2, 19.2, 22.4], STOP = 25;
const strong = (i: number) => i === 5 ? .5 : 1;
const lw = (s: Stage) => (s.contrast ? .065 : .042);
/** How much of the last ring is still lighting this spot. */
function lit(t: number, x: number, y: number) { let v = 0; for (let i = 0; i < STRIKES.length; i++) if (t > STRIKES[i]) v = Math.max(v, strong(i) * heard(t - STRIKES[i], Math.hypot(x - BX, y - LIP), SPEED, i === 5 ? .9 : 1.7)); return v; }
/** Lit by the bell, or by Pom's own small hums on the way down. */
const HUMS: [number, number, number][] = [[33.5, .3, -.9], [37.7, 2.2, 1.9], [39.1, 5.7, 4.3], [40.6, 2.4, 6.8]];
function shown(t: number, x: number, y: number) { let v = lit(t, x, y); for (const [a, hx, hy] of HUMS) if (t > a) { const d = Math.hypot(x - hx, y - hy); if (d < 4.6) v = Math.max(v, heard(t - a, d, 6, 1.3) * (1 - d / 5)); } return v; }
const trace = (s: Stage, t: number, p: number[], base: number, w = 1) => litLine(s.c, p, (x, y) => shown(t, x, y), base, lw(s) * w);

// ---- 1. the moon Hush ----------------------------------------------------------------
function moon(s: Stage, t: number) {
  const { c } = s, d = s.calm ? .3 : 1; fill(s, down(s, [0, '#03191b'], [.6, '#072f30'], [1, '#0d4543']));
  stars(c, -8.5, -4.6, 17, 9.2, 90, t * d, 1);
  camera(s, 0, mix(0, -.5, over(t, 0, 6)), 1 + over(t, 0, 6.6) * .5, () => {
    const R = 2.55, y = .75; puff(c, 0, y, R * 2.1, R * 2.1, '#3b958a', .5);
    c.save(); c.beginPath(); c.arc(0, y, R, 0, 7); const g = c.createRadialGradient(-.9, y - 1.1, .2, 0, y, R * 1.15); g.addColorStop(0, '#9fd8c4'); g.addColorStop(.45, '#4fa394'); g.addColorStop(1, '#17504e'); c.fillStyle = g; c.fill(); c.clip();
    for (let i = 0; i < 60; i++) { c.globalAlpha = .08; c.strokeStyle = i % 2 ? '#fff' : COL.deep; c.lineWidth = .02 + hash(i) * .09; const x = -R + hash(i * 3) * 5, yy = y - R + hash(i * 5) * 5; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + .4, yy - .08, x + .9, yy); c.stroke(); } c.globalAlpha = 1;
    // the canyon, with one small gleam in it
    c.fillStyle = '#062a2b'; c.beginPath(); c.moveTo(.1, y - R - .1); c.bezierCurveTo(.5, y - 1.9, .16, y - 1.5, .5, y - .9); c.bezierCurveTo(.76, y - .3, .4, y + .1, .56, y + .8); c.bezierCurveTo(.86, y + .1, 1, y - .3, .82, y - .95); c.bezierCurveTo(.66, y - 1.5, 1, y - 1.9, .78, y - R - .1); c.fill();
    // bands of fog, turning
    for (let k = 0; k < 4; k++) { const yy = y - 1.3 + k * 1, a = .5 - k * .02; c.fillStyle = k % 2 ? '#cfeee2' : '#e8f7ee'; c.globalAlpha = a * .8; c.beginPath(); for (let i = 0; i < 12; i++) { const x = ((hash(k * 7 + i) * 7 + t * d * (.1 + k * .035) * (k % 2 ? 1 : -1)) % 7 + 7) % 7 - 3.5, r = .3 + hash(i + k * 3) * .45; c.moveTo(x + r * 2, yy); c.ellipse(x, yy + Math.sin(i * 2.2) * .14, r * 2, r * .32, 0, 0, 7); } c.fill(); } c.globalAlpha = 1;
    const sh = c.createRadialGradient(-1, y - 1.2, R * .7, -.3, y - .3, R * 1.45); sh.addColorStop(0, 'rgba(4,27,28,0)'); sh.addColorStop(1, 'rgba(4,27,28,.75)'); c.fillStyle = sh; c.fillRect(-R, y - R, R * 2, R * 2); c.restore();
    const gx = .62, gy = y - 2.02, k = (t + 1.4) % 3; puff(c, gx, gy, .5, .5, COL.yellow, .5 + .5 * Math.exp(-k * 1.4)); disc(c, gx, gy, .045, '#fff0bd'); for (const o of [0, 3]) if (t + 1.4 - k - o >= 0) ring(c, gx, gy, k + o, .85, 3.6, COL.yellow, .034, .9);
  });
  fill(s, '#0a3c3b', over(t, 5.4, 6.8)); fill(s, COL.ink, 1 - over(t, 0, 1.3));
}

// ---- 2. the village, the canyon and the cavern: one tall set ---------------------------
const gy = (x: number) => .55 + .012 * (x + 3) ** 2 + .05 * Math.sin(x * 1.3), back = (x: number) => -.55 + .012 * (x + 4) ** 2 + .1 * Math.sin(x * .8);
const WALL = [.9, .74, 1.2, 1.6, 1.0, 3.0, 1.7, 4.4, .8, 6.0, 1.5, 7.8, -.4, 9.2, -3.6, 10.6, -4.6, 13, -4.2, 15.7, 4, 16, 12.4, 15.7, 12.6, 13, 11.6, 10.6, 8.4, 9.2, 6.9, 7.6, 7.5, 6, 6.6, 4.4, 7.3, 2.8, 6.9, 1.2, 7.1, .7];
const LEDGES: [number, number, number][] = [[1.1, 3.1, 1.9], [4.9, 5.5, 2.0], [1.2, 7.9, 1.9]];
const HOMES: [number, number, number, number][] = [[-9.7, 1.25, 1, 0], [-5.5, 1.05, 4, 0], [-1.9, .95, 7, 0], [-13.4, 1.3, 3, 0]], FAR: [number, number, number][] = [[-11.7, .6, 5], [-7.6, .66, 2], [-3.6, .56, 9], [9.8, .7, 6], [12.4, .8, 11]];
function sample(f: (x: number) => number, a: number, b: number, st = .4) { const p: number[] = []; for (let x = a; x <= b; x += st) p.push(x, f(x)); return p; }
let wallPts: number[] | null = null;
/** The canyon outline as evenly spaced points, so a passing ring can light it bit by bit. */
function wall() { if (wallPts) return wallPts; const n = WALL.length / 2, at = (i: number) => { i = Math.max(0, Math.min(n - 1, i)); return [WALL[i * 2], WALL[i * 2 + 1]]; }; const p: number[] = []; for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2), k = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / .35); for (let j = 0; j < k; j++) { const f = j / k, q = (u: number) => .5 * (2 * b[u] + (d[u] - a[u]) * f + (2 * a[u] - 5 * b[u] + 4 * d[u] - e[u]) * f * f + (3 * b[u] - a[u] - 3 * d[u] + e[u]) * f ** 3); p.push(q(0), q(1)); } } p.push(...at(n - 1)); return wallPts = p; }

function swing(t: number, calm: boolean) { const a = (calm ? .07 : .2) * over(t, 5, 7.2) * (t < 19.2 ? 1 : mix(1, .55, over(t, 19.2, 22.4))) * (1 - over(t, 22.4, STOP) * .97) * (t > STOP ? 0 : 1); return Math.cos((t - 7.2) * Math.PI / 3) * a; }
/** Someone in the village: walks in on the sound, listens at home, then loses the way when the sound goes. */
const FOLK = [
  { k: 0, a: 6.2, b: 12.6, x0: -14.5, x1: -7.6, lost: -1 }, { k: 1, a: 6, b: 11.4, x0: -9.5, x1: -3.65, lost: 1 }, { k: 2, a: 6, b: 9.4, x0: -8.5, x1: -5.2, lost: 1 },
  { k: 3, a: 9.4, b: 14.2, x0: -14.5, x1: -6.45, lost: 1 }, { k: 4, a: 5.6, b: 8.6, x0: -4.2, x1: -2, lost: -1 },
];
function village(s: Stage, t: number) {
  const { c } = s, L = s.cx - s.vw / 2, R = s.cx + s.vw / 2, T = s.cy - s.vh / 2, B = s.cy + s.vh / 2, gone = over(t, 24.5, 28), d = s.calm ? .3 : 1;
  const sky = c.createLinearGradient(0, -7, 0, 2); sky.addColorStop(0, '#04201f'); sky.addColorStop(1, '#0d4a48'); fill(s, sky); if (T < 1) { puff(c, BX, LIP - 1, 9, 6, '#1c6660', .55 * (1 - gone * .8)); stars(c, -14, -8, 28, 8, 60, t * d, .55 * (1 - gone)); }
  if (T < 2) {
    if (!s.calm || 1) for (let i = 0; i < 3; i++) bank(c, L, R, -.9 + i * .3, 4, 1.7, t * d * (.12 + i * .05), i * 7, ['#0f4a49', '#0c403f', '#0a3736'][i], .75);
    c.fillStyle = '#083130'; c.beginPath(); c.moveTo(-18, 3); poly(c, [-18, 3, ...sample(back, -18, .8), .8, 3]); c.fill(); poly(c, [7.4, 3, ...sample(back, 7.4, 18), 18, 3]); c.fill(); trace(s, t, sample(back, -18, .8), .1, .7); trace(s, t, sample(back, 7.4, 18), .1, .7);
    for (const [x, q, k] of FAR) { c.globalAlpha = .75; home(c, x, back(x) + .05, q, shown(t, x, back(x)) * .75, lw(s) * .8, k); c.globalAlpha = 1; }
  }
  // the rock, with the canyon cut out of it
  const W = wall(), hole = () => { c.beginPath(); c.moveTo(-20, 20); for (let x = -20; x <= .9; x += .4) c.lineTo(x, gy(x)); for (let i = 0; i < W.length; i += 2) c.lineTo(W[i], W[i + 1]); for (let x = 7.1; x <= 20; x += .4) c.lineTo(x, gy(x) - .1 + (x - 7) * .01); c.lineTo(20, 20); c.closePath(); };
  if (B > 1.5) { { const q = c.createLinearGradient(0, -.6, 0, 4); q.addColorStop(0, '#05222100'); q.addColorStop(1, '#052221'); c.fillStyle = q; c.fillRect(-6, -.6, 20, 18); } puff(c, BX, 12.5, 9, 5.5, '#0c4544', .9); if (t < 26) puff(c, BX, 6, 4, 9, '#0f4f4c', .5 * (1 - gone)); }
  if (T < 3) for (const [x, q, k] of HOMES) home(c, x, gy(x), q, shown(t, x, gy(x) - 1), lw(s), k);
  hole(); const g = c.createLinearGradient(0, .5, 0, 16); g.addColorStop(0, '#07302f'); g.addColorStop(.3, '#052625'); g.addColorStop(1, '#041d1e'); c.fillStyle = g; c.fill();
  c.save(); hole(); c.clip(); c.strokeStyle = COL.teal; for (let i = 0; i < 90; i++) { const x = -14 + hash(i * 1.3) * 32, y = .9 + hash(i * 2.9) * 16; if (y < T - 1 || y > B + 1 || x < L - 2 || x > R) continue; c.globalAlpha = .035 + shown(t, x, y) * .2; c.lineWidth = .035 + hash(i * 7) * .06; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .5, y - .1, x + .6 + hash(i) * 1.2, y); c.stroke(); } c.restore();
  if (B > 9 && t < 34) sleeper(s, t);
  trace(s, t, sample(gy, Math.max(-18, L - .5), .92, .3), .3, 1.3); trace(s, t, sample(x => gy(x) - .1 + (x - 7) * .01, 7.1, Math.min(18, R + .5), .3), .3, 1.3); trace(s, t, W, .17, 1.1);
  for (const [x, y, w] of LEDGES) { if (y < T - 1 || y > B + 1) continue; c.fillStyle = '#083130'; c.beginPath(); c.moveTo(x - .2, y); c.lineTo(x + w, y); c.quadraticCurveTo(x + w * .8, y + .6, x + w * .3, y + .62); c.lineTo(x - .3, y + .5); c.fill(); trace(s, t, [x - .1, y, x + w * .33, y, x + w * .66, y, x + w, y, x + w * .8, y + .42, x + w * .4, y + .6], .25, 1.2); }
  if (T < 3) {
    // the frame and the great bell
    c.lineCap = 'round'; for (const [w, col, a] of [[.5, '#0b3a39', 1], [lw(s) * 1.2, COL.teal, .3 + lit(t, BX, BY) * .7]] as const) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = a; const e = w > .2 ? 0 : .27; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(BX + m * (3.35 - e), .7); c.quadraticCurveTo(BX + m * (3.1 - e), -4.4, BX, BY - .32 + e); c.stroke(); if (e) { c.beginPath(); c.moveTo(BX + m * (3.35 + e), .7); c.quadraticCurveTo(BX + m * (3.1 + e), -4.9, BX, BY - .32 - e); c.stroke(); } } } c.globalAlpha = 1;
    const life = 1 - over(t, 22.8, STOP + .6), sw = swing(t, s.calm); puff(c, BX, LIP - 1.4, 3.6, 3.4, '#e0a94a', .28 * life); bellGold(c, BX, BY, BS, sw, 0, 0); c.save(); c.globalAlpha = 1 - life * .92; bellLine(c, BX, BY, BS, sw, 0, '#2f7a72', lw(s), '#0a3534'); c.restore();
    for (const f of FOLK) {
      const w = stroll(t, f.a, f.b, f.x0, f.x1), k = VELU[f.k], ph = t - 25 - f.k * .35, turn = ph > 0 && Math.sin(ph * 2.1) > .2 ? -1 : 1, arr = t > f.b; let { x, vx } = w, face = Math.sign(vx || 1) as 1 | -1; if (arr) face = 1;
      if (t > 25.2) { const u = stroll(t, 27 + f.k * .2, 31, 0, f.lost * 1.2); x += u.x; vx = u.vx; face = (Math.abs(vx) > .1 ? Math.sign(vx) : turn) as 1 | -1; }
      const by = lit(t, x, gy(x)); velu(c, pose('pom', x, gy(x), { vx, face, aim: arr ? -.5 * swell(t % 3, .9, 1.4, 2, 2.8) : 0, acting: t > 26.4 + f.k * .5 && t < 27.1 + f.k * .5 ? 1 : 0 }), k, rc(s, t), { seed: f.k, joy: f.k === 3 && t > 14.2 && t < 15.4 ? 1 : 0 }); void by;
      if (t > 26.4 + f.k * .5) ring(c, x + .5 * face, gy(x) - 1.3 * k.s, t - 26.4 - f.k * .5, 1.7, 1.5, COL.teal, .035, .7);           // small calls, swallowed at once
    }
    if (t < 32) { const wave = swell(t, 14, 14.3, 15.4, 15.8), q = t > 25.2; drawPom(c, pose('pom', -.05, gy(-.05), { face: q ? (Math.sin((t - 25) * 1.7) > 0 ? 1 : -1) : t > 11 && t < 16 ? -1 : 1, aim: q ? 0 : -.8 * swell(t % 3, .5, 1, 1.8, 2.6) }), rc(s, t), { joy: wave }); }
  }
  for (let i = 0; i < STRIKES.length; i++) if (t > STRIKES[i] && t < STRIKES[i] + 6) ring(c, BX + swing(STRIKES[i], s.calm) * 3, LIP - .2, t - STRIKES[i], SPEED, i === 5 ? 6 : 26, COL.yellow, s.contrast ? .1 : .07, i === 5 ? .6 : .85);
  for (const [a, x, y] of HUMS) if (t > a) ring(c, x, y, t - a, 6, 4.6, COL.teal, .05, .85);
}
/** The Grumble under the canyon. Its lid sinks when the sound reaches it, and lifts when no more comes. */
function sleeper(s: Stage, t: number) {
  const { c } = s, v = { x: -.9, y: 9.9, w: 9.6, h: 5.95, mood: 1, t: 1, reach: 0 }, open = t < 24 ? mix(.62, .4, over(t, 16.3, 17.4)) * (1 - over(t, 19.3, 21)) : spring(t, 30.3, .9);
  const asleep = open < .04; v.mood = asleep ? 0 : 1; drawGrumble(c, v, rc(s, t, 3));
  if (!asleep) { const ex = v.x + v.w * .37, ey = v.y + v.h * .3, rx = v.w * .076, ry = v.w * .076; c.save(); c.beginPath(); c.ellipse(ex, ey - ry * .1, rx * 1.24, ry * 1.24, 0, 0, 7); c.clip(); const ly = ey - ry + ry * 2 * (1 - open) * .92; c.globalAlpha = clamp((1.02 - open) * 8); c.fillStyle = '#6d2b3a'; c.fillRect(ex - rx * 1.3, ey - ry * 1.4, rx * 2.6, ly - ey + ry * 1.4); c.strokeStyle = COL.plumDark; c.lineWidth = .1; c.beginPath(); c.moveTo(ex - rx, ly - .05); c.quadraticCurveTo(ex, ly + .14, ex + rx, ly - .05); c.stroke(); c.restore(); }
}
const NIGHT = '#0c3f3f';
function bellTold(s: Stage, t: number) { const [x, y, z] = keys(t, [[6, -3.6, -1.5, 1.12], [10, -2.6, -1.55, 1], [14.6, -1.5, -1.6, 1], [17.4, BX, 12.6, 1.02], [22, BX, 12.4, 1.1]]); camera(s, x, y, z, q => village(q, t)); }
function bellStops(s: Stage, t: number) {
  const [x, y, z] = keys(t, [[21.9, BX, -2.9, 1.42], [25.3, BX, -2.8, 1.6], [27.6, -1.9, -1.35, .98], [31, -1.9, -1.2, 1.02]]);
  camera(s, x, y, z, q => { village(q, t); const { c } = q, k = over(t, 26.2, 30.4), L = q.cx - q.vw / 2, R = q.cx + q.vw / 2, top = q.cy - q.vh / 2 - 1; for (let i = 0; i < 3; i++) { const e = k * (i === 2 ? .8 : 1), a = .9 - i * .12, col = ['#1b5653', '#134947', NIGHT][i]; closing(c, mix(L - 3 + i * .4, -1.5 - i * 1.4, e), 1, top, q.cy + q.vh, 1.3 - i * .2, t * (s.calm ? .3 : 1), i * 5, col, a); closing(c, mix(R + 3, 1.5 + i * 1.5, e), -1, top, q.cy + q.vh, 1.3 - i * .2, t * (s.calm ? .3 : 1), i * 5 + 2, col, a); } });
}
function wakes(s: Stage, t: number) { const sh = s.calm ? 0 : Math.exp(-Math.max(0, t - 30.4) * 3) * (t > 30.4 ? .06 : 0); camera(s, 3 + Math.sin(t * 50) * sh, 12.1, 1.35 + over(t, 29.8, 32.4) * .12, q => { village(q, t); for (let i = 0; i < 2; i++) bank(q.c, q.cx - 8, q.cx + 8, 14.6 + i * .7, 4, 1.3, t * .2 * (i + 1), i, '#134947', .6); }); }

// ---- 3. Pom goes ----------------------------------------------------------------------
function farewell(s: Stage, t: number) {
  const leap = 36.6, push = over(t, 32, 36);
  camera(s, mix(-.75, -.3, push), mix(-.35, -.25, push), mix(2.05, 2.3, push), q => {
    const { c } = q; village(q, Math.max(t, 32)); const p = stroll(t, 35, 35.8, -.35, .3), k = stroll(t, 32.7, 34, -2.6, -1.25);
    puff(c, -3.6, -.2, 2.4, 2, '#1b5653', .9); for (const [n, x] of [[0, -3.35], [4, -2.75]] as const) { velu(c, pose('pom', x, gy(x), { aim: .35 }), VELU[n], rc(s, t), { seed: n }); } for (let i = 0; i < 5; i++) puff(c, -5 + i * .75 + Math.sin(t * .4 + i) * .15, .62 - (i % 2) * .2, 1.3, .55, '#1b5653', .8); puff(c, -4, .2, 2.2, 1.4, '#154c4a', .9);
    velu(c, pose('pom', k.x, gy(k.x), { vx: k.vx, aim: -.5 }), VELU[3], rc(s, t), { seed: 3 });                          // the little one comes to the edge too
    const bow = swell(t, 33.8, 34.3, 34.8, 35.2), h = hop(t, leap, .85, .3, gy(.3), 1.9, 3.4, 1.15), x = t > leap ? h.x : p.x, y = t > leap ? h.y : gy(p.x), crouch = swell(t, 36.2, 36.5, leap, leap + .1);
    c.save(); c.translate(x, y); c.scale(1 + crouch * .07, 1 - crouch * .13); drawPom(c, pose('pom', 0, 0, { face: t < 35 && t > 33 ? -1 : 1, vx: t > leap ? 2 : p.vx, vy: t > leap ? h.vy : 0, ground: !h.air, aim: bow * 1.6 + swell(t, 35.8, 36.2, 36.5, 36.7) * -.8, charge: swell(t, 35.8, 36.3, 36.5, 36.6) * .55, tilt: -bow * .16 }), rc(s, t)); c.restore();
  });
}
function descent(s: Stage, t: number) {
  const H: [number, number, number, number, number, number][] = [[36.6, 1.05, .6, gy(.3), 2.1, 3.1], [38.3, .8, 2.1, 3.1, 5.8, 5.5], [39.8, .8, 5.8, 5.5, 2.3, 7.9], [41.5, 1.1, 2.3, 7.9, 5.2, 13]];
  let x = 2.1, y = 3.1, vx = 0, vy = 0, air = false, face: 1 | -1 = 1; for (const [a, d, x0, y0, x1, y1] of H) if (t >= a) { const q = hop(t, a, d, x0, y0, x1, y1, a > 41 ? .5 : 1); ({ x, y, vx, vy, air } = q); face = x1 > x0 ? 1 : -1; if (!air) face = face > 0 ? -1 : 1; }
  const cy = keys(t, [[37, 2.4], [38.4, 3.2], [40, 5.4], [41.6, 7.6], [42.8, 9.6]])[0];
  camera(s, 3.9, cy, 1.5, q => {
    const { c } = q; village(q, t); puff(c, 5.8, 11.4, 4.4, 3, '#e0a94a', over(t, 40.4, 42.4) * .5);            // something warm, a long way down
    puff(c, x, y - .6, 2.4, 2.2, '#28635e', .5); drawPom(c, pose('pom', x, y, { vx: air ? vx * .4 : 0, vy: air ? vy : 0, ground: !air, face, acting: 0, aim: air ? 0 : .5 }), rc(s, t));
    for (let i = 0; i < 4; i++) bank(c, -2, 10, 3.4 + i * 2.6, .5, .8, Math.sin(t * .3 + i * 2) * 1.2, i * 3, '#1b5653', 0); for (let i = 0; i < 6; i++) puff(c, 1 + (i * 2.7) % 7 + Math.sin(t * .3 + i) * .8, 2 + i * 1.7, 2.6, .7, '#2f7a72', .34);
  });
}

// ---- 4. hello --------------------------------------------------------------------------
const M0 = 42.6, F = (x: number) => 1.9 + Math.sin(x * .8) * .05 + (Math.abs(x) > 5 ? (Math.abs(x) - 5) * -.1 : 0), PXM = -2.65, WXM = 2.55, SING = [5.5, 6.05, 6.5], BLINK = [8.6, 9.05, 9.5], LINE = 12;
const flick = (T: number) => T > 8 ? 1 : .74 + .14 * Math.sin(T * 9) * Math.sin(T * 3.7) + .1 * Math.sin(T * 2.3);
function meetEcho(s: Stage, T: number) {
  const { c } = s; fill(s, COL.ink); puff(c, PXM, .6, 5, 3.6, '#0c4745', .95); const L = -s.vw / 2 - .5;
  const src: [number, number, number][] = [...SING.map(a => [a, PXM + .6, .2] as [number, number, number]), [LINE + 1.3, PXM + .6, .2], [LINE + 3.9, PXM + .6, .2]];
  const v = (x: number, y: number) => { let m = 0; for (const [a, X, Y] of src) if (T > a) m = Math.max(m, heard(T - a, Math.hypot(x - X, y - Y), 4.2, 1.5)); return m; };
  const line = (p: number[], b: number, w = 1) => litLine(c, p, v, b, lw(s) * w, x => T < LINE ? .35 + .65 * clamp((2.6 - x) / 3) : 1);
  for (let k = 0; k < 9; k++) { const x = -8 + k * 1.5 + hash(k * 3) * .7, w = .3 + hash(k * 5) * .4, top = -2.2 + hash(k * 7) * 2.4, p: number[] = []; for (let i = 0; i <= 7; i++) p.push(x - w - .1 * Math.sin(i + k), 2.2 - (2.2 - top) * i / 7); for (let i = 0; i <= 5; i++) p.push(x - w * Math.cos(i / 5 * Math.PI), top - Math.sin(i / 5 * Math.PI) * w * .5); for (let i = 1; i <= 7; i++) p.push(x + w, top + (2.2 - top) * i / 7); line(p, .09, .8); }
  c.fillStyle = '#041d1e'; const g = sample(F, L, s.vw / 2 + .5, .3); poly(c, [L, 6, ...g, s.vw / 2 + .5, 6]); c.fill(); line(g, .42, 1.3); for (let k = 0; k < 4; k++) line(sample(x => F(x) + .45 + k * .5 + Math.sin(x * .8 + k * 2) * .1, L, s.vw / 2, .5), .05, .7);
  for (const [a, x, y] of src) if (T > a) ring(c, x, y, T - a, 4.2, 9, COL.teal, .06, .85);
}
function meetColour(s: Stage, T: number) {
  const { c } = s, pal = PALETTES[0]; fill(s, down(s, [0, '#58ac9d'], [.6, '#86c2a0'], [1, '#3b958a'])); puff(c, 4.6, -2, 4.6, 3.6, '#ffeec0', .5);
  bake(s, 'meet-r', -5, -4, 13.6, 9.6, q => ranges(q, -5, 8.6, -.35, pal.hills, pal.mist, 6.1, .8), .75);
  for (let i = 0; i < 3; i++) puff(c, 1.5 + i * 2.4 + Math.sin(T * .25 + i * 2) * .6, 1 + i * .4, 3, .5, '#dff5ea', .3);
  bake(s, 'meet-g', -5, .6, 13.6, 5, q => land(q, -5, 8.6, F, 5.6, { rock: '#12423f', lit: pal.rockLit, dark: pal.rockDark, moss: pal.moss, mossLit: pal.mossLit }, 9));
}
function hello(s0: Stage, t: number) {
  const T = t - M0, [x, y, z] = keys(T, [[0, 2.2, .75, 2.1], [1.6, 2, .75, 2.05], [4.4, 0, .45, 1.5], [10.8, 0, .4, 1.55], [13.4, 0, .1, 1.22], [18, 0, .1, 1.2]]);
  camera(s0, x, y, z, s => {
    const { c } = s, ly = -s.vh / 2 + y - .2 + over(T, LINE, LINE + 1.7) * (s.vh + .4), k = over(T, LINE + 1.5, LINE + 3.6), hush = 1 - swell(T, 3.9, 4.2, 6.9, 7.8) * .5, warm = T < BLINK[0] ? flick(T) * hush : 1.15 + .25 * over(T, 9.4, 10.6);
    meetEcho(s, T);
    // Wick's light carries the painted world with it; the line keeps it to its own side
    const cut = (q: Stage) => { q.c.beginPath(); q.c.rect(0, y - s.vh, 40, s.vh * 2); if (T < LINE + 1.7) q.c.rect(-40, ly, 40, s.vh * 2); q.c.clip(); };
    sheet(s, 'light', 1, q => { cut(q); meetColour(q, T); }, q => { q.c.fillStyle = '#fff'; const r = 2.55 * warm + k * 24, g = q.c.createRadialGradient(WXM, .5, 0, WXM, .5, r); g.addColorStop(0, '#fff'); g.addColorStop(mix(.35, .8, k), 'rgba(255,255,255,.86)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.c.fillStyle = g; q.c.fillRect(-40, -40, 80, 80); });
    for (const a of [...SING, LINE + 1.3]) if (T > a && T < LINE) ring(c, PXM + .6, .2, T - a, 4.2, 7, COL.teal, .06, .8);
    // Pom comes to the edge of the light
    const w = stroll(T, 1.3, 4, -7.4, PXM), sing = SING.some(a => T > a - .12 && T < a + .26), glad = swell(T, 10, 10.3, 11.4, 11.8);
    drawPom(c, pose('pom', w.x, F(w.x), { vx: w.vx, aim: swell(T, 4.2, 4.8, 5.1, 5.4) * .7 - (T > 5.3 && T < 7.4 ? .5 : 0) - swell(T, 8.6, 9.2, 10, 10.6) * .4, acting: sing ? 1 : 0, charge: swell(T, 4.9, 5.35, 5.45, 5.6) * .4, tilt: swell(T, 4.1, 4.7, 5, 5.4) * .14 }), rc(s, t), { joy: glad });
    // Wick, stranded: wing bent, light low
    const start = swell(T, 3.7, 3.85, 4.6, 5.4), up = over(T, 10.1, 11), blink = BLINK.some(a => T > a && T < a + .2), shut = blink || (T > 4 && T < 5.7) || (T > .5 && T < .72);
    puff(c, WXM - .1, .55 - up * .6, 1.9 * warm, 1.9 * warm, '#ffdf8c', shut ? .16 : .5);
    c.save(); c.translate(WXM + start * .16, F(WXM)); drawWick(c, pose('wick', 0, 0, { face: -1, sit: 1 - up, tilt: start * .22 - swell(T, 6.4, 7.4, 8, 8.5) * .16 + (T < 4 ? -.1 : 0) * (1 - over(T, 3.4, 3.8)), aim: T < 3.5 ? .55 : mix(.5, .12, over(T, 5.6, 7)) - glad * .3, acting: shut ? 1 : 0 }), rc(s, t), { bent: 1, joy: glad * .5 }); c.restore();
    // one hello, two ways: round notes going over, bars of light coming back
    const Y = [1, 3, 3]; SING.forEach((a, i) => { const q = clamp((T - a) / 2.3); if (T > a && q < 1) noteMark(c, mix(PXM + .9, WXM - .5, q), -.15 - (Y[i] - 1) * .32 - Math.sin(q * Math.PI) * .75 + Math.sin(T * 5 + i) * .04, .115, Math.min(1, q * 8, (1 - q) * 5)); });
    BLINK.forEach((a, i) => { const q = clamp((T - a) / 1.9); if (T > a && q < 1) blinkMark(c, mix(WXM - .5, PXM + .9, q), .1 - Math.sin(q * Math.PI) * (.8 + i * .16), .11, false, Math.min(1, q * 8, (1 - q) * 5)); });
    if (T >= LINE) { const h = Math.max(.02, .0545 / z); c.fillStyle = COL.cream; c.fillRect(-h / 2, y - s.vh, h, ly - y + s.vh); if (T < LINE + 1.7) { puff(c, 0, ly, .5, .5, '#fff3cf', .9); disc(c, 0, ly, .06, '#fff'); } }
  });
  fill(s0, COL.ink, 1 - over(T, .1, 1.2));
}

export const OPENING: StoryScene = {
  id: 'opening', length: 60,
  caption: 'On the foggy moon Hush the great bell guides Pom’s people home, until one night it stops; Pom climbs down to mend it, finds Wick with a bent wing, and they say hello, one in song and one in light.',
  beats: [{ t: 0, cue: 'wind' }, { t: 1.6, cue: 'bell-far' }, { t: 4.6, cue: 'bell-far' }, ...STRIKES.map((t, i) => ({ t, cue: i === 5 ? 'bell-cracked' : 'bell' })), { t: 14.2, cue: 'velu-laugh' }, { t: 19.6, cue: 'grumble-sigh' }, { t: 25, cue: 'silence' }, { t: 26.4, cue: 'velu-call' }, { t: 27.4, cue: 'fog' }, { t: 30.4, cue: 'grumble-wake' }, { t: 33.5, cue: 'pom-hum' }, { t: 36.6, cue: 'pom-hop' }, { t: 37.7, cue: 'pom-hum' }, { t: 39.1, cue: 'pom-hum' }, { t: 40.6, cue: 'pom-hum' }, { t: 43.4, cue: 'wick-flicker' }, { t: 46.4, cue: 'wick-startle' },
    ...SING.map((a, i) => ({ t: M0 + a, cue: i ? 'note-high' : 'note-low' })), ...BLINK.map(a => ({ t: M0 + a, cue: 'blink' })), { t: M0 + 10, cue: 'hello' }, { t: M0 + LINE, cue: 'line' }, { t: M0 + LINE + 1.7, cue: 'theme' }].sort((a, b) => a.t - b.t),
  draw(c, w, h, t, o) {
    t = clamp(t, 0, 60);
    stage(c, w, h, o, s => shots(s, t, [{ at: 0, fade: 0, draw: q => moon(q, t) }, { at: 6, fade: .9, draw: q => bellTold(q, t) }, { at: 21.9, fade: .7, draw: q => bellStops(q, t) }, { at: 29.8, fade: .5, draw: q => wakes(q, t) }, { at: 32.2, fade: .7, draw: q => farewell(q, t) }, { at: 37.15, fade: .35, draw: q => descent(q, t) }, { at: M0, fade: .5, draw: q => hello(q, t) }]));
  },
};
