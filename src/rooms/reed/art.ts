/** Pictures of this place's things, for Wick's half, and the far scenery of the Reed Beds. */
import { dressPlace } from '../../render/backdrop.ts';
import { COL, HUE, HUE_DARK, defineArt, stillArt, disc, hash, hueMark, mix, type C2, type RC } from '../../render/base.ts';
import { reedCurve } from './kinds.ts';

// ---- far scenery -------------------------------------------------------------------------
/** One tall reed with a seed head, leaning gently. */
function stalk(c: C2, x: number, y: number, h: number, lean: number, w: number, col: string, head: string | null) {
  const tx = x + lean, ty = y - h;
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * .1, y - h * .6, tx, ty); c.stroke();
  if (head) { c.save(); c.translate(tx, ty); c.rotate(lean / h * 1.6); c.strokeStyle = head; c.lineWidth = w * 3.6; c.beginPath(); c.moveTo(0, h * .02); c.lineTo(0, h * .15); c.stroke(); c.lineWidth = w * .8; c.beginPath(); c.moveTo(0, 0); c.lineTo(lean * .06, -h * .05); c.stroke(); c.restore(); }
}
function blade(c: C2, x: number, y: number, h: number, lean: number, w: number, col: string) { c.fillStyle = col; c.beginPath(); bladeTo(c, x, y, h, lean, w); c.fill(); }
function bladeTo(c: C2, x: number, y: number, h: number, lean: number, w: number) {
  c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .6 + lean * .15, y - h * .7, x + lean, y - h); c.quadraticCurveTo(x + w * 1.4 + lean * .3, y - h * .6, x + w, y);
}
function heronShape(c: C2, x: number, y: number, s: number, col: string, face = 1) {
  c.save(); c.translate(x, y); c.scale(s * face, s); c.fillStyle = c.strokeStyle = col; c.lineCap = c.lineJoin = 'round';
  c.lineWidth = .05; c.beginPath(); c.moveTo(-.05, 0); c.lineTo(-.02, -.7); c.lineTo(-.08, -1.3); c.moveTo(.14, -.72); c.lineTo(.3, -.98); c.lineTo(.06, -1.3); c.stroke();
  c.beginPath(); c.moveTo(-1, -1.02); c.quadraticCurveTo(-.5, -1.85, .16, -1.85); c.quadraticCurveTo(.5, -1.7, .32, -1.4); c.quadraticCurveTo(0, -1.12, -1, -1.02); c.fill();
  c.lineWidth = .17; c.beginPath(); c.moveTo(.24, -1.66); c.bezierCurveTo(.72, -1.95, .06, -2.4, .38, -2.82); c.stroke();
  c.beginPath(); c.ellipse(.46, -2.86, .2, .13, .1, 0, 7); c.fill(); c.beginPath(); c.moveTo(.58, -2.95); c.lineTo(1.24, -2.76); c.lineTo(.58, -2.78); c.fill();
  c.lineWidth = .045; c.beginPath(); c.moveTo(.36, -2.94); c.quadraticCurveTo(.02, -3.04, -.2, -2.84); c.stroke();
  c.restore();
}
dressPlace(1, (c, layer, w, h, pal, ground) => {
  c.lineCap = 'round';
  if (layer === 0) {                                                  // soft buttes behind a hazy stand of reeds
    c.fillStyle = pal.hills[0]; for (let i = 0; i < w / 9 + 1; i++) { const x = i * 9 + hash(i * 3) * 4, g = ground(x), t = g - 2 - hash(i * 7) * 2.6, s = 1.6 + hash(i) * 1.6; c.beginPath(); c.moveTo(x - s * 1.7, g + 2); c.bezierCurveTo(x - s, g - .6, x - s * 1.1, t, x - s * .7, t); c.lineTo(x + s * .7, t + .15); c.bezierCurveTo(x + s * 1.1, t + .2, x + s, g - .6, x + s * 1.8, g + 2); c.fill(); }
    for (let i = 0; i < w * 3; i++) { const x = hash(i * 1.9) * w, g = ground(x) + .6; c.globalAlpha = .8; stalk(c, x, g, 1.2 + hash(i * 5) * 2.2, (hash(i * 2) - .3) * .7, .035, pal.hills[0], hash(i) > .5 ? pal.hills[1] : null); }
    c.globalAlpha = 1;
  }
  if (layer === 1) {
    for (let i = 0; i < w * 4.5; i++) { const x = hash(i * 1.7) * w, k = .55 + .45 * Math.sin(x * .8 + 1), g = ground(x) + 1, H = (2 + hash(i * 5) * 4.2) * k; if (i % 3) blade(c, x, g, H, (hash(i * 2) - .35) * 1.3, .07, pal.hills[1]); else stalk(c, x, g, H * 1.1, (hash(i * 2) - .3) * .8, .055, pal.hills[1], pal.hills[2]); }
    for (let i = 0; i < w / 13; i++) { const x = 4 + i * 13 + hash(i * 9) * 5; heronShape(c, x, ground(x) + .3, 1.5 + hash(i) * .5, '#2b6652', hash(i * 4) > .5 ? 1 : -1); }
    if (w > 6) { c.strokeStyle = pal.hills[2]; c.lineWidth = .07; for (let i = 0; i < 5; i++) { const x = w * (.3 + i * .05) + hash(i) * 2, y = 1.9 + hash(i * 3) * 1.6, s = .24 + hash(i * 7) * .14; c.beginPath(); c.moveTo(x - s * 1.6, y - s * .5); c.quadraticCurveTo(x - s * .7, y - s * 1.1, x, y); c.quadraticCurveTo(x + s * .7, y - s * 1.1, x + s * 1.6, y - s * .5); c.stroke(); } }
  }
  if (layer === 2) {                                                  // bright water between dark stands
    const g = c.createLinearGradient(0, h * .72, 0, h); g.addColorStop(0, 'rgba(214,226,150,.5)'); g.addColorStop(1, 'rgba(120,180,140,.15)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + .5; x += .5) c.lineTo(x, ground(x) + 1.5 + Math.sin(x * .6) * .12); c.lineTo(w, h); c.fill();
    c.strokeStyle = '#f3eeb4'; for (let i = 0; i < w * 1.6; i++) { const x = hash(i * 2.3) * w, y = ground(x) + 1.8 + hash(i * 3.1) * 3, l = .3 + hash(i) * 1.6; c.globalAlpha = .12 + hash(i * 5) * .3; c.lineWidth = .04 + hash(i * 4) * .04; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); } c.globalAlpha = 1;
    for (let i = 0; i < w * 3.2; i++) { const x = hash(i * 1.3) * w, k = Math.max(0, Math.sin(x * .55 + 2.2)); if (k < .22) continue; const gy = ground(x) + 2.2 + hash(i) * .6, H = (2 + hash(i * 5) * 5.5) * k; if (i % 4) blade(c, x, gy, H, (hash(i * 2) - .35) * 1.6, .1, pal.hills[2]); else stalk(c, x, gy, H * 1.15, (hash(i * 2) - .3), .075, pal.hills[2], '#1c4a40'); }
  }
});

// ---- helpers -----------------------------------------------------------------------------
const sway = (r: RC, x: number, k = 1) => r.calm ? 0 : (Math.sin(r.t * 1.1 + x * .45) * .6 + Math.sin(r.t * 2.3 + x * 1.3) * .25) * k;
const GRASS = ['#4c7b4a', '#6d9450', '#8fae58', '#3a6646'];

/** A fallen petal: coral, cream or gold. */
function petal(c: C2, x: number, y: number, s: number, a: number, i: number) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(a) * .5); c.fillStyle = [HUE.coral, HUE.cream, '#f0b46a'][i % 3]; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * .9, s, -s * .1); c.quadraticCurveTo(0, s * .7, -s, 0); c.fill(); c.restore();
}
function reedsAt(c: C2, v: any, r: RC, cols: string[], heads: string, dense: number) {
  c.lineCap = 'round'; const K = cols.length;                          // one path per colour, and nothing for what is out of sight
  for (let k = 0; k <= K; k++) { if (k < K) { c.beginPath(); c.fillStyle = cols[k]; } for (let i = 0; i < v.w * dense; i++) {
    if (k < K ? i % 4 === 0 || i % K !== k : i % 4) continue;
    const h0 = hash(i * 3.7 + v.seed), x = v.x + hash(i * 1.9 + v.seed * 3) * v.w; if (x < (r.from ?? -1e9) - 2 || x > (r.to ?? 1e9) + 2) continue; const H = v.h * (.45 + h0 * .55) * (1 - .35 * Math.abs((x - v.x) / v.w - .5) * 2), l = (hash(i * 5.3 + v.seed) - .4) * H * .28 + sway(r, x, H * .05);
    if (k < K) bladeTo(c, x, v.y + v.h + .1, H, l, .06 + h0 * .06); else stalk(c, x, v.y + v.h + .1, H * 1.05, l * .7, .06, cols[(i >> 2) % cols.length], heads);
  } if (k < K) c.fill(); }
}

stillArt('boardwalk', 'budSign', 'tussock');
defineArt({
  pool: {
    z: 8,
    draw(c, v, r) {
      const { x, y, w, h } = v, a = x - .25, b = x + w + .25, t = r.calm ? 0 : r.t;
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(122,170,112,.82)'); g.addColorStop(.18, 'rgba(52,112,92,.9)'); g.addColorStop(1, 'rgba(10,46,42,.97)');
      c.beginPath(); c.moveTo(a, y + h + 1); c.lineTo(a, y); for (let k = a; k < b; k += .25) c.lineTo(k, y + Math.sin(k * 2.1 + t * 1.6) * .045); c.lineTo(b, y); c.lineTo(b, y + h + 1); c.fillStyle = g; c.fill();
      c.lineCap = 'round'; c.strokeStyle = '#eef0b8';
      c.globalAlpha = .75; c.lineWidth = .06; c.beginPath(); for (let k = a; k <= b; k += .25) c.lineTo(k, y + Math.sin(k * 2.1 + t * 1.6) * .045); c.stroke();
      for (let i = 0; i < w * 2.2; i++) { const d = .25 + hash(i * 3.3 + x) * Math.min(2.6, h - .4), l = .25 + hash(i * 7.7) * .9, px = a + ((hash(i * 1.7 + x) * w + Math.sin(t * .35 + i) * .35 + w) % w); c.globalAlpha = (.42 - d * .12) * (.6 + .4 * Math.sin(t * 1.3 + i * 2)); if (c.globalAlpha <= .02) continue; c.lineWidth = .045; c.beginPath(); c.moveTo(Math.max(a, px - l / 2), y + d); c.lineTo(Math.min(b, px + l / 2), y + d); c.stroke(); }
      c.globalAlpha = 1;
    },
  },
  backReeds: { z: -3, draw: (c, v, r) => { c.globalAlpha = .9; reedsAt(c, v, r, ['#3f7350', '#578454', '#2f6048'], '#4a4a2c', 5); } },
  frontReeds: { z: 14, draw: (c, v, r) => reedsAt(c, v, r, ['#0f3a30', '#14463a', '#0b3029'], '#0d2f28', 4) },
  reedClump: {
    z: 1, glow: v => v.lit ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: 2.4 } : null,
    draw(c, v, r) {
      const known = v.coral !== undefined, hue = v.coral ? 'coral' : 'yellow', up = 1 - v.bend, sh = v.wake && !r.calm ? Math.sin(r.t * 30) * .03 : 0;
      const s = (sway(r, v.rx, .16) + sh) * up, q = reedCurve(v as any); q[4] += s; q[2] += s * .3; c.lineCap = 'round';
      const cols = known ? v.coral ? ['#7a6a48', '#9a7650', '#b98663'] : ['#7f9c4c', '#a5b557', '#c9c867'] : GRASS, N = v.spring ? 13 : 11;
      for (let i = 0; i < N; i++) {                                    // stalks fan out when upright and pack into a mat when bowed
        const f = (i + .5) / N - .5, rx = f * .7, fan = f * mix(.25, 1.7, up), dy = mix(.06 + (i % 3) * .11, 0, up), len = 1 - hash(i * 3 + v.seed) * .18;
        const tx = mix(q[0], q[4], len) + fan * up, ty = mix(q[1] - 1.2, q[5], len) + dy;
        c.strokeStyle = cols[i % cols.length]; c.lineWidth = mix(.17, .1, up); c.beginPath(); c.moveTo(q[0] + rx, q[1]); c.quadraticCurveTo(q[2] + rx * .8 + fan * .3 * up, q[3] + dy, tx, ty); c.stroke();
        const ang = Math.atan2(ty - q[3], tx - q[2]), hl = .5 + hash(i + v.seed) * .3;
        c.save(); c.translate(tx, ty); c.rotate(ang);
        if (v.jumpy && i % 3 === 0) { c.strokeStyle = known ? v.coral ? HUE.coral : HUE.yellow : '#9fb866'; c.lineWidth = .11; c.beginPath(); const D = v.dir * (i % 2 ? 1 : -1); for (let k = 0; k <= 12; k++) { const a = k * .55, R = .32 * (1 - k / 15); c.lineTo(hl + Math.sin(a) * R, D * (.32 - Math.cos(a) * R)); } c.stroke(); }
        if (known && v.coral) { c.strokeStyle = i % 2 ? HUE.coral : HUE_DARK.coral; c.lineWidth = .15; c.beginPath(); c.moveTo(-.1, 0); c.quadraticCurveTo(hl * .7, -.06, hl, (i % 2 ? .3 : -.3)); c.stroke(); c.fillStyle = COL.cream; c.beginPath(); c.moveTo(hl - .04, (i % 2 ? .18 : -.18)); c.lineTo(hl + .14, (i % 2 ? .44 : -.44)); c.lineTo(hl + .06, (i % 2 ? .16 : -.16)); c.fill(); }
        else { c.fillStyle = known ? i % 2 ? HUE.yellow : HUE_DARK.yellow : i % 2 ? '#5f6d3f' : '#4d5c3a'; c.beginPath(); c.ellipse(hl * .4, 0, hl * .62, .11, 0, 0, 7); c.fill(); }
        c.restore();
      }
      if (known) {                                                     // a painted tag keeps colour from being the only cue
        const mx = mix(q[2], q[4], .12) + (v.bend > .5 ? v.dir * v.len * .42 : v.dir * .14), my = mix(q[3], v.ry + .16, v.bend);
        disc(c, mx, my, .36, COL.deep); disc(c, mx, my, .29, HUE[hue]); hueMark(c, hue, mx, my, .24, 'rgba(7,48,47,.8)');
      } else { c.strokeStyle = '#35523a'; c.lineWidth = .12; const mx = mix(q[0], q[2], .8), my = mix(q[1], q[3], .8); c.beginPath(); c.moveTo(mx - .3, my); c.lineTo(mx + .3, my); c.stroke(); }
      if (v.warm) { c.globalAlpha = .75; for (let i = 0; i < 6; i++) { const k = r.calm ? i / 6 : (r.t * .5 + i / 6) % 1; c.globalAlpha = .8 * (1 - k); disc(c, v.rx + v.dir * v.len * (.12 + ((i * .37) % .8)), v.ry - .1 - k * .9, .07, '#ffe9a6'); } c.globalAlpha = 1; }
      if (v.bend > .02 && v.bend < .98 && !r.calm) { c.strokeStyle = '#eef0b8'; c.globalAlpha = .35; c.lineWidth = .05; c.beginPath(); c.arc(v.rx, v.ry, v.len * .92, v.dir > 0 ? -(up) * 1.45 - .3 : Math.PI + up * 1.45, v.dir > 0 ? -(up) * 1.45 : Math.PI + up * 1.45 + .3); c.stroke(); }
    },
  },
  brook: {
    z: 8,
    draw(c, v, r) {
      const { x, y, w } = v, t = r.calm ? 0 : r.t, d = v.flow, h = .62;
      c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y); for (let k = 0; k <= w * 4; k++) c.lineTo(x + k / 4, y + Math.sin(k * .8 - t * 3 * d) * .035); c.lineTo(x + w, y + h); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(140,186,122,.92)'); g.addColorStop(1, 'rgba(40,98,84,.95)'); c.fillStyle = g; c.fill();
      c.lineCap = 'round'; c.strokeStyle = '#eef0b8'; c.lineWidth = .05;
      for (let i = 0; i < 9; i++) { const f = (((hash(i * 3 + v.seed) + t * .09 * d * (1 + i % 3 * .3)) % 1) + 1) % 1, px = x + f * w, l = .5 + hash(i) * .6; c.globalAlpha = .5 * Math.sin(f * Math.PI); c.beginPath(); c.moveTo(px, y + .12 + hash(i * 5) * .36); c.lineTo(Math.max(x, Math.min(x + w, px - d * l)), y + .12 + hash(i * 5) * .36); c.stroke(); }
      for (let i = 0; i < 8; i++) { const f = (((i / 8 + t * .11 * d + hash(i + v.seed) * .06) % 1) + 1) % 1; c.globalAlpha = Math.min(1, Math.sin(f * Math.PI) * 4); petal(c, x + f * w, y - .02 + Math.sin(t * 3 + i * 2) * .03, .17, d > 0 ? 0 : Math.PI, i); }
      const ex = d > 0 ? x + w : x; c.strokeStyle = '#eef0b8'; for (let i = 0; i < 7; i++) { c.globalAlpha = .5; c.lineWidth = .07; const f = (t * 1.6 + i / 7) % 1; c.beginPath(); c.moveTo(ex + d * (.05 + f * .3), y + .1 + f * f * 1.1); c.lineTo(ex + d * (.1 + f * .36), y + .28 + f * f * 1.3); c.stroke(); } c.globalAlpha = 1;
    },
  },
  spill: {
    z: 9,
    draw(c, v, r) {
      const { x, y, w, h } = v, t = r.calm ? 0 : r.t; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w * .9, y, x + w, y + h); c.lineTo(x + .1, y + h); c.closePath(); c.fillStyle = 'rgba(176,206,140,.85)'; c.fill();
      c.lineCap = 'round'; c.strokeStyle = '#f6f4cf'; for (let i = 0; i < 12; i++) { const f = (t * .9 + hash(i)) % 1, k = .15 + hash(i * 3) * .8; c.globalAlpha = .55; c.lineWidth = .06; const px = x + w * k * Math.sqrt(.25 + f * .75), py = y + .1 + f * f * h * .9; c.beginPath(); c.moveTo(px, py); c.lineTo(px + .06, py + .4); c.stroke(); }
      for (let i = 0; i < 9; i++) { c.globalAlpha = .4; disc(c, x + hash(i) * w * 1.6, y + h - .06 - Math.abs(Math.sin(t * 2 + i * 1.7)) * .3, .1 + hash(i * 5) * .16, '#f6f4cf'); } c.globalAlpha = 1;
    },
  },
  whirl: {
    z: 9, glow: v => v.lit ? { x: v.x + v.w / 2, y: v.y, r: 1.6 } : null,
    draw(c, v, r) {
      if (!v.lit) return; const t = r.calm ? .4 : r.t, cx = v.x + v.w / 2, cy = v.y + .2;
      c.lineCap = 'round'; c.strokeStyle = '#f6f4cf'; for (let k = 0; k < 3; k++) { c.globalAlpha = .8 - k * .18; c.lineWidth = .075; c.beginPath(); c.ellipse(cx, cy, v.w * (.18 + k * .17), .07 + k * .07, 0, t * -3 + k, t * -3 + k + 4.4); c.stroke(); } c.globalAlpha = 1;
      for (let i = 0; i < 6; i++) { const a = -t * 2.4 + i * 1.05, q = v.w * (.3 + (i % 3) * .1); petal(c, cx + Math.cos(a) * q, cy + Math.sin(a) * .17, .15, a, i); }
    },
  },
  leafBoat: {
    z: 7,
    draw(c, v, r) {
      const { x, y, w } = v, t = r.calm ? 0 : r.t, a = Math.sin(t * 1.4 + x * .1) * .012 + (v.wob ? Math.sin(v.wob * 16) * .05 * v.wob : 0);
      c.save(); c.translate(x + w / 2, y); c.rotate(a); c.translate(-w / 2, 0); c.lineCap = 'round';
      c.beginPath(); c.moveTo(-.25, -.42); c.quadraticCurveTo(w * .12, .02, w * .5, 0); c.quadraticCurveTo(w * .88, .02, w + .35, -.5); c.quadraticCurveTo(w * .97, .34, w * .5, .5); c.quadraticCurveTo(w * .03, .36, -.25, -.42); c.fillStyle = v.big ? '#b9c354' : '#a5b84f'; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(40,82,44,.45)'; c.fillRect(-1, .2, w + 2, 1); c.strokeStyle = '#6f8f42'; c.lineWidth = .05; for (let i = 1; i < w * 2; i++) { c.beginPath(); c.moveTo(i / 2, .04); c.quadraticCurveTo(i / 2 + .12, .2, i / 2 + .4, .5); c.stroke(); } c.restore();
      c.strokeStyle = '#e4e48c'; c.lineWidth = .07; c.beginPath(); c.moveTo(-.25, -.42); c.quadraticCurveTo(w * .12, .02, w * .5, 0); c.quadraticCurveTo(w * .88, .02, w + .35, -.5); c.stroke();
      c.strokeStyle = '#7a8f3c'; c.lineWidth = .1; c.beginPath(); c.moveTo(-.22, -.4); c.quadraticCurveTo(-.5, -.6, -.42, v.big ? -1.2 : -.9); c.stroke();
      if (v.big) { disc(c, -.42, -1.35, .2, HUE.yellow); disc(c, -.42, -1.35, .1, '#fffbe8'); }
      c.restore();
    },
  },
  songPod: {
    z: 3, glow: v => v.ripe ? { x: v.x + v.w / 2, y: v.y + .7, r: 2 } : null,
    draw(c, v, r) {
      if (v.gone > 0) { c.save(); c.globalAlpha = Math.min(1, v.gone); for (let i = 0; i < 7; i++) { const k = 2.4 - v.gone, a = i * .9; petal(c, v.x + .9 + Math.cos(a) * k * .9, 8.4 + Math.sin(a) * k * .5 + k * k * .5, .2, a + k * 3, i); } c.restore(); stem(c, v.x + v.w / 2, v.y + 1.3, .3 + (2.4 - v.gone) * .3); return; }
      lantern(c, v, r, v.ripe === undefined ? '#7d9a55' : v.ripe ? '#f0a45c' : '#8cbf5a', v.ripe === undefined ? '#55713f' : v.ripe ? '#c96f4a' : '#4f8447', 1.35, v.swell ? .1 : 0, v.squash);
      if (v.ripe !== undefined) { const x = v.x + v.w / 2, y = v.y + .68; c.fillStyle = c.strokeStyle = 'rgba(7,48,47,.75)'; if (v.ripe) disc(c, x, y, .2, 'rgba(120,40,30,.75)'); else { c.lineWidth = .08; c.lineCap = 'round'; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x - .2, y - .2 * k); c.lineTo(x + .2, y + .2 * k); c.stroke(); } } }
    },
  },
  sunPod: {
    z: 3, glow: v => v.warm > 0 ? { x: v.x + v.w / 2, y: v.y + .7, r: 1.5 + v.warm * 1.6 } : null,
    draw(c, v, r) {
      const s = v.sunny, k = v.warm;
      lantern(c, v, r, s === undefined ? '#8b9c6c' : s ? '#ffd676' : '#7fc9b4', s === undefined ? '#5b6f50' : s ? '#d99a45' : '#3f8c7c', 1.4, k * .14, v.tired * .3);
      const x = v.x + v.w / 2, y = v.y + .7; if (s !== undefined) hueMark(c, s ? 'yellow' : 'teal', x, y, .38, s ? 'rgba(110,60,20,.85)' : 'rgba(7,48,47,.8)');
      if (k > .2 && !r.calm) for (let i = 0; i < 5; i++) { const f = (r.t * .7 + i / 5) % 1; c.globalAlpha = (1 - f) * k * .7; disc(c, x + Math.sin(i * 2.4) * .9, y + 1 + f * 1.2, .06 + .05 * (1 - f), HUE.yellow); } c.globalAlpha = 1;
    },
  },
  boardwalk: {
    z: 2,
    draw(c, v) {
      const { x, y, w, h } = v; c.lineCap = 'round'; c.strokeStyle = '#6b5a2c'; c.lineWidth = .14; for (let k = 1; k < w; k += 3.1) { c.beginPath(); c.moveTo(x + k, y + .2); c.lineTo(x + k + .25, y - .9); c.stroke(); c.beginPath(); c.moveTo(x + k - .5, y + .3); c.quadraticCurveTo(x + k, y + 1.1, x + k + .6, y + .3); c.stroke(); }
      for (let i = 0; i < w * 2.6; i++) { const px = x + i / 2.6; c.fillStyle = ['#a9a34e', '#bdb65c', '#97924a'][i % 3]; c.beginPath(); c.roundRect(px + .02, y + hash(i) * .03, .35, h + hash(i * 3) * .1, .08); c.fill(); }
      c.strokeStyle = '#e9e79a'; c.lineWidth = .06; c.beginPath(); c.moveTo(x + .05, y + .02); c.lineTo(x + w - .05, y + .02); c.stroke();
      c.strokeStyle = '#7b6a34'; c.lineWidth = .06; for (const o of [.13, .26]) { c.beginPath(); c.moveTo(x, y + o); c.lineTo(x + w, y + o); c.stroke(); }
    },
  },
  puffBoat: {
    z: 2, glow: v => ({ x: v.x + v.w / 2, y: v.y - 2.4, r: 3 }),
    draw(c, v, r) {
      const t = r.calm ? 0 : r.t, m = v.w / 2, sw = Math.sin(t * .9) * .05 + (v.wob ? Math.sin(v.wob * 15) * .08 * v.wob : 0), R = 1.75 + (v.swell ? .16 : 0) + Math.sin(t * 1.6) * .04;
      c.save(); c.translate(v.x + m, v.y); c.rotate(sw); c.lineCap = 'round'; const top = -3.1;
      c.strokeStyle = '#8f8a4a'; c.lineWidth = .06; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * (m - .1), -.1); c.quadraticCurveTo(k * m * .8, -1.6, 0, top); c.stroke(); } c.lineWidth = .13; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.12, -1.6, 0, top); c.stroke();
      disc(c, 0, top, R, 'rgba(255,248,214,.16)'); disc(c, 0, top, R * .7, 'rgba(255,248,214,.16)');
      for (let i = 0; i < 46; i++) { const a = i * 2.4, q = R * (.55 + .45 * Math.sqrt((i + 1) / 46)), x = Math.cos(a) * q, y = top + Math.sin(a) * q; c.strokeStyle = 'rgba(255,250,224,.5)'; c.lineWidth = .03; c.beginPath(); c.moveTo(Math.cos(a) * .2, top + Math.sin(a) * .2); c.lineTo(x, y); c.stroke(); c.strokeStyle = 'rgba(255,250,224,.9)'; c.lineWidth = .035; for (const d of [-.5, 0, .5]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + d) * .24, y + Math.sin(a + d) * .24); c.stroke(); } }
      disc(c, 0, top, .24, '#a98a45');
      c.beginPath(); c.moveTo(-m - .2, -.3); c.quadraticCurveTo(-m * .7, 0, 0, 0); c.quadraticCurveTo(m * .7, 0, m + .2, -.3); c.quadraticCurveTo(m * .8, .62, 0, .66); c.quadraticCurveTo(-m * .8, .62, -m - .2, -.3); c.fillStyle = '#c49a52'; c.fill(); c.save(); c.clip(); c.strokeStyle = '#8a6630'; c.lineWidth = .05; for (let i = -9; i < 10; i++) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(i * .28, -.4); c.lineTo(i * .28 + d * .7, .8); c.stroke(); } c.restore();
      c.strokeStyle = '#f0d596'; c.lineWidth = .08; c.beginPath(); c.moveTo(-m - .2, -.3); c.quadraticCurveTo(-m * .7, 0, 0, 0); c.quadraticCurveTo(m * .7, 0, m + .2, -.3); c.stroke();
      c.restore();
    },
  },
  windBand: {
    z: -2,
    draw(c, v, r) {
      const t = r.calm ? .6 : r.t, d = v.dir; c.lineCap = 'round'; c.beginPath(); c.rect(v.x - .5, v.y - .4, v.w + 1, v.h + .8); c.clip();
      for (let i = 0; i < 4; i++) {                                    // curling strokes that end in a hook, pointing downwind
        const f = (((hash(v.seed * 5 + i) + t * .16 * d) % 1) + 1) % 1, x = v.x + f * v.w, y = v.y + .45 + i * .62, L = 1.5, a = Math.sin(f * Math.PI);
        c.globalAlpha = a * .8; c.strokeStyle = d > 0 ? '#fbf8d6' : '#ffb29c'; c.lineWidth = .1; c.beginPath(); c.moveTo(x - d * L, y + .1); c.quadraticCurveTo(x - d * L * .4, y - .18, x, y); c.bezierCurveTo(x + d * .45, y + .1, x + d * .4, y - .42, x + d * .06, y - .26); c.stroke();
      }
      for (let i = 0; i < 5; i++) { const f = (((hash(v.seed * 9 + i * 3) + t * .2 * d) % 1) + 1) % 1; c.globalAlpha = Math.sin(f * Math.PI) * .9; petal(c, v.x + f * v.w, v.y + .3 + hash(i * 7 + v.seed) * 2.1 + Math.sin(t * 2 + i) * .15, .15, t * 2 + i, i); }
      c.globalAlpha = 1;
    },
  },
  glassBees: { z: 11, draw(c, v, r) { for (let i = 0; i < 9; i++) { const a = r.t * 7 + i * 1.4, x = v.x + .7 + Math.cos(a) * (.4 + hash(i) * .5), y = v.y + .7 + Math.sin(a * 1.3) * .5; c.globalAlpha = Math.min(1, v.bump) * .8; c.strokeStyle = '#f6fff4'; c.lineWidth = .045; c.beginPath(); c.ellipse(x, y, .15, .1, a, 0, 7); c.stroke(); c.beginPath(); c.ellipse(x - .02, y - .13, .1, .05, .6, 0, 7); c.stroke(); } } },
  frogPad: {
    z: 2,
    draw(c, v, r) {
      const { x, y, w } = v, m = x + w / 2, b = r.calm ? 0 : Math.sin(r.t * 1.2 + v.seed) * .02; c.lineCap = 'round';
      if (v.tall) { c.strokeStyle = '#4f7a3e'; c.lineWidth = .2; c.beginPath(); c.moveTo(m, y + .1); c.quadraticCurveTo(m + .4, y + 2.2, m, y + 4.6); c.stroke(); for (const k of [-1, 1]) { c.fillStyle = '#5f8d46'; c.beginPath(); c.ellipse(m + .2 + k * .45, y + 2.4 + k * .3, .5, .15, k * .5, 0, 7); c.fill(); } }
      c.fillStyle = '#4d7f42'; c.beginPath(); c.ellipse(m, y + .16 + b, w / 2 + .12, .24, 0, 0, 7); c.fill(); c.fillStyle = '#9dbb58'; c.beginPath(); c.ellipse(m, y + .08 + b, w / 2 + .1, .17, 0, .12, 6.1); c.lineTo(m, y + .08); c.fill();
      c.strokeStyle = '#d3d977'; c.lineWidth = .04; c.globalAlpha = .7; for (const k of [-.7, -.35, .1, .5]) { c.beginPath(); c.moveTo(m, y + .1 + b); c.lineTo(m + k * w * .6, y + .02 + b + Math.abs(k) * .08); c.stroke(); }
    },
  },
  frog: {
    z: 4, glow: v => v.sing ? { x: v.x + .75, y: v.y + .6, r: 2.2 } : null,
    draw(c, v, r) {
      const t = r.calm ? 0 : r.t, m = v.x + v.w / 2, by = v.y + v.h + .06, col = v.hue ? v.hue === 'plum' ? '#a8566a' : HUE[v.hue] : '#5e7c4c', dk = v.hue ? HUE_DARK[v.hue] : '#46613c', gig = v.giggle > 0 ? Math.sin(r.t * 34) * .05 : 0, sing = v.sing ? .5 + .5 * Math.sin(t * 5 + v.x) : 0;
      const sq = v.squash > 0 ? .7 : v.duck ? .32 : v.leap > 0 ? 1.12 : 1 + Math.sin(t * 2 + v.x) * .02; c.lineCap = c.lineJoin = 'round';
      c.save(); c.translate(m + gig, by); c.scale(1.02 / Math.sqrt(sq), sq);
      for (const s of [-1, 1]) { c.fillStyle = dk; c.beginPath(); c.ellipse(s * .56, -.24, .3, .27, s * .3, 0, 7); c.fill(); if (v.leap > 0) { c.strokeStyle = dk; c.lineWidth = .15; c.beginPath(); c.moveTo(s * .5, -.1); c.lineTo(s * .75, .35); c.lineTo(s * .55, .65); c.stroke(); } }
      c.fillStyle = col; c.beginPath(); c.moveTo(-.62, -.05); c.bezierCurveTo(-.85, -.7, -.5, -.98, 0, -.96); c.bezierCurveTo(.5, -.98, .85, -.7, .62, -.05); c.quadraticCurveTo(0, .08, -.62, -.05); c.fill();
      for (const s of [-1, 1]) disc(c, s * .37, -.97, .22, col);
      c.fillStyle = 'rgba(255,250,220,.35)'; c.beginPath(); c.ellipse(0, -.28, .42, .26, 0, 0, 7); c.fill();
      if (sing) { c.globalAlpha = .95; disc(c, 0, -.34, .3 + sing * .13, '#fff3c0'); disc(c, -.1, -.44, .08, '#fffdf0'); c.globalAlpha = 1; }
      if (v.hue) hueMark(c, v.hue, 0, -.3, .24, sing ? 'rgba(120,70,20,.85)' : 'rgba(7,48,47,.75)');
      for (const s of [-1, 1]) { const shut = v.giggle > 0 || v.sing || (t % 5.3 < .14); if (shut) { c.strokeStyle = COL.deep; c.lineWidth = .06; c.beginPath(); c.arc(s * .37, -.95, .12, v.giggle > 0 || v.sing ? 3.4 : .3, v.giggle > 0 || v.sing ? 6 : 2.8); c.stroke(); } else { disc(c, s * .37, -1, .15, '#fff8dc'); disc(c, s * .37 + .03, -1, .085, COL.ink); } }
      c.strokeStyle = COL.deep; c.lineWidth = .055; if (v.sing) { c.fillStyle = '#7a2b32'; c.beginPath(); c.ellipse(0, -.68, .17 + sing * .06, .06 + sing * .07, 0, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(-.36, -.66); c.quadraticCurveTo(0, v.giggle > 0 ? -.38 : -.52, .36, -.66); c.stroke(); }
      for (const s of [-1, 1]) { c.strokeStyle = col; c.lineWidth = .15; c.beginPath(); c.moveTo(s * .44, -.3); c.quadraticCurveTo(s * .56, -.1, s * .4, .02); c.stroke(); for (const k of [-.1, 0, .1]) disc(c, s * .4 + k, .03, .05, col); }
      c.restore();
      if (v.sing && !r.calm) for (let i = 0; i < 2; i++) { const f = (r.t * .6 + i / 2 + v.x) % 1; c.globalAlpha = (1 - f) * .8; c.strokeStyle = '#fff3c0'; c.lineWidth = .05; c.beginPath(); c.arc(m, v.y + .5, .7 + f * .9, -2.4, -.74); c.stroke(); } c.globalAlpha = 1;
    },
  },
  conductor: {
    z: 1, glow: v => ({ x: v.x + .4, y: v.y + .8, r: 2.4 }),
    draw(c, v, r) {
      const t = r.calm ? 0 : r.t, m = v.x + 1, y = v.y + v.h, joy = v.mood === 'joy', oops = v.mood === 'oops', beat = joy ? Math.sin(t * 9) * .14 : Math.sin(t * Math.PI * 2) * .035;
      c.lineCap = c.lineJoin = 'round'; c.save(); c.translate(m, y - (joy ? Math.abs(beat) : 0)); c.scale(v.right ? 1.18 : -1.18, 1.18);
      c.strokeStyle = '#8a7a45'; c.lineWidth = .075; if (v.fly) { c.beginPath(); c.moveTo(-.2, -1.25); c.lineTo(-1.5, -1); c.moveTo(-.1, -1.2); c.lineTo(-1.4, -.85); c.stroke(); } else { c.beginPath(); c.moveTo(0, -1.3); c.lineTo(.07, -.66); c.lineTo(0, 0); c.lineTo(.2, 0); c.moveTo(.16, -1.3); c.lineTo(.3, -.7); c.lineTo(.26 + beat, -.06 - Math.max(0, beat) * 2); c.lineTo(.46 + beat, -.06 - Math.max(0, beat) * 2); c.stroke(); }
      c.fillStyle = '#7f9ea0'; c.beginPath(); c.moveTo(-1.05, -1.12); c.quadraticCurveTo(-.5, -1.95, .2, -1.92); c.quadraticCurveTo(.55, -1.75, .34, -1.42); c.quadraticCurveTo(0, -1.15, -1.05, -1.12); c.fill();
      c.fillStyle = '#d9e2d2'; c.beginPath(); c.moveTo(.42, -1.7); c.quadraticCurveTo(.5, -1.3, .1, -1.2); c.quadraticCurveTo(.2, -1.5, .1, -1.8); c.fill();
      c.save(); c.translate(-.05, -1.7); c.rotate(v.fly ? Math.sin(r.t * 11) * .9 + .3 : joy ? -1.2 + beat * 3 : oops ? 1.9 : beat * 2);            // near wing
      c.fillStyle = '#557a80'; c.beginPath(); c.moveTo(.1, -.1); c.quadraticCurveTo(-.5, -.16, -1.1, .55); c.quadraticCurveTo(-.4, .62, .16, .3); c.fill(); c.strokeStyle = '#8fb0ae'; c.lineWidth = .04; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(-.05 - k * .16, .12 + k * .05); c.lineTo(-.55 - k * .16, .42 + k * .04); c.stroke(); } c.restore();
      c.strokeStyle = '#a9c0b8'; c.lineWidth = .2; c.beginPath(); c.moveTo(.26, -1.7); if (v.fly) c.quadraticCurveTo(.8, -2, 1, -1.9); else c.bezierCurveTo(.78, -2, .1, -2.4, .42 + beat, -2.86); c.stroke();
      c.translate(v.fly ? 1.05 : .46 + beat, v.fly ? -1.95 : -2.92); c.rotate(oops ? .35 : beat);
      c.fillStyle = '#d9e2d2'; c.beginPath(); c.ellipse(.04, 0, .25, .17, 0, 0, 7); c.fill(); c.fillStyle = '#e0a94a'; c.beginPath(); c.moveTo(.2, -.1); c.lineTo(1, .06); c.lineTo(.2, .1); c.fill();
      c.strokeStyle = COL.deep; c.lineWidth = .08; c.beginPath(); c.moveTo(.12, -.1); c.quadraticCurveTo(-.2, -.24, -.55, .02); c.stroke();
      if (oops || joy) { c.lineWidth = .05; c.beginPath(); c.arc(.1, .01, .07, joy ? 3.3 : .2, joy ? 6.1 : 2.9); c.stroke(); } else { disc(c, .1, -.01, .075, COL.yellow); disc(c, .115, -.01, .04, COL.ink); }
      if (v.cue) {                                                       // a big painted leaf, hung from the beak
        const col = v.cue === 'plum' ? '#a8566a' : HUE[v.cue]; c.strokeStyle = '#6b5a2c'; c.lineWidth = .05; c.beginPath(); c.moveTo(.82, .05); c.lineTo(.84, .3); c.stroke();
        c.translate(.84, .98); c.rotate(Math.sin(t * 2.2) * .08); disc(c, 0, 0, .74, COL.deep); disc(c, 0, 0, .66, col); if (!v.right) c.scale(-1, 1); hueMark(c, v.cue, 0, 0, .5, 'rgba(7,48,47,.8)');
      }
      c.restore();
      for (let i = 0; i < v.count; i++) { const px = m + (i - (v.count - 1) / 2) * .42, py = y - 4.5; disc(c, px, py, .18, COL.deep); disc(c, px, py, .13, i < v.done ? COL.yellow : '#7f9c70'); }
    },
  },
  reedGate: {
    z: -1,
    draw(c, v, r) {
      const { x, y, w, h } = v; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const px = x + .07 + (w - .14) * i / 8, s = r.calm ? 0 : Math.sin(r.t * 1.4 + i) * .02; c.strokeStyle = ['#7f8d43', '#a3a852', '#69793c'][i % 3]; c.lineWidth = .17; c.beginPath(); c.moveTo(px, y + h); c.lineTo(px + s, y + .1 - (i % 2) * .16); c.stroke(); }
      c.strokeStyle = '#c96f4a'; c.lineWidth = .16; for (let k = .8; k < h; k += 1.5) { c.beginPath(); c.moveTo(x, y + k); c.quadraticCurveTo(x + w / 2, y + k + .1, x + w, y + k); c.stroke(); }
    },
  },
  lily: {
    z: 5, glow: v => v.bloom > .3 ? { x: v.x + v.w / 2, y: v.y - .3, r: 1.4 + v.w * .55 } : { x: v.x + v.w / 2, y: v.y - .7, r: 1.2 },
    draw(c, v, r) {
      const m = v.x + v.w / 2, o = v.bloom, t = r.calm ? 0 : r.t, B = v.big ? 1.6 : 1, col = HUE[v.hue], dk = HUE_DARK[v.hue], W = v.w / 2, shake = (v.shake ? Math.sin(v.shake * 50) * .06 : 0) + (v.going && !r.calm ? Math.sin(r.t * 26) * .035 : 0);
      c.lineCap = c.lineJoin = 'round';
      if (v.tall) { c.strokeStyle = '#4f7a3e'; c.lineWidth = .17; c.beginPath(); c.moveTo(m, v.y + .2); c.bezierCurveTo(m + .5, v.y + 1.6, m - .3, 10.4, m + (v.seed % 2 ? .35 : -.35), 12.2); c.stroke(); c.fillStyle = '#5f8d46'; c.beginPath(); c.ellipse(m + .35, v.y + 1.5, .42, .13, -.5, 0, 7); c.fill(); }
      else { c.fillStyle = '#4d7f42'; c.beginPath(); c.ellipse(m, v.y + .36, W * mix(.62, 1.02, o) + .2, .2, 0, 0, 7); c.fill(); c.fillStyle = '#86a84f'; c.beginPath(); c.ellipse(m, v.y + .3, W * mix(.6, 1, o) + .16, .13, 0, .15, 6.1); c.lineTo(m, v.y + .3); c.fill(); }
      c.save(); c.translate(m + shake, v.y);
      const H = 1.75 * B, petals = v.big ? 9 : 7;
      for (const layer of [0, 1]) for (let i = 0; i < petals; i++) {                 // back petals, then front; each swings from upright to flat
        const f = i / (petals - 1) * 2 - 1, a = f * mix(.16, 1.5, o), len = mix(H, layer ? W * .62 : W * .98, o) * (1 - Math.abs(f) * mix(.1, 0, o)), wd = mix(.5 * B, .34 * B, o);
        c.save(); c.translate(f * mix(.1, W * .1, o), mix(.12, .1, o)); c.rotate(a); c.scale(1, mix(1, layer ? .34 + Math.abs(f) * .66 : .5 + Math.abs(f) * .5, o));
        c.fillStyle = layer ? i % 2 ? col : mixCol(col, dk, .35) : dk; c.beginPath(); c.moveTo(0, .1); c.bezierCurveTo(-wd * 1.3, -len * .3, -wd, -len * .75, 0, -len); c.bezierCurveTo(wd, -len * .75, wd * 1.3, -len * .3, 0, .1); c.fill();
        c.strokeStyle = 'rgba(255,255,240,.3)'; c.lineWidth = .035; c.beginPath(); c.moveTo(0, -len * .15); c.lineTo(0, -len * .75); c.stroke(); c.restore();
      }
      if (o > .4) { c.globalAlpha = (o - .4) / .6; c.fillStyle = col; c.beginPath(); c.ellipse(0, .1, W * .95, .17, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,252,230,.55)'; c.beginPath(); c.ellipse(0, .07, W * .8, .09, 0, 0, 7); c.fill(); for (let i = 0; i < 6 * B; i++) { const f = i / (6 * B - 1) * 2 - 1; c.strokeStyle = '#ffe9a6'; c.lineWidth = .04; c.beginPath(); c.moveTo(f * .3 * B, .05); c.quadraticCurveTo(f * .4 * B, -.25, f * .55 * B, -.42 - (1 - Math.abs(f)) * .16); c.stroke(); disc(c, f * .55 * B, -.45 - (1 - Math.abs(f)) * .16, .06, '#ffd36b'); } c.globalAlpha = 1; }
      if (o < .5) {                                                      // which way it curls: the same arrow as on the sign
        const d = v.back ? -1 : 1; c.globalAlpha = 1 - o * 2; c.scale(d * B, B); disc(c, 0, -.72, .46, 'rgba(7,48,47,.88)'); c.strokeStyle = COL.cream; c.lineWidth = .12;
        c.beginPath(); c.moveTo(-.3, -.72); c.lineTo(.26, -.72); c.moveTo(.06, -.92); c.lineTo(.28, -.72); c.lineTo(.06, -.52); c.stroke(); c.globalAlpha = 1;
      }
      c.restore();
      if (o < .5) hueMark(c, v.hue, m, v.y - H - .28, .26, col);
      if (o > .8 && !r.calm) for (let i = 0; i < (v.big ? 14 : 4); i++) { const f = (t * .25 + hash(i + v.seed)) % 1; c.globalAlpha = Math.sin(f * Math.PI) * .7; disc(c, v.x + hash(i * 3 + v.seed) * v.w + Math.sin(t + i) * .2, v.y - .3 - f * (v.big ? 3.4 : 1.6), .05, '#fff3c0'); } c.globalAlpha = 1;
    },
  },
  budSign: {
    z: -3,
    draw(c, v, r) {
      const { x, y, w, h } = v; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#6b5a2c'; c.lineWidth = .2; for (const k of [.5, w - .5]) { c.beginPath(); c.moveTo(x + k, y + .3); c.lineTo(x + k, 11.1); c.stroke(); }
      c.beginPath(); c.roundRect(x, y, w, h, .25); c.fillStyle = '#d9c9a4'; c.fill(); c.strokeStyle = '#8a7a45'; c.lineWidth = .1; c.stroke();
      [1, -1].forEach((d, i) => {
        const yy = y + .72 + i * 1.2, bx = x + .75; c.fillStyle = '#6f8f5c'; c.beginPath(); c.moveTo(bx, yy + .45); c.bezierCurveTo(bx - .55, yy + .2, bx - .4, yy - .3, bx, yy - .55); c.bezierCurveTo(bx + .4, yy - .3, bx + .55, yy + .2, bx, yy + .45); c.fill();
        c.save(); c.translate(bx, yy + .08); c.scale(d, 1); c.strokeStyle = COL.cream; c.lineWidth = .08; c.beginPath(); c.moveTo(-.2, 0); c.lineTo(.18, 0); c.moveTo(.06, -.1); c.lineTo(.2, 0); c.lineTo(.06, .1); c.stroke(); c.restore();
        // the same beats, numbered by size: small to large runs with the arrow
        c.save(); c.translate(x + 2.6, yy); c.scale(d, 1); [.16, .16, .62].forEach((l, k) => { const px = [-.95, -.55, -.12][k]; c.beginPath(); c.roundRect(px, -.15, l, .3, .13); c.fillStyle = '#0f4f4c'; c.fill(); }); c.strokeStyle = '#0f4f4c'; c.lineWidth = .06; c.beginPath(); c.moveTo(-.95, .4); c.lineTo(.7, .4); c.moveTo(.56, .3); c.lineTo(.72, .4); c.lineTo(.56, .5); c.stroke(); c.restore();
      });
      void r; void h;
    },
  },
  blinkTrail: { z: 12, draw(c, v, r) {
    if (v.dizzy) for (let i = 0; i < 5; i++) { const a = i * 1.257 + (r.calm ? 0 : r.t * 4); hueMark(c, 'cream', v.x + Math.cos(a) * .95, v.y + .35 + Math.sin(a) * .28, .2 + Math.sin(a) * .05, COL.yellow); }
    const n = v.beats.length; if (!n) return; const wide = v.beats.reduce((a: number, b: number) => a + (b ? .5 : .2) + .16, -.16); let x = v.x - wide / 2; c.beginPath(); c.roundRect(x - .2, v.y - .24, wide + .4, .48, .24); c.fillStyle = 'rgba(7,48,47,.8)'; c.fill(); for (const b of v.beats) { const l = b ? .5 : .2; c.beginPath(); c.roundRect(x, v.y - .1, l, .2, .1); c.fillStyle = COL.yellow; c.fill(); x += l + .16; } } },
  tussock: {
    z: 5,
    draw(c, v, r) {
      const { x, y, w } = v, m = x + w / 2; c.lineCap = 'round'; c.fillStyle = '#2f5a3c'; c.beginPath(); c.moveTo(x - .16, 12); c.bezierCurveTo(x - .2, y + .4, x + .05, y + .02, m, y + .02); c.bezierCurveTo(x + w - .05, y + .02, x + w + .2, y + .4, x + w + .16, 12); c.fill();
      c.fillStyle = v.dry ? '#c9a45c' : '#86a84f'; c.beginPath(); c.ellipse(m, y + .14, w / 2 + .1, .2, 0, 0, 7); c.fill(); c.strokeStyle = v.dry ? '#e8cf8c' : '#d3d977'; c.lineWidth = .06; c.beginPath(); c.moveTo(x + .06, y + .03); c.lineTo(x + w - .06, y + .03); c.stroke();
      for (let i = 0; i < 9; i++) { const px = x + .05 + (w - .1) * i / 8, l = (hash(i * 3 + v.seed) - .5) * .5 + (i - 4) * .05; blade(c, px, y + .5, .34 + hash(i + v.seed) * .3, l, .04, v.dry ? '#b98f4a' : i % 2 ? '#6d9450' : '#8fae58'); }
      if (v.dry) for (let i = 0; i < 5; i++) { const px = x + .12 + (w - .24) * i / 4, h = .55 + hash(i * 5 + v.seed) * .35, j = v.jolt ? Math.sin(v.jolt * 40 + i) * .15 : 0; c.strokeStyle = '#8a6630'; c.lineWidth = .05; c.beginPath(); c.moveTo(px, y + .1); c.lineTo(px + j, y - h); c.stroke(); for (let k = 0; k < 5; k++) { const a = k * 1.26 + i; c.strokeStyle = k % 2 ? '#f0c878' : '#c9574c'; c.lineWidth = .06; c.beginPath(); c.moveTo(px + j, y - h); c.lineTo(px + j + Math.cos(a) * .17, y - h + Math.sin(a) * .17); c.stroke(); } }
    },
  },
  gustReeds: {
    z: -3,
    draw(c, v, r) {
      const on = v.front !== null, k = v.big ? 1 : .55; c.lineCap = 'round';
      const wind = (x: number) => !on || x > v.front + 1.5 || x < v.front - v.wide ? 0 : k * Math.min(1, (v.front + 1.5 - x) / 2.5, (x - v.front + v.wide) / 4);
      for (let i = 0; i < 250; i++) {
        const x = i * .28 + hash(i) * .3; if (x < (r.from ?? -1e9) - 6 || x > (r.to ?? 1e9) + 6) continue; const W = wind(x), thin = .5 + .5 * Math.sin(x * .5 + 1.2), H = (2.2 + hash(i * 5) * 3.8) * (.45 + thin * .55), g = 12.4, l = (hash(i * 2) - .4) * .8 + W * H * (.72 + (r.calm ? 0 : Math.sin(r.t * 9 + x) * .06)) + sway(r, x, .12), h = H * (1 - W * .38);
        if (i % 4) blade(c, x, g, h, l, .07, ['#3f7350', '#4f8052', '#2f6048'][i % 3]); else stalk(c, x, g, h * 1.1, l, .06, '#4f7a4a', '#4a4a2c');
      }
      if (!on || r.calm) return;
      for (let i = 0; i < (v.big ? 34 : 12); i++) {                    // streaks, and leaves flying only in a big one
        const f = hash(i * 3.3), x = v.front - f * v.wide, y = 3 + hash(i * 7) * 8 + Math.sin(r.t * 3 + i) * .3, W = wind(x), L = 1.4 + hash(i) * 1.8; c.globalAlpha = W * .7; c.strokeStyle = '#fbf8d6'; c.lineWidth = v.big ? .1 : .06; c.beginPath(); c.moveTo(x - L, y); c.quadraticCurveTo(x - L * .4, y - .25, x, y); c.bezierCurveTo(x + .4, y + .1, x + .35, y - .4, x + .05, y - .24); c.stroke();
        if (v.big) { c.globalAlpha = Math.min(1, W * 1.4); petal(c, x + 1 + Math.sin(r.t * 5 + i) * .4, y + .5 + Math.cos(r.t * 4 + i) * .4, .28, r.t * 8 + i, i); }
      } c.globalAlpha = 1;
    },
  },
  heronWing: {
    z: 6,
    draw(c, v, r) {
      const m = 51, k = v.spread, y = v.y; c.lineCap = 'round';
      for (const d of [-1, 1]) {
        for (let i = 11; i >= 0; i--) {                                 // long flight feathers, fanned and overlapping
          const f = i / 11, x0 = m + d * (.6 + f * 5.2) * k, L = (2.4 - f * .3) * k, dip = (1 - k) * 2.4 + (v.shiver ? Math.sin(r.t * 30 + i) * .05 : 0);
          c.save(); c.translate(x0, y + .12 + dip * f); c.rotate(d * (.42 - f * .34)); c.scale(d, 1); c.fillStyle = ['#46686f', '#557a80', '#6b9094'][i % 3]; c.beginPath(); c.moveTo(0, -.1); c.quadraticCurveTo(L * .7, -.14, L, .12); c.quadraticCurveTo(L * .6, .5, 0, .34); c.fill(); c.strokeStyle = '#9fbdb8'; c.lineWidth = .04; c.beginPath(); c.moveTo(.1, .1); c.lineTo(L * .85, .12); c.stroke(); c.restore();
        }
        c.strokeStyle = '#a9c0b8'; c.lineWidth = .24; c.beginPath(); c.moveTo(m, y + .14); c.quadraticCurveTo(m + d * 4 * k, y + .08, m + d * 7.9 * k, y + .14 + (1 - k) * 2.4); c.stroke();
        c.strokeStyle = '#dfe9dc'; c.lineWidth = .06; c.beginPath(); c.moveTo(m, y + .03); c.lineTo(m + d * 7.9 * k, y + .03 + (1 - k) * 2.4); c.stroke();
      }
    },
  },
  oldHeron: {
    z: -1, glow: v => v.awake ? { x: v.x + 2.4, y: v.y + .8, r: 3 } : null,
    draw(c, v, r) {
      const m = v.x + 3.5, y = v.y + 6.2, u = v.up, t = r.calm ? 0 : r.t, br = Math.sin(t * 1.1) * .06 * (1 - u); c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = '#8a7a45'; c.lineWidth = .26; for (const s of [-.6, .7]) { c.beginPath(); c.moveTo(m + s, y + .3); c.lineTo(m + s + .16, y + 2.4); c.lineTo(m + s, y + 6); c.stroke(); disc(c, m + s + .16, y + 2.4, .2, '#8a7a45'); }
      c.fillStyle = '#5f8288'; c.beginPath(); c.moveTo(m + 3.3, y + .9); c.bezierCurveTo(m + 2.4, y - 1.9 - br, m - .6, y - 2.6 - br, m - 1.9, y - 1.1); c.bezierCurveTo(m - 2.5, y + .1, m - 1.4, y + 1.1, m + .2, y + 1.1); c.quadraticCurveTo(m + 2, y + 1.2, m + 3.3, y + .9); c.fill();
      c.strokeStyle = '#88a8a8'; c.lineWidth = .06; for (let i = 0; i < 9; i++) { const a = m - .9 + i * .38, b = y - 1.3 + Math.abs(i - 3) * .16; c.beginPath(); c.arc(a, b + (i % 2) * .4, .3, .4, 2.7); c.stroke(); }
      const hx = m - 2.3 + u * .5, hy = y - 1.5 - u * 3.9 + br;             // asleep: chin on chest. awake: neck like a question mark
      c.strokeStyle = '#a9c0b8'; c.lineWidth = .62; c.beginPath(); c.moveTo(m - 1.4, y - .5); c.bezierCurveTo(m - 2.8 - u * .6, y - 1.4 - u, m - .6 + u * .7, y - 1.9 - u * 2, hx, hy); c.stroke();
      c.strokeStyle = '#dfe9dc'; c.lineWidth = .12; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(m - 1.7 + i * .16, y - .5); c.quadraticCurveTo(m - 2 + i * .14, y + .3, m - 1.8 + i * .2, y + .9 + (i % 2) * .3); c.stroke(); }
      c.save(); c.translate(hx, hy); c.rotate((1 - u) * -.55); c.fillStyle = '#dfe9dc'; c.beginPath(); c.ellipse(-.1, 0, .72, .48, 0, 0, 7); c.fill();
      c.fillStyle = '#e0a94a'; c.beginPath(); c.moveTo(-.6, -.24); c.lineTo(-3, .14); c.lineTo(-.6, .24); c.fill(); if (v.awake && u < .95) { c.fillStyle = '#c98a3a'; c.beginPath(); c.moveTo(-.6, .2); c.lineTo(-2.6, .75); c.lineTo(-.5, .36); c.fill(); }
      c.strokeStyle = COL.deep; c.lineWidth = .16; c.beginPath(); c.moveTo(-.2, -.36); c.quadraticCurveTo(.7, -.6, 1.6, -.1 + Math.sin(t * 1.4) * .08); c.stroke(); c.lineWidth = .1; c.beginPath(); c.moveTo(0, -.26); c.quadraticCurveTo(.7, -.3, 1.3, .24); c.stroke();
      if (u > .3) { disc(c, -.3, -.08, .19, COL.yellow); disc(c, -.33, -.08, .1, COL.ink); c.strokeStyle = '#8fa8a4'; c.lineWidth = .1; c.beginPath(); c.arc(-.3, -.06, .23, 3.5, 5.9); c.stroke(); } else { c.strokeStyle = COL.deep; c.lineWidth = .08; c.beginPath(); c.arc(-.3, -.12, .17, .3, 2.8); c.stroke(); }
      c.strokeStyle = '#c4d2c4'; c.lineWidth = .09; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(-.6 + k * .14, .36); c.quadraticCurveTo(-.66 + k * .1, .7, -.8 + k * .16, 1 + k * .06); c.stroke(); }
      c.restore();
    },
  },
});
/** Blend two #rrggbb colours. */
function mixCol(a: string, b: string, t: number) { const h = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16); return `rgb(${[1, 3, 5].map(i => Math.round(mix(h(a, i), h(b, i), t))).join()})`; }
function stem(c: C2, x: number, y: number, h: number) { c.strokeStyle = '#4f7a3e'; c.lineWidth = .1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + .1); c.quadraticCurveTo(x + .1, y - h * .5, x, y - h); c.stroke(); disc(c, x, y - h, .14, '#8cbf5a'); }
/** A papery ribbed pod you can stand on, with its string trailing beneath. */
function lantern(c: C2, v: any, r: RC, col: string, dark: string, h: number, swell: number, squash: number) {
  const m = v.x + v.w / 2, w = v.w / 2 * (1 + swell + squash * .16), H = h * (1 - squash * .22), y = v.y + (squash ? .12 : 0), sw = r.calm ? 0 : Math.sin(r.t * 1.5 + v.x) * .05;
  c.lineCap = 'round'; c.strokeStyle = '#6d8a45'; c.lineWidth = .05; c.beginPath(); c.moveTo(m, y + H); c.quadraticCurveTo(m + .25 + sw * 3, y + H + .5, m + sw * 5, y + H + 1); c.stroke();
  const body = () => { c.beginPath(); c.moveTo(m - w * .8, y + .05); c.bezierCurveTo(m - w * 1.25, y + H * .5, m - w * .6, y + H * .95, m, y + H + .06); c.bezierCurveTo(m + w * .6, y + H * .95, m + w * 1.25, y + H * .5, m + w * .8, y + .05); c.closePath(); };
  body(); c.fillStyle = col; c.fill(); c.save(); c.clip(); c.fillStyle = dark; c.globalAlpha = .55; c.beginPath(); c.ellipse(m - w * .75, y + H * .5, w * .5, H * .8, 0, 0, 7); c.fill(); c.globalAlpha = .7; c.strokeStyle = dark; c.lineWidth = .05; for (const k of [-.75, -.4, 0, .4, .75]) { c.beginPath(); c.moveTo(m + k * w * .85, y); c.quadraticCurveTo(m + k * w * 1.5, y + H * .55, m, y + H + .05); c.stroke(); }
  c.fillStyle = 'rgba(255,255,240,.3)'; c.globalAlpha = 1; c.beginPath(); c.ellipse(m + w * .45, y + H * .35, w * .13, H * .2, -.3, 0, 7); c.fill(); c.restore();
  c.fillStyle = '#7f9c4c'; c.beginPath(); c.moveTo(m - w * 1.1, y + .02); for (let i = 0; i < 5; i++) { const a = m - w * 1.1 + w * 2.2 * i / 5; c.quadraticCurveTo(a + w * .22, y + .5, a + w * .44, y + .06); } c.lineTo(m + w * 1.1, y - .02); c.closePath(); c.fill();
  c.strokeStyle = '#d3d977'; c.lineWidth = .08; c.beginPath(); c.moveTo(m - w * 1.05, y + .02); c.lineTo(m + w * 1.05, y + .02); c.stroke();
}
