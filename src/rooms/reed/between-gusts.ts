import type { RoomDef, Who } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { answerEchoes, fringe, pool, wetFeet } from './common.ts';

const N = 6, D = 1.7, TW = 1.3, ROWS = [9.55, 25.55], FAR = [20, 36];          // two rows of tussocks
const GAP = 42, END = 60, ISLE = [[3.4, 1.8], [22.4, 21.2], [38.4, 37.2]];
const RUSH = 8, WIDE = 23, AWAKE = 15;
const spot = (row: number, i: number) => ROWS[row] + i * D;

/** Pom's: which tussocks are only mud. A hum is too soft to tell; it takes a call. */
const soft = (p: number) => { const r = new Rng(p * 347 + 5); return [0, 1].map(() => { for (;;) { const s = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).sort(), ok = [-1, ...[0, 1, 2, 3, 4, 5].filter(i => !s.includes(i)), N]; if (ok.every((v, i) => !i || v - ok[i - 1] <= 2)) return s; } }); };
/** Wick's: which tussocks are dry and crackle, and when the gusts come and how big they are. */
const weather = (w: number) => { const r = new Rng(w * 521 + 37); return { dry: [0, 1].map(() => r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2)), gusts: Array.from({ length: 9 }, (_, i) => ({ wait: 1.6 + r.int(5) * .5, big: i % 3 === (w + (i > 3 ? 1 : 0)) % 3 })) }; };

/** Is this place inside the gust right now, and for how many seconds more? */
function cover(g: Game, x: number): number { const V = g.s.vars; if (V.front === null) return 0; const wide = WIDE * g.ease; return x < V.front && x > V.front - wide ? (x - V.front + wide) / RUSH : 0; }

const room: RoomDef = {
  id: 'reed-6', place: 1, name: 'Between Gusts', size: [69, 16], variants: [24, 24], minutes: 8,
  build(b, v) {
    const s = soft(v.p), w = weather(v.w);
    b.walls().ceil([[0, 1.5], [10, .5], [24, 1], [40, .5], [60, 1.5], [65, 2.5]]);
    b.floor([[0, 10], [9, 16], [20, 10], [25, 16], [36, 10], [GAP, 16], [END, 10]]);
    b.spawn(3.4, 10, 1.8, 10).exit(65.5, 10);
    pool(b, 9, 11.2, 11); pool(b, 25, 11.2, 11); pool(b, GAP, 11.6, END - GAP);
    b.add('grumble', 25.4, 3.6, 11.6, 12.4, { id: 'gr', mood: 0, t: 0 });
    b.add('gustReeds', 0, 2, 69, 13, { id: 'wind' });
    for (const k of [0, 1]) for (let i = 0; i < N; i++) b.add('tussock', spot(k, i), 10.1, TW, .5, { id: `t${k}${i}`, solid: 2, soft: s[k].includes(i), dry: w.dry[k].includes(i), ring: 0, sink: 0, trod: false, jolt: 0, seed: k * 7 + i });
    b.add('oldHeron', 47.5, 3.4, 7, 11, { id: 'old', wake: 0, up: 0 });
    b.add('heronWing', 43, 9.7, 16, .4, { id: 'wing', solid: 0, spread: 0, shiver: false });
    fringe(b, .5, 10, 7, 4, 61); fringe(b, 20.4, 10, 4, 3, 62); fringe(b, 36.4, 10, 4.8, 3.2, 63); fringe(b, 60.4, 10, 8, 4.6, 64);
    fringe(b, -1, 16.4, 9.4, 4, 65, true); fringe(b, 20.2, 16.4, 4.6, 3.6, 66, true); fringe(b, 36.2, 16.4, 5.4, 3.8, 67, true); fringe(b, 60.2, 16.4, 9, 4, 68, true);
    b.vars = { front: null, big: false, n: 0, wait: 2.5, gusts: w.gusts, isle: 0 };
  },
  update(g) {
    const V = g.s.vars, s = g.s;
    if (s.phaseT < DT * 1.5 && s.tick > 2 && V.isle > 0) for (const [k, a] of [s.pom, s.wick].entries()) { a.x = a.sx = ISLE[V.isle][k]; a.y = a.sy = 10; }      // it puts you back on the last island
    // the wind
    if (V.front === null) { V.wait -= DT; if (V.wait <= 0) { V.front = Math.min(s.pom.x, s.wick.x) - 13; V.big = V.gusts[V.n % V.gusts.length].big || (V.isle > 1 && !V.big); V.n++; g.fx('whoosh', s.wick.x, s.wick.y - 2, 'wick', V.big ? 1 : 0); } }
    else { V.front += RUSH * DT; if (V.front > Math.max(s.pom.x, s.wick.x) + 9 + WIDE * g.ease) { V.front = null; V.wait = V.gusts[V.n % V.gusts.length].wait; } }
    const safe = cover(g, s.pom.x) > 0;
    g.hush = safe && (V.big || s.pom.charge < .85);                        // a small gust hides a call, only a big one hides a shout
    const w = s.wick, push = cover(g, w.x) > 0 && w.glide && g.input('wick').mx > .1;
    if (push) { const nx = w.x + 4 * DT; if (!g.blocked(nx - w.w / 2, w.y - w.h, nx + w.w / 2, w.y)) w.x = nx; }
    // the tussocks
    answerEchoes(g, 'tussock', 6, 1);
    for (const e of g.all('tussock')) {
      e.jolt = Math.max(0, e.jolt - DT);
      const on = [s.pom, s.wick].filter(a => g.standing(a, e)), was = e.trod; e.trod = on.length > 0;
      if (e.trod && !was && e.dry) { e.jolt = .7; g.fx('crunch', e.x + .6, e.y); if (!cover(g, e.x)) loud(g, e.x, e.y); }
      if (e.soft && e.trod) { e.sink += DT; if (e.sink > .28) { g.fx('glorp', e.x + .6, e.y); if (!cover(g, e.x)) loud(g, e.x, e.y); for (const a of on) g.poof(a); } } else e.sink = Math.max(0, e.sink - DT * .7);
      e.y = 10.1 + Math.min(.6, e.sink * 1.4);
    }
    // the old heron, deaf as a post
    const o = g.ent('old'), wing = g.ent('wing');
    for (const q of s.echoes) if (q.loud === 2 && q.t < DT * 1.5 && Math.abs(q.x - 51) < 16) { if (o.wake <= 0) { g.progress(); g.fx('stir', 51, 6); g.fx('blink', 51, 5, 'wick', 1); } o.wake = AWAKE * g.ease; }
    o.wake = Math.max(0, o.wake - DT);
    o.up += Math.max(-DT * .9, Math.min(DT * 1.1, (o.wake > 0 ? 1 : 0) - o.up));
    wing.spread = o.up; wing.solid = o.up > .85 ? 2 : 0; wing.shiver = o.wake > 0 && o.wake < 3;
    if (o.wake > 0 && o.wake < 3 && o.wake + DT >= 3) g.fx('rustle', 51, 9);
    if (V.isle < 2 && s.pom.x > FAR[V.isle] + .4 && w.x > FAR[V.isle] + .4) { V.isle++; g.progress(); }
    if (s.pom.x > END + .3 && w.x > END + .3) g.solve();
    wetFeet(g);
  },
  answer: v => { const s = soft(v.p), w = weather(v.w); return `mud ${s.map(r => r.join('')).join('/')} dry ${w.dry.map(r => r.join('')).join('/')} wind ${w.gusts.map(q => q.big ? 'B' : 's').join('')}`; },
  hints: [
    { pom: 'Some tussocks are only mud. A hum is too soft to tell. Call! But who is asleep nearby?', wick: 'Watch the reeds. When they bow, a gust is coming. Gusts hide noise. Tell Pom "now!"' },
    { pom: 'Wait for Wick to say "now". Call, and remember which tussocks are firm.', wick: 'Dry tussocks crackle. Only step on them in a gust. If you glide in a gust, it carries you far.' },
    { pom: 'The old heron is very deaf. Hold your call until it is a shout, and let go in the biggest gust.', wick: 'Big gusts have leaves flying in them. Tell Pom to get ready to shout, and then "now!"' },
  ],
  *bot(b, g) {
    const s = g.s, V = g.s.vars, firm = soft(g.v.p).map(r => [0, 1, 2, 3, 4, 5].filter(i => !r.includes(i))), dry = weather(g.v.w).dry;
    const calm = () => g.ent('gr').mood === 0;
    const gust = function* (who: Who, secs: number, big = false): Generator<void, void, void> { yield* b.until(() => cover(g, s[who].x) > secs && (!big || V.big), 200, 'for a gust'); };
    for (const k of [0, 1]) {
      if (Math.min(s.pom.x, s.wick.x) > FAR[k]) continue;
      const bank = FAR[k] - 11;
      if (s.pom.x < FAR[k]) {
        yield* b.until(() => s.pom.poof <= 0 && calm(), 30); yield* b.walk('pom', bank - .5); yield* gust('pom', 1); yield* b.voice(1);
        for (let n = 0; n < 9 && s.pom.x < FAR[k]; n++) {
          yield* b.until(() => s.pom.poof <= 0 && s.pom.ground, 5); yield* b.walk('pom', bank - .15, { hop: false, eps: .06 });
          for (const i of [...firm[k], 99]) {
            if (i !== 99 && dry[k].includes(i)) yield* gust('pom', 1.1);
            yield* b.leap('pom', i === 99 ? FAR[k] + .9 : spot(k, i) + TW / 2, { glide: false });
            if (s.pom.poof > 0) break;
            if (i !== 99) yield* b.walk('pom', spot(k, i) + TW - .15, { hop: false, eps: .06, max: 5 });
          }
        }
        yield* b.walk('pom', FAR[k] + 2.4);
      }
      for (let n = 0; n < 9 && s.wick.x < FAR[k]; n++) { yield* b.until(() => s.wick.poof <= 0 && s.wick.ground, 5); yield* b.walk('wick', bank - .2, { hop: false }); yield* gust('wick', 1.9); yield* b.leap('wick', FAR[k] + 1.2); }
    }
    for (let n = 0; n < 12 && !(s.pom.x > END && s.wick.x > END); n++) {
      yield* b.until(() => s.pom.poof <= 0 && s.wick.poof <= 0 && calm(), 40);
      for (const w of ['pom', 'wick'] as const) if (s[w].x < GAP) yield* b.walk(w, GAP - (w === 'pom' ? .5 : 1.2));
      if (g.ent('old').wake < 8) { yield* gust('pom', 1.3, true); yield* b.voice(2); }
      yield* b.until(() => g.ent('wing').solid === 2, 4);
      const over = function* (w: Who): Generator<void, void, void> { if (s[w].x > END) return; yield* b.leap(w, 44, { glide: false }); if (s[w].poof > 0) return; yield* b.walk(w, 58.7, { hop: false, max: 8 }); yield* b.leap(w, 61.2, { glide: false }); };
      yield* b.both(over('pom'), over('wick'));
    }
    yield* b.leave();
  },
};
/** A crackle or a glorp, heard as loudly as a call. */
function loud(g: Game, x: number, y: number) { const h = g.hush; g.hush = false; g.noise(x, y, 1); g.hush = h; }
export default room;
