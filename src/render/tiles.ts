/** Rock painted once in squares and then copied. Holds only what is near the view, and lets go of the squares seen longest ago. */
import { canvas, type C2 } from './base.ts';

const SIZE = 512;
export class Tiles {
  private kept = new Map<string, HTMLCanvasElement | null>(); private key = '';
  /** `paint` gets a context scaled to units and the window it must cover. `blank` says a window needs no picture at all. */
  constructor(paint: Tiles['paint'], blank: Tiles['blank']) { this.paint = paint; this.blank = blank; }
  private paint: (c: C2, x0: number, y0: number, x1: number, y1: number) => void; private blank: (x0: number, y0: number, x1: number, y1: number) => boolean;
  clear() { for (const t of this.kept.values()) if (t) t.width = 0; this.kept.clear(); }
  get pixels() { let n = 0; for (const t of this.kept.values()) if (t) n += t.width * t.height; return n; }
  private get(i: number, j: number, px: number): HTMLCanvasElement | null {
    const id = i + ',' + j; let t = this.kept.get(id);
    if (t === undefined) {
      const s = SIZE / px; t = null;
      if (!this.blank(i * s, j * s, (i + 1) * s, (j + 1) * s)) { const [el, q] = canvas(SIZE + 2, SIZE + 2); q.setTransform(px, 0, 0, px, -i * SIZE, -j * SIZE); this.paint(q, i * s, j * s, (i + 1) * s, (j + 1) * s); t = el; }
    } else this.kept.delete(id);
    this.kept.set(id, t); return t;
  }
  private span(x: number, y: number, w: number, h: number, px: number) { const s = SIZE / px; return [Math.floor(x / s), Math.floor((x + w) / s), Math.floor(y / s), Math.floor((y + h) / s)]; }
  private use(px: number, key: string) { const k = px.toFixed(3) + key; if (k !== this.key) { this.clear(); this.key = k; } }
  /** Paint at most one square in or just around this window. True if there was one to paint. */
  ahead(x: number, y: number, w: number, h: number, px: number, key: string, rim: number): boolean {
    this.use(px, key); const [a, b, c, d] = this.span(x - rim, y - rim / 3, w + rim * 2, h + rim * 2 / 3, px);
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (!this.kept.has(i + ',' + j)) { const real = this.get(i, j, px); if (real) return true; }
    return false;
  }
  draw(c: C2, x: number, y: number, w: number, h: number, px: number, key: string) {
    this.use(px, key); const [a, b, e, d] = this.span(x, y, w, h, px), s = SIZE / px;
    for (let j = e; j <= d; j++) for (let i = a; i <= b; i++) { const t = this.get(i, j, px); if (t) c.drawImage(t, i * s, j * s, t.width / px, t.height / px); }
    const room = (b - a + 3) * (d - e + 3); if (this.kept.size > room) for (const [k, t] of this.kept) { if (this.kept.size <= room) break; if (t) t.width = 0; this.kept.delete(k); }
  }
}
