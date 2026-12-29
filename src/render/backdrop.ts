/** Far scenery for Wick's half: gradient sky, three misty ranges and one signature shape per place. Baked once, then slid. */
import { COL, PALETTES, canvas, disc, hash, type C2, type Palette } from './base.ts';

export interface Layer { depth: number; draw(c: C2, w: number, h: number, pal: Palette): void }   // depth 0 = fixed, 1 = moves with the room
/** Extra shapes painted onto each range. x runs over the layer; y is up from the bottom, both in units. */
export type Dressing = (c: C2, layer: 0 | 1 | 2, w: number, h: number, pal: Palette, ground: (x: number) => number, room: number) => void;   // room = 1..6 within the place
export const DRESSING: (Dressing | undefined)[] = [rim];
export function dressPlace(place: number, d: Dressing) { DRESSING[place] = d; }

function ridge(seed: number, base: number, amp: number) { return (x: number) => base + Math.sin(x * .21 + seed) * amp + Math.sin(x * .47 + seed * 2.3) * amp * .45 + Math.sin(x * 1.3 + seed) * amp * .06; }

/** The Rim: canyon pillars and lines of travellers' cloth. */
function rim(c: C2, layer: 0 | 1 | 2, w: number, h: number, pal: Palette, ground: (x: number) => number) {
  for (let i = 0; i < w / 6; i++) {
    const x = i * 6 + hash(i * 3 + layer * 17) * 4, s = 1 + hash(i + layer * 9) * 1.4, gy = ground(x), top = gy - (2.5 + hash(i * 5 + layer) * 4) * (1 + layer * .25);
    c.fillStyle = pal.hills[layer]; c.beginPath(); c.moveTo(x - s * 1.2, gy + 2); c.bezierCurveTo(x - s * .7, gy - 1, x - s * .9, top + 1, x - s * .75, top); c.quadraticCurveTo(x, top - .5, x + s * .8, top + .1); c.bezierCurveTo(x + s * .7, top + 2, x + s * .8, gy - 1, x + s * 1.3, gy + 2); c.fill();
    if (layer === 1 && i % 2 === 0) { const x2 = x + 6; c.strokeStyle = COL.wood; c.globalAlpha = .55; c.lineWidth = .05; c.beginPath(); c.moveTo(x, top + .3); c.quadraticCurveTo((x + x2) / 2, top + 2.4, x2, top + .6); c.stroke(); for (let k = 1; k < 6; k++) { const f = k / 6, fx = x + 6 * f, fy = top + .3 + Math.sin(f * Math.PI) * 1.05 + f * .3; c.fillStyle = [COL.coral, COL.yellow, COL.cream][k % 3]; c.beginPath(); c.moveTo(fx - .28, fy); c.lineTo(fx + .28, fy); c.lineTo(fx + .05, fy + .75); c.fill(); } c.globalAlpha = 1; }
  }
}

export class Backdrop {
  private key = ''; private img: HTMLCanvasElement[] = []; private span: number[] = [];
  private bake(place: number, roomW: number, vw: number, vh: number, px: number, seed: number) {
    const pal = PALETTES[place]; this.img = []; this.span = [];
    [.12, .3, .52].forEach((d, i) => {
      const w = vw + Math.max(0, roomW - vw) * d + .5, res = Math.min(px, 4096 / w) * (i === 2 ? .8 : .65), [el, c] = canvas(w * res, vh * res);
      c.scale(res, res);
      const g = ridge(seed + i * 5.3, vh * (.42 + i * .15), 1.5 - i * .15);
      c.fillStyle = pal.hills[i]; c.beginPath(); c.moveTo(0, vh); for (let x = 0; x <= w + .3; x += .3) c.lineTo(x, g(x)); c.lineTo(w, vh); c.fill();
      DRESSING[place]?.(c, i as 0 | 1 | 2, w, vh, pal, g, seed - 48);
      c.globalCompositeOperation = 'source-atop';
      for (let k = 0; k < w * 7; k++) { const x = hash(k * 1.1 + i) * w, y = hash(k * 2.7 + i) * vh, l = .5 + hash(k * 3.9) * 2.4; c.globalAlpha = .035 + hash(k) * .05; c.strokeStyle = k % 2 ? '#fff' : COL.deep; c.lineWidth = .05 + hash(k * 4.4) * .3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - .2, x + l, y + (hash(k * 8) - .5) * .4); c.stroke(); }
      c.globalAlpha = 1; const m = c.createLinearGradient(0, vh * (.5 + i * .12), 0, vh); m.addColorStop(0, 'rgba(255,255,255,0)'); m.addColorStop(1, pal.mist); c.globalAlpha = .34 - i * .08; c.fillStyle = m; c.fillRect(0, 0, w, vh);
      this.img.push(el); this.span.push(w);
    });
  }
  /** `f` is how far through the room the camera is, 0..1. */
  draw(c: C2, place: number, roomW: number, vw: number, vh: number, px: number, f: number, t: number, seed: number) {
    const key = [place, roomW, vw.toFixed(2), vh.toFixed(2), Math.round(px), seed].join();
    if (key !== this.key) { this.bake(place, roomW, vw, vh, px, seed); this.key = key; }
    const pal = PALETTES[place], g = c.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, pal.sky[0]); g.addColorStop(1, pal.sky[1]); c.fillStyle = g; c.fillRect(0, 0, vw, vh);
    const s = c.createRadialGradient(vw * .7, vh * .2, 0, vw * .7, vh * .2, vh * .7); s.addColorStop(0, 'rgba(255,240,200,.4)'); s.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = s; c.fillRect(0, 0, vw, vh);
    this.img.forEach((im, i) => { c.drawImage(im, -(this.span[i] - vw) * f, 0, this.span[i], vh); mist(c, vw, vh, vh * (.5 + i * .16), t * (.12 + i * .07) + i * 9, pal.mist, .1); });
  }
}
/** A drifting bank of fog. */
export function mist(c: C2, w: number, h: number, y: number, t: number, col: string, a: number) {
  c.save(); c.fillStyle = col;
  for (let i = 0; i < 4; i++) { const x = ((i * 7.3 + t * (1 + i * .2)) % (w + 12)) - 6, r = 4 + i % 3; c.globalAlpha = a; const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.save(); c.translate(x, y + Math.sin(i * 2.1) * .7); c.scale(r, r * .24); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
  c.restore();
}
