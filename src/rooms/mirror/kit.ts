/** Shared machinery for the Mirror Works: kindly mirrors, doors and light that knows where it landed. */
import { DT, type Game } from '../../core/game.ts';
import type { Build } from '../../core/build.ts';
import type { Ent } from '../../core/types.ts';

const mid = (e: Ent): [number, number] => [e.x + e.w / 2, e.y + e.h / 2];
/** Which corner of the beam lies on this mirror (index into `beam`), or 0 for none. */
export function struck(g: Game, m: Ent): number {
  const b = g.s.beam, [cx, cy] = mid(m);
  for (let i = 2; i + 3 < b.length; i += 2) if (Math.hypot(b[i] - cx, b[i + 1] - cy) <= m.w / 2 + .1) return i;
  return 0;
}
/**
 * Turn a mirror so that light striking it anywhere goes exactly to (tx, ty). The glass corrects for a shaky hand,
 * so Wick only ever has to hit the mirror, never a spot on it. `from` is the mirror before it in a chain.
 * Returns true while the light really is arriving at the target.
 */
export function focus(g: Game, m: Ent, tx: number, ty: number, o: { from?: Ent; speed?: number } = {}): boolean {
  const b = g.s.beam, i = struck(g, m), [cx, cy] = mid(m), src = o.from ? mid(o.from) : g.eye();
  if (!o.from && Math.hypot(src[0] - cx, src[1] - cy) > 11) { src[0] = cx - 5; src[1] = cy + 6; }
  const proper = i > 0 && (o.from ? Math.hypot(b[i - 2] - src[0], b[i - 1] - src[1]) < o.from.w / 2 + .1 : i === 2);
  const [hx, hy, sx, sy] = proper ? [b[i], b[i + 1], b[i - 2], b[i - 1]] : [cx, cy, src[0], src[1]];
  const a = Math.atan2(sy - hy, sx - hx), t = Math.atan2(ty - hy, tx - hx);
  const want = Math.atan2(Math.sin(a) + Math.sin(t), Math.cos(a) + Math.cos(t)) + Math.PI / 2;
  const d = halfTurn(want - m.mirror!), st = (o.speed ?? 9) * DT;
  m.mirror = halfTurn(m.mirror! + Math.max(-st, Math.min(st, d)));
  return proper && Math.abs(d) < .08;
}
/** A mirror looks the same after half a turn. */
export const halfTurn = (a: number) => a - Math.PI * Math.round(a / Math.PI);

/** A round mirror, centred on (x, y). */
export const mirrorAt = (b: Build, k: string, id: string, x: number, y: number, o: object = {}) =>
  b.add(k, x - 1.15, y - 1.15, 2.3, 2.3, { id, mirror: .4, ring: 0, ...o });
/** Something centred on (x, y). */
export const centred = (b: Build, k: string, id: string, x: number, y: number, w: number, h: number, o: object = {}) => b.add(k, x - w / 2, y - h / 2, w, h, { id, ...o });
/** A door of leaded glass that rises into the rock and stays there. */
export const doorAt = (b: Build, id: string, x: number, top: number, floor: number) => b.add('glassDoor', x, top, .9, floor - top, { id, solid: 1, block: true, top, open: false });
export function openDoor(g: Game, id: string) { const e = g.ent(id); if (!e.open) { e.open = true; g.fx('open', e.x + .45, e.y + e.h - 1, 'both'); g.progress(); } }
export function doors(g: Game) { for (const e of g.all('glassDoor')) if (e.open) g.slide(e, e.x, e.top - e.h + .6, 4.5); }
/** The star where light lands. One per room; it reads the beam itself. */
export const star = (b: Build) => b.add('beamStar', 0, 0, 0, 0, { id: 'star' });
export const cool = (v: number | undefined, by = 1) => Math.max(0, (v ?? 0) - DT * by);
export const sub = <T>(a: T[], k: number): T[][] => k === 0 ? [[]] : a.flatMap((x, i) => sub(a.slice(i + 1), k - 1).map(s => [x, ...s]));
