/** The twelve-word phrasebook: each word is three marks. Pom sings them, Wick blinks them. */
import { COL, disc, rr, type C2 } from './base.ts';
import type { Who } from '../core/types.ts';

export interface Word { name: string; notes: [number, number, number]; blinks: number[] }   // notes 1..3, blinks 0 short 1 long
export const WORDS: (Word | null)[] = [null,
  { name: 'hello', notes: [1, 3, 3], blinks: [0, 0, 0] }, { name: 'go', notes: [2, 3, 3], blinks: [0, 0, 1] }, { name: 'stop', notes: [3, 1, 1], blinks: [1, 1, 1] },
  { name: 'yes', notes: [2, 2, 3], blinks: [0, 1, 0] }, { name: 'no', notes: [2, 2, 1], blinks: [1, 0, 1] }, { name: 'up', notes: [1, 2, 3], blinks: [0, 1, 1] },
  { name: 'here', notes: [2, 1, 2], blinks: [1, 0, 0] }, { name: 'hush', notes: [1, 1, 1], blinks: [1, 1, 0] }, { name: 'thanks', notes: [3, 2, 3], blinks: [0, 0, 1, 1] },
  { name: 'home', notes: [3, 2, 1], blinks: [1, 0, 0, 1] }, { name: 'together', notes: [1, 3, 1], blinks: [0, 1, 1, 0] }, { name: 'friend', notes: [1, 3, 2], blinks: [1, 0, 1, 0] },
];
/** Little picture for each word, in a unit circle. */
export function wordIcon(c: C2, w: number, x: number, y: number, s: number, col: string) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = .22; c.lineCap = c.lineJoin = 'round'; const L = (...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  if (w === 1) { L(-.1, .7, -.1, -.1); for (const a of [-1.1, -.55, 0, .5]) L(-.1 + Math.sin(a) * .25, -.15 - Math.cos(a) * .2, -.1 + Math.sin(a) * .75, -.1 - Math.cos(a) * .7); }
  else if (w === 2) { L(-.7, 0, .7, 0); L(.2, -.5, .7, 0, .2, .5); } else if (w === 3) { c.beginPath(); c.arc(0, 0, .7, 0, 7); c.stroke(); L(-.35, 0, .35, 0); }
  else if (w === 4) L(-.65, .05, -.15, .55, .7, -.5); else if (w === 5) { L(-.5, -.5, .5, .5); L(.5, -.5, -.5, .5); } else if (w === 6) { L(0, .7, 0, -.7); L(-.5, -.2, 0, -.7, .5, -.2); }
  else if (w === 7) { c.beginPath(); c.arc(0, -.2, .45, 2.6, 6.8); c.lineTo(0, .75); c.closePath(); c.stroke(); disc(c, 0, -.2, .14, col); }
  else if (w === 8) { c.beginPath(); c.arc(0, 0, .65, .6, 5); c.arc(.3, -.15, .5, 4.6, 1, true); c.closePath(); c.fill(); }
  else if (w === 9) { c.beginPath(); c.moveTo(0, .65); c.bezierCurveTo(-1.1, -.1, -.5, -.9, 0, -.3); c.bezierCurveTo(.5, -.9, 1.1, -.1, 0, .65); c.fill(); }
  else if (w === 10) { L(-.75, .05, 0, -.65, .75, .05); L(-.5, 0, -.5, .65, .5, .65, .5, 0); } else if (w === 11) { for (const s2 of [-1, 1]) { c.beginPath(); c.arc(s2 * .28, 0, .46, 0, 7); c.stroke(); } }
  else { disc(c, -.36, -.3, .24, col); disc(c, .36, -.3, .24, col); c.beginPath(); c.arc(0, .1, .6, .25, 2.9); c.stroke(); }
  c.restore();
}
/** Speech bubble. Pom's side shows the tune, Wick's side shows the blinks. `tail` slides the point along, when the bubble has had to make room for another. */
export function drawWord(c: C2, w: number, x: number, y: number, s: number, side: Who, tail = 0) {
  const W = WORDS[w]; if (!W) return;
  c.save(); c.translate(x, y); c.scale(s, s); rr(c, -1.45, -.6, 2.9, 1.2, .5); c.fillStyle = side === 'pom' ? '#0f4f4c' : COL.cream; c.fill(); c.beginPath(); c.moveTo(tail - .2, .55); c.lineTo(tail, .9); c.lineTo(tail + .2, .55); c.fill();
  const ink = side === 'pom' ? COL.cream : COL.deep; wordIcon(c, w, -.82, 0, .42, ink);
  if (side === 'pom') W.notes.forEach((n, i) => disc(c, .02 + i * .46, .26 - (n - 1) * .26, .15, COL.coral));
  else { const g = 1.2 / W.blinks.length; W.blinks.forEach((q, i) => { rr(c, -.12 + i * g, q ? -.3 : -.12, g * .72, q ? .6 : .24, .12); c.fillStyle = COL.amber; c.fill(); }); }
  c.restore();
}
