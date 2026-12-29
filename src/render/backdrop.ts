/** Far scenery for Wick's half: gradient sky, three misty ranges and one signature shape per place. Baked once, then slid. */
import { COL, PALETTES, canvas, disc, halo, hash, type C2, type Palette } from './base.ts';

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

/** How many rows at the top of a range hold nothing, so that they need not be copied. Read from a thumbnail. */
function emptyTop(el: HTMLCanvasElement): number {
  const [s, q] = canvas(48, 48); q.imageSmoothingQuality = 'high'; q.drawImage(el, 0, 0, 48, 48); void s; const a = q.getImageData(0, 0, 48, 48).data;
  let i = 0; while (i < 48 * 48 && !a[i * 4 + 3]) i++; return Math.max(0, Math.floor(i / 48) - 2) / 48 * el.height;
}
export class Backdrop {
  private key = ''; private sky!: HTMLCanvasElement; private img: HTMLCanvasElement[] = []; private span: number[] = [];
  private bake(place: number, roomW: number, vw: number, vh: number, px: number, seed: number) {
    const pal = PALETTES[place], [sky, q] = canvas(vw * px / 4, vh * px / 4); this.sky = sky; q.scale(px / 4, px / 4);
    const g = q.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, pal.sky[0]); g.addColorStop(1, pal.sky[1]); q.fillStyle = g; q.fillRect(0, 0, vw + 1, vh + 1); halo(q, vw * .7, vh * .2, vh * .7, 'rgba(255,240,200,.4)', 'rgba(255,240,200,0)');
    this.todo = [.12, .3, .52].map((d, i) => () => {
      const w = vw + Math.max(0, roomW - vw) * d + .5, res = Math.min(px, 4096 / w) * (i === 2 ? .8 : .65), [el, c] = canvas(w * res, vh * res);
      c.scale(res, res);
      const g = ridge(seed + i * 5.3, vh * (.42 + i * .15), 1.5 - i * .15);
      c.fillStyle = pal.hills[i]; c.beginPath(); c.moveTo(0, vh); for (let x = 0; x <= w + .3; x += .3) c.lineTo(x, g(x)); c.lineTo(w, vh); c.fill();
      DRESSING[place]?.(c, i as 0 | 1 | 2, w, vh, pal, g, seed - 48);
      c.globalCompositeOperation = 'source-atop';
      for (let k = 0; k < w * 7; k++) { const x = hash(k * 1.1 + i) * w, y = hash(k * 2.7 + i) * vh, l = .5 + hash(k * 3.9) * 2.4; c.globalAlpha = .035 + hash(k) * .05; c.strokeStyle = k % 2 ? '#fff' : COL.deep; c.lineWidth = .05 + hash(k * 4.4) * .3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - .2, x + l, y + (hash(k * 8) - .5) * .4); c.stroke(); }
      c.globalAlpha = 1; const m = c.createLinearGradient(0, vh * (.5 + i * .12), 0, vh); m.addColorStop(0, 'rgba(255,255,255,0)'); m.addColorStop(1, pal.mist); c.globalAlpha = .34 - i * .08; c.fillStyle = m; c.fillRect(0, 0, w, vh);
      this.img[i] = el; this.span[i] = w; this.tops[i] = Math.floor(emptyTop(el));
    });
  }
  private todo: (() => void)[] = []; private tops: number[] = []; private far?: [HTMLCanvasElement, C2]; private farKey = ''; private farF = 0; private farT = 0;
  /** Get ready for a room, one range per call so that no frame is held up. True while there is more to do. */
  prepare(place: number, roomW: number, vw: number, vh: number, px: number, seed: number): boolean {
    const key = [place, roomW, vw.toFixed(2), vh.toFixed(2), Math.round(px), seed].join();
    if (key !== this.key) { this.drop(); this.key = key; this.bake(place, roomW, vw, vh, px, seed); }
    this.todo.shift()?.(); return this.todo.length > 0;
  }
  drop() { for (const i of this.img) if (i) i.width = 0; if (this.sky) this.sky.width = 0; this.img = []; this.span = []; this.todo = []; this.key = ''; }
  /** `f` is how far through the room the camera is, 0..1. */
  draw(c: C2, place: number, roomW: number, vw: number, vh: number, px: number, f: number, t: number, seed: number) {
    while (this.prepare(place, roomW, vw, vh, px, seed));
    // composed small, then copied up in one opaque go; while nobody moves it is only touched now and then, since fog drifts slowly
    const pal = PALETTES[place], q = .65 * px, W = Math.ceil(vw * q), H = Math.ceil(vh * q); this.far ??= canvas(1, 1); const [el, d] = this.far, fresh = el.width !== W || el.height !== H || this.farKey !== this.key;
    if (fresh) { el.width = W; el.height = H; this.farKey = this.key; }
    if (fresh || Math.abs(f - this.farF) * (roomW - vw) * px * .5 > .3 || t < this.farT || t - this.farT > .07) {
      this.farF = f; this.farT = t; d.setTransform(W / vw, 0, 0, H / vh, 0, 0); d.globalAlpha = 1; d.drawImage(this.sky, 0, 0, vw, vh);
      this.img.forEach((im, i) => { const top = this.tops[i], res = im.width / this.span[i]; d.drawImage(im, 0, top, im.width, im.height - top, -(this.span[i] - vw) * f, top / res, this.span[i], vh - top / res); mist(d, vw, vh, vh * (.5 + i * .16), t * (.12 + i * .07) + i * 9, pal.mist, .1); });
    }
    c.drawImage(el, 0, 0, vw, vh);
  }
}
const banks = new Map<string, HTMLCanvasElement[]>();
/** One wisp: a loose heap of soft puffs, so that fog reads as fog and not as a smudge. */
function bank(col: string): HTMLCanvasElement[] {
  let el = banks.get(col); if (el) return el; if (banks.size > 12) banks.clear();
  banks.set(col, el = [0, 60, 120].map(from => wisp(col, from))); return el;
}
function wisp(col: string, from: number) {
  const [e, q] = canvas(384, 112);
  for (let i = from; i < from + 46; i++) { const u = hash(i * 1.7) * 2 - 1, e2 = 1 - u * u, r = 12 + hash(i * 3.1) * 30 * e2, x = 192 + u * 150, y = 58 + (hash(i * 5.3) - .5) * 50 * e2; q.globalAlpha = .05 + .16 * e2 * hash(i * 7.9); halo(q, x, y, r * 1.5, col, col + '00', r * .62); }
  return e;
}
/** A drifting bank of fog. */
export function mist(c: C2, w: number, h: number, y: number, t: number, col: string, a: number, size = 1) {
  const el = bank(col), was = c.globalAlpha; void h;
  for (let i = 0; i < 4; i++) { const x = ((i * 7.3 + t * (1 + i * .2)) % (w + 14)) - 7, r = 4.6 + i % 3; c.globalAlpha = Math.min(1, a * 1.35); c.drawImage(el[(i + Math.round(Math.abs(y))) % 3], x - r * size, y + Math.sin(i * 2.1) * .7 - r * .3 * size, r * 2 * size, r * .6 * size); }
  c.globalAlpha = was;
}
