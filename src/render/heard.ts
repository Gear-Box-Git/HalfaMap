/**
 * What Pom remembers of the stone: a faint outline of the rock that calls have already reached, so the dark half slowly becomes a map.
 * Only rock, which is the same whatever the clues are, and only where Pom's own calls have been. Pipes, gates, creatures and all else must be called for again.
 */
import { FOG_CONE, RING_SPEED } from '../core/game.ts';
import type { Echo, Level } from '../core/types.ts';
import { COL, canvas, type C2 } from './base.ts';

const FINE = 26;
export class Heard {
  private all: [HTMLCanvasElement, C2] | null = null; private known: [HTMLCanvasElement, C2] | null = null; private done = new Set<string>(); private s = 1;
  clear() { for (const k of [this.all, this.known]) if (k) k[0].width = 0; this.all = this.known = null; this.done.clear(); }
  /** Each call is written down once, when its ring has gone as far as it will. */
  listen(echoes: Echo[], L: Level, path: Path2D) {
    for (const e of echoes) {
      if (e.t < e.r / RING_SPEED) continue; const id = [e.x.toFixed(1), e.y.toFixed(1), e.r, e.aim?.toFixed(1)].join(); if (this.done.has(id)) continue; this.done.add(id);
      if (!this.all) {
        const s = this.s = Math.min(FINE, 4096 / L.w), a = this.all = canvas(L.w * s, L.h * s); this.known = canvas(L.w * s, L.h * s);
        const c = a[1]; c.scale(s, s); c.lineJoin = 'round'; c.strokeStyle = COL.teal; for (const [w, q] of [[.7, .14], [.3, .3], [.09, 1]]) { c.lineWidth = w; c.globalAlpha = q; c.stroke(path); }
      }
      const s = this.s, n = e.r * 2 * s, [el, c] = canvas(n, n), g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#fff'); g.addColorStop(.8, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); if (e.aim === undefined) c.rect(0, 0, n, n); else { c.moveTo(n / 2, n / 2); c.arc(n / 2, n / 2, n / 2, e.aim - FOG_CONE, e.aim + FOG_CONE); } c.fill();
      c.globalCompositeOperation = 'source-in'; c.drawImage(this.all[0], -(e.x - e.r) * s, -(e.y - e.r) * s);
      const k = this.known![1]; k.globalCompositeOperation = 'lighten'; k.drawImage(el, (e.x - e.r) * s, (e.y - e.r) * s); el.width = 0;
    }
  }
  draw(c: C2, a: number) { if (!this.known) return; c.globalAlpha = a; c.drawImage(this.known[0], 0, 0, this.known[0].width / this.s, this.known[0].height / this.s); c.globalAlpha = 1; }
}
