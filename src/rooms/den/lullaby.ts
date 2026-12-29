import type { RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { bury, echoed, voiceNow } from './help.ts';

/**
 * It has not slept since the bell stopped. Five sore places keep it awake. Each sighs at its own pitch, which Pom hears by
 * humming close by. Fur glows on them in the order the old bell used to ring, which Wick sees. Wick warms the right place
 * with light while Pom goes to it and sings its sigh back. Verse two must be remembered; verse three has long and short.
 * From verse two on, a soothed place grows cold again, so Wick keeps tucking them all in while Pom climbs about.
 */
const Y = 12, G = { x: 14, y: 1.3, w: 18, h: 12.1 }, REACH = 5.2, LONG = .6;
/** Seconds a soothed place stays snug in each verse. */
const SNUG = [0, 20, 17];
/** Left paw, left ear, belly, right ear, right paw. */
const SORE: [number, number][] = [[15.4, 10.9], [16.9, 4.6], [23, 9.9], [29.1, 4.6], [30.6, 10.9]];
export const PLACES = ['left paw', 'left ear', 'tummy', 'right ear', 'right paw'];
type Beat = [number, number];                                       // which place, 1 = long
const facts = (v: Variant) => {
  const r = new Rng(v.p * 71 + 11), notes = r.shuffle([1, 2, 3, r.int(3) + 1, r.int(3) + 1]), q = new Rng(v.w * 53 + 29);
  const verse = (n: number, long: boolean): Beat[] => { const o: Beat[] = []; for (let i = 0; i < n; i++) { let k = q.int(5); while (o.length && (k === o[i - 1][0] || k === o[i - 2]?.[0])) k = q.int(5); o.push([k, long ? q.int(2) : 0]); } if (long) { o[0][1] = 0; o[1 + q.int(n - 1)][1] = 1; } return o; };
  return { notes, verses: [verse(3, false), verse(4, false), verse(5, true)] };
};

const room: RoomDef = {
  id: 'den-5', place: 3, name: 'The Lullaby', size: [47, 16], variants: [10, 10], minutes: 10,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, Y]]).ceil([[0, 4], [2, 3], [6, 1.5], [12, .5], [34, 1.5], [38, 3.5], [44, 5]]);
    b.spawn(3.4, Y, 2, Y).exit(44, Y);
    b.add('denWeary', G.x, G.y, G.w, G.h, { id: 'big', lid: .1, look: 0, mouth: 'sad', wince: 0, cosy: 0 });
    SORE.forEach(([x, y], i) => b.add('furPatch', x - .9, y - .9, 1.8, 1.8, { id: 'q' + i, n: i, note: f.notes[i], glow: i === f.verses[0][0][0] ? 1 : 0, ring: 0, calm: 0, sore: 0, tuck: 0 }));
    ([[6.6, 10.5, 2.2], [9.2, 9, 2.2], [11.8, 7.5, 2.6]] as const).forEach(([x, y, w]) => { b.add('ledge', x, y, w, .4, { solid: 2 }); b.add('ledge', 46 - x - w, y, w, .4, { solid: 2 }); });
    b.add('denArm', 39.4, 4.4, 1.8, 9, { id: 'arm', solid: 1, block: true });
    b.add('denDecor', .8, 9.8, 2.2, 2.2, { type: 'shroom', n: 0 }); b.add('denDecor', 41.4, 10.6, 1.4, 1.4, { type: 'shroom', n: 1 }); b.add('denDecor', 3.6, 6.8, 3, 5.2, { type: 'ribs' }); b.add('denDecor', 34.4, 9.4, 4.4, 2.6, { type: 'hull' });
    b.add('denDecor', 5, 1.4, 3.4, 4.6, { type: 'roots' }); b.add('denDecor', 35, 1.4, 3.4, 4, { type: 'roots' });
    b.add('denDecor', 9.4, 7.6, 1.2, 1.4, { type: 'shroom', n: 2 }); b.add('denDecor', 35.4, 7.6, 1.2, 1.4, { type: 'shroom', n: 1 });
    b.add('denFur', 12.6, Y, 21.4, .5); b.add('denFur', .5, Y, 4, .5); b.add('denFur', 41.4, Y, 5, .5);
    bury(b, 13, 0, 47);
    b.vars = { notes: f.notes, verses: f.verses, v: 0, i: 0, show: -1.5, pause: 0, hold: 0, brr: 0, locked: true, done: 0 };
  },
  onNote(g, n) {
    const V = g.s.vars, p = g.s.pom; if (V.v > 2 || V.pause > 0) return;
    const hx = p.x, hy = p.y - 1.2, d = (i: number) => Math.hypot(SORE[i][0] - hx, SORE[i][1] - hy);
    const at = [0, 1, 2, 3, 4].filter(i => d(i) < REACH).sort((a, b) => d(a) - d(b));
    const [want, long] = V.verses[V.v][V.i] as Beat, e = g.ent('q' + want);
    if (!at.length) { g.fx('unsure', hx, hy - 1, 'pom'); return; }          // singing to nobody
    const heard = at.includes(want) ? want : at[0], place = g.ent('q' + heard);
    place.ring = 1.4;
    if (heard === want && n === place.note && (e.lit ?? 0) < 2.6) { e.sore = .6; g.fx('unsure', SORE[want][0], SORE[want][1]); return; }   // right, but it is cold: nothing lost
    if (heard !== want || n !== place.note || (V.v === 2 && (V.hold > LONG) !== !!long)) {
      place.sore = .9; g.ent('big').wince = 1; back(g); V.show = -1.2; g.fx('squeak', SORE[heard][0], SORE[heard][1]); g.fx('unsure', 23, 6); return;
    }
    e.calm = 2.4; V.i++; if (V.v) e.tuck = 1; V.show = -2.6; g.progress(); g.fx('glow', SORE[want][0], SORE[want][1]); g.fx('purr', SORE[want][0], SORE[want][1], 'both', V.i);
    if (V.i === V.verses[V.v].length) { V.v++; V.i = 0; for (const q of g.all('furPatch')) q.tuck = 0; V.pause = 3.4; V.show = -4; g.fx('settle', 23, 6, 'both'); g.fx(V.v > 2 ? 'hum-low' : 'hum-mid', 23, 6, 'both'); if (V.v > 2) g.solve(); }
  },
  update(g) {
    const s = g.s, V = s.vars, big = g.ent('big');
    V.hold = s.pom.acting;
    V.pause = Math.max(0, V.pause - DT); big.wince = Math.max(0, big.wince - DT);
    if (voiceNow(g) > 0 && V.v < 3) {                               // it wants hush, not hallooing
      big.wince = 1.2; g.fx('squeak', 23, 6); back(g); V.show = -1.2;
    }
    // what has been soothed wants to stay warm: Wick goes round and round with the light, tucking it in
    V.brr = Math.max(0, V.brr - DT);
    if (V.v > 0 && V.v < 3 && V.pause <= 0) for (const e of g.all('furPatch')) if (e.tuck > 0) {
      if ((e.lit ?? 0) > 2.9) { if (e.tuck < .6) g.fx('purr', SORE[e.n][0], SORE[e.n][1], 'wick'); e.tuck = 1; continue; }
      e.tuck = Math.max(0, e.tuck - DT / (SNUG[V.v] * g.ease));
      if (e.tuck <= 0) { V.brr = 1.4; big.wince = 1.4; e.sore = .9; back(g); V.show = -1.2; for (const q of g.all('furPatch')) if (q.tuck > 0) q.tuck = 1; g.fx('squeak', SORE[e.n][0], SORE[e.n][1]); break; }
    }
    // the fur remembers the bell: one steady glow in the first verse, then the whole of the rest, over and over
    const seq = V.v < 3 ? V.verses[V.v] as Beat[] : []; let on = -1;
    if (V.pause <= 0 && seq.length) {
      if (V.v === 0) on = seq[V.i][0];
      else {
        V.show += DT; let t = V.show;
        for (let k = V.i; k < seq.length && t >= 0; k++) { const l = V.v === 2 ? (seq[k][1] ? 1.7 : .55) : .8; if (t < l) { on = seq[k][0]; break; } t -= l + .45; if (t < 0) break; if (k === seq.length - 1 && t > 2.6) V.show = 0; }
      }
    }
    for (const e of g.all('furPatch')) {
      const [x, y] = SORE[e.n];
      e.glow += ((e.n === on ? 1 : 0) - e.glow) * Math.min(1, DT * 11); if (e.glow < .01) e.glow = 0;
      e.ring = Math.max(0, e.ring - DT); e.calm = Math.max(0, e.calm - DT); e.sore = Math.max(0, e.sore - DT);
      if (echoed(g, x, y)) { e.ring = 2.6; g.fx('sigh', x, y, 'pom', e.note); }
    }
    const goal = V.v > 2 ? 1 : V.pause > 0 ? .3 + V.v * .24 : big.wince > 0 ? .02 : .1 + V.v * .26 + V.i * .03;
    big.lid += (goal - big.lid) * DT * (V.v > 2 ? .7 : 2.4);
    big.look += (Math.max(-1, Math.min(1, (s.wick.x - 23) / 9)) - big.look) * DT * 2;
    big.mouth = V.v > 2 ? (V.done > 1.6 ? 'smile' : 'yawn') : V.pause > .6 && V.pause < 2.8 ? 'yawn' : V.v ? 'flat' : 'sad';
    if (V.v > 2) {
      V.done += DT; V.joined = V.done > .8;                         // both of them may see this
      big.cosy = Math.min(1, Math.max(0, (V.done - 1.8) / 3));
      if (V.done > 2.2 && V.locked) { V.locked = false; g.fx('open', 40, 10); }
      if (V.done > 2.2) g.slide(g.ent('arm'), 39.4, 12.4, 3.2);
    }
  },
  answer: v => { const f = facts(v); return f.verses.map(s => s.map(([k, l]) => PLACES[k] + ' ' + ['', 'low', 'mid', 'high'][f.notes[k]] + (l ? ' long' : '')).join(', ')).join(' / '); },
  hints: [
    { pom: 'Shh. Only hum in here. Go close to a sore place, hum, and hear how it sighs.', wick: 'Its fur is glowing somewhere. Where? Tell Pom, and warm that spot with your light.' },
    { pom: 'Each sore place has its own note. Stand near the one Wick names and sing its sigh back.', wick: 'Light the glowing place while Pom sings. Later it glows in a row: remember the order. Soothed places get cold, so tuck them in again.' },
    { pom: 'The ears need a climb. For a long glow, hold your note for a slow count of one before letting go.', wick: 'In the last verse some glows are long and some are short. Say "left ear, long".' },
  ],
  *bot(b, g) {
    type Go = Generator<void, void, void>;
    const V = g.s.vars, p = g.s.pom;
    function* goTo(k: number): Go {
      if (k === 1 || k === 3) {
        const m = (x: number) => k === 1 ? x : 46 - x;
        if (p.y < 7.6 && Math.abs(p.x - m(13)) < 1) return;
        yield* b.walk('pom', m(7.5), { hop: false }); yield* b.until(() => g.s.pom.ground, 4);
        yield* b.leap('pom', m(7.5)); yield* b.leap('pom', m(10)); yield* b.leap('pom', m(12.6)); yield* b.walk('pom', m(13), { hop: false });
      } else { yield* b.walk('pom', [14.2, 0, 22, 0, 31.8][k], { hop: false, eps: .3 }); yield* b.until(() => g.s.pom.ground, 4); }
    }
    yield* b.walk('wick', 21); yield* b.until(() => g.s.wick.ground, 5);
    while (V.v < 3) {
      const [k, long] = V.verses[V.v][V.i] as Beat;
      let there = false;
      yield* b.both((function* () { yield* goTo(k); there = true; })(), (function* (): Go {
        for (;;) {                                                // a sweep of the light for whichever is coldest
          const cold = g.all('furPatch').filter(e => e.tuck > 0 && e.tuck < .65 && e.n !== k).sort((a, z) => a.tuck - z.tuck)[0], at = cold ? cold.n : k;
          if (!cold && there) break;
          yield* b.face('wick', SORE[at][0] < g.s.wick.x ? -1 : 1); yield* b.shineAt(...SORE[at], .25);
        }
      })());
      yield* b.face('wick', SORE[k][0] < g.s.wick.x ? -1 : 1); yield* b.shineAt(...SORE[k], .4, undefined, true);
      if (V.verses[V.v]?.[V.i]?.[0] !== k) { b.release('wick'); continue; }
      if (g.ent('q' + k).ring <= 0) yield* b.voice(0);
      yield* b.until(() => V.pause <= 0, 6);
      if (long) for (let i = 0; i < 46; i++) { const n = V.notes[k]; b.pom.act = true; b.pom.my = n === 3 ? -1 : n === 1 ? 1 : 0; yield; } else yield* b.sing(V.notes[k]);
      yield* b.wait(.3); b.release('wick');
    }
    yield* b.until(() => g.ent('arm').y > 12, 12, 'for the arm');
    yield* b.leave();
  },
};
/** One step of the song is lost, never more. */
function back(g: Game) { const V = g.s.vars; if (!V.i) return; V.i--; const [k] = V.verses[V.v][V.i] as Beat; if (!(V.verses[V.v] as Beat[]).slice(0, V.i).some(b => b[0] === k)) g.ent('q' + k).tuck = 0; }
export default room;
