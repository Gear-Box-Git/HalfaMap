import type { Ent, RoomDef, Variant, Who } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import type { Bot } from '../../core/bot.ts';
import { Rng, perm } from '../../core/rng.ts';
import { answerEchoes, ferry, fringe, pairing, pool, wetFeet } from './common.ts';

const SONG = [4.6, 7.4, 10.2], SUN = [21.4, 24.4, 27.4], HOME = 10.6;
const DOCK = 35, BANK = 57, BAND = [4.4, 7.4, 10.4], CELL = 6, X0 = 37.6, FLY = 2.8;
const BOTH: Who[] = ['pom', 'wick'];

/** Pom's: every pod's note, which sun pods are full of air, where the glass bees hum. */
const pom = (p: number) => { const r = new Rng(p * 571 + 3); return { notes: perm(p % 6, 3).map(n => n + 1), airy: r.shuffle([0, 1, 2]).slice(0, 2), bees: [0, 1, 2].map(() => r.int(3)), big: 1 + r.int(3) }; };
/** Wick's: which song pod is ripe, which sun pods wear the sun, which way each layer of wind blows. */
const wick = (w: number) => { const r = new Rng(w * 389 + 17); return { ripe: w % 3, sunny: r.shuffle([0, 1, 2]).slice(0, 2), left: [0, 1, 2].map(() => r.int(3)) }; };
type P = ReturnType<typeof pom>; type W = ReturnType<typeof wick>;
const lift = (p: P, w: W) => p.airy.filter(i => w.sunny.includes(i));
const way = (p: P, w: W) => p.bees.map((b, i) => 3 - b - w.left[i]);          // the one layer with neither bees nor a headwind
const valid = pairing(36, 36, pom, wick, (p, w) => lift(p, w).length === 1 && p.bees.every((b, i) => b !== w.left[i]));

const room: RoomDef = {
  id: 'reed-3', place: 1, name: 'Seedpod Lifts', size: [65, 16], variants: [36, 36], word: 5, keepsake: 4, minutes: 8, valid,
  build(b, v) {
    const p = pom(v.p), w = wick(v.w);
    b.walls().ceil([[0, 1], [12, 1.5], [21, 1], [32, 1.5], [36, .5], [58, 1.5]]);
    b.floor([[0, 12], [13, 7], [20, 12], [31, 8], [DOCK, 16], [BANK, 9]]).carve(13, 10.5, 7, 1.5);
    b.spawn(2.9, 12, 1.6, 12).exit(62, 9);
    pool(b, DOCK, 12.4, BANK - DOCK);
    SONG.forEach((x, i) => b.add('songPod', x, HOME, 1.8, .35, { id: 'a' + i, solid: 2, note: p.notes[i], ripe: w.ripe === i, seat: i, up: 0, ring: 0, sung: 0, popT: 0, needBeam: true, squash: 0 }));
    SUN.forEach((x, i) => b.add('sunPod', x, HOME - .1, 2, .35, { id: 'n' + i, solid: 2, airy: p.airy.includes(i), sunny: w.sunny.includes(i), seat: i, ring: 0, needBeam: true, warm: 0, tired: 0 }));
    b.add('boardwalk', 20, 8, 11, .35, { solid: 2 });
    b.add('ledge', 15.2, 5.2, 1.7, .4, { solid: 2 }); b.keepsake(16.05, 5.2, 'wick', 4);
    b.add('puffBoat', DOCK + .1, 8, FLY, .35, { id: 'fly', solid: 2, note: p.big, ring: 0, sung: 0, wob: 0 });
    for (let s = 0; s < 3; s++) {
      for (let k = 0; k < 3; k++) b.add('windBand', X0 + s * CELL + .9, BAND[k] - 2.3, CELL - 1.8, 2.8, { id: `air${s}${k}`, dir: w.left[s] === k ? -1 : 1, seed: s * 3 + k });
      b.add('glassBees', X0 + (s + .5) * CELL - .7, BAND[p.bees[s]] - 1.6, 1.4, 1.4, { id: 'bee' + s, bump: 0 });
    }
    fringe(b, .5, 12, 12, 4.4, 31); fringe(b, 17.4, 7, 2.4, 2.6, 32); fringe(b, 20.4, 12, 10.4, 3, 33); fringe(b, 31.4, 8, 3, 3.2, 34); fringe(b, 57.6, 9, 7, 4.6, 35);
    fringe(b, -1, 16.4, 8, 3, 36, true); fringe(b, 22, 16.4, 7, 2.8, 37, true); fringe(b, 58, 16.4, 8, 4, 38, true);
    b.vars = { fly: 0, wait: 0, band: 1, loft: 0, back: 0, best: 0, a: false, b: false };
  },
  onNote(g, n, x) {
    const V = g.s.vars;
    for (const e of g.all('songPod')) if (e.note === n && Math.abs(e.x - x) < 14 && !e.popT) { e.up = 2 * g.ease; e.sung = 1.2; e.ring = 3; }
    const f = g.ent('fly');
    if (V.fly === 1) {
      if (n === f.note) { V.band = Math.max(0, V.band - 1); V.loft = 4.5 * g.ease; f.sung = 1.2; f.ring = 3; g.fx('whoosh', f.x + 1.4, f.y, 'both'); }
      else if (V.band < 2) { V.band++; V.loft = 4.5 * g.ease; f.wob = 1; g.fx('unsure', f.x + 1.4, f.y); }
    } else if (V.fly === 0 && n === f.note && Math.abs(f.x - x) < 9) { f.sung = 1.2; f.ring = 3; f.wob = .8; }
  },
  update(g) {
    const V = g.s.vars, s = g.s;
    answerEchoes(g, 'songPod', 4); answerEchoes(g, 'sunPod', 4); answerEchoes(g, 'puffBoat', 4);
    for (const e of g.s.ents) for (const k of ['sung', 'wob', 'bump', 'tired', 'squash']) if (e[k] > 0) e[k] = Math.max(0, e[k] - DT);
    for (const e of g.all('songPod')) {
      if (trundle(g, e, SONG, HOME)) continue;
      e.up = Math.max(0, e.up - DT);
      if (e.popT > 0) { e.popT -= DT; e.solid = 0; if (e.popT <= 0) { e.popT = 0; e.solid = 2; g.fx('rustle', e.x + .9, e.y); } continue; }
      const heavy = g.standing(s.pom, e);
      if (heavy && e.up > 0 && !e.squash) { e.squash = 1.2; g.fx('squeak', e.x + .9, e.y); }
      if (heavy) e.up = 0;
      if (e.up > 0) g.slide(e, e.x, 4.3, 1.9); else g.slide(e, e.x, HOME, heavy ? 4 : 1.1);
      if (!e.ripe && e.y < 7.9) { e.popT = 2.4; e.solid = 0; e.up = 0; e.dx = e.dy = 0; e.y = HOME; g.fx('pop', e.x + .9, 8.4); g.fx('giggle', e.x + .9, 8); turnRound(g, 'songPod'); }
    }
    for (const e of g.all('sunPod')) {
      if (trundle(g, e, SUN, HOME - .1)) continue;
      const lit = (e.lit ?? 0) > 3 - .7 * g.ease, rider = g.standing(s.pom, e);
      if (lit && e.sunny) e.warm = Math.min(1, e.warm + DT * 1.4); else e.warm = Math.max(0, e.warm - DT);
      if (e.warm >= 1 && !e.airy && rider && !e.tired) { e.tired = 3.5; g.fx('squeak', e.x + 1, e.y); g.fx('giggle', e.x + 1, e.y); turnRound(g, 'sunPod'); }           // swells, strains, and waddles off with Pom aboard
      const top = e.airy ? 7.8 : HOME - .5;
      if (e.warm >= 1 && rider) g.slide(e, e.x, top, 1.7); else g.slide(e, e.x, HOME - .1, 1);
    }
    if (!V.a && s.wick.x > 13.5) { V.a = true; g.progress(); }
    if (!V.b && s.pom.x > 20 && s.pom.y < 8.1) { V.b = true; g.progress(); }
    const f = g.ent('fly');
    if (V.fly === 0) {
      V.wait = BOTH.every(w => g.standing(s[w], f)) ? V.wait + DT : 0;
      if (V.wait > .7) { V.fly = 1; V.band = 1; V.loft = 9; g.progress(); g.fx('whoosh', f.x + 1.4, f.y); }
    } else if (V.fly === 1) {
      const mid = f.x + FLY / 2, sec = Math.floor((mid - X0) / CELL), near = BAND.reduce((q, y, i) => Math.abs(f.y - y) < Math.abs(f.y - BAND[q]) ? i : q, 0);
      V.loft -= DT; if (V.loft <= 0 && V.band < 2) { V.band++; V.loft = 4.5 * g.ease; }
      // Between the winds is a slip of calm air where there is time to change height.
      const deep = sec >= 0 && sec < 3 && Math.abs(mid - X0 - (sec + .5) * CELL) < 1.9, air = deep ? g.ent(`air${sec}${near}`).dir : 0, end = BANK - FLY - .1;
      let vx = V.back > 0 ? -3.4 : air > 0 ? 1.8 : air < 0 ? -1.2 : .95; V.back -= DT;
      if (sec >= 0 && sec < 3 && V.back <= 0) {
        const q = g.ent('bee' + sec), dx = q.x + .7 - mid;
        if (Math.abs(dx) < 1.7 && Math.abs(BAND[pom(g.v.p).bees[sec]] - f.y) < 1.3) { V.back = dx > -.4 ? .9 : 0; if (dx > -.4) { q.bump = 1.4; f.wob = 1.4; vx = -3.4; g.fx('buzz', q.x + .7, q.y + .7); g.fx('giggle', mid, f.y - 1); } }
      }
      if (sec > V.best) { V.best = sec; g.progress(); }
      const x = Math.max(DOCK + .1, Math.min(end, f.x + vx * DT)), goal = x + FLY / 2 > BANK - 3 ? 9 : BAND[V.band], y = f.y + Math.max(-3 * DT, Math.min(3 * DT, goal - f.y));
      ferry(g, f, x, y);
      if (x >= end && Math.abs(y - 9) < .01) { V.fly = 2; g.solve(); g.fx('solved', x + 1, y - 2); }
    } else if (BOTH.some(w => s[w].x < DOCK) && BOTH.every(w => s[w].poof <= 0) && !BOTH.some(w => g.standing(s[w], f)) && g.slide(f, DOCK + .1, 8, 9)) V.fly = V.wait = V.back = 0;      // back at the start? It drifts over to fetch them
    wetFeet(g);
  },
  answer: v => { const p = pom(v.p), w = wick(v.w); return `${p.notes[w.ripe]} pod ${lift(p, w)[0]} fly ${way(p, w).join('')}`; },
  hints: [
    { pom: 'Hum at the round pods. Each one hums its own note back.', wick: 'Shine on the pods. One of the first three is ripe. Hop on it.' },
    { pom: 'Keep singing the ripe pod\'s note while Wick rides. Later, find a pod that is full of air.', wick: 'Green pods pop, and then they all swap places. Look again! Later, keep your light on a pod with a sun on it, while Pom sits on top.' },
    { pom: 'In the air: the pod\'s own note takes you up, any other note takes you down. Listen for humming bees and tell Wick where they are.', wick: 'In the air: tell Pom which layer blows to the right. Up, middle, or down?' },
  ],
  *bot(b, g) {
    const p = pom(g.v.p), w = wick(g.v.w), V = g.s.vars, W = g.s;
    if (V.fly < 2) {
      yield* b.voice(1);
      for (let n = 0; n < 8 && !(W.wick.x > 13 && W.wick.y < 8.2); n++) {
        if (W.pom.x < 13) yield* b.walk('pom', 3.4);
        const e = g.ent('a' + w.ripe);
        yield* b.until(() => e.y > HOME - .1 && !e.popT && Math.abs(e.x - SONG[e.seat]) < .01, 40);
        yield* b.walk('wick', e.x - .3); yield* b.leap('wick', e.x + .9, { glide: false });
        for (let k = 0; k < 9 && W.wick.y > 5; k++) { yield* b.sing(e.note); yield* b.wait(.5); }
        yield* b.leap('wick', 14.6);
      }
      if (!(W.pom.x > 20 && W.pom.y < 8.2)) {
        yield* b.walk('wick', 19.4); yield* b.walk('pom', 20.7);
        const e = g.ent('n' + lift(p, w)[0]);
        for (let n = 0; n < 8 && W.pom.y > 8.2; n++) {
          yield* b.until(() => e.y > HOME - .3 && Math.abs(e.x - SUN[e.seat]) < .01, 30);
          yield* b.walk('wick', e.x > 26 ? 23 : 19.6); yield* b.walk('pom', e.x - .5); yield* b.leap('pom', e.x + 1);
          for (let k = 0; k < 60 * 14 && W.pom.y > 8.02; k++) { const [ex, ey] = g.eye(), dx = e.x + 1 - ex, dy = e.y + .5 - ey, d = Math.hypot(dx, dy); b.wick.sense = true; b.wick.ax = dx / d; b.wick.ay = dy / d; yield; }
          if (W.pom.y < 8.1) yield* b.walk('pom', 32, { max: 8 });
        }
      }
      yield* fly(b, g, way(p, w));
    }
    yield* b.leave();
  },
};
/** A wrong pod sets the whole row waddling along by one place. Paint and voices have to be looked and listened for again. */
function turnRound(g: Game, k: string) { for (const e of g.all(k)) { e.seat = (e.seat + 1) % 3; e.lit = 0; e.ring = 0; } g.fx('rustle', g.all(k)[1].x, HOME); }
function trundle(g: Game, e: Ent, row: number[], y: number): boolean {
  const x = row[e.seat]; if (Math.abs(e.x - x) < 1e-3) return false;
  if (e.popT > 0) { e.popT -= DT; e.x = x; return true; }
  if (x < e.x) y += .7;                                               // the one going round to the front ducks under the others
  e.up = 0; if (Math.abs(e.y - y) > .01) g.slide(e, e.x, y, 3); else g.slide(e, x, y, 2.6);
  return true;
}
function* fly(b: Bot, g: Game, way: number[]): Generator<void, void, void> {
  const V = g.s.vars, f = g.ent('fly');
  if (V.fly === 0) { yield* b.both(b.walk('wick', DOCK + .9), b.walk('pom', DOCK + 2)); yield* b.until(() => V.fly === 1, 5); }
  for (let i = 0; V.fly === 1; i++) {
    if (i > 7200) throw new Error('never landed ' + b.where());
    const mid = f.x + FLY / 2, sec = Math.max(0, Math.min(2, Math.floor((mid + 1.1 - X0) / CELL))), want = way[sec];
    if (V.band > want) yield* b.sing(f.note);
    else if (V.band < want && V.loft > 0) yield* b.sing((f.note % 3 + 1) as 1 | 2 | 3);
    yield* b.wait(.3); i += 20;
  }
}
export default room;
