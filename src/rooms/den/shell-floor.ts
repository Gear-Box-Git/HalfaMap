import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { FRIENDS, bury, echoed, putBack } from './help.ts';

/**
 * Little paws have laid a floor of shells. Pom hears which shells are cracked, but it is Wick's thin feet that would
 * break them. Wick sees which carry wet glow paint, but it is Pom's boots that it sticks to. So each friend walks on the
 * other's knowledge. A rolled mat makes any two shells safe, and mops up paint, but there is only one mat. Whoever blunders
 * on without asking sends the pups scampering to lay that stretch a new way, so remembering where you fell is no help.
 *
 * Then the pups want a game of their own. One hides under a big shell and three big shells change places. Some moves are
 * made in plain sight on tiptoe, which only Wick can follow; some in a cloud of dust, which only Pom can hear. And whoever
 * can follow never knows where it started, so the friends have to pass it from one to the other, like a hot stone.
 */
const Y = 12, T = 2;
/** First shell's left edge, and how many shells. */
const FIELDS: [number, number][] = [[8, 6], [24, 8], [44, 10]];
const ONES = [[1, 3], [1, 4], [2, 4], [0, 3], [2, 5]], TWOS = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]], THREES = [[1, 2, 3], [2, 3, 4], [4, 5, 6], [5, 6, 7], [6, 7, 8]];
const pick = (n: number) => [ONES[n % 5], TWOS[(n * 2 + 1 + Math.floor(n / 5)) % 5], THREES[(n * 3 + 2 + Math.floor(n / 5) * 2) % 5]];
const facts = (v: Variant) => ({ crack: pick(v.p), wet: pick((v.w * 7 + 3) % 15) });
const POOL = [ONES, TWOS, THREES];
/** The game: where the pup hides, who can tell, and who can follow each run of moves. Slots are numbered from the left. */
const SLOTS = [71.9, 74.3, 76.7], CUP = 2, DRUM = 69.6, MOVE = .95, PAIRS = [[0, 1], [1, 2], [0, 2]];
export const ROUNDS: { knows: 'pom' | 'wick'; legs: ('pom' | 'wick')[] }[] = [{ knows: 'pom', legs: ['wick'] }, { knows: 'wick', legs: ['pom'] }, { knows: 'pom', legs: ['wick', 'pom'] }];
const deal = (v: Variant, i: number, again: number) => {
  const own = { pom: new Rng(v.p * 83 + 19 + i * 401 + again * 977), wick: new Rng(v.w * 61 + 37 + i * 401 + again * 977) }, R = ROUNDS[i];
  const run = (r: Rng) => { const o: number[] = []; while (o.length < 3) { const k = r.int(3); if (k !== o.at(-1)) o.push(k); } return o.map(k => PAIRS[k]); };
  return { start: own[R.knows].int(3), legs: R.legs.map(w => run(own[w])) };
};
const follow = (d: ReturnType<typeof deal>) => d.legs.flat().reduce((at, [a, b]) => at === a ? b : at === b ? a : at, d.start);
const flatOver = (m: Ent, x: number) => m.flat && x > m.x - .1 && x < m.x + m.w + .1;

const room: RoomDef = {
  id: 'den-2', place: 3, name: 'The Shell Floor', size: [87, 16], variants: [15, 15], minutes: 13, keepsake: 9,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, Y]]).ceil([[0, 2.5], [6, 1], [22, 1.5], [44, 1], [62, 2], [70, 1.5], [80, 6], [82.5, 3.5]]);
    b.rock(24, 6.5, 16, 2.5).rock(44, 6.5, 20, 2.5);             // low burrows: no room here for a long glide
    b.rock(20, 9, 1.5, .5);                                   // a high shelf only Wick can hop to, by way of the root
    b.spawn(3.4, Y, 2, Y).exit(84, Y);
    b.add('ledge', 21.6, 10.6, 1.3, .4, { id: 'root', solid: 2 });
    FIELDS.forEach(([x, n], k) => { for (let i = 0; i < n; i++) b.add('shellTile', x + i * T, Y, T, .5, { id: `s${k}-${i}`, n: i + 1, crack: f.crack[k].includes(i), wet: f.wet[k].includes(i), needBeam: true, snap: 0, dry: false }); });
    b.add('denMat', 6.1, Y - 1.2, 1.2, 1.2, { id: 'mat', solid: 1, push: true, flat: false, use: 'pom', open: 0, vy: 0, hx: 6.1, hy: 8 });
    b.keepsake(20.7, 9, 'pom', 9);
    [[4.5, 6.4], [13, 5], [22.6, 5.4], [31, 4.6], [42, 5.6], [50, 4.4], [59, 4.8], [67, 5.4], [74.3, 4.4], [78.6, 5.6]].forEach(([x, y], i) => b.add('pupHole', x - .9, y - .8, 1.8, 1.6, { id: 'h' + i, n: i, here: 0 }));
    b.add('denDecor', 1, 9.6, 2.2, 2.4, { type: 'shroom', n: 1 }); b.add('denDecor', 41, 10.6, 1.8, 1.4, { type: 'shroom', n: 2 }); b.add('denDecor', 63.8, 10.1, 1.8, 1.9, { type: 'shroom', n: 0 });
    b.add('denDecor', 25, 2.2, 5.4, 4.4, { type: 'ribs' }); b.add('denDecor', 34, 3.4, 5, 3.2, { type: 'hull' }); b.add('denDecor', 52.5, 3, 5, 3.6, { type: 'hull' }); b.add('denDecor', 46, 5, 1.8, 1.6, { type: 'shroom', n: 1 });
    b.add('denDecor', 9, .8, 3, 3.6, { type: 'roots' }); b.add('denDecor', 40.5, 1.2, 3, 5, { type: 'roots' }); b.add('denDecor', 61, 1.6, 2.6, 3, { type: 'roots' });
    for (const [x, w] of [[.5, 7.5], [20, 4], [40, 4], [64, 16], [81.7, 4.8]]) b.add('denFur', x, Y, w, .5);
    bury(b, 13.2, 0, 87);
    SLOTS.forEach((x, i) => b.add('hideShell', x - CUP / 2, Y - 1.7, CUP, 1.7, { id: 'cup' + i, needBeam: true, pup: i === deal(v, 0, 0).start, move: 0, lift: 0, ring: 0, held: 0 }));
    b.add('cupHush', 70.2, Y - 4, 8.2, 4, { id: 'hushed' });
    b.add('pupDrum', DRUM - .6, Y - 1.4, 1.2, 1.4, { id: 'drum', use: 'both', beat: 0 });
    b.add('denRootDoor', 80.6, 6, 1.1, 6, { id: 'curtain', solid: 1, block: true });
    b.add('denDecor', 71, 1.2, 2.6, 2.8, { type: 'roots' }); b.add('denDecor', 78.6, 10.4, 1.7, 1.6, { type: 'shroom', n: 2 });
    b.vars = { oops: 0, field: 0, seen: 0, mix: [0, 0], rd: 0, again: 0, st: 'hide', leg: 0, mv: 0, mt: 0, seat: [0, 1, 2], deal: deal(v, 0, 0), pick: -1, won: false };
  },
  onUse(g, e, who) {
    if (e.id === 'drum') {
      const V = g.s.vars; e.beat = .5; g.fx('thud', e.x + .6, e.y + .3, 'pom'); g.fx('hop', e.x + .6, e.y, 'wick');
      if (V.st === 'hide' || V.st === 'pause') { V.st = 'go'; V.mv = 0; V.mt = -1.4; g.fx('giggle', SLOTS[1], Y - 2); }
      return;
    }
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
        if (!bad || a.poof > 0 || !a.ground || a.on !== '' || a.y < Y - .1 || a.x < t.x + .25 || a.x > t.x + T - .25 || flatOver(m, a.x)) continue;
        const k = FIELDS.findIndex(([x, n]) => a.x >= x && a.x <= x + n * T);
        t.snap = .9; V.oops = 1.6;
        g.fx(who === 'wick' ? 'crunch' : 'squeak', a.x, Y); g.fx('pop', a.x, Y - .6); g.fx('giggle', a.x, 5);
        // back to the mat if they had got that far, otherwise to the start of these shells
        const mat = m.flat && m.x + 2 < a.x && m.x > FIELDS[k][0] - 1 ? m.x + 2 : FIELDS[k][0] - 1;
        // falling a little short of a good hop is only clumsy; anything else is guessing, and the pups lay these shells afresh
        const edge = a.vx >= 0 ? t.x + T - a.x : a.x - t.x;
        if (edge > .6) stir(g, k, who);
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
    if (k > V.field) { V.field = k; g.progress(); if (k === 3) g.fx('giggle', s.pom.x, 6); }
    game(g);
  },
  answer: v => { const f = facts(v), n = (a: number[]) => a.map(i => i + 1).join(''); return FIELDS.map((_, k) => `Wick skips ${n(f.crack[k])}, Pom skips ${n(f.wet[k])}`).join('; ') + `; pup under ${ROUNDS.map((_, i) => follow(deal(v, i, 0)) + 1).join(' ')}`; },
  hints: [
    { pom: 'Hum along the shells. Some ring thin and cracked. Would they hold Wick?', wick: 'Shine down at the shells. Some have wet paint on them. Would it stick to Pom?' },
    { pom: 'Your boots are fine on cracked shells. Wick has thin feet. Count along and tell Wick which to hop. If you guess, the pups change them.', wick: 'You are too light for paint to stick. Pom is not. Count along and tell Pom which to hop.' },
    { pom: 'You can hop one shell, not two. Push the mat up to the bad ones and press use to roll it out.', wick: 'One mat, two of you. Cross while it lies on your cracked shells, then let Pom move it on.' },
  ],
  later: g => Math.min(g.s.pom.x, g.s.wick.x) < 64 ? null : [
    { pom: 'Somebody is hiding. Hum at the big shells and listen for a giggle.', wick: 'Somebody is hiding. Shine at the big shells and look for eyes.' },
    { pom: 'Only one of you can tell where the pup starts. Say it out loud, then beat the drum.', wick: 'Only one of you can follow the shells as they move. If you can see them, never look away.' },
    { pom: 'When the shells stop, stand at the same shell as Wick and both hold use. If the drum pup is waiting, beat it again first.', wick: 'If there is dust, tell Pom where the pup was, and let Pom listen. Then both hold use at one shell.' },
  ],
  *bot(b, g) {
    type Go = Generator<void, void, void>;
    const m = g.ent('mat'), p = g.s.pom, cx = () => m.x + m.w / 2;
    const bad = (who: 'pom' | 'wick', t: Ent) => (who === 'wick' ? t.crack : t.wet && !t.dry) && !flatOver(m, t.x + 1);
    /** Do something, but stop at once if it ends in a tumble. */
    function* safely(who: 'pom' | 'wick', job: Go): Go { while (!job.next().done) { if (g.s[who].poof > 0) return; yield; } }
    /** Walk right to x, hopping single bad shells. After a tumble the shells may lie differently, so look again. */
    function* cross(who: 'pom' | 'wick', to: number): Go {
      for (let n = 0; n < 40; n++) {
        yield* b.until(() => g.s[who].poof <= 0, 3); const x = g.s[who].x, t = g.all('shellTile').find(t => t.x + 1 < to && x < t.x + 1 && bad(who, t));
        if (!t) { yield* safely(who, b.walk(who, to, { hop: !FIELDS.some(([x0, n]) => to > x0 && to < x0 + n * T) })); if (g.s[who].poof <= 0) return; continue; }
        yield* safely(who, b.walk(who, t.x - .05, { eps: .06, hop: false })); if (g.s[who].poof <= 0) yield* safely(who, b.leap(who, t.x + T + .35));
      }
    }
    /** The roll stands on a shell that Pom may not touch: hop on top of it and kick it open there. */
    function* fromAbove(): Go {
      const t = g.all('shellTile').find(t => t.x <= m.x - .5 && t.x + T > m.x - .5); if (m.flat || p.x > m.x || !t || !bad('pom', t)) return;
      yield* cross('pom', t.x - .05); yield* b.leap('pom', cx() + .15); if (g.standing(p, m)) { yield* b.use('pom'); yield* b.wait(.3); }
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
      yield* fromAbove(); if (m.flat && m.x === c) return;
      yield* pickUp(m.x > c ? -1 : 1);
      if (cx() < c + T) yield* shove(1, () => cx() > c + .2); else yield* shove(-1, () => cx() < c + 2 * T - .2);
      yield* b.use('pom'); yield* b.wait(.3);
    }
    if (g.s.wick.x < FIELDS[2][0] + 20) { yield* b.walk('wick', 2.2); yield* b.voice(0); yield* b.face('wick', 1); yield* b.shineAt(11, Y, .8); }
    for (let k = 0; k < 3; k++) {
      const [x0, n] = FIELDS[k], end = x0 + n * T, tiles = g.all('shellTile').filter(t => t.x >= x0 && t.x < end);
      if (g.s.wick.x > end) continue;
      if (k) { yield* b.both(b.shineAt(x0 + 5, Y, .8), b.voice(1)); }
      for (const t of tiles) if (t.wet && !t.dry) yield* lay(t.x);                                 // mop as we go
      const run = tiles.find((t, i) => t.crack && tiles[i + 1]?.crack); if (run) yield* lay(run.x);
      else if (!m.flat && m.x + 1.2 > Math.max(x0 - 1, g.s.wick.x) && m.x < end) yield* lay(Math.max(x0, Math.min(end - 4, Math.floor(cx() / T) * T)));       // a roll left standing in Wick's way
      if (!m.flat && m.x + 1.2 >= end - .2 && m.x < end + 2.6 && g.s.wick.x < m.x) yield* shove(1, () => m.x > end + 2.8);
      yield* cross('wick', end + 2.6);
    }
    yield* cross('pom', DRUM - .5);
    const V = g.s.vars;
    if (V.rd < 3) yield* b.walk('wick', DRUM + .7);
    for (let n = 0; V.rd < 3; n++) {
      if (n > 40) throw new Error('den-2: the game never ends');
      if (V.st === 'hide' || V.st === 'pause') {
        if (V.st === 'hide') yield* b.both(b.voice(1), b.shineAt(SLOTS[1], Y - 1, .6));
        yield* b.walk('pom', DRUM); yield* b.use('pom'); yield* b.until(() => V.st !== 'go', 30, 'for the shells');
      }
      if (V.st === 'pick') {
        const c = g.ent('cup' + [0, 1, 2].find(i => g.ent('cup' + i).pup)), x = c.x + CUP / 2;
        yield* b.both(b.walk('pom', x - .5), b.walk('wick', x + .5)); b.latch('pom', { use: true }); b.latch('wick', { use: true });
        yield* b.until(() => V.st !== 'pick', 8, 'to lift a shell'); b.release('pom'); b.release('wick');
      }
      yield* b.until(() => V.st !== 'show' && V.st !== 'go', 30);
    }
    yield* b.until(() => g.ent('curtain').y < 2, 10, 'for the way out');
    yield* b.leave();
  },
};
/** The pups dash out and lay one stretch differently. Only the kind that was trodden on changes, and mopped shells stay mopped. */
function stir(g: Game, k: number, who: 'pom' | 'wick') {
  const V = g.s.vars, w = who === 'wick' ? 0 : 1, key = w ? 'wet' : 'crack', row = g.all('shellTile').filter(t => t.id.startsWith(`s${k}-`)), was = row.flatMap((t, i) => t[key] ? [i] : []).join();
  const r = new Rng((w ? g.v.w * 57 + 5 : g.v.p * 31 + 3) + ++V.mix[w] * 409), next = r.shuffle(POOL[k].filter(o => o.join() !== was))[0];
  row.forEach((t, i) => { t[key] = next.includes(i); t.snap = Math.max(t.snap, .6); });
  g.fx('rustle', row[0].x + row.length, Y);
}
/** Hide, shuffle, seek. */
function game(g: Game) {
  const V = g.s.vars, cups = [0, 1, 2].map(i => g.ent('cup' + i)), drum = g.ent('drum'), curtain = g.ent('curtain');
  drum.beat = Math.max(0, drum.beat - DT);
  if (V.rd > 2) { g.slide(curtain, curtain.x, .4, 4); for (const c of cups) c.lift = Math.max(0, c.lift - DT * 2); return; }
  for (const c of cups) {
    c.move = 0; c.ring = Math.max(0, c.ring - DT); c.use = V.st === 'pick' ? 'both' : undefined;
    if (V.st === 'hide' && c.pup && ROUNDS[V.rd].knows === 'pom' && echoed(g, c.x + CUP / 2, c.y + 1)) { c.ring = 2.4; g.fx('giggle', c.x + CUP / 2, c.y, 'pom'); }
    c.lift = Math.max(0, Math.min(1, c.lift + (V.st === 'show' && (V.pick === +c.id[3] || c.pup && V.mt > .7) ? DT * 5 : -DT * 3)));
  }
  if (V.st === 'go') {
    V.mt += DT / (MOVE * Math.min(2, g.ease)); const legs = V.deal.legs, [a, b] = legs[V.leg][V.mv], q = Math.max(0, Math.min(1, V.mt)), f = q * q * (3 - 2 * q);
    cups.forEach((c, i) => {
      const from = V.seat[i], to = from === a ? b : from === b ? a : from; if (to === from || V.mt < 0) return;
      c.move = 1; c.x = SLOTS[from] + (SLOTS[to] - SLOTS[from]) * f - CUP / 2; c.y = Y - 1.7 - (from === a ? Math.sin(q * Math.PI) * 1.5 : 0);
    });
    if (V.mt > 0 && V.mt < 1 && g.s.tick % 14 === 0 && ROUNDS[V.rd].legs[V.leg] === 'pom') { const c = cups.find(c => c.move)!; g.fx('scrape', c.x + 1, Y, 'pom'); }
    if (V.mt >= 1.25) {
      V.seat = V.seat.map((s: number) => s === a ? b : s === b ? a : s); cups.forEach((c, i) => { c.x = SLOTS[V.seat[i]] - CUP / 2; c.y = Y - 1.7; }); V.mt = 0;
      if (++V.mv === legs[V.leg].length) { V.mv = 0; V.leg++; V.st = V.leg < legs.length ? 'pause' : 'pick'; g.progress(); g.fx('chime', SLOTS[1], Y - 3); }
    }
  } else if (V.st === 'pick') {
    for (const c of cups) {
      c.held = FRIENDS.every(w => g.holding(w, c) && Math.abs(g.s[w].x - c.x - CUP / 2) < CUP / 2 + .2) ? c.held + DT : 0;      // far too heavy for one
      if (c.held > .5) { V.st = 'show'; V.pick = +c.id[3]; V.mt = 0; V.won = c.pup; g.fx(c.pup ? 'purr' : 'unsure', c.x + 1, c.y, 'both'); g.fx('giggle', c.x + 1, c.y); if (c.pup) g.progress(); else V.oops = 2; break; }
    }
  } else if (V.st === 'show' && (V.mt += DT) > 2.6) {
    if (V.won) { V.rd++; V.again = 0; } else V.again++;
    for (const c of cups) c.held = 0;
    if (V.rd > 2) { V.st = 'over'; g.solve(); g.fx('open', curtain.x, 9); return; }
    V.deal = deal(g.v, V.rd, V.again); V.st = 'hide'; V.leg = 0; V.mt = 0; V.pick = -1; cups.forEach((c, i) => { c.pup = V.seat[i] === V.deal.start; c.lit = 0; }); g.fx('rustle', SLOTS[1], Y - 1);
  }
}
export default room;
