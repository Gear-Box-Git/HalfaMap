/**
 * The epilogue, without a word: one picture at last. The bell rings and shines, each people walks out of the fog
 * by the thing they know, and it ends on "friend", said in notes and blinks at once.
 * The swapped version mirrors the sides, lets the other people arrive first, and trades who holds whom.
 */
import { COL, PALETTES, clamp, disc, hash, mix, poly, rr } from '../render/base.ts';
import { drawPom, drawWick, wickHalo } from '../render/friends.ts';
import { drawGrumble } from '../render/things.ts';
import { WORDS } from '../render/words.ts';
import { bake, camera, down, fill, keys, over, pose, rc, sheet, shots, spring, stage, stroll, swell, type Stage } from './stage.ts';
import { LAMPS, VELU, bellGold, bellLine, blinkMark, closing, lamp, land, lanterns, noteMark, puff, pup, ranges, rays, ring, stars, velu } from './cast.ts';
import type { StoryScene } from './scenes.ts';

const RING = [1.6, 4.6, 7.6, 10.6, 13.6, 16.6, 19.6, 22.6, 25.6, 28.6], P4 = PALETTES[4], since = (t: number) => { let b = 99; for (const r of RING) if (t >= r) b = Math.min(b, t - r); return b; };
const swing = (t: number, calm: boolean) => Math.cos((t - 1.6) * Math.PI / 3) * (calm ? .06 : .19) * over(t, .4, 1.6);
const EARTH = { rock: '#1c5650', lit: '#3f8272', dark: '#0a3635', moss: '#c79a4e', mossLit: '#ffdf8c' };
function goldSky(s: Stage, dusk = 0) { fill(s, down(s, [0, '#f6d69a'], [.5, '#cfd09c'], [1, '#5aa592'])); if (dusk) fill(s, down(s, [0, '#1d5560'], [.45, '#4f8f80'], [.8, '#f0b77e'], [1, '#e09a70']), dusk); }

// ---- 1. it rings, and the line between them lets go --------------------------------------
function rings(s: Stage, t: number, sw: boolean) {
  const { c } = s, HY = -4.35, S = 2.05, a = swing(t, s.calm), q = since(t), hit = Math.exp(-q * 1.3), grow = over(t, 1.6, 4.4), G = (x: number) => 3.3 + .03 * x * x * .3;
  const z = 1 + over(t, 1.6, 9.5) * .05;
  camera(s, 0, .0, z, v => {
    const colour = (u: Stage) => {
      goldSky(u); puff(u.c, 0, -1.6, 8, 6, '#fff0bd', .8); bake(u, 'ep-a', -10, -4.8, 20, 9.8, d => ranges(d, -10, 10, 1.2, P4.hills, P4.mist, 3.7, .85), .7);
      rays(u.c, 0, HY + 3, 14, (u.calm ? 0 : t * .05), 11, (.35 + hit * .65) * over(t, 1.6, 2.4)); puff(u.c, 0, HY + 2.6, 5.4, 5, '#ffdf8c', .35 + hit * .5);
      bake(u, 'ep-ag', -10, 2.3, 20, 3, d => land(d, -10, 10, G, 5.2, EARTH, 4)); bellGold(u.c, 0, HY, S, a, 0, hit * .8);
    };
    const dark = (u: Stage) => { fill(u, COL.ink); puff(u.c, 0, -.6, 6, 5, '#0c4745', .9); u.c.strokeStyle = COL.teal; u.c.lineWidth = .045; u.c.globalAlpha = .5; const p: number[] = []; for (let x = -10; x <= 0; x += .4) p.push(x, G(x)); poly(u.c, p); u.c.stroke(); u.c.globalAlpha = 1; bellLine(u.c, 0, HY, S, a, 0, COL.teal, .06, '#072f2f'); };
    colour(v);
    if (grow < 1) sheet(v, 'light', 1, dark, u => { const R = grow * 12; u.c.beginPath(); u.c.rect(-20, -20, 20, 40); u.c.fill(); if (R > 0) { u.c.globalCompositeOperation = 'destination-out'; const g = u.c.createRadialGradient(0, -.4, R * .7, 0, -.4, R); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); u.c.fillStyle = g; u.c.fillRect(-20, -20, 40, 40); } });
    for (const r of RING) if (t > r && t < r + 5) ring(c, Math.sin(-swing(r, s.calm)) * 4, HY + S * 2.2, t - r, 3.6, 12, '#fff0bd', .09, .9);
    // both of them on the one rope
    const pull = Math.max(0, Math.sin((t - 1.6) * Math.PI / 1.5 + 1.2)) * over(t, 0, 1), hx = Math.sin(-a) * 1.2, ry = 1.72 + pull * .22; c.strokeStyle = COL.wood; c.lineWidth = .075; c.beginPath(); c.moveTo(Math.sin(-a) * S * 2.4, HY + Math.cos(a) * S * 2.4); c.quadraticCurveTo(hx, .9, 0, ry); c.lineTo(0, 2.7); c.stroke(); for (const y of [ry, ry + .55]) disc(c, 0, y, .1, COL.amber);
    const m = sw ? -1 : 1, joy = over(t, 4.8, 5.4) * (s.calm ? .4 : .7); c.save(); c.scale(1.35, 1.35); drawPom(c, pose('pom', -.66 * m, G(0) / 1.35 + pull * .02, { face: m as 1, aim: -.5, tilt: -.1 * m * (1 - pull) }), rc(s, t), { joy }); wickHalo(c, .62 * m, G(0) / 1.35); drawWick(c, pose('wick', .62 * m, G(0) / 1.35, { face: -m as 1, aim: -.3, tilt: .1 * m * (1 - pull) }), rc(s, t), { joy }); c.restore();
    const line = 1 - over(t, 1.7, 3); if (line > 0) { c.fillStyle = COL.cream; c.globalAlpha = line; const h = .054 + (1 - line) * .5; c.fillRect(-h / 2, -6, h, 12); c.globalAlpha = 1; }
  });
  fill(s, COL.ink, 1 - over(t, 0, .8));
}

// ---- 2. home, two ways -----------------------------------------------------------------
const V = (x: number) => 2.15 - .5 * Math.exp(-x * x / 14) + .05 * Math.sin(x * 1.4);
const WALK: [number, number, number, number, number][] = [[3, -9.6, -1.05, 10.8, 18.4], [4, -10.6, -2.5, 11, 19.6], [1, -11.8, -3.7, 11.4, 20.6], [0, -13, -5, 11, 22], [2, -14, -6.2, 11.8, 22.4]];
const FLY: [number, number, number, number, number][] = [[2, 10, 1, 11.4, 18.8], [0, 11.2, 2.4, 11.2, 20], [3, 12.4, 3.7, 11.8, 21], [1, 13.4, 5.05, 11.6, 22.3], [4, 14.8, 6.4, 12, 22.8]];
function homeward(s: Stage, t: number, sw: boolean) {
  const { c } = s, z = keys(t, [[9.4, 1.16], [18, 1], [21, 1.05], [24.6, 1.42]])[0], y = keys(t, [[9.4, -.4], [18, 0], [21, 0], [24.6, .62]])[0], k = over(t, 11.5, 23), a = swing(t, s.calm), q = since(t), hit = Math.exp(-q * 1.2), d = s.calm ? .3 : 1;
  camera(s, 0, y, z, v => {
    goldSky(v); puff(c, 0, -2, 8, 5, '#fff0bd', .85); if (sw) { c.save(); c.scale(-1, 1); }
    bake(v, 'ep-b', -10.5, -4.8, 21, 9.8, u => ranges(u, -10.5, 10.5, .5, P4.hills, P4.mist, 9.2, .8), .7);
    const BY = -3.5, S = 1.1; rays(c, 0, BY + 1.8, 10, 0, 7, .25 + hit * .35);
    // to one side the bell sends rings, to the other a long lane of light
    c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 3; i++) { const g = c.createLinearGradient(0, BY + 1.6, 11, 1.6), e = s.calm ? 0 : Math.sin(t * .8 + i * 2) * .25; g.addColorStop(0, 'rgba(255,223,140,.7)'); g.addColorStop(1, 'rgba(255,223,140,.05)'); c.fillStyle = g; c.globalAlpha = .34 + hit * .16; poly(c, [.5, BY + 1.5, 14, -.7 + i * .7 + e, 14, .7 + i * .8 + e, .5, BY + 1.9], true); c.fill(); } c.restore();
    c.strokeStyle = '#7a5530'; c.lineWidth = .3; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(m * 1.9, V(1.9) + .2); c.quadraticCurveTo(m * 1.9, -2.6, 0, BY - .12); c.stroke(); } c.strokeStyle = '#b98f4a'; c.lineWidth = .07; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(m * 1.98, V(1.9)); c.quadraticCurveTo(m * 1.98, -2.7, 0, BY - .22); c.stroke(); }
    bake(v, 'ep-bg', -10.5, 1.1, 21, 4.6, u => land(u, -10.5, 10.5, V, 5.6, EARTH, 8)); puff(c, 0, BY + 1.5, 2.6, 2.4, '#ffdf8c', .4 + hit * .4); bellGold(c, 0, BY, S, a, 0, hit * .7);
    c.save(); c.beginPath(); c.rect(-20, -20, 20.6, 40); c.clip(); for (const r of RING) if (t > r && t < r + 5) ring(c, 0, BY + S * 2.2, t - r, 3.6, 12, '#fff6d8', .075, .95); c.restore();
    const look = over(t, 19, 20), meet = swell(t, 21.2, 21.6, 23.4, 24);
    for (const [i, x0, x1, b, e] of WALK) { const w = stroll(t, b, e, x0, x1), near = i === 3; velu(c, pose('pom', w.x, V(w.x), { vx: w.vx, aim: near ? mix(0, .1, look) : -.35 * swell(t % 3, .3, .9, 1.6, 2.4), acting: near ? (t > 20.2 && t < 20.7 ? 1 : 0) : t > e && (t + i) % 2.6 < .5 ? 1 : 0 }), VELU[i], rc(s, t), { seed: i, joy: near ? meet * .8 : 0 }); }
    for (const [i, x0, x1, b, e] of FLY) { const w = stroll(t, b, e, x0, x1), near = i === 2; lamp(c, pose('wick', w.x, V(w.x), { face: -1, vx: w.vx, aim: near ? -.05 : .1 }), LAMPS[i], rc(s, t), { seed: i, joy: near ? meet * .8 : 0, shut: near ? (t > 20.95 && t < 21.15) || (t > 21.3 && t < 21.5) : undefined }); }
    if (t > 20.2 && t < 21.6) noteMark(c, mix(-.7, .7, clamp((t - 20.2) / 1.2)), .55 - Math.sin(clamp((t - 20.2) / 1.2) * Math.PI) * .5, .085, clamp((21.5 - t) * 4)); for (const b of [20.95, 21.3]) if (t > b && t < b + 1.2) blinkMark(c, mix(.7, -.7, (t - b) / 1.2), .6 - Math.sin((t - b) / 1.2 * Math.PI) * .7, .08, false, clamp((b + 1.1 - t) * 4));
    for (let i = 0; i < 3; i++) { const e = mix(2.9 + i * .9, 12.5, clamp(k * (1.15 - i * .1))), al = (.92 - i * .16) * (1 - over(t, 21, 24)), col = ['#e9edcf', '#cfe3cb', '#b4d6c4'][2 - i]; closing(c, -e, 1, -7, 7, 1.15 - i * .15, t * d, i * 5, col, al); closing(c, e, -1, -7, 7, 1.15 - i * .15, t * d, i * 5 + 3, col, al); }
    if (sw) c.restore();
  });
}

// ---- 3. the heap ------------------------------------------------------------------------
function heap(s: Stage, t: number, sw: boolean) {
  const { c } = s, T = t - 24.6, pal = PALETTES[3];
  camera(s, sw ? -.2 : .2, mix(-1.3, .35, over(T, 0, 3.6)), 1.06 + over(T, 3, 9) * .09, v => {
    if (sw) { c.save(); c.scale(-1, 1); }
    fill(v, down(v, [0, '#7a5560'], [1, '#2b3540'])); bake(v, 'ep-c', -10, -5.6, 20, 11, u => { ranges(u, -10, 10, -1.4, ['#5b4654', '#463f4b', '#33363f'], '#e8c4b4', 5.1, 1.1); });
    rays(c, -1.5, -7.5, 9, .32, 13, .5 + .25 * Math.exp(-since(t)), '255,214,150'); puff(c, 0, 0, 7, 4.6, '#c98a70', .5);
    const F2 = (x: number) => 3 + Math.sin(x * .7) * .06; bake(v, 'ep-cg', -10, 2.1, 20, 3.6, u => land(u, -10, 10, F2, 5.6, { rock: '#2b2a33', lit: '#4a3a44', dark: '#141b20', moss: '#8a5560', mossLit: '#d08a80' }, 12, .7));
    drawGrumble(c, { x: -4.6, y: -2.7, w: 8.4, h: 5.75, mood: 0, t: 9, reach: 0 }, { ...rc(s, t, 3), calm: true }, { happy: true });
    puff(c, 3.4, 2.4, 2.6, 1, '#1e1418', .5); const stir = swell(T, 4.4, 5, 5.8, 6.6), yawn = spring(T, 6.4, 1) * 0;
    pup(c, -4.3, 3.02, 1.02, '#9a5263', '#54222f', t, 0, 1); pup(c, 2.5, 3.05, 1.15, '#b46a5c', '#6b2f2c', t + 1, 0, -1); pup(c, 4.35, 3.05, .92, '#7d6a86', '#40334a', t + 2.3, stir, -1); pup(c, 3.2, 2.02, .74, '#c98a5c', '#7d4c2a', t + 3.4, yawn, 1); pup(c, -.4, -2.32 + Math.sin(t * 1.1) * -.1, .6, '#8d6f6a', '#4a3434', t + .6, 0, -1);
    // its tail goes round all of them
    c.lineCap = 'round'; for (const [w, col] of [[.72, '#3a121b'], [.6, '#6b2836']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-5, 3.05); c.bezierCurveTo(-3.4, 3.75, 2.4, 3.75, 5.2, 3.2 + Math.sin(t * .8) * .06); c.stroke(); } c.strokeStyle = '#7d3040'; c.lineWidth = .05; for (let i = 0; i < 16; i++) { const x = -4 + i * .55; c.beginPath(); c.moveTo(x, 3.36 + hash(i) * .16); c.lineTo(x + .12, 3.44 + hash(i) * .16); c.stroke(); }
    if (!s.calm) for (let i = 0; i < 9; i++) { const k = (T * .06 + hash(i * 3)) % 1; puff(c, -5 + hash(i * 7) * 10 + Math.sin(T * .5 + i) * .3, 3 - k * 6, .07, .07, '#ffdf8c', Math.sin(k * Math.PI)); }
    for (const r of RING) if (t > r + 1.2 && t < r + 6) ring(c, -1.5, -9, t - r - 1.2, 3.6, 15, '#ffe0b0', .06, .6);
    if (sw) c.restore();
  });
}

// ---- 4. supper --------------------------------------------------------------------------
function bowl(c: Stage['c'], x: number, y: number, s: number, col: string, t: number, calm: boolean) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#5a3320'; c.beginPath(); c.ellipse(0, -.2, .3, .08, 0, 0, 7); c.fill(); c.fillStyle = '#ffcf80'; c.beginPath(); c.ellipse(0, -.2, .25, .055, 0, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(-.31, -.2); c.quadraticCurveTo(-.24, .1, 0, .1); c.quadraticCurveTo(.24, .1, .31, -.2); c.quadraticCurveTo(0, -.08, -.31, -.2); c.fill(); c.strokeStyle = '#fffbe8'; c.lineWidth = .045; for (const m of [-.08, .1]) { c.globalAlpha = .5; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(m + Math.sin(i * .9 + (calm ? 0 : t * 2) + m * 20) * .05, -.32 - i * .06); c.stroke(); } c.restore(); }
function supper(s: Stage, t: number, sw: boolean) {
  const { c } = s, T = t - 33.6, toast = swell(T, 8.4, 8.9, 10.6, 11.2), G = (x: number) => 3.1 + .04 * Math.sin(x);
  camera(s, 0, .25, mix(1.02, 1.16, over(T, 0, 11)), v => {
    if (sw) { c.save(); c.scale(-1, 1); }
    goldSky(v, 1); stars(c, -8, -4.6, 16, 3, 40, t, .8); puff(c, 0, 1.4, 9, 4.4, '#ffc98a', .7); bake(v, 'ep-d', -9.5, -5, 19, 10, u => ranges(u, -9.5, 9.5, .1, ['#4f8a7e', '#2f6e68', '#1e5753'], '#ffd9a0', 11.4, .8), .7);
    bellGold(c, 0, -3.1, .56, 0, 0, .3); c.strokeStyle = '#7a5530'; c.lineWidth = .14; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(m * 1.05, .4); c.quadraticCurveTo(m * 1.05, -2.6, 0, -3.14); c.stroke(); }
    bake(v, 'ep-dg', -9.5, 2.2, 19, 3.4, u => land(u, -9.5, 9.5, G, 5.4, EARTH, 6));
    c.strokeStyle = COL.wood; c.lineWidth = .15; for (const x of [-7.3, -2.6, 2.6, 7.3]) { c.beginPath(); c.moveTo(x, 3); c.lineTo(x, -1.7 - (Math.abs(x) < 3 ? .35 : 0)); c.stroke(); disc(c, x, -1.76 - (Math.abs(x) < 3 ? .35 : 0), .12, COL.yellow); }
    lanterns(c, -7.3, -1.7, -2.6, -2.05, .5, 6, t, s.calm); lanterns(c, -2.6, -2.05, 2.6, -2.05, .55, 6, t + 2, s.calm); lanterns(c, 2.6, -2.05, 7.3, -1.7, .5, 6, t + 4, s.calm);
    const chat = (i: number) => (T * .9 + i * 1.37) % 4.2, sit = 2.3;
    // everyone behind the cloth, one of each, side by side
    const row: ['v' | 'l', number, number, 1 | -1][] = [['v', 0, -6.1, 1], ['l', 0, -4.9, -1], ['v', 1, -3.7, 1], ['l', 1, -2.5, -1], ['l', 3, 2.55, 1], ['v', 4, 3.75, -1], ['l', 4, 4.9, 1], ['v', 2, 6.05, -1]];
    row.forEach(([k, i, x, f], n) => { const u = chat(n), bob = Math.sin(t * 1.6 + n) * .02, y = sit + bob - toast * .12; if (k === 'v') velu(c, pose('pom', x, y, { face: f, aim: -toast * .7, acting: u < .5 || toast > .5 ? 1 : 0, tilt: Math.sin(t * .9 + n) * .05 }), VELU[i], rc(s, t), { seed: n }); else lamp(c, pose('wick', x, y + .25, { face: f, aim: -toast * .4, tilt: Math.sin(t * .8 + n) * .05 }), LAMPS[i], rc(s, t), { seed: n, shut: toast > .3 ? (t * 2.2 + n * .3) % 1 < .3 : undefined }); });
    drawPom(c, pose('pom', -.62, sit - toast * .12, { aim: -toast * .8, acting: toast > .5 ? 1 : 0, tilt: Math.sin(t) * .04 }), rc(s, t)); wickHalo(c, .75, sit + .2); drawWick(c, pose('wick', .75, sit + .2 - toast * .1, { face: -1, aim: .1 - toast * .4, tilt: Math.sin(t * .9) * .04, acting: toast > .5 && (t * 2) % 1 < .3 ? 1 : 0 }), rc(s, t));
    // the cloth: one half in waves, one half in suns, sewn together
    const X = 7, hem = (x: number) => 2.62 + Math.abs(Math.sin(x * 1.9)) * .16; c.fillStyle = '#e8d9b4'; c.beginPath(); c.moveTo(-X, 1.86); c.lineTo(X, 1.86); for (let x = X; x >= -X; x -= .12) c.lineTo(x, hem(x)); c.closePath(); c.fill(); const sh = c.createLinearGradient(0, 1.8, 0, 2.8); sh.addColorStop(0, 'rgba(255,255,240,.55)'); sh.addColorStop(.25, 'rgba(255,255,240,0)'); sh.addColorStop(1, 'rgba(138,90,37,.4)'); c.fillStyle = sh; c.fill(); c.fillStyle = '#fff6dc'; rr(c, -X - .1, 1.74, X * 2 + .2, .2, .1); c.fill();
    c.lineWidth = .07; c.strokeStyle = '#3b958a'; c.beginPath(); for (let x = -X + .15; x < -.1; x += .08) c.lineTo(x, 2.3 + Math.sin(x * 7) * .07); c.stroke(); c.strokeStyle = COL.amber; for (let x = .5; x < X; x += .72) { disc(c, x, 2.3, .07, COL.amber); for (let i = 0; i < 6; i++) { const m = i * Math.PI / 3; c.lineWidth = .045; c.beginPath(); c.moveTo(x + Math.cos(m) * .12, 2.3 + Math.sin(m) * .12); c.lineTo(x + Math.cos(m) * .18, 2.3 + Math.sin(m) * .18); c.stroke(); } } c.setLineDash([.1, .08]); c.strokeStyle = COL.coral; c.lineWidth = .05; c.beginPath(); c.moveTo(0, 1.95); c.lineTo(0, 2.6); c.stroke(); c.setLineDash([]);
    ['#c9574c', '#3b958a', '#e0a94a', '#c9574c', '#3b958a', '#e0a94a', '#c9574c'].forEach((col, i) => bowl(c, -5.5 + i * 1.83 + (i === 3 ? .3 : 0), 1.72 - toast * .22, 1, col, t + i, s.calm));
    // a bowl goes from one people to the other, hand to hand along the table
    const p = clamp((T - 1.6) / 5.4), hopN = p * 4; bowl(c, mix(-3.4, 3.4, (Math.floor(hopN) + over(hopN % 1, .25, .8)) / 4), 1.7 - Math.sin(over(hopN % 1, .25, .8) * Math.PI) * .34 - toast * .22, 1.12, '#ff8f7d', t, s.calm);
    // the two little ones, round and round
    const lap = (o: number) => { const u = T * 1.55 - o; return { x: Math.sin(u * .55) * 5.6, vx: Math.cos(u * .55) * 4.4 }; }, a = lap(0), b = lap(.62), jump = (o: number) => s.calm ? 0 : Math.max(0, Math.sin(T * 5 + o)) * .16; velu(c, pose('pom', a.x, 3.65 - jump(0), { vx: a.vx, face: a.vx > 0 ? 1 : -1 }), VELU[3], rc(s, t), { seed: 3 }); lamp(c, pose('wick', b.x, 3.68 - jump(2), { vx: b.vx, face: b.vx > 0 ? 1 : -1 }), LAMPS[2], rc(s, t), { seed: 5 });
    if (toast > 0) for (let i = 0; i < 12; i++) { const u = clamp((T - 8.6 - hash(i) * .8) / 2.4), x = -5.6 + i; if (u <= 0) continue; if (i % 2) noteMark(c, x, .5 - u * 2, .07, Math.sin(u * Math.PI)); else blinkMark(c, x, .3 - u * 2, .065, i % 4 === 0, Math.sin(u * Math.PI)); }
    if (sw) c.restore();
  });
}

// ---- 5. friend --------------------------------------------------------------------------
const E0 = 45.4;
function friend(s: Stage, t: number, sw: boolean) {
  const { c } = s, T = t - E0, word = WORDS[12]!, a = Math.sin(t * Math.PI / 4) * (s.calm ? .01 : .035), all = over(T, 11.4, 12.4), pulse = all * (.5 + .5 * Math.sin((T - 12) * 2.1));
  camera(s, 0, mix(.5, -.05, over(T, 0, 6)), mix(1.22, 1, over(T, .5, 12)), v => {
    if (sw) { c.save(); c.scale(-1, 1); }
    fill(v, down(v, [0, '#0f3d47'], [.42, '#2f7474'], [.74, '#d9a878'], [1, '#f0b77e'])); stars(c, -9, -5, 18, 6, 110, s.calm ? 0 : t, 1); puff(c, 0, 1.6, 9, 2.6, '#ffc98a', .7);
    bake(v, 'ep-e', -9.8, -.6, 19.6, 6, u => ranges(u, -9.8, 9.8, 2.1, ['#3c7f78', '#27625f', '#184a4a'], '#ffd9a0', 1.3, .7), .7);
    // both villages, lit, across the fog
    for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * (2.8 + hash(i * 3) * 5.6), y = 2.75 + hash(i * 5) * .8; puff(c, x, y, .3, .3, '#ffdf8c', .55 + .2 * Math.sin(t + i)); disc(c, x, y, .035, '#fff6d8'); } for (let i = 0; i < 4; i++) puff(c, -7 + i * 4.6 + Math.sin(t * .2 + i) * .6, 3.1 + (i % 2) * .4, 3.4, .55, '#ffe9c8', .4);
    const L = (x: number) => 3 + .05 * x * x * (Math.abs(x) > 2.4 ? 1.6 : .4) + .03 * Math.sin(x * 3); bake(v, 'ep-eg', -5, 2, 10, 3.6, u => land(u, -4.9, 4.9, L, 5.6, EARTH, 3));
    // the bell keeps the top of the sky
    puff(c, 0, -3.6, 5, 4, '#ffdf8c', .4 + pulse * .2); bellGold(c, 0, -6.6, 2.15, a, 0, .15 + pulse * .3); for (const r of [1, 5, 9, 13]) if (T > r) ring(c, 0, -1.8, T - r, 1.9, 8, '#ffe9b8', .045, .5);
    // Wick behind, Pom in front; whoever holds, holds
    const near = over(T, 2.2, 3.6), wrap = over(T, 4.4, 6.6), rest = over(T, 6, 7.4), z = 1.75, seq = sw ? 'nbnbnbb' : 'bnbnbnb', px = mix(.98, .46, near), wx = mix(-.8, -.42, near), breathe = Math.sin(t * 1.5) * .012;
    c.save(); c.translate(0, L(0)); c.scale(z, z); const at = (i: number) => T - 7.8 - i * .5;
    let singing = false, shut = false; [...seq].forEach((k, i) => { const u = at(i); if (u > -.1 && u < .32) { if (k === 'n') singing = true; else shut = true; } });
    const P = pose('pom', px, 0, { sit: 1, tilt: -.05 - rest * .1 + breathe, aim: -.25 * near - (singing ? .3 : 0), acting: singing ? 1 : 0 }), W = pose('wick', wx, 0, { sit: 1, tilt: .04 + rest * .13 + breathe, aim: -.1 + rest * .12, acting: shut ? 1 : 0 });
    puff(c, wx + .1, -1.15, 1.7, 1.7, '#ffdf8c', shut ? .3 : .55);
    const tail = (part: 0 | 1) => { if (sw || wrap <= 0) return; c.strokeStyle = COL.coralDark; for (let i = 0; i < 2; i++) { const u = clamp(part ? wrap * 2 - 1 : wrap * 2), o = i * .12, len = 1.25; c.lineWidth = .105; c.setLineDash([len * u, 9]); c.beginPath(); if (!part) { c.moveTo(px - .36, -.42 - o); c.bezierCurveTo(px - .75, -.62 - o, wx - .42, -.7 - o, wx - .36, -.4 - o * .7); } else { c.moveTo(wx - .36, -.4 - o * .7); c.bezierCurveTo(wx - .34, -.14 - o * .6, wx + .12, -.13 - o, wx + .46, -.2 - o * 1.1 + Math.sin(t * 1.7) * .015); } if (u > .02) c.stroke(); } c.setLineDash([]); };
    if (sw) { drawWick(c, W, rc(s, t)); drawPom(c, P, rc(s, t)); if (wrap > 0) { const x = wx - .06, y = -.78; c.save(); c.translate(x, y); c.rotate(mix(1.5, .3, wrap)); c.scale(mix(.4, 1, wrap), 1); c.fillStyle = '#f3d9a0'; c.beginPath(); c.moveTo(0, -.07); c.bezierCurveTo(.4, -.3, 1, -.24, 1.42, .18); c.bezierCurveTo(1.02, .44, .4, .4, .02, .22); c.closePath(); c.fill(); c.strokeStyle = '#b98f4a'; c.globalAlpha = .45; c.lineWidth = .02; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(.08, .02 + k * .05); c.quadraticCurveTo(.6, -.1 + k * .12, 1.2, .1 + k * .06); c.stroke(); } c.restore(); } }
    else { tail(0); drawWick(c, W, rc(s, t)); drawPom(c, P, rc(s, t)); tail(1); }
    c.restore();
    // "friend": three notes and four blinks, rising to stand side by side
    let ni = 0, bi = 0; if (sw) { /* read in the same order as spoken once mirrored */ }
    [...seq].forEach((k, i) => { const u = at(i), n = k === 'n' ? word.notes[ni++] : 0, b = k === 'b' ? word.blinks[bi++] : 0; if (u <= 0) return; const f = over(u, 0, 1.9), col = sw ? 6 - i : i, tx = (col - 3) * .62 * (1 - all * .06), ty = -.55 - (n ? (n - 2) * .26 : 0) + Math.sin(t * 1.3 + i * .7) * .045 * (s.calm ? .3 : 1), fx = k === 'n' ? px * z + 1.05 : wx * z + .1, fy = k === 'n' ? .72 : .75, big = 1 + pulse * .13, x = mix(fx, tx, f) + Math.sin(f * Math.PI) * (k === 'n' ? .5 : -.5), y = mix(fy, ty, f); if (k === 'n') noteMark(c, x, y, .145 * big, clamp(u * 5)); else blinkMark(c, x, y, .125 * big, b === 1, clamp(u * 5)); });
    if (all > 0) puff(c, 0, -.55, 3.6, 1.2, '#fff0bd', .22 * all + pulse * .16);
    if (sw) c.restore();
  });
  fill(s, COL.ink, over(T, 16.2, 17.6));
}

function make(id: string, sw: boolean, caption: string): StoryScene {
  const seq = sw ? 'nbnbnbb' : 'bnbnbnb', notes = ['note-low', 'note-high', 'note-mid']; let n = 0;
  return {
    id, length: 63, caption,
    beats: [...RING.filter(r => r < 24).map(t => ({ t, cue: 'bell' })), { t: 1.7, cue: 'join' }, { t: 11, cue: 'footsteps' }, { t: 20.2, cue: 'note-high' }, { t: 20.95, cue: 'blink' }, { t: 21.3, cue: 'blink' }, { t: 21.6, cue: 'little-laugh' }, { t: 25.6, cue: 'bell-soft' }, { t: 28.6, cue: 'bell-soft' }, { t: 27, cue: 'grumble-purr' }, { t: 33.8, cue: 'supper' }, { t: 42.2, cue: 'cheer' }, { t: E0 + 1, cue: 'theme-soft' }, { t: E0 + 5, cue: 'bell-soft' }, { t: E0 + 9, cue: 'bell-soft' }, { t: E0 + 13, cue: 'bell-soft' },
      ...[...seq].map((k, i) => ({ t: E0 + 7.8 + i * .5, cue: k === 'n' ? notes[n++] : 'blink' })), { t: E0 + 12, cue: 'friend' }].sort((a, b) => a.t - b.t),
    draw(c, w, h, t, o) { t = clamp(t, 0, 63); stage(c, w, h, o, s => shots(s, t, [{ at: 0, fade: 0, draw: q => rings(q, t, sw) }, { at: 9.4, fade: .9, draw: q => homeward(q, t, sw) }, { at: 24.6, fade: .9, draw: q => heap(q, t, sw) }, { at: 33.6, fade: .9, draw: q => supper(q, t, sw) }, { at: E0, fade: 1.1, draw: q => friend(q, t, sw) }])); },
  };
}
export const EPILOGUE = make('epilogue', false, 'The bell rings and shines at once; Pom’s people follow its sound and Wick’s people follow its light out of the fog, the Grumble sleeps among its pups, everyone shares supper, and Pom and Wick sit together and say “friend”.');
export const EPILOGUE_SWAPPED = make('epilogue-swapped', true, 'The bell rings and shines once more, seen from the other side; the two peoples meet and share supper, and this time Wick folds a wing round Pom as they say “friend”.');
