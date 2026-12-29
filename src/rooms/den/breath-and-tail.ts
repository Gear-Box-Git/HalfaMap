import type { RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { FRIENDS, bury, hears, putBack, restAt, stepSleeper, voiceNow } from './help.ts';

/**
 * A walk along the whole length of a sleeping Grumble. Four breaths repeat. Pom hears which breaths are deep: only a
 * deep one ends in a snore long enough to hide footsteps. Wick sees where the tail, the ticklish fur and the paws are.
 */
const IN = 2.4, OUT = 3.8, SNRK = .8, DOWN = 12, LOW = 11.5, HIGH = 7.5;
/** Noisy stretches of old shells: first three belong to the tail, the last two to the dreaming paws. */
export const LOUD_FLOOR: [number, number][] = [[7, 12], [15, 20], [23, 28], [48, 53], [55.5, 60.5]];
const REST = [5.6, 13.5, 21.5, 29.5, 46.6, 54.2];
/** Which of the four breaths are only thin ones. */
const THIN = [[0], [1], [2], [3], [0, 2], [1, 3], [0, 1], [2, 3]];
const TAIL = [[0, 1, 2, 1], [1, 2, 0, 2], [2, 0, 1, 0], [0, 2, 1, 2], [1, 0, 2, 0], [2, 1, 0, 1], [0, 1, 0, 2], [2, 0, 2, 1]];
const facts = (v: Variant) => {
  const deep = [0, 1, 2, 3].map(b => !THIN[v.p].includes(b)), n = v.w;
  return { deep, tail: TAIL[n], ticklish: [n & 1, (n >> 1) & 1, 1 - (n & 1), (n >> 2) & 1], paw: [0, 1, (n >> 1) & 1, 1 - ((n >> 1) & 1)].map(p => (n > 3 ? 1 - p : p)) };
};
const good = (v: Variant) => {
  const f = facts(v), B = [0, 1, 2, 3].filter(b => f.deep[b]);
  return [...[0, 1, 2].map(k => B.filter(b => f.tail[b] !== k)), ...[0, 1].map(k => B.filter(b => f.paw[b] !== k))];
};
const covered = (g: Game) => { const V = g.s.vars; return V.out && V.t < (V.deep[V.b] ? OUT * g.ease - .1 : SNRK * g.ease); };

const room: RoomDef = {
  id: 'den-1', place: 3, name: 'Breath and Tail', size: [68, 16], variants: [8, 8], minutes: 8,
  valid: v => good(v).every(s => s.length > 0),
  build(b, v) {
    const f = facts(v);
    b.walls().ceil([[0, 3], [5, 2], [11, 1], [30, 1.5], [38, 1], [47, 1.5], [60, 2.5], [64, 3.5]]);
    b.floor([[0, DOWN], [7, LOW], [12, DOWN], [15, LOW], [20, DOWN], [23, LOW], [28, DOWN], [37, HIGH], [44, 8], [45, DOWN], [48, LOW], [53, DOWN], [55.5, LOW], [60.5, DOWN]]);
    b.spawn(3.4, DOWN, 2, DOWN).exit(64.8, DOWN);
    b.add('denBack', 20, 3.2, 43, 11, { id: 'back' });
    b.add('denHead', 13.5, 2, 12.5, 11.6, { id: 'gr', mood: 0, t: 0, settle: 0, grab: 0 });
    for (const [x, w] of [[.5, 6.5], [12, 3], [20, 3], [28, 3], [45, 3], [53, 2.5], [60.5, 7]]) b.add('denFur', x, DOWN, w, .5);
    LOUD_FLOOR.forEach(([x, x2]) => b.add('denShells', x, LOW, x2 - x, .4));
    b.add('denHump', 31, LOW, 6, 6, { id: 'hump', solid: 1, tick: f.ticklish[0], jolt: 0 });
    b.add('denTail', 9.5 + f.tail[0] * 8, LOW, .1, .1, { id: 'tail', lift: 0, bx: 29.5, by: 8.2 });
    b.add('denPaw', f.paw[0] ? 58 : 50.5, LOW, .1, .1, { id: 'paw', lift: 0 });
    b.add('denBreath', 0, 0, 1, 1, { id: 'breath' });
    b.add('denDecor', 1.2, 7.2, 2.4, 4.8, { type: 'ribs' }); b.add('denDecor', 4.7, 10.6, 1.5, 1.4, { type: 'shroom' });
    b.add('denDecor', 38, 3.6, 4.5, 3.9, { type: 'hull' }); b.add('denDecor', 42.6, 6.4, 1.2, 1.1, { type: 'shroom' });
    b.add('denDecor', 61.2, 10.4, 1.6, 1.6, { type: 'shroom' }); b.add('denDecor', 44.6, 1, 2.6, 4.2, { type: 'roots' }); b.add('denDecor', 6, 1.8, 3, 3.4, { type: 'roots' });
    bury(b, 13, 0, 68);
    b.vars = { ...f, b: 0, out: false, t: -1.2, heard: 0, cp: 0 };
  },
  update(g) {
    const s = g.s, V = s.vars, gr = g.ent('gr'), hump = g.ent('hump'), tail = g.ent('tail'), paw = g.ent('paw'), T = OUT * g.ease;
    restAt(g, [[3, DOWN], [39.5, HIGH]]);
    stepSleeper(g, gr);
    hears(g, gr, voiceNow(g));
    V.mood = gr.mood;
    if (gr.mood < 2) V.t += DT;                                    // it holds its breath while it feels about
    if (!V.out && V.t > IN) { V.out = true; V.t = 0; g.fx('snore', s.pom.x, 6, 'pom', V.deep[V.b] ? 1 : 0); }
    else if (V.out && V.t > T) { V.out = false; V.t = 0; V.b = (V.b + 1) % 4; g.fx('inhale', s.pom.x, 6, 'pom', V.deep[V.b] ? 1 : 0); }

    // the tail and the paw change places on the in-breath, when nobody ought to be out there
    const go = V.out ? 1 : Math.max(0, Math.min(1, (V.t - .5) / 1.3)), prev = (V.b + 3) % 4;
    const glide = (e: typeof tail, at: number[], pos: (i: number) => number) => {
      const a = pos(at[V.first === undefined && V.b === 0 ? at.length - 4 : prev]), z = pos(at[V.b]), k = go * go * (3 - 2 * go);
      g.move(e, V.t < 0 ? z : a + (z - a) * k, LOW); e.lift = a === z || V.t < 0 ? 0 : Math.sin(k * Math.PI);
    };
    if (V.b === 1) V.first = 1;
    glide(tail, V.tail, i => 9.5 + i * 8); glide(paw, V.paw, i => i ? 58 : 50.5);
    if (!V.out && Math.abs(V.t - .5) < DT / 2) g.fx('whoosh', tail.x, 10, 'wick');

    // the belly rises on every in-breath and waits a moment at the top
    const up = V.out ? 1 - Math.max(0, Math.min(1, (V.t - 1.5 * g.ease) / .9)) : Math.max(0, V.t / IN), k = up * up * (3 - 2 * up);
    g.move(hump, 31, LOW - (LOW - HIGH) * k);
    hump.jolt = Math.max(0, hump.jolt - DT);
    const low = V.out && V.t > 1.5 * g.ease + .9;
    if (low) hump.tick = V.ticklish[(V.b + 1) % 4];
    let riders = 0;
    for (const who of FRIENDS) {
      const a = s[who]; if (a.poof > 0) continue;
      const ride = g.standing(a, hump); if (ride) riders++;
      if (ride && !V.out && V.t > .45 && a.x > 31 && (a.x > 34 ? 1 : 0) === hump.tick) { hump.jolt = .7; g.fx('giggle', a.x, a.y - 1); putBack(g, a, REST[3], DOWN); }
      else if (ride && V.out && !V.deep[V.b] && V.t < .3) { hump.jolt = .7; g.fx('squeak', a.x, a.y - 1); putBack(g, a, REST[3], DOWN); }   // a hiccup
      LOUD_FLOOR.forEach(([x0, x1], i) => {
        if (a.x < x0 || a.x > x1 || a.y > LOW + .1 || a.y < 7.6) return;
        const hit = i < 3 ? Math.abs(tail.x - (x0 + x1) / 2) < 2 && tail.lift < .6 : Math.abs(paw.x - (x0 + x1) / 2) < 2 && paw.lift < .6;
        if (hit) { g.fx('whoosh', a.x, a.y - 1); g.fx('giggle', a.x, a.y - 1); putBack(g, a, REST[i < 3 ? i : i + 1], DOWN); }
        else if (a.ground && Math.abs(a.vx) > .8 && !covered(g)) {
          V.heard += DT;
          if (s.tick % 9 === 0) g.fx('crunch', a.x, a.y, 'both');
        }
      });
    }
    void riders;
    if (V.heard > .3 * g.ease) { V.heard = -.6; hears(g, gr, 1); } else V.heard = V.heard < 0 ? Math.min(0, V.heard + DT) : Math.max(0, V.heard - DT * .15);
    if (!V.cp && s.pom.x > 37.3 && s.wick.x > 37.3 && s.pom.poof <= 0 && s.wick.poof <= 0) { V.cp = 1; g.progress(); }
    const far = Math.min(s.pom.x, s.wick.x), n = REST.filter(x => far > x - 1).length;
    if (n > (V.reach ?? 1)) { V.reach = n; g.progress(); }
    if (far > 60.5) g.solve();
  },
  answer: v => { const f = facts(v); return good(v).map((s, i) => 'tail tail tail paw paw'.split(' ')[i] + ' ' + s.map(b => b + 1).join('')).join(', ') + `; belly ${[0, 1, 2, 3].filter(b => f.deep[b]).map(b => b + 1 + (f.ticklish[b] ? 'left' : 'right')).join(' ')}`; },
  hints: [
    { pom: 'Listen to it breathe. A big snore is louder than your boots.', wick: 'Watch that tail. Tell Pom which stretch it is lying on.' },
    { pom: 'A deep breath in means a long snore is coming. A thin one is only a snrk.', wick: 'Wait for Pom to hear a long snore. Go only if the tail is somewhere else.' },
    { pom: 'Say "deep one" on the way in, then "now!" on the snore. Ride the belly up on a deep breath too.', wick: 'On the belly, stand where the fur lies flat. The fur that stands up is ticklish.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, wait = { max: 170 };
    const snore = (ok: (b: number) => boolean) => () => V.out && V.t < .1 && V.deep[V.b] && ok(V.b) && g.ent('gr').mood < 2;
    if (!V.cp) {
      for (let k = 0; k < 3; k++) {
        yield* b.both(b.walk('pom', REST[k] + .7), b.walk('wick', REST[k] - .2));
        yield* b.until(snore(q => V.tail[q] !== k), wait.max, 'for a snore');
        yield* b.both(b.walk('pom', REST[k + 1] + .7), b.walk('wick', REST[k + 1] - .2));
      }
      yield* b.until(() => V.out && V.t > 1.5 * g.ease + 1 && V.t < 1.5 * g.ease + 1.2 && V.deep[(V.b + 1) % 4], wait.max, 'for the belly');
      const x = V.ticklish[(V.b + 1) % 4] ? 32.4 : 35.4;
      yield* b.both(b.walk('pom', x + .5), b.walk('wick', x - .5));
      yield* b.until(() => !V.out, 30); yield* b.until(() => V.out && V.t > .3, 30);
      yield* b.both(b.walk('pom', 40), b.walk('wick', 38.6));
    }
    yield* b.both(b.walk('pom', 47.2), b.walk('wick', 46.3));
    for (let k = 0; k < 2; k++) {
      yield* b.until(snore(q => V.paw[q] !== k), wait.max, 'for a snore');
      yield* b.both(b.walk('pom', k ? 62 : 54.7), b.walk('wick', k ? 61.2 : 53.8));
    }
    yield* b.leave();
  },
};
export default room;
