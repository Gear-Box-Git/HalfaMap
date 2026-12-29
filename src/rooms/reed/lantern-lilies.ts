import type { Ent, RoomDef, Variant, Who } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import type { Bot } from '../../core/bot.ts';
import { Rng } from '../../core/rng.ts';
import { answerEchoes, fringe, pool, wetFeet } from './common.ts';

/** One pond lily, three in a row, a stair of four, and the great one. */
interface Bed { x: number; y: number; w: number; beats: number; stage: number }
const BEDS: Bed[] = [
  { x: 8.5, y: 11, w: 2.7, beats: 2, stage: 0 },
  { x: 16.9, y: 11, w: 2.7, beats: 3, stage: 1 }, { x: 20.6, y: 11, w: 2.7, beats: 3, stage: 1 }, { x: 24.3, y: 11, w: 2.7, beats: 3, stage: 1 },
  { x: 31.8, y: 9.6, w: 2.5, beats: 4, stage: 2 }, { x: 35.2, y: 8.1, w: 2.5, beats: 4, stage: 2 }, { x: 31.8, y: 6.6, w: 2.5, beats: 4, stage: 2 }, { x: 35.2, y: 5.1, w: 2.5, beats: 4, stage: 2 },
  { x: 46.2, y: 5, w: 8.6, beats: 5, stage: 3 },
];
const END = [11.7, 27.6, 38.5, 55.5], LIFE: Record<string, number> = { yellow: 16, teal: 11, coral: 7 };
const HEAR = 4.7, SEE = 11.5;
/** Pom's: the beats ticking inside each bud. Never the same backwards, or the curl would not matter. */
function beats(p: number): number[][] {
  const r = new Rng(p * 293 + 19);
  let last = '';
  return BEDS.map(b => { for (;;) { const q = Array.from({ length: b.beats }, () => r.int(2)), kind = q.slice().sort().join(); if (kind !== last && q.join() !== q.slice().reverse().join()) { last = kind; return q; } } });
}
/** Wick's: which way each bud curls, and the colour that says how long it can hold itself open. */
const looks = (w: number) => { const r = new Rng(w * 677 + 31), row = r.shuffle(['yellow', 'teal', 'coral']), stair = r.shuffle(['yellow', 'teal', 'coral', 'teal']); return { back: BEDS.map(() => r.int(2) === 1), hue: ['yellow', ...row, ...stair, 'yellow'] }; };
const wanted = (v: Variant) => { const b = beats(v.p), l = looks(v.w); return b.map((q, i) => l.back[i] ? q.slice().reverse() : q); };
const mid = (e: Ent) => [e.x + e.w / 2, e.y - .4];

const room: RoomDef = {
  id: 'reed-5', place: 1, name: 'Lilies by Lantern', size: [62, 16], variants: [24, 30], minutes: 7, keepsake: 5,
  build(b, v) {
    const t = beats(v.p), l = looks(v.w);
    b.walls().ceil([[0, 1.5], [7, 1], [15, 1.5], [27, .5], [39, 1], [44, .5], [56, 1.5]]);
    b.floor([[0, 11], [8, 16], [11.7, 11], [16.3, 16], [27.6, 11], [31, 16], [38.5, 5], [45.5, 16], [55.5, 5]]);
    b.spawn(3.2, 11, 1.8, 11).exit(59, 5);
    pool(b, 8, 11.3, 3.7); pool(b, 16.3, 11.3, 11.3); pool(b, 31, 11.5, 7.5); pool(b, 45.5, 5.3, 10);
    b.add('budSign', 3.6, 5.6, 4, 2.6, {});
    b.add('vine', 29.2, 3.3, .9, 7.7, { climb: true }); b.add('ledge', 28.4, 3.2, 2.6, .4, { solid: 2 });
    b.add('ledge', 41.4, 3.4, 1.7, .4, { solid: 2 }); b.keepsake(42.25, 3.4, 'pom', 5);
    BEDS.forEach((q, i) => b.add('lily', q.x, q.y, q.w, .35, { id: 'l' + i, solid: 0, beat: t[i], back: l.back[i], hue: l.hue[i], open: 0, bloom: 0, shake: 0, tall: q.stage === 2, big: q.stage === 3, near: false, ring: 0, tick: -1, seed: i }));
    b.add('blinkTrail', 0, 0, .1, .1, { id: 'trail', beats: [], dizzy: false });
    fringe(b, .5, 11, 7, 3.6, 51); fringe(b, 12, 11, 4, 4.8, 52); fringe(b, 27.9, 11, 2.8, 3.2, 53); fringe(b, 38.8, 5, 6, 2.6, 54); fringe(b, 55.8, 5, 5.6, 3, 55);
    fringe(b, -1, 16.4, 8.6, 3.4, 56, true); fringe(b, 11.8, 16.4, 4.2, 3.2, 57, true); fringe(b, 39, 16.4, 22, 4.2, 58, true);
    b.vars = { buf: [], bufT: 0, run: 0, dizzy: 0, want: wanted(v), stage: 0 };
  },
  onBlink(g, long) {
    const V = g.s.vars, w = g.s.wick; let longest = 5, met = false;
    if (V.dizzy > 0) return;
    const close = g.all('lily').filter(e => e.open <= 0 && Math.abs(e.x + e.w / 2 - w.x) < 6); if (close.length) longest = Math.max(...close.map(e => e.beat.length));
    V.run++; V.buf = [...V.buf, long ? 1 : 0].slice(-5); V.bufT = 1.7 * g.ease;
    for (const e of g.all('lily')) {
      const [x, y] = mid(e); if (Math.abs(x - w.x) > SEE + (e.big ? 3 : 0) || Math.abs(y - w.y) > 9) continue;
      const q: number[] = V.want[+e.id.slice(1)];
      if (V.buf.slice(-q.length).join() === q.join()) {
        met = true; if (e.open <= 0) g.progress();
        e.open = LIFE[e.hue] * (e.tall ? 1.5 : e.big ? 1.6 : 1) * g.ease; g.fx('open', x, y); g.fx('chime', x, y, 'both');
      } else if (V.buf.length >= q.length && e.open <= 0 && Math.abs(x - w.x) < 6) e.shake = .6;
    }
    if (met) V.run = 0;
    else if (V.run >= longest * 2) {                                 // blinking anything and everything only makes Wick dizzy
      V.run = 0; V.buf = []; V.bufT = 0; V.dizzy = 3; g.fx('unsure', w.x, w.y - 2.4); g.fx('giggle', w.x, w.y - 1);
      for (const e of close) e.shake = .9;
    }
  },
  update(g) {
    const V = g.s.vars, s = g.s, tr = g.ent('trail');
    answerEchoes(g, 'lily', 3, 0, e => { if (g.s.echoes.some(q => q.loud > 0 && q.t < .5)) e.ring = 0; });       // only a hum is soft enough to hear a tick through
    if (V.bufT > 0) { V.bufT -= DT; if (V.bufT <= 0) { V.buf = []; V.run = 0; } }
    V.dizzy = Math.max(0, V.dizzy - DT);
    tr.x = s.wick.x; tr.y = s.wick.y - 3; tr.beats = V.buf; tr.dizzy = V.dizzy > 0;
    for (const e of g.all('lily')) {
      const [x, y] = mid(e), rx = Math.max(0, Math.abs(s.pom.x - x) - (e.big ? 3 : 0));
      e.near = Math.hypot(rx, s.pom.y - .6 - y) < HEAR;
      e.shake = Math.max(0, e.shake - DT);
      const was = e.open; e.open = Math.max(0, e.open - DT);
      if (was > 2.6 && e.open <= 2.6) g.fx('creak', x, y, 'wick');
      const goal = e.open > 2.6 ? 1 : e.open > 0 ? .62 + e.open * .14 : 0;
      e.bloom += Math.max(-DT * 2.2, Math.min(DT * 2.4, goal - e.bloom));
      e.solid = e.bloom > .55 ? 2 : 0;
      if (was > 0 && e.open <= 0) g.fx('rustle', x, y);
      // the tick inside: beats, then a breath
      const n = e.beat.length, at = Math.floor((g.time % (n * .62 + 1.2)) / .62), tick = at < n ? at : -1;
      if (tick !== e.tick) { e.tick = tick; if (tick >= 0 && (e.near || e.ring > 0) && e.bloom < .5) g.fx('tick', x, y, 'pom', e.beat[tick]); }
    }
    while (V.stage < 4 && s.pom.x > END[V.stage] + .2 && s.wick.x > END[V.stage] + .2 && (V.stage !== 2 || s.pom.y < 6)) { V.stage++; g.progress(); }
    if (V.stage > 3) g.solve();
    wetFeet(g);
  },
  answer: v => wanted(v).map(q => q.map(b => b ? 'L' : 's').join('')).join(' '),
  hints: [
    { pom: 'Stand near a closed bud. Something ticks inside it. Short beats and long beats.', wick: 'Your lantern can blink. A tap is short. Holding it is long. Look at the painted sign.' },
    { pom: 'Tell Wick the beats: "short, long". Then wait for a flower to stand on.', wick: 'Blink the beats Pom hears. If the bud curls backwards, blink them back to front. Too many wrong blinks make you dizzy!' },
    { pom: 'Listen for the next bud while you stand on this one. Hurry if Wick says it is closing.', wick: 'Coral ones close soonest. If the flower under Pom shivers, blink its beats again!' },
  ],
  *bot(b, g) {
    const s = g.s, over = (w: Who, k: number) => s[w].x > END[k] + .1 && (k < 2 || s[w].y < 5.4);
    const open = function* (i: number): Generator<void, void, void> {
      const e = g.ent('l' + i), need = e.w > 5 ? 9 : 4.5;
      for (let n = 0; n < 6 && e.open < need; n++) { yield* b.until(() => s.wick.poof <= 0, 5); yield* b.until(() => g.s.vars.dizzy <= 0, 5); yield* b.wait(.1); for (const q of g.s.vars.want[i]) yield* b.blink(!!q); }
      yield* b.until(() => e.solid === 2, 3);
    };
    const go = function* (who: Who, i: number, last: boolean): Generator<void, void, void> { const e = g.ent('l' + i); yield* b.leap(who, e.x + (e.w > 5 ? 1 : e.w / 2), { glide: false }); if (!last) return; };
    for (let k = 0; k < 4; k++) for (const who of ['pom', 'wick'] as const) for (let n = 0; n < 14 && !over(who, k); n++) {
      const ids = BEDS.map((q, i) => q.stage === k ? i : -1).filter(i => i >= 0), bank = [7.6, 15.9, 30.6, 45.1][k];
      yield* b.until(() => s[who].poof <= 0 && s[who].ground, 8);
      if (!(s.wick.x > END[k])) yield* b.walk('wick', bank - .9 - (k === 2 ? .2 : 0));
      yield* b.walk(who, bank, { eps: .08 });
      if (who === 'wick' && k === 2) {                            // up the vine and over
        yield* b.walk('wick', 29.65, { eps: .08 }); yield* b.climb(3.35, 0); yield* b.until(() => s.wick.ground, 4); yield* b.walk('wick', 30.7, { hop: false }); yield* b.leap('wick', 40); continue;
      }
      let wet = false;
      for (const i of ids) {
        const e = g.ent('l' + i);
        yield* open(i); yield* go(who, i, false);
        if (s[who].poof > 0 || s[who].on !== e.id) { wet = true; break; }
        const next = BEDS[i + 1]?.stage === k ? BEDS[i + 1].x : END[k] + 1;
        yield* b.walk(who, next > e.x ? e.x + e.w - .15 : e.x + .15, { hop: false, max: 5, eps: .1 });
        if (s[who].poof > 0) { wet = true; break; }
      }
      if (!wet) { yield* b.leap(who, END[k] + 1, { glide: false }); if (over(who, k)) yield* b.walk(who, END[k] + 1.2, { max: 4 }); }
    }
    yield* b.leave();
  },
};
export default room;
