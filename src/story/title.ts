/** The title: one bell, two halves. Pom calls it into outline, Wick shines it into gold. Loops without a seam. */
import { COL, PALETTES, hash, poly } from '../render/base.ts';
import { drawPom, drawWick, wickHalo } from '../render/friends.ts';
import { bake, camera, down, fill, over, pose, rc, stage, swell, type SceneOpts, type Stage } from './stage.ts';
import { bellGold, bellLine, heard, land, litLine, puff, ranges, ring } from './cast.ts';
import type { StoryScene } from './scenes.ts';

export const LOOP = 60, CALLS = 6, SPEED = 2.6;          // seconds; everything below repeats a whole number of times in LOOP
const PX = -5, WX = 5.1, GY = 2.15, BY = -1.95, BS = 1.46, HORN: [number, number] = [PX + 1.28, GY - 2.75];
const cliffL = (x: number) => GY + .1 * Math.sin(x * 1.1) + (x > -3.5 ? (x + 3.5) ** 2 * 1.7 : 0), cliffR = (x: number) => GY + .06 * Math.sin(x * .9 + 1) + (x < 3.6 ? (3.6 - x) ** 2 * 1.7 : 0);

/** Everything Pom knows: nothing but lines, brightest where the call has just been. */
function left(s: Stage, t: number) {
  const { c } = s, L = -s.vw / 2, age = t % CALLS - 1.1, lw = s.contrast ? .06 : .04;
  fill(s, COL.ink); puff(c, PX + .6, GY - 1.6, 7, 6, '#0c4745', 1); puff(c, 0, 0, 4.4, 4.4, '#0a3c3b', .8);
  const lit = (x: number, y: number) => { let v = 0; for (const o of [0, CALLS]) v = Math.max(v, heard(age + o, Math.hypot(x - HORN[0], y - HORN[1]), SPEED, 1.9)); return v; };
  const line = (p: number[], base: number, w = 1) => litLine(c, p, lit, base, lw * w);
  // hollow pillars, far to near
  for (let k = 0; k < 7; k++) { const x = -s.vw / 2 + .4 + k * 1.35 + hash(k * 3) * .5, w = .42 + hash(k * 5) * .4, top = -2.4 + hash(k * 7.7) * 2.6 + (x > -2.6 ? 1.5 : 0), p: number[] = []; if (x > -1.7) continue; for (let i = 0; i <= 8; i++) p.push(x - w - .1 * Math.sin(i * .7 + k), 3.6 - (3.6 - top) * i / 8); for (let i = 0; i <= 6; i++) p.push(x - w * Math.cos(i / 6 * Math.PI), top - Math.sin(i / 6 * Math.PI) * w * .5); for (let i = 1; i <= 8; i++) p.push(x + w + .1 * Math.sin(i * .8 + k), top + (3.6 - top) * i / 8); line(p, .1 + (k % 3) * .03, .8); }
  const g: number[] = []; for (let x = L - .2; x < -2; x += .24) g.push(x, cliffL(x)); c.fillStyle = COL.ink; c.beginPath(); c.moveTo(L, 6); for (let i = 0; i < g.length; i += 2) c.lineTo(g[i], g[i + 1]); c.lineTo(-1.6, 6); c.fill(); line(g, .42, 1.4);
  for (let k = 0; k < 5; k++) { const p: number[] = []; for (let x = L; x < -2.2 - k * .5; x += .5) p.push(x, cliffL(Math.min(x, -3.4)) + .55 + k * .52 + Math.sin(x * .8 + k * 2) * .12); line(p, .05, .7); }
  for (const o of [0, CALLS]) ring(c, ...HORN, age + o, SPEED, 9.5, COL.teal, s.contrast ? .085 : .065);
  const B = lit(0, .1); c.globalAlpha = .5 + B * .5; bellLine(c, 0, BY, BS, sway(t, s), 0, COL.teal, s.contrast ? .075 : .055, '#072f2f'); c.globalAlpha = 1;
  const q = t % CALLS; puff(c, PX, GY - 1, 2.6, 2.2, '#28635e', .35);
  camera(s, 0, 0, 1, () => { c.save(); c.translate(PX, GY); c.scale(2, 2); drawPom(c, pose('pom', 0, 0, { charge: swell(q, .35, .95, 1.05, 1.2) * .7, acting: q > 1.1 && q < 2.1 ? 1 : 0, aim: -.35 * swell(q, .4, 1.1, 2.1, 3) }), { ...rc(s, clock(t)) }); c.restore(); });
  motes(s, t, COL.teal, -1);
}
/** The friends move at multiples of a tenth of a radian a second, so this clock comes round exactly at LOOP. */
const clock = (t: number) => t * 20 * Math.PI / LOOP;
const sway = (t: number, s: Stage) => Math.sin(t * Math.PI / 3) * (s.calm ? .006 : .028) + swellSway(t % CALLS) * (s.calm ? .1 : 1);
const swellSway = (q: number) => q > 3.1 ? Math.sin((q - 3.1) * Math.PI * 1.38) * .05 * Math.exp(-(q - 3.1) * .8) * (1 - over(q, 5.2, 6)) : 0;   // the call arrives, the bell remembers

/** Everything Wick knows: colour and light. */
function right(s: Stage, t: number) {
  const { c } = s, R = s.vw / 2, pal = PALETTES[0];
  fill(s, down(s, [0, '#58ac9d'], [.6, '#8cc7a4'], [1, '#3b958a'])); puff(c, 4.4, -2.2, 5.5, 4.2, '#ffeec0', .5);
  bake(s, 'title-r', -1, -4.6, R + 1.4, 9.2, q => { ranges(q, -1, R + .4, -.4, pal.hills, pal.mist, 2.2, .9); }, .8);
  if (!s.calm) for (let i = 0; i < 3; i++) puff(c, 1 + i * 3 + Math.sin(t * Math.PI / 10 + i * 2) * .8, 1.1 + i * .7, 3.6, .7, '#dff5ea', .3);
  bake(s, 'title-g', 1, GY - 1, R, 4, q => land(q, 1.4, R + .4, cliffR, 5, { rock: '#12423f', lit: pal.rockLit, dark: pal.rockDark, moss: pal.moss, mossLit: pal.mossLit }, 5));
  // the beam: one bold, soft-edged triangle, as in the pitch
  const q = (t + 1.5) % CALLS, shut = q > 5.1 && q < 5.32 || q > 5.5 && q < 5.72, on = shut ? .12 : 1, ex = WX - .5, ey = GY - 3.42;
  c.save(); c.globalCompositeOperation = 'screen'; const g = c.createLinearGradient(ex, ey, -.4, -.2); g.addColorStop(0, 'rgba(255,223,140,.85)'); g.addColorStop(.55, 'rgba(255,223,140,.42)'); g.addColorStop(1, 'rgba(255,223,140,.12)'); c.fillStyle = g;
  for (const [k, a] of [[1, .55], [.55, .5]]) { c.globalAlpha = a * on; poly(c, [ex, ey - .1 * k, -.6, -.35 - 1.75 * k, -.6, -.35 + 1.95 * k, ex, ey + .1 * k], true); c.fill(); } c.restore();
  puff(c, .2, 0, 3.2, 3, '#ffdf8c', .5 * on); bellGold(c, 0, BY, BS, sway(t, s), 0, .5 * on);
  c.save(); c.translate(WX, GY); c.scale(1.85, 1.85); wickHalo(c, 0, 0, 1.15); drawWick(c, pose('wick', 0, 0, { face: -1, aim: .28, acting: shut ? 1 : 0 }), { ...rc(s, clock(t)), calm: s.calm }); c.restore();
  motes(s, t, '#fff0bd', 1);
}
function motes(s: Stage, t: number, col: string, side: number) {
  const { c } = s; c.fillStyle = col;
  for (let i = 0; i < 26; i++) { const w = s.vw / 2, k = s.calm ? 0 : (2 + i % 3) * t / LOOP, x = ((hash(i * 3.1 + side) + k * (i % 3 ? 1 : -1)) % 1 + 1) % 1 * w, y = -4 + hash(i * 5.3) * 7 + Math.sin(t * Math.PI / 6 + i) * .15, e = Math.min(1, x * 1.5, (w - x) * 1.5); c.globalAlpha = (.12 + hash(i) * .3) * e; c.beginPath(); c.arc(side * x, y, .016 + hash(i * 9) * .03, 0, 7); c.fill(); } c.globalAlpha = 1;
}
export function titlePicture(s: Stage, t0: number) {
  const { c } = s, t = ((t0 % LOOP) + LOOP) % LOOP, w = s.vw, h = s.vh;
  for (const d of [-1, 1]) { c.save(); c.beginPath(); c.rect(d < 0 ? -w / 2 - 1 : 0, -h / 2 - 1, w / 2 + 1, h + 2); c.clip(); (d < 0 ? left : right)(s, t);
    const g = c.createLinearGradient(0, 1.9, 0, 4.6); g.addColorStop(0, 'rgba(4,27,28,0)'); g.addColorStop(1, d < 0 ? 'rgba(4,27,28,.85)' : 'rgba(7,48,47,.88)'); c.fillStyle = g; c.fillRect(-w, 1.8, w * 2, 5);   // quiet floor for the menu
    c.restore(); }
  c.strokeStyle = COL.wood; c.lineWidth = .05; c.globalAlpha = .55; for (const d of [-1, 1]) { c.strokeStyle = d < 0 ? '#28635e' : COL.wood; c.beginPath(); c.moveTo(d * .06, BY); c.lineTo(d * .06, -h / 2); c.stroke(); } c.globalAlpha = 1;
  const lw = .054; c.fillStyle = COL.cream; c.fillRect(-lw / 2, -h / 2 - 1, lw, h + 2);
}
export const TITLE: StoryScene = {
  id: 'title', length: LOOP, caption: 'Pom calls from the dark on the left, Wick shines from the hills on the right, and one great bell hangs across the line between them.',
  beats: Array.from({ length: LOOP / CALLS }, (_, i) => i).flatMap(i => [{ t: i * CALLS + 1.1, cue: 'pom-call' }, { t: i * CALLS + 3.1, cue: 'bell-far' }, { t: i * CALLS + 3.65, cue: 'wick-blink' }]),
  draw(c, w, h, t, o: SceneOpts) { stage(c, w, h, o, s => titlePicture(s, t)); },
};
