/** Pictures of this place's things, for Wick's half, and the far scenery of the Reed Beds. */
import { dressPlace } from '../../render/backdrop.ts';
import { COL, HUE, HUE_DARK, brush, defineArt, disc, hash, hueMark, mix, type C2, type RC } from '../../render/base.ts';
import { reedCurve } from './kinds.ts';

// ---- far scenery -------------------------------------------------------------------------
/** One tall reed with a seed head, leaning gently. */
function stalk(c: C2, x: number, y: number, h: number, lean: number, w: number, col: string, head: string | null) {
  const tx = x + lean, ty = y - h;
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * .1, y - h * .6, tx, ty); c.stroke();
  if (head) { c.save(); c.translate(tx, ty); c.rotate(lean / h * 1.6); c.strokeStyle = head; c.lineWidth = w * 3.6; c.beginPath(); c.moveTo(0, h * .02); c.lineTo(0, h * .15); c.stroke(); c.lineWidth = w * .8; c.beginPath(); c.moveTo(0, 0); c.lineTo(lean * .06, -h * .05); c.stroke(); c.restore(); }
}
function blade(c: C2, x: number, y: number, h: number, lean: number, w: number, col: string) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .6 + lean * .15, y - h * .7, x + lean, y - h); c.quadraticCurveTo(x + w * 1.4 + lean * .3, y - h * .6, x + w, y); c.fill();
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

function reedsAt(c: C2, v: any, r: RC, cols: string[], heads: string, dense: number) {
  c.lineCap = 'round';
  for (let i = 0; i < v.w * dense; i++) {
    const h0 = hash(i * 3.7 + v.seed), x = v.x + hash(i * 1.9 + v.seed * 3) * v.w, H = v.h * (.45 + h0 * .55) * (1 - .35 * Math.abs((x - v.x) / v.w - .5) * 2), l = (hash(i * 5.3 + v.seed) - .4) * H * .28 + sway(r, x, H * .05);
    if (i % 4) blade(c, x, v.y + v.h + .1, H, l, .06 + h0 * .06, cols[i % cols.length]); else stalk(c, x, v.y + v.h + .1, H * 1.05, l * .7, .06, cols[(i >> 2) % cols.length], heads);
  }
}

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
        if (known && v.coral) { c.strokeStyle = i % 2 ? HUE.coral : HUE_DARK.coral; c.lineWidth = .15; c.beginPath(); c.moveTo(-.1, 0); c.quadraticCurveTo(hl * .7, -.06, hl, (i % 2 ? .3 : -.3)); c.stroke(); c.fillStyle = COL.cream; c.beginPath(); c.moveTo(hl - .04, (i % 2 ? .18 : -.18)); c.lineTo(hl + .14, (i % 2 ? .44 : -.44)); c.lineTo(hl + .06, (i % 2 ? .16 : -.16)); c.fill(); }
        else { c.fillStyle = known ? i % 2 ? HUE.yellow : HUE_DARK.yellow : i % 2 ? '#5f6d3f' : '#4d5c3a'; c.beginPath(); c.ellipse(hl * .4, 0, hl * .62, .11, 0, 0, 7); c.fill(); }
        c.restore();
      }
      if (known) {                                                     // a painted tag keeps colour from being the only cue
        const mx = mix(q[2], q[4], .12) + (v.bend > .5 ? v.dir * v.len * .42 : 0), my = mix(q[3], v.ry + .16, v.bend);
        disc(c, mx, my, .36, COL.deep); disc(c, mx, my, .29, HUE[hue]); hueMark(c, hue, mx, my, .24, 'rgba(7,48,47,.8)');
      } else { c.strokeStyle = '#35523a'; c.lineWidth = .12; const mx = mix(q[0], q[2], .8), my = mix(q[1], q[3], .8); c.beginPath(); c.moveTo(mx - .3, my); c.lineTo(mx + .3, my); c.stroke(); }
      if (v.bend > .02 && v.bend < .98 && !r.calm) { c.strokeStyle = '#eef0b8'; c.globalAlpha = .35; c.lineWidth = .05; c.beginPath(); c.arc(v.rx, v.ry, v.len * .92, v.dir > 0 ? -(up) * 1.45 - .3 : Math.PI + up * 1.45, v.dir > 0 ? -(up) * 1.45 : Math.PI + up * 1.45 + .3); c.stroke(); }
    },
  },
});
void brush;
