import type { Ent, Level, Who } from './types.ts';

/** Helper handed to `RoomDef.build`. Coordinates are units, y down. Cells are half a unit. */
export class Build {
  level: Level; ents: Ent[] = []; vars: Record<string, any> = {};
  private n = 0;
  constructor(w: number, h: number) {
    this.level = {
      w, h, cw: w * 2, ch: h * 2, cells: new Uint8Array(w * 2 * h * 2),
      spawn: { pom: [2.5, 0], wick: [1.4, 0] }, exit: { x: w - 3, y: 0, w: 2, h: 3 },
    };
  }
  private fill(x: number, y: number, w: number, h: number, v: number) {
    const L = this.level;
    for (let j = Math.max(0, Math.round(y * 2)); j < Math.min(L.ch, Math.round((y + h) * 2)); j++)
      for (let i = Math.max(0, Math.round(x * 2)); i < Math.min(L.cw, Math.round((x + w) * 2)); i++) L.cells[j * L.cw + i] = v;
  }
  /** Solid rock. */
  rock(x: number, y: number, w: number, h: number) { this.fill(x, y, w, h, 1); return this; }
  /** Rock whose sides Wick can climb. */
  climbRock(x: number, y: number, w: number, h: number) { this.fill(x, y, w, h, 2); return this; }
  carve(x: number, y: number, w: number, h: number) { this.fill(x, y, w, h, 0); return this; }
  /** Floor profile: [[x0, y], [x1, y], …] each height runs to the next x. y >= room height is a pit. */
  floor(pts: [number, number][]) {
    pts.forEach(([x, y], i) => { const x2 = pts[i + 1]?.[0] ?? this.level.w; this.rock(x, y, x2 - x, this.level.h - y); });
    return this;
  }
  /** Ceiling profile, same form: rock from the top down to y. */
  ceil(pts: [number, number][]) {
    pts.forEach(([x, y], i) => { const x2 = pts[i + 1]?.[0] ?? this.level.w; this.rock(x, 0, x2 - x, y); });
    return this;
  }
  /** Side walls so nobody leaves the room. */
  walls() { this.rock(0, 0, .5, this.level.h); this.rock(this.level.w - .5, 0, .5, this.level.h); return this; }
  /** Feet positions at the start. */
  spawn(px: number, py: number, wx: number, wy: number) { this.level.spawn = { pom: [px, py], wick: [wx, wy] }; return this; }
  /** Archway; both must stand in it. (x, y) is the middle of its foot. */
  exit(x: number, y: number) {
    this.level.exit = { x: x - 1.25, y: y - 3, w: 2.5, h: 3 };
    this.add('exit', x - 1.25, y - 3, 2.5, 3);
    return this;
  }
  add<T extends Partial<Ent>>(k: string, x: number, y: number, w: number, h: number, props?: T): Ent & T {
    const e = { id: (props as any)?.id ?? k + this.n++, k, x, y, w, h, ...props } as Ent & T;
    this.ents.push(e);
    return e;
  }
  /** A keepsake. `only` is the one sense that notices it until it is picked up. (x, y) = foot centre. */
  keepsake(x: number, y: number, only: Who, index: number) { return this.add('keepsake', x - .4, y - .9, .8, .8, { only, index, use: 'both' as const }); }
}
