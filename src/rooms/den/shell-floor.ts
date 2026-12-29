import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { FRIENDS, bury, putBack } from './help.ts';

/**
 * Little paws have laid a floor of shells. Pom hears which shells are cracked, but it is Wick's thin feet that would
 * break them. Wick sees which carry wet glow paint, but it is Pom's boots that it sticks to. So each friend walks on the
 * other's knowledge. A rolled mat makes any two shells safe, and mops up paint, but there is only one mat.
 */
const Y = 12, T = 2;
/** First shell's left edge, and how many shells. */
const FIELDS: [number, number][] = [[8, 6], [24, 8], [44, 10]];
const ONES = [[1, 3], [1, 4], [2, 4], [0, 3], [2, 5]], TWOS = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]], THREES = [[1, 2, 3], [2, 3, 4], [4, 5, 6], [5, 6, 7], [6, 7, 8]];
const pick = (n: number) => [ONES[n % 5], TWOS[(n * 2 + 1 + Math.floor(n / 5)) % 5], THREES[(n * 3 + 2 + Math.floor(n / 5) * 2) % 5]];
const facts = (v: Variant) => ({ crack: pick(v.p), wet: pick((v.w * 7 + 3) % 15) });
const flatOver = (m: Ent, x: number) => m.flat && x > m.x - .1 && x < m.x + m.w + .1;

const room: RoomDef = {
  id: 'den-2', place: 3, name: 'The Shell Floor', size: [72, 16], variants: [15, 15], minutes: 9, keepsake: 9,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, Y]]).ceil([[0, 2.5], [6, 1], [22, 1.5], [44, 1], [62, 2], [68, 3.5]]);
    b.rock(24, 6.5, 16, 2.5).rock(44, 6.5, 20, 2.5);             // low burrows: no room here for a long glide
    b.rock(20, 9, 1.5, .5);                                   // a high shelf only Wick can hop to, by way of the root
    b.spawn(3.4, Y, 2, Y).exit(68.6, Y);
    b.add('ledge', 21.6, 10.6, 1.3, .4, { id: 'root', solid: 2 });
    FIELDS.forEach(([x, n], k) => { for (let i = 0; i < n; i++) b.add('shellTile', x + i * T, Y, T, .5, { id: `s${k}-${i}`, n: i + 1, crack: f.crack[k].includes(i), wet: f.wet[k].includes(i), needBeam: true, snap: 0, dry: false }); });
    b.add('denMat', 6.1, Y - 1.2, 1.2, 1.2, { id: 'mat', solid: 1, push: true, flat: false, use: 'pom', open: 0, vy: 0, hx: 6.1, hy: 8 });
    b.keepsake(20.7, 9, 'pom', 9);
    [[4.5, 6.4], [13, 5], [22.6, 5.4], [31, 4.6], [42, 5.6], [50, 4.4], [59, 4.8], [66, 6.2]].forEach(([x, y], i) => b.add('pupHole', x - .9, y - .8, 1.8, 1.6, { id: 'h' + i, n: i, here: 0 }));
    b.add('denDecor', 1, 9.6, 2.2, 2.4, { type: 'shroom', n: 1 }); b.add('denDecor', 41, 10.6, 1.8, 1.4, { type: 'shroom', n: 2 }); b.add('denDecor', 63.8, 10.1, 1.8, 1.9, { type: 'shroom', n: 0 });
    b.add('denDecor', 25, 2.2, 5.4, 4.4, { type: 'ribs' }); b.add('denDecor', 34, 3.4, 5, 3.2, { type: 'hull' }); b.add('denDecor', 52.5, 3, 5, 3.6, { type: 'hull' }); b.add('denDecor', 46, 5, 1.8, 1.6, { type: 'shroom', n: 1 });
    b.add('denDecor', 9, .8, 3, 3.6, { type: 'roots' }); b.add('denDecor', 40.5, 1.2, 3, 5, { type: 'roots' }); b.add('denDecor', 61, 1.6, 2.6, 3, { type: 'roots' });
    for (const [x, w] of [[.5, 7.5], [20, 4], [40, 4], [64, 7.5]]) b.add('denFur', x, Y, w, .5);
    bury(b, 13.2, 0, 72);
    b.vars = { oops: 0, field: 0, seen: 0 };
  },
  onUse(g, e, who) {
    if (e.id !== 'mat' || who !== 'pom') return;
    const p = g.s.pom, m = e;
    if (!m.flat) {                                              // kick it open, away from Pom, over two whole shells
      const right = p.x < m.x + m.w / 2, c = Math.floor((m.x + m.w / 2) / T) * T;
      Object.assign(m, { flat: true, solid: 0, push: false, w: 4, h: .14, y: Y - .14, x: Math.max(.5, Math.min(g.level.w - 4.5, right ? c : c - T)), open: 0, from: right ? 1 : -1, vy: 0 });
      g.fx('rustle', m.x + 2, Y); g.fx('whoosh', m.x + 2, Y - .5, 'pom');
      for (const t of g.all('shellTile')) if (t.wet && flatOver(m, t.x + 1)) { t.dry = true; g.fx('squeak', t.x + 1, Y, 'wick'); g.progress(); }
    } else {                                                    // scoop it up in front of Pom's boots
      const at = (d: number) => d > 0 ? p.x + .5 : p.x - 1.7, d = !g.blocked(at(p.face), Y - 1.2, at(p.face) + 1.2, Y - .02, 'mat') ? p.face : -p.face;
      const x = at(d), w = g.s.wick, hit = w.x > x - .4 && w.x < x + 1.6 && w.y > Y - 1.3;
      if (hit && !g.blocked(w.x - .35, Y - 3.4, w.x + .35, Y - 1.3)) { w.y = Y - 1.22; w.vy = -3; g.fx('giggle', w.x, w.y - 1); }
      Object.assign(m, { flat: false, solid: 1, push: true, w: 1.2, h: 1.2, x, y: Y - 1.2, vy: 0 });
      g.fx('rustle', x + .6, Y);
    }
  },
  update(g) {
    const s = g.s, V = s.vars, m = g.ent('mat');
    if (m.flat) m.open = Math.min(1, m.open + DT * 4);
    else for (const who of FRIENDS) {                            // never let the roll close over somebody: they are lifted on top
      const a = s[who]; if (a.poof <= 0 && a.x + a.w / 2 > m.x + .05 && a.x - a.w / 2 < m.x + 1.15 && a.y > m.y + .2 && a.y - a.h < m.y + 1) { a.y = Math.max(m.y, a.y - 14 * DT); a.vy = 0; }
    }
    V.oops = Math.max(0, V.oops - DT);
    for (const t of g.all('shellTile')) {
      t.snap = Math.max(0, t.snap - DT);
      if (t.lit && t.wet) V.seen = 1;
      for (const who of FRIENDS) {
        const a = s[who], bad = who === 'wick' ? t.crack : t.wet && !t.dry;
        if (!bad || a.poof > 0 || !a.ground || a.on !== '' || a.y < Y - .1 || a.x < t.x + .1 || a.x > t.x + T - .1 || flatOver(m, a.x)) continue;
        const k = FIELDS.findIndex(([x, n]) => a.x >= x && a.x <= x + n * T);
        t.snap = .9; V.oops = 1.6;
        g.fx(who === 'wick' ? 'crunch' : 'squeak', a.x, Y); g.fx('pop', a.x, Y - .6); g.fx('giggle', a.x, 5);
        // back to the mat if they had got that far, otherwise to the start of these shells
        const mat = m.flat && m.x + 2 < a.x && m.x > FIELDS[k][0] - 1 ? m.x + 2 : FIELDS[k][0] - 1;
        putBack(g, a, mat, Y);
      }
    }
    if (s.tick % 30 === 0) for (const who of FRIENDS) {         // falls and scrambles never put anyone back in the middle of a field
      const a = s[who]; if (a.poof <= 0 && FIELDS.some(([x, n]) => a.sx > x && a.sx < x + n * T) && !FIELDS.some(([x, n]) => a.x > x && a.x < x + n * T)) { a.sx = a.x; a.sy = a.y; }
    }
    // small eyes keep pace with whoever is in front
    const lead = Math.max(s.pom.x, s.wick.x);
    let best = 0; g.all('pupHole').forEach((h, i) => { if (Math.abs(h.x + 1 - lead) < Math.abs(g.ent('h' + best).x + 1 - lead)) best = i; });
    if (V.at !== best) { V.at = best; V.shy = .8; }
    V.shy = Math.max(0, (V.shy ?? 0) - DT);
    g.all('pupHole').forEach((h, i) => { h.here += ((i === best && V.shy <= 0 ? 1 : 0) - h.here) * DT * 7; if (h.here < .01) h.here = 0; h.mood = V.oops > 0 ? 'joy' : 'awake'; h.look = Math.sign(lead - h.x - .9) || 1; });
    const back = Math.min(s.pom.x, s.wick.x), k = FIELDS.filter(([x, n]) => back > x + n * T).length;
    if (k > V.field) { V.field = k; g.progress(); if (k === 3) { g.solve(); g.fx('giggle', s.pom.x, 6); } }
  },
  answer: v => { const f = facts(v), n = (a: number[]) => a.map(i => i + 1).join(''); return FIELDS.map((_, k) => `Wick skips ${n(f.crack[k])}, Pom skips ${n(f.wet[k])}`).join('; '); },
  hints: [
    { pom: 'Hum along the shells. Some ring thin and cracked. Would they hold Wick?', wick: 'Shine down at the shells. Some have wet paint on them. Would it stick to Pom?' },
    { pom: 'Your boots are fine on cracked shells. Wick has thin feet. Count along and tell Wick which to hop.', wick: 'You are too light for paint to stick. Pom is not. Count along and tell Pom which to hop.' },
    { pom: 'You can hop one shell, not two. Push the mat up to the bad ones and press use to roll it out.', wick: 'One mat, two of you. Cross while it lies on your cracked shells, then let Pom move it on.' },
  ],
  *bot(b, g) {
    type Go = Generator<void, void, void>;
    const m = g.ent('mat'), p = g.s.pom, cx = () => m.x + m.w / 2;
    const bad = (who: 'pom' | 'wick', t: Ent) => (who === 'wick' ? t.crack : t.wet && !t.dry) && !flatOver(m, t.x + 1);
    /** Walk right to x, hopping single bad shells. */
    function* cross(who: 'pom' | 'wick', to: number): Go {
      for (const t of g.all('shellTile')) if (t.x + 1 < to && g.s[who].x < t.x + 1 && bad(who, t)) { yield* b.walk(who, t.x - .05, { eps: .06, hop: false }); yield* b.leap(who, t.x + T + .35); }
      yield* b.walk(who, to, { hop: false });
    }
    function* side(left: boolean): Go {                         // over the roll by way of its top
      if (left ? p.x < m.x : p.x > m.x + m.w) return;
      const at = left ? m.x + m.w + .55 : m.x - .55;
      if (!g.standing(p, m)) { yield* cross('pom', at); yield* b.leap('pom', cx()); }
      yield* b.walk('pom', left ? m.x - .75 : m.x + m.w + .75, { hop: false }); yield* b.wait(.2);
    }
    function* pickUp(face: 1 | -1): Go { if (m.flat) { yield* cross('pom', m.x + 2.2); yield* b.face('pom', face); yield* b.use('pom'); } }
    function* shove(dir: 1 | -1, ok: () => boolean): Go { yield* side(dir > 0); if (dir > 0) yield* cross('pom', m.x - .6); for (let i = 0; !ok(); i++) { if (i > 3000) throw new Error('den-2: mat stuck ' + m.x + b.where()); b.pom.mx = dir; yield; } yield* b.wait(.15); }
    /** Lay the mat over shells c and c + 1. */
    function* lay(c: number): Go {
      if (m.flat && m.x === c) return;
      yield* pickUp(m.x > c ? -1 : 1);
      if (cx() < c + T) yield* shove(1, () => cx() > c + .2); else yield* shove(-1, () => cx() < c + 2 * T - .2);
      yield* b.use('pom'); yield* b.wait(.3);
    }
    yield* b.walk('wick', 2.2); yield* b.voice(0); yield* b.face('wick', 1); yield* b.shineAt(11, Y, .8);
    for (let k = 0; k < 3; k++) {
      const [x0, n] = FIELDS[k], end = x0 + n * T, tiles = g.all('shellTile').filter(t => t.x >= x0 && t.x < end);
      if (g.s.wick.x > end) continue;
      if (k) { yield* b.both(b.shineAt(x0 + 5, Y, .8), b.voice(1)); }
      for (const t of tiles) if (t.wet && !t.dry) yield* lay(t.x);                                 // mop as we go
      const run = tiles.find((t, i) => t.crack && tiles[i + 1]?.crack); if (run) yield* lay(run.x);
      yield* cross('wick', end + 2.6);
    }
    yield* cross('pom', 68.9);
    yield* b.leave();
  },
};
export default room;
