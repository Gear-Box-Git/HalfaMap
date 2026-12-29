import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import type { Bot } from '../../core/bot.ts';
import { answerEchoes, fringe, pool, wetFeet } from './common.ts';

/** Every stretch of water has one reed clump on each side. One of the two is a stinger, and only Wick can tell. */
interface Slot { gap: number; x: number; len: number; y: number; spring?: boolean }
const SLOTS: Slot[] = [
  { gap: 0, x: 9, len: 3.6, y: 11 },
  { gap: 1, x: 17, len: 3.6, y: 11 }, { gap: 1, x: 21.1, len: 3.6, y: 11 }, { gap: 1, x: 25.2, len: 3.6, y: 11 },
  { gap: 2, x: 34, len: 5.4, y: 11, spring: true },
  { gap: 3, x: 46, len: 3.6, y: 9 }, { gap: 3, x: 50.1, len: 3.6, y: 9 },
];
const PAIRS = [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]];
const GAPS = [0, 1, 2, 3].map(g => SLOTS.map((s, i) => [s, i] as const).filter(([s]) => s.gap === g).map(([, i]) => i));
const coral = (w: number, i: number) => (w >> i) & 1;                     // 0 = the left clump stings
/** Singing a note bows every clump that knows it, so a gap only works if no safe note is also a stinging one. */
function fits(notes: number[][], w: number, slots: number[]) {
  const safe = slots.map(i => notes[i][1 - coral(w, i)]), sting = slots.map(i => notes[i][coral(w, i)]);
  return !safe.some(n => sting.includes(n));
}
const memo = new Map<number, number[][]>();
function notesOf(p: number): number[][] {
  if (memo.has(p)) return memo.get(p)!;
  const r = new Rng(p * 733 + 41); let out: number[][];
  const ways = (slots: number[]) => { let n = 0; for (let m = 0; m < 1 << slots.length; m++) if (fits(out, slots.reduce((w, i, k) => w | ((m >> k) & 1) << i, 0), slots)) n++; return n; };
  do out = SLOTS.map(() => r.pick(PAIRS)); while (GAPS.some(s => ways(s) < 2) || new Set(GAPS[1].map(i => out[i].slice().sort().join())).size < 2);
  memo.set(p, out); return out;
}
const safeNotes = (v: Variant, gap: number) => [...new Set(GAPS[gap].map(i => notesOf(v.p)[i][1 - coral(v.w, i)]))].sort();
const HOLD = 6.5, REACH = 14;
const seatAt = (e: Ent, bend: number): [number, number] => { const a = (1 - bend) * Math.PI / 2 * .9, R = e.len - 1.3; return [e.rx + e.dir * Math.cos(a) * R - 1.2, e.ry - Math.sin(a) * R]; };

function stepReeds(g: Game) {
  answerEchoes(g, 'reedClump', 4);
  for (const e of g.all('reedClump')) {
    const was = e.bend; e.sung = Math.max(0, e.sung - DT);
    if (e.hold > 0) { e.hold -= DT; e.bend = Math.min(1, e.bend + DT * 2.8); if (e.hold <= 0) g.fx('rustle', e.rx, e.ry - 2); }
    else e.bend = Math.max(0, e.bend - DT * (e.spring ? 1.15 : 1.6));
    const flat = e.bend >= 1, lift = e.spring && !e.coral && e.hold <= 0 && e.bend > 0;
    e.solid = 0; e.sting = false;
    if (lift) {                                        // standing up again carries whoever sits on the tip
      const [x, y] = seatAt(e, e.bend);
      if (was >= 1) { const [x0, y0] = seatAt(e, 1); e.x = x0; e.y = y0; }
      e.w = 2.4; e.h = .4; e.solid = 2; g.move(e, x, y);
    } else if (e.spring && !e.coral && e.bend <= 0 && e.perch > 0) { e.perch -= DT; e.solid = 2; }
    else if (e.bend > .5) { e.x = e.dir > 0 ? e.rx : e.rx - e.len; e.y = e.ry; e.w = e.len; e.h = .4; }
    else { e.x = e.rx - .5; e.y = e.ry - e.len; e.w = 1; e.h = e.len; }
    if (lift) e.perch = 1.6 * g.ease;
    if (flat && !e.coral) e.solid = 2;
    if (e.bend > .75 && e.coral) {
      e.sting = true;
      for (const a of [g.s.pom, g.s.wick]) if (a.poof <= 0 && a.x > e.x - .2 && a.x < e.x + e.w + .2 && a.y > e.ry - .9 && a.y < e.ry + 1) { g.fx('squeak', a.x, a.y - 1); g.fx('sting', a.x, a.y - .6, 'wick'); g.poof(a); for (const q of g.all('reedClump')) q.hold = Math.min(q.hold, .3); }     // ouch! every reed jumps up again
    }
  }
}

const past = (gap: number) => { const s = SLOTS[GAPS[gap].at(-1)!]; return s.x + s.len + .7; };
function* cross(b: Bot, g: Game, gap: number): Generator<void, void, void> {
  const first = SLOTS[GAPS[gap][0]], notes = safeNotes(g.v, gap), stay = gap === 2 ? 6.9 : first.y;
  const over = (who: 'pom' | 'wick') => g.s[who].x > past(gap) - .4 && g.s[who].y <= stay + .2;
  for (let n = 0; n < 12 && !(over('pom') && over('wick')); n++) {
    for (const who of ['pom', 'wick'] as const) if (!over(who)) yield* b.walk(who, first.x - (who === 'pom' ? .9 : 1.5));
    yield* b.until(() => g.all('reedClump').every(e => e.hold <= 0 && e.bend <= 0), 40);
    for (const k of notes) yield* b.sing(k as 1 | 2 | 3);
    yield* b.wait(.5);
    if (gap !== 2) {
      const go = (who: 'pom' | 'wick', d: number) => over(who) ? b.wait(0) : b.walk(who, past(gap) + d, { max: 9 });
      yield* b.both(go('pom', .4), go('wick', 0));
      continue;
    }
    const e = g.all('reedClump').find(e => e.spring && !e.coral)!, [sx] = seatAt(e, 1);
    const ride = function* (who: 'pom' | 'wick', d: number) {
      if (over(who)) return;
      yield* b.walk(who, sx + 1.2 + d, { max: 9, eps: .2 });
      yield* b.until(() => g.s[who].y < 7.3 && e.bend <= .02 || e.bend <= 0, 60);
      if (g.s[who].y > 7.6) return;
      if (e.dir > 0) { yield* b.walk(who, 34.2, { hop: false, max: 3 }); yield* b.leap(who, 36.7, { glide: false }); yield* b.wait(.1); if (g.s[who].y > 7.6) return; yield* b.leap(who, 40.7, { glide: false }); if (g.s[who].y < 7.2) yield* b.walk(who, 40.9, { max: 4 }); }
      else yield* b.walk(who, 41, { max: 4 });
    };
    if (b.solo) { yield* ride('pom', 0); yield* b.wait(.5); } else yield* b.both(ride('pom', -.3), ride('wick', .5));
    yield* b.wait(1);
    // Whoever is still below waits on the bank while Pom sings again.
    if (!over('wick') && over('pom')) for (let k = 0; k < 6 && !over('wick'); k++) {
      yield* b.until(() => g.s.wick.poof <= 0, 5); yield* b.walk('wick', first.x - 1);
      yield* b.until(() => e.hold <= 0 && e.bend <= 0, 40);
      for (const q of notes) yield* b.sing(q as 1 | 2 | 3);
      yield* b.wait(.5); yield* ride('wick', 0); yield* b.wait(.5);
    }
  }
}

const room: RoomDef = {
  id: 'reed-1', place: 1, name: 'Reeds That Bow', size: [62, 16], variants: [36, 128], minutes: 4,
  valid: v => GAPS.every(s => fits(notesOf(v.p), v.w, s)),
  build(b, v) {
    const n = notesOf(v.p);
    b.walls().ceil([[0, 1.5], [8, 1], [15, 1.5], [18, .5], [31, 1], [38, 1.5], [44, 1], [56, 2]]);
    b.floor([[0, 11], [9, 16], [12.6, 11], [17, 16], [28.8, 11], [34, 16], [39.4, 7], [44, 9], [46, 16], [53.7, 9]]);
    b.spawn(3.2, 11, 1.8, 11).exit(58.5, 9);
    pool(b, 9, 12, 3.6); pool(b, 17, 12, 11.8); pool(b, 34, 12, 5.4); pool(b, 46, 10.2, 7.7);
    b.add('ledge', 31.2, 6.8, 3.1, .4, { id: 'left', solid: 2 }); b.add('ledge', 35.8, 6.6, 1.7, .4, { id: 'mid', solid: 2 });
    SLOTS.forEach((s, i) => [0, 1].forEach(side => b.add('reedClump', 0, 0, 1, s.len, {
      id: 'r' + i + 'LR'[side], rx: side ? s.x + s.len : s.x, ry: s.y, dir: side ? -1 : 1, len: s.len, note: n[i][side], coral: coral(v.w, i) === side,
      spring: !!s.spring, bend: 0, hold: 0, sung: 0, ring: 0, perch: 0, needBeam: true, solid: 0, seed: i * 2 + side,
    })));
    for (const e of b.ents) if (e.k === 'reedClump') { e.x = e.rx - .5; e.y = e.ry - e.len; }
    fringe(b, .5, 11, 6, 4.5, 3); fringe(b, 13.2, 11, 3.2, 5.5, 8); fringe(b, 29.4, 11, 3.6, 3.6, 5); fringe(b, 40, 7, 3.6, 3.2, 9); fringe(b, 54, 9, 7, 5, 4);
    fringe(b, -1, 16.4, 9, 3.4, 11, true); fringe(b, 13.4, 16.4, 3, 3, 12, true); fringe(b, 29.6, 16.4, 4, 3.2, 14, true); fringe(b, 54.6, 16.4, 8, 3.8, 15, true);
    b.vars = { gap: 0 };
  },
  onNote(g, n, x) {
    for (const e of g.all('reedClump')) if (e.note === n && Math.abs(e.rx - x) < REACH) {
      e.hold = e.spring ? 4.2 * Math.min(2, g.ease) : HOLD * g.ease; e.sung = 1.6; e.ring = 3; g.fx('rustle', e.rx, e.ry - e.len * .7);
    }
  },
  update(g) {
    stepReeds(g); wetFeet(g);
    const V = g.s.vars;
    while (V.gap < 4 && g.s.pom.x > past(V.gap) - .5 && g.s.wick.x > past(V.gap) - .5) { V.gap++; g.progress(); }
    if (V.gap >= 4) g.solve();
  },
  answer: v => [0, 1, 2, 3].map(g => safeNotes(v, g).join('+')).join(' '),
  hints: [
    { pom: 'Hum beside the reeds. Each clump hums back its own note.', wick: 'Shine along the reeds. Some of them have coral tips.' },
    { pom: 'Sing a reed\'s note and it bows. But first ask Wick if it is a nice one.', wick: 'Coral reeds sting. Tell Pom: "left one is coral" or "right one is coral".' },
    { pom: 'One note bows every reed that knows it. Find the notes that no coral reed knows. At the tall wall, sit on the tip and wait.', wick: 'Over wide water, tell Pom every coral reed first. At the tall wall, sit on the tip. It stands up again!' },
  ],
  *bot(b, g) {
    for (let k = 0; k < 4; k++) if (!(g.s.pom.x > past(k) - .4 && g.s.wick.x > past(k) - .4)) {
      if (k === 0) { yield* b.voice(1); yield* b.shineAt(20, 9.5, .8); }
      yield* cross(b, g, k);
    }
    yield* b.leave();
  },
};
export default room;
