/** The credits: a slow ride up out of the canyon, back through every place, to a clear sky over Hush. */
import { COL, HUE, PALETTES, clamp, disc, hash, mix, poly } from '../render/base.ts';
import { drawPom, drawWick, wickHalo } from '../render/friends.ts';
import { bake, camera, fill, over, pose, rc, stage, type Stage } from './stage.ts';
import { LAMPS, VELU, bellGold, lamp, lanterns, puff, pup, ranges, stars, velu } from './cast.ts';
import type { StoryScene } from './scenes.ts';

export const CREDITS: string[] = [
  'Half a Map', '',
  'Made by', 'Stephen (Gear-Box-Git)', 'with Claude', '',
  'Story, rooms, pictures, music and code', 'Stephen and Claude', '',
  'Lettering', 'Grandstander and Figtree', 'SIL Open Font License 1.1', '',
  'Built with', 'Electron', 'PeerJS', 'ws', 'MIT License', '',
  'Every picture is drawn', 'and every sound is made', 'by the game itself', '',
  'Thank you for listening', 'Thank you for looking',
];

const LEN = 80, BAND = 7.5, TOP = -BAND * 5;             // world y falls as the ride rises; band i covers [-i*BAND, -(i+1)*BAND]
const ORDER = [4, 3, 2, 1, 0], tone = (k: 'rock' | 'rockLit' | 'moss' | 'mossLit') => ORDER.map(p => PALETTES[p][k]);
function tall(c: Stage['c'], cols: string[], top: string, a = 1) { const g = c.createLinearGradient(0, 3, 0, TOP - 7); cols.forEach((col, i) => { g.addColorStop(clamp((3 + (i + .1) * BAND) / (3 - TOP + 7)), col); g.addColorStop(clamp((3 + (i + .72) * BAND) / (3 - TOP + 7)), col); }); g.addColorStop(1, top); c.globalAlpha = a; return g; }
const edge = (y: number, d: number) => 5.9 + Math.sin(y * .42 + d) * .5 + Math.sin(y * 1.13 + d * 3) * .22 + clamp((TOP + 1.5 - y) / 2) * 9;

function ride(s: Stage, t: number) {
  const { c } = s, k = clamp(t / (LEN - 8)), cy = mix(-1, TOP - 4.4, k < .06 ? k * k / .12 : k > .94 ? 1 - (1 - k) ** 2 / .12 * .97 / .97 : (k - .03) / .94), d = s.calm ? 0 : 1;
  camera(s, 0, cy, 1, v => {
    const T = cy - v.vh / 2 - 1, B = cy + v.vh / 2 + 1, seen = (y: number, r = 3) => y > T - r && y < B + r;
    fill(v, tall(c, ORDER.map((p, i) => i % 2 ? PALETTES[p].sky[1] : PALETTES[p].sky[0]), '#0a2f38')); if (T < TOP) stars(c, -9, TOP - 10, 18, 10, 120, t * d, clamp((TOP - T) / 5));
    ORDER.forEach((p, i) => { const y = -i * BAND + (cy + i * BAND + 2) * .16; if (!seen(y, 9)) return; c.save(); c.globalAlpha = .7; c.translate(0, y); bake(v, 'cr' + i, -9, -6, 18, 12, u => { ranges(u, -9, 9, -1, PALETTES[p].hills, PALETTES[p].mist, i * 3.3 + 1, .9); u.globalCompositeOperation = 'destination-in'; const g = u.createLinearGradient(0, .8, 0, 3.6); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); u.fillStyle = g; u.fillRect(-9, -7, 18, 14); }, .6); c.restore(); });
    // moon-bright sky at the top
    if (T < TOP) { puff(c, -4.3, TOP - 5.6, 3.4, 3.4, '#cfeee2', .4); disc(c, -4.3, TOP - 5.6, .95, '#d9f0e2'); disc(c, -4.05, TOP - 5.75, .2, '#b4dccb'); disc(c, -4.6, TOP - 5.3, .13, '#b4dccb'); disc(c, -4.55, TOP - 5.95, .1, '#b4dccb'); }
    // canyon walls either side
    for (const m of [-1, 1]) {
      const p: number[] = []; for (let y = T; y <= B; y += .3) p.push(m * edge(y, m), y); c.beginPath(); c.moveTo(m * 20, T); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.lineTo(m * 20, B); c.closePath(); c.fillStyle = tall(c, tone('rock'), PALETTES[0].rock); c.fill();
      c.strokeStyle = tall(c, tone('rockLit'), PALETTES[0].rockLit); c.save(); c.clip(); for (const [w, a] of [[1.6, .16], [.7, .26]]) { c.lineWidth = w; c.globalAlpha = a; poly(c, p); c.stroke(); } for (let i = 0; i < 230; i++) { const y = 2 - hash(i * 2.9 + m) * 44, x = m * (5.4 + hash(i * 1.3 + m) * 4); if (!seen(y, 0)) continue; c.globalAlpha = .1 + hash(i) * .16; c.lineWidth = .04 + hash(i * 7) * .13; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .4, y - .08, x + .5 + hash(i * 3), y); c.stroke(); } c.restore();
      c.strokeStyle = tall(c, tone('moss'), PALETTES[0].moss); c.lineWidth = .12; poly(c, p); c.stroke(); c.globalAlpha = 1;
    }
    const at = (band: number, f: number) => -(band + f) * BAND;
    if (seen(at(0, .2))) { lanterns(c, -5.7, at(0, .42), 5.8, at(0, .36), 1.1, 11, t, s.calm); }
    if (seen(at(0, .05))) bellGold(c, 0, -3.6, 1.05, Math.sin(t * .8) * .04 * d, 0, .3);
    const ledge = (m: number, y: number, w: number, place: number) => { const x = m * (edge(y, m) - w); c.fillStyle = PALETTES[place].rock; c.beginPath(); c.moveTo(x, y); c.lineTo(m * 9, y); c.lineTo(m * 9, y + 1.2); c.quadraticCurveTo(x + m * w * .5, y + .8, x, y); c.fill(); c.strokeStyle = PALETTES[place].mossLit; c.lineWidth = .08; c.beginPath(); c.moveTo(x, y); c.lineTo(m * 9, y); c.stroke(); return x; };
    if (seen(at(1, .5))) { const y = at(1, .42), x = ledge(-1, y, 1.7, 3); pup(c, x + 1, y + .04, .62, '#9a5263', '#54222f', t, 0, 1); pup(c, x - .2, y + .04, .5, '#7d6a86', '#40334a', t + 2, .5 + .5 * Math.sin(t * .5), 1); }
    if (seen(at(2, .5))) for (let i = 0; i < 5; i++) { const y = at(2, .14 + i * .16), m = i % 2 ? 1 : -1, x = m * (edge(y, m) - .25), q = .5 + .5 * Math.sin(t * .7 * (d || .3) + i * 2); c.save(); c.translate(x, y); c.rotate(m * .5 + i); c.fillStyle = '#d9f4f4'; c.globalAlpha = .8; poly(c, [-.18, -.7, .22, -.52, .3, .6, -.12, .72], true); c.fill(); c.globalAlpha = q * .8; c.fillStyle = [HUE.coral, HUE.yellow, HUE.teal][i % 3]; poly(c, [-.18, -.7, .22, -.52, .02, .2], true); c.fill(); c.restore(); c.globalAlpha = 1; }
    if (seen(at(3, .4), 5)) for (let i = 0; i < 22; i++) { const m = i % 2 ? 1 : -1, y = at(3, .02 + hash(i * 3) * .3), x = m * (4.75 + hash(i * 5) * 1.5), h = 2 + hash(i * 7) * 1.8, b = Math.sin(t * .9 * d + i) * .16; c.strokeStyle = i % 3 ? '#86a84f' : '#5c8a45'; c.lineWidth = .08; c.beginPath(); c.moveTo(x, y + .6); c.quadraticCurveTo(x, y - h * .5, x + b - m * .2, y - h); c.stroke(); c.save(); c.translate(x + b - m * .2, y - h); c.rotate(b - m * .1); c.fillStyle = i % 5 ? '#b98a4a' : COL.coral; c.beginPath(); c.ellipse(0, -.3, .1, .36, 0, 0, 7); c.fill(); c.restore(); }
    if (seen(at(4, .5))) for (let j = 0; j < 2; j++) { const y = at(4, .2 + j * .42), x0 = -5.8, x1 = 5.8; c.strokeStyle = COL.wood; c.lineWidth = .05; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(0, y + 2.2, x1, y - .5); c.stroke(); for (let i = 1; i < 14; i++) { const f = i / 14, x = mix(x0, x1, f), yy = (1 - f) ** 2 * y + 2 * f * (1 - f) * (y + 2.2) + f * f * (y - .5), w = Math.sin(t * 1.5 * d + i) * .07; c.fillStyle = [COL.coral, COL.yellow, COL.cream][(i + j) % 3]; poly(c, [x - .22, yy, x + .22, yy, x + w, yy + .55], true); c.fill(); } }
    if (T < TOP + 4) for (const [m, look, x] of [[-1, 3, 7.6], [-1, 0, 8.7]] as const) velu(c, pose('pom', m * x, TOP + 1.4 - (x - 7.3) * .03, { face: 1, aim: -.6 }), VELU[look], rc(s, t), { seed: x, joy: k > .97 ? .5 : 0 });
    if (T < TOP + 4) { lamp(c, pose('wick', 7.6, TOP + 1.4, { face: -1, aim: -.3 }), LAMPS[2], rc(s, t), { joy: k > .97 ? .5 : 0 }); lamp(c, pose('wick', 8.6, TOP + 1.4, { face: -1 }), LAMPS[1], rc(s, t), { seed: 3 }); }
    // the friends, in a basket under three warm seedpods
    const bx = 4.05 + Math.sin(t * .33) * .22 * d, by = cy + 1.9 + Math.sin(t * .7) * .12 * d, sw = Math.sin(t * .6) * .04 * d; c.save(); c.translate(bx, by - 3.6); c.rotate(sw);
    for (const [x, y, r, col] of [[-.62, .1, .56, '#e6b566'], [.64, 0, .52, '#ff8f7d'], [0, -.52, .66, '#ffdf8c']] as const) { c.strokeStyle = COL.wood; c.lineWidth = .035; c.beginPath(); c.moveTo(x, y + r); c.lineTo(x * 1.25, 3); c.stroke(); puff(c, x, y, r * 2.1, r * 2.1, '#ffdf8c', .35); c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * .86, r, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(122,74,28,.35)'; c.lineWidth = .035; for (const q of [-.5, 0, .5]) { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + q * r * 1.6, y, x, y + r); c.stroke(); } }
    c.scale(1.12, 1.12); wickHalo(c, -.36, 3.3); drawWick(c, pose('wick', -.36, 3.3, { aim: -.1 }), rc(s, t)); drawPom(c, pose('pom', .3, 3.3, { aim: Math.sin(t * .4) * .5, acting: t % 11 > 9.6 && t % 11 < 10.3 ? 1 : 0 }), rc(s, t)); c.scale(1 / 1.12, 1 / 1.12);
    c.fillStyle = '#a8743a'; c.beginPath(); c.moveTo(-.98, 2.98); c.lineTo(1.0, 2.98); c.quadraticCurveTo(.92, 3.85, .55, 3.9); c.lineTo(-.55, 3.9); c.quadraticCurveTo(-.9, 3.85, -.98, 2.98); c.fill(); c.strokeStyle = '#7a4f22'; c.lineWidth = .05; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-.92 + i * .06, 3.24 + i * .22); c.lineTo(.92 - i * .06, 3.24 + i * .22); c.stroke(); } for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-.78 + i * .26, 3.05); c.lineTo(-.6 + i * .2, 3.86); c.stroke(); } c.strokeStyle = '#d9a45a'; c.lineWidth = .13; c.beginPath(); c.moveTo(-1.02, 2.98); c.lineTo(1.04, 2.98); c.stroke(); c.restore();
    if (d) for (let i = 0; i < 5; i++) { const y = Math.floor(T / 5) * 5 + i * 3.1; puff(c, -6 + ((i * 4.7 + t * .3) % 14), y, 3.4, .6, '#e8f7ee', .16); }
  });
  // a quiet column for the names
  c.globalAlpha = 1; const g = c.createLinearGradient(-4.6, 0, 3.4, 0); g.addColorStop(0, 'rgba(4,27,28,0)'); g.addColorStop(.28, 'rgba(4,27,28,.4)'); g.addColorStop(.72, 'rgba(4,27,28,.4)'); g.addColorStop(1, 'rgba(4,27,28,0)'); c.fillStyle = g; c.fillRect(-4.6, -s.vh / 2 - 1, 8, s.vh + 2);
  fill(s, COL.ink, 1 - over(t, 0, 1.2));
}
export const CREDITS_SCENE: StoryScene = { id: 'credits', length: LEN, caption: 'Pom and Wick ride a basket up out of the canyon, back through every place they passed, to a clear sky.', beats: [{ t: 0, cue: 'credits-theme' }], draw(c, w, h, t, o) { t = clamp(t, 0, LEN); stage(c, w, h, o, s => ride(s, t)); } };
