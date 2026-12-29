/** A bell's outline as points, for echoes: (cx, y) is the top of its crown. */
export function bellPoints(cx: number, y: number, w: number, h: number): number[] {
  const half = [[-.5, 1], [-.44, .87], [-.36, .72], [-.32, .5], [-.3, .28], [-.24, .1], [-.1, .02]], p: number[] = [];
  for (const [a, b] of half) p.push(cx + a * w, y + b * h); for (const [a, b] of [...half].reverse()) p.push(cx - a * w, y + b * h);
  return p;
}
