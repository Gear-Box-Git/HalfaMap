import type { RoomDef } from '../../core/types.ts';
import { Rng } from '../../core/rng.ts';

type Leg = [x: number, y: number];     // floor height from x on; y 99 = gap
/** Ground made of a few kinds of trouble, shuffled per play. Harder further down the canyon. */
function legs(seed: number, count: number, wide: number): { legs: Leg[]; end: number } {
  const r = new Rng(seed * 131 + count), out: Leg[] = [[0, 11]];
  let x = 7, y = 11;
  for (let i = 0; i < count; i++) {
    const kind = r.int(4);
    if (kind === 0) { out.push([x, 99], [x + wide, y]); x += wide + 3 + r.int(2); }                              // gap
    else if (kind === 1 && y > 7) { y -= 1; out.push([x, y]); x += 2; y -= 1; out.push([x, y]); x += 3.5; }       // steps up
    else if (kind === 2 && y < 12) { y += 1.5; out.push([x, y]); x += 4; }                                         // drop
    else { out.push([x, y - 1.5], [x + 1.5, y - 1.5], [x + 1.5, 99], [x + 1.5 + wide * .7, y]); x += 5.5 + r.int(2); } // wall, then gap
  }
  return { legs: out, end: x + 6 };
}
export function fogRoom(n: number, place: 0 | 1 | 2 | 3 | 4, name: string, count: number, wide: number): RoomDef {
  const W = 8 + count * 7 + 12;
  return {
    id: 'fog-' + n, place, name, mode: 'fog', size: [W, 16], variants: [1, 8], minutes: 3,
    build(b, v) {
      const L = legs(v.w + n * 50, count, wide);
      b.walls().floor(L.legs.map(([x, y]) => [x, y === 99 ? 17 : y] as [number, number]));
      const r = new Rng(v.w + 9), c: [number, number][] = [];
      for (let x = 0; x < W; x += 3) c.push([x, 1 + r.int(4) * .5]);
      b.ceil(c);
      const y = L.legs[L.legs.length - 1][1];
      b.spawn(2.8, 11, 1.8, 11).exit(Math.min(W - 3, L.end), y);
      b.vars = { legs: L.legs };
    },
    answer: v => JSON.stringify(legs(v.w + n * 50, count, wide).legs),
    hints: [
      { pom: 'Turn your horn with the move buttons, then hum.', wick: 'You are steering both of you. Wait for an echo, then go.' },
      { pom: 'Hum ahead and a little down. Then breathe.', wick: 'The outline fades. Say what you remember.' },
      { pom: 'Hum again at every edge.', wick: 'Stop at edges. Jump late. A fall costs nothing.' },
    ],
    *bot(b, g) {
      const L: Leg[] = g.s.vars.legs;
      for (let i = 1; i < L.length; i++) {
        const [x, y] = L[i];
        if (g.s.tick % 3 === 0) { b.pom.sense = true; b.pom.ax = 1; }
        if (y === 99) { yield* b.walk('pom', x - .3, { eps: .08 }); yield* b.leap('pom', L[i + 1][0] + .8); }
        else if (L[i - 1][1] !== 99) yield* b.walk('pom', x + .7);
      }
      yield* b.leave();
    },
  };
}
