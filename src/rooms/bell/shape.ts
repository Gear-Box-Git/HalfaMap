type P4 = [number, number, number, number, number, number, number, number];
/** Left side of a bell's outline, lip to crown, as curves in a unit box: x -.5 to .5, y 0 to 1. */
const SIDE: P4[] = [[-.5, 1, -.47, .86, -.35, .8, -.32, .5], [-.32, .5, -.3, .28, -.29, .06, -.1, .02]];
/** The outline as points, for echoes: (cx, y) is the top of its crown. Matches `bellPath` in paint.ts. */
export function bellPoints(cx: number, y: number, w: number, h: number): number[] {
  const half: [number, number][] = [];
  for (const [a, b, c, d, e, f, g, i] of SIDE) for (let k = 0; k < 10; k++) { const t = k / 10, u = 1 - t; half.push([u * u * u * a + 3 * u * u * t * c + 3 * u * t * t * e + t * t * t * g, u * u * u * b + 3 * u * u * t * d + 3 * u * t * t * f + t * t * t * i]); }
  half.push([-.1, .02]); const p: number[] = [];
  for (const [a, b] of half) p.push(cx + a * w, y + b * h);
  for (const [a, b] of half.reverse()) p.push(cx - a * w, y + b * h);
  p.push(cx, y + h * 1.027);
  return p;
}
