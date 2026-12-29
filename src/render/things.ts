/** Pictures for the shared kinds of thing. Place-specific art lives beside its rooms. */
import { COL, HUE, HUE_DARK, brush, clamp, defineArt, disc, hash, hueMark, rr, smoothPath, sprite, stillArt, type C2, type RC } from './base.ts';

function slab(c: C2, x: number, y: number, w: number, h: number, hue: string, seed: number, r = .14) {
  rr(c, x, y, w, h, r); c.fillStyle = HUE[hue]; c.fill();
  c.save(); c.clip(); c.fillStyle = HUE_DARK[hue]; c.fillRect(x, y, w * .3, h); c.restore();
  rr(c, x, y, w, h, r); brush(c, x, y, w, h, seed, '#fff', '#401b10', Math.min(60, 10 + w * h * 5));
}
export const KEEPSAKES = ['button', 'shell', 'thimble', 'feather', 'marble', 'acorn', 'prism', 'cog', 'spoon', 'tooth', 'ribbon', 'pebble', 'bead', 'key', 'tiny bell'];
export function drawKeepsake(c: C2, i: number, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; c.lineWidth = .12; const Y = COL.yellow, K = COL.coral, T = COL.teal, W = COL.cream, B = COL.wood;
  switch (i % 15) {
    case 0: disc(c, 0, 0, .42, K); disc(c, 0, 0, .3, '#dd6a5f'); for (const a of [-.1, .1]) for (const b of [-.1, .1]) disc(c, a, b, .055, COL.deep); break;
    case 1: c.fillStyle = W; c.beginPath(); c.moveTo(0, .4); c.quadraticCurveTo(-.55, .1, -.3, -.3); c.quadraticCurveTo(0, -.52, .3, -.3); c.quadraticCurveTo(.55, .1, 0, .4); c.fill(); c.strokeStyle = K; c.lineWidth = .06; for (const a of [-.24, 0, .24]) { c.beginPath(); c.moveTo(0, .34); c.lineTo(a, -.3); c.stroke(); } break;
    case 2: c.fillStyle = COL.amber; c.beginPath(); c.moveTo(-.34, .36); c.lineTo(-.24, -.24); c.quadraticCurveTo(0, -.5, .24, -.24); c.lineTo(.34, .36); c.fill(); for (let k = 0; k < 6; k++) disc(c, -.16 + (k % 3) * .16, -.12 + Math.floor(k / 3) * .2, .04, B); break;
    case 3: c.strokeStyle = T; c.lineWidth = .3; c.beginPath(); c.moveTo(-.15, .2); c.quadraticCurveTo(.1, -.1, .2, -.35); c.stroke(); c.strokeStyle = W; c.lineWidth = .06; c.beginPath(); c.moveTo(-.34, .44); c.quadraticCurveTo(.06, 0, .2, -.36); c.stroke(); break;
    case 4: disc(c, 0, 0, .4, T); c.strokeStyle = COL.deep; c.lineWidth = .1; c.beginPath(); c.arc(-.1, .1, .3, -1.6, .6); c.stroke(); disc(c, -.14, -.16, .08, W); break;
    case 5: c.fillStyle = '#c98a4a'; c.beginPath(); c.ellipse(0, .12, .28, .34, 0, 0, 7); c.fill(); c.fillStyle = B; rr(c, -.36, -.3, .72, .3, .15); c.fill(); c.strokeStyle = B; c.beginPath(); c.moveTo(0, -.3); c.lineTo(.06, -.46); c.stroke(); break;
    case 6: c.fillStyle = W; c.beginPath(); c.moveTo(0, -.42); c.lineTo(.42, .34); c.lineTo(-.42, .34); c.fill(); [K, Y, T].forEach((h, k) => { c.strokeStyle = h; c.lineWidth = .07; c.beginPath(); c.moveTo(.1, -.06 + k * .1); c.lineTo(.5, .04 + k * .14); c.stroke(); }); break;
    case 7: c.fillStyle = COL.amber; for (let k = 0; k < 8; k++) { c.save(); c.rotate(k * Math.PI / 4); c.fillRect(-.09, -.46, .18, .2); c.restore(); } disc(c, 0, 0, .32, COL.amber); disc(c, 0, 0, .12, COL.deep); break;
    case 8: c.fillStyle = W; c.beginPath(); c.ellipse(-.18, -.2, .2, .26, -.7, 0, 7); c.fill(); c.strokeStyle = W; c.beginPath(); c.moveTo(-.05, -.05); c.lineTo(.36, .36); c.stroke(); break;
    case 9: c.fillStyle = W; c.beginPath(); c.moveTo(-.28, -.3); c.quadraticCurveTo(0, -.16, .28, -.3); c.quadraticCurveTo(.32, .1, .12, .42); c.quadraticCurveTo(0, .1, -.12, .42); c.quadraticCurveTo(-.32, .1, -.28, -.3); c.fill(); break;
    case 10: c.strokeStyle = K; c.lineWidth = .14; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * .5, -.44, s * .56, .1, 0, 0); c.lineTo(s * .28, .42); c.stroke(); } break;
    case 11: c.fillStyle = '#7fa79c'; c.beginPath(); c.ellipse(0, .06, .42, .32, .2, 0, 7); c.fill(); c.strokeStyle = W; c.lineWidth = .06; c.beginPath(); c.moveTo(-.36, 0); c.quadraticCurveTo(0, -.16, .38, .12); c.stroke(); break;
    case 12: disc(c, 0, 0, .36, COL.plumLight); disc(c, 0, 0, .13, COL.deep); disc(c, -.16, -.16, .06, W); break;
    case 13: c.strokeStyle = COL.amber; c.beginPath(); c.arc(0, -.22, .18, 0, 7); c.moveTo(0, -.04); c.lineTo(0, .42); c.lineTo(.18, .42); c.moveTo(0, .26); c.lineTo(.14, .26); c.stroke(); break;
    default: c.fillStyle = COL.amber; c.beginPath(); c.moveTo(-.36, .26); c.quadraticCurveTo(-.24, .1, -.22, -.14); c.quadraticCurveTo(0, -.52, .22, -.14); c.quadraticCurveTo(.24, .1, .36, .26); c.fill(); disc(c, 0, .34, .09, B);
  }
  c.restore();
}

export function drawGrumble(c: C2, v: { x: number; y: number; w: number; h: number; mood: number; t: number; reach: number }, r: RC, o: { happy?: boolean } = {}) {
  const up = v.mood === 2 ? clamp(v.t / .5) : 0, br = Math.sin(r.t * (v.mood === 0 ? 1.1 : v.mood === 1 ? 2 : 4)) * (v.mood === 2 ? .008 : .02);
  c.save(); c.translate(v.x, v.y + v.h); c.scale(v.w, v.h * (1 + br + up * .07)); c.translate(0, -1);
  const body = new Path2D(), pts = [-.01, 1.04, 0, .8, .03, .55, .09, .32, .14, .19, .12, -.03, .3, .09, .46, .05, .63, .075, .85, -.06, .85, .18, .92, .34, .98, .57, 1, .8, 1.01, 1.04];
  smoothPath(body, pts); body.closePath();
  sprite(c, 'grumble', -.1, -.2, 1.2, 1.3, c => {
  c.fillStyle = COL.plum; c.fill(body); c.save(); c.clip(body);
  const g = c.createRadialGradient(.62, .2, .05, .5, .5, .8); g.addColorStop(0, 'rgba(160,72,88,.55)'); g.addColorStop(1, 'rgba(30,8,16,.55)'); c.fillStyle = g; c.fillRect(-.2, -.2, 1.4, 1.4);
  c.lineCap = 'round'; for (let i = 0; i < 150; i++) { const x = hash(i * 1.7), y = hash(i * 3.1); c.strokeStyle = i % 3 ? COL.plumLight : COL.plumDark; c.globalAlpha = .28; c.lineWidth = .006; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .008, y + .025, x + (hash(i) - .5) * .03, y + .05); c.stroke(); }
  c.restore(); c.globalAlpha = 1;
  // tufts on the ears and shoulders
  c.strokeStyle = COL.plum; c.lineWidth = .014; for (const [x, y, d] of [[.12, -.03, -1], [.85, -.06, 1], [.045, .55, -1], [.965, .55, 1], [.085, .36, -1], [.925, .37, 1]]) for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(x, y + .03); c.lineTo(x + d * .035 + k * .014, y - .035 + Math.abs(k) * .02); c.stroke(); }
  c.fillStyle = '#7d3040'; for (const [x, s] of [[.18, 1], [.8, -1]]) { c.beginPath(); c.moveTo(x - .02 * s, .14); c.lineTo(x - .035 * s, .03); c.lineTo(x + .05 * s, .1); c.fill(); }
  }, true);
  const eyes: [number, number][] = [[.37, .3], [.64, .3]], ar = v.w / v.h;
  eyes.forEach(([x, y], i) => {
    const open = o.happy ? 0 : v.mood === 2 ? 1 : v.mood === 1 && i === 0 ? .85 : 0;
    c.save(); c.translate(x, y); c.scale(1, ar);
    if (open > .1) { c.fillStyle = COL.yellow; c.beginPath(); c.ellipse(0, 0, .066, .066 * open, 0, 0, 7); c.fill(); disc(c, Math.sin(r.t * .9) * .018, .004, .028, COL.ink); disc(c, -.012, -.014, .01, '#fff'); c.strokeStyle = COL.plumDark; c.lineWidth = .022; c.beginPath(); c.arc(0, 0, .07, 3.5, 5.9); c.stroke(); }
    else { c.strokeStyle = COL.yellow; c.lineWidth = .017; c.lineCap = 'round'; c.beginPath(); if (o.happy) c.arc(0, .03, .055, 3.6, 5.8); else c.arc(0, -.02, .055, .5, 2.65); c.stroke(); }
    c.fillStyle = 'rgba(20,4,10,.35)'; c.beginPath(); c.ellipse(0, .085, .05, .014, 0, 0, 7); c.fill();      // tired smudges
    c.restore();
  });
  if (v.mood === 2) {
    const o2 = up; c.fillStyle = COL.coral; c.beginPath(); c.moveTo(.27, .5); c.quadraticCurveTo(.5, .4, .75, .5); c.quadraticCurveTo(.5, .5 + .3 * o2, .27, .5); c.fill();
    c.strokeStyle = COL.cream; c.lineJoin = 'round'; c.lineWidth = .018; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(.33 + i * .045, .495 + (i % 2 ? .055 * o2 : 0)); c.stroke();
  } else { c.strokeStyle = COL.plumDark; c.lineWidth = .014; c.beginPath(); if (o.happy) c.arc(.5, .42, .09, .4, 2.7); else c.arc(.5, .52, .05, 3.8, 5.6); c.stroke(); }
  c.restore();
  if (v.mood === 0 && !r.calm) for (let i = 0; i < 3; i++) { const k = (r.t * .22 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI) * .22; disc(c, v.x + v.w * (.52 + k * .12), v.y + v.h * .5 - k * 2.6, .12 + k * .45, '#e8c4b4'); } c.globalAlpha = 1;
  if (v.reach > 0) { c.fillStyle = COL.plumDark; c.beginPath(); c.ellipse(v.x + v.w * .5, v.y + v.h * (.95 - v.reach * .4), v.w * .2, v.h * .12, 0, 0, 7); c.fill(); }
}

defineArt({
  exit: {
    z: -2, glow: v => ({ x: v.x + v.w / 2, y: v.y + v.h * .6, r: 3.4, c: '#ffe9b0' }),
    draw(c, v, r) {
      const { x, y, w, h } = v, R = w / 2, arch = (g: number) => { c.beginPath(); c.moveTo(x - g, y + h); c.lineTo(x - g, y + R); c.arc(x + R, y + R, R + g, Math.PI, 0); c.lineTo(x + w + g, y + h); c.closePath(); };
      arch(.34); c.fillStyle = r.pal.rockLit; c.fill(); arch(.34); brush(c, x - .4, y - .4, w + .8, h + .4, x, '#fff', '#000', 40);
      for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) * Math.PI / 7; c.strokeStyle = r.pal.rockDark; c.globalAlpha = .4; c.lineWidth = .05; c.beginPath(); c.moveTo(x + R + Math.cos(a) * R, y + R + Math.sin(a) * R); c.lineTo(x + R + Math.cos(a) * (R + .34), y + R + Math.sin(a) * (R + .34)); c.stroke(); } c.globalAlpha = 1;
      arch(0); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, v.open ? '#fff3cf' : '#0a2c2b'); g.addColorStop(1, v.open ? '#ffc98a' : '#07201f'); c.fillStyle = g; c.fill();
      if (v.open) { c.save(); arch(0); c.clip(); for (let i = 0; i < 3; i++) { c.globalAlpha = .3; c.fillStyle = ['#ffb48c', '#e88f72', '#b8695e'][i]; c.beginPath(); c.moveTo(x, y + h); for (let k = 0; k <= 8; k++) c.lineTo(x + k * w / 8, y + h * (.55 + i * .15) + Math.sin(k * .9 + i * 2) * .16); c.lineTo(x + w, y + h); c.fill(); } c.restore(); }
    },
  },
  keepsake: { z: 2, glow: v => ({ x: v.x + .4, y: v.y + .4, r: 1.4 }), draw(c, v, r) { const y = v.y + .4 + Math.sin(r.t * 2) * .06; c.globalAlpha = .25; disc(c, v.x + .4, y, .62, COL.yellow); c.globalAlpha = 1; drawKeepsake(c, v.index, v.x + .4, y, .85); } },
  pipe: {
    z: -1,
    draw(c, v, r) {
      const { x, y, w, h } = v, sh = v.shake && !r.calm ? Math.sin(r.t * 38) * .025 : 0;
      c.save(); c.translate(x + w / 2, y + h); c.rotate(sh + (v.shake ? .035 : 0)); c.translate(-w / 2, -h);
      c.beginPath(); c.moveTo(0, h + .3); c.lineTo(0, w / 2); c.arc(w / 2, w / 2, w / 2, Math.PI, 0); c.lineTo(w, h + .3); c.closePath(); c.fillStyle = HUE[v.hue]; c.fill();
      c.save(); c.clip(); c.fillStyle = HUE_DARK[v.hue]; c.fillRect(0, 0, w * .3, h + 1); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(w * .72, 0, w * .1, h + 1); c.restore();
      c.beginPath(); c.moveTo(0, h + .3); c.lineTo(0, w / 2); c.arc(w / 2, w / 2, w / 2, Math.PI, 0); c.lineTo(w, h + .3); brush(c, 0, 0, w, h, x, '#fff', '#401b10', 40);
      c.fillStyle = COL.deep; rr(c, w * .28, h * .62, w * .44, .5, .2); c.fill();
      hueMark(c, v.hue, w / 2, h * .32, w * .3, 'rgba(7,48,47,.6)'); c.restore();
    },
  },
  mural: {
    z: -3, glow: v => v.lit ? { x: v.x + v.w / 2, y: v.y + v.h / 2, r: v.w * .6 } : null,
    draw(c, v, r) {
      const { x, y, w, h } = v, n = v.hues.length;
      rr(c, x, y, w, h, .28); c.fillStyle = r.pal.rockDark; c.fill(); rr(c, x, y, w, h, .28); brush(c, x, y, w, h, x + y, '#cfe', '#000', 30);
      rr(c, x + .1, y + .1, w - .2, h - .2, .22); c.strokeStyle = v.lit ? COL.cream : r.pal.rockLit; c.globalAlpha = v.lit ? .6 : .5; c.lineWidth = .06; c.stroke(); c.globalAlpha = 1;
      v.hues.forEach((q: string, i: number) => {
        const cx = x + w * (i + .5) / n, cy = y + h / 2, R = Math.min(h * .33, w / n * .38);
        if (v.lit) { disc(c, cx, cy, R, HUE[q]); c.beginPath(); c.arc(cx, cy, R, 0, 7); brush(c, cx - R, cy - R, R * 2, R * 2, i + x, '#fff', '#401b10', 14); hueMark(c, q, cx, cy, R * .72, 'rgba(7,48,47,.7)'); }
        else { c.globalAlpha = .35; disc(c, cx, cy, R, r.pal.rockLit); c.globalAlpha = 1; }
        if (i < v.done) { c.strokeStyle = COL.yellow; c.lineWidth = .09; c.beginPath(); c.arc(cx, cy, R + .1, 0, 7); c.stroke(); }
      });
    },
  },
  gate: {
    z: -1,
    draw(c, v) {
      const { x, y, w, h } = v, j = v.slip ? Math.sin(v.y * 40) * .02 : 0;
      slab(c, x + j, y, w, h, v.hue, x, .1); c.fillStyle = COL.wood; c.fillRect(x + j - .06, y + h - 1, w + .12, .5); c.fillStyle = COL.bronze; c.fillRect(x + j - .06, y + h - 1, w + .12, .12);
      for (let k = y + .9; k < y + h - 1.4; k += 1.6) hueMark(c, v.hue, x + j + w / 2, k, .3, 'rgba(90,50,20,.45)');
    },
  },
  cloth: {
    z: 1,
    draw(c, v, r) {
      const { x, y, w, h } = v, s = .16 + (v.sag ?? 0), W = r.calm ? 0 : Math.sin(r.t * 1.6 + x) * .05, dip = (k: number) => y + Math.sin(k * Math.PI) * s;
      c.beginPath(); c.moveTo(x - .2, y); for (let i = 0; i <= 12; i++) c.lineTo(x + w * i / 12, dip(i / 12)); c.lineTo(x + w + .2, y); for (let i = 12; i >= 0; i--) c.lineTo(x + w * i / 12, dip(i / 12) + h + (i % 2 ? .16 : 0) + W * (i % 3)); c.closePath();
      c.fillStyle = HUE[v.hue]; c.fill(); brush(c, x, y, w, h + s + .3, x, '#fff', '#501b10', 40);
      c.strokeStyle = HUE_DARK[v.hue]; c.lineWidth = .07; for (const f of [.3, .7]) { c.setLineDash([.18, .14]); c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(x + w * i / 12, dip(i / 12) + h * f); c.stroke(); } c.setLineDash([]);
      for (const k of [x - .1, x + w + .1]) { c.strokeStyle = COL.wood; c.lineWidth = .16; c.beginPath(); c.moveTo(k, y + .4); c.lineTo(k, y - .7); c.stroke(); disc(c, k, y - .75, .13, COL.yellow); }
    },
  },
  ledge: {
    z: 1,
    draw(c, v, r) {
      const { x, y, w, h } = v, d = v.jolt ? Math.sin(v.jolt * 60) * .05 : 0;
      c.save(); c.translate(0, d); c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.quadraticCurveTo(x + w * .9, y + h * 1.9, x + w * .5, y + h * 1.9); c.quadraticCurveTo(x + w * .1, y + h * 1.9, x, y); c.fillStyle = r.pal.rockLit; c.fill(); brush(c, x, y, w, h * 2, x + y, '#dff', '#000', 22);
      c.strokeStyle = r.pal.mossLit; c.lineWidth = .1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + .06, y + .04); c.lineTo(x + w - .06, y + .04); c.stroke();
      if (v.leafy) for (let i = 0; i < 13; i++) { const lx = x + .1 + hash(x + i) * (w - .2), ly = y - .04 - hash(i * 3 + x) * .16 - (v.jolt ? v.jolt * hash(i) * 1.4 : 0); c.save(); c.translate(lx, ly); c.rotate(hash(i * 7) * 3); c.fillStyle = ['#ff8f7d', '#e0a94a', '#c9574c'][i % 3]; c.beginPath(); c.moveTo(-.24, 0); c.quadraticCurveTo(0, -.2, .24, 0); c.quadraticCurveTo(0, .16, -.24, 0); c.fill(); c.strokeStyle = COL.wood; c.lineWidth = .025; c.beginPath(); c.moveTo(-.2, 0); c.lineTo(.2, 0); c.stroke(); c.restore(); }
      c.restore();
    },
  },
  crate: { z: 1, draw(c, v, r) { const { x, y, w, h } = v; rr(c, x, y, w, h, .2); c.fillStyle = r.pal.rockLit; c.fill(); rr(c, x, y, w, h, .2); brush(c, x, y, w, h, 3, '#fff', '#000', 30); rr(c, x + .16, y + .16, w - .32, h - .32, .14); c.strokeStyle = r.pal.mossLit; c.globalAlpha = .7; c.lineWidth = .08; c.stroke(); c.globalAlpha = 1; } },
  vine: { z: -1, draw(c, v, r) { const { x, y, w, h } = v; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.strokeStyle = k % 2 ? r.pal.moss : r.pal.mossLit; c.lineWidth = .13; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(x + w * (k + .5) / 3 + Math.sin(i * .9 + k * 2) * .12, y + h * i / 20); c.stroke(); } for (let i = 0; i < h * 2.4; i++) { const ly = y + i / 2.4, s = i % 2 ? 1 : -1; c.fillStyle = i % 3 ? r.pal.moss : r.pal.mossLit; c.beginPath(); c.ellipse(x + w / 2 + s * .34, ly + .2, .24, .12, s * .5, 0, 7); c.fill(); } } },
  grumble: { z: -4, draw: (c, v, r) => drawGrumble(c, v as any, r) },
});
stillArt('exit', 'mural', 'gate', 'crate', 'vine', 'ledge');
