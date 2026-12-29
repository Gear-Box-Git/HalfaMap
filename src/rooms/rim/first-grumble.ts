import type { RoomDef, Variant } from '../../core/types.ts';
import { DT } from '../../core/game.ts';
import { wake } from '../../core/grumble.ts';

/** Reaching these piers makes it stir in its sleep, noise or no noise. Whoever notices must say stop. */
const DREAMS = [21.2, 28.2];
const COLS = 4, X0 = 9, STEP = 7, REST = 9.5;
const digits = (n: number) => Array.from({ length: COLS }, (_, i) => Math.floor(n / 3 ** i) % 3);
/** Per gap: 0 nothing, 1 upper ledge, 2 lower ledge. Pom's digit marks a hollow ledge, Wick's a leafy one. */
const facts = (v: Variant) => ({ hollow: digits(v.p), leafy: digits(v.w) });
const safe = (v: Variant) => { const f = facts(v); return f.hollow.map((h, i) => (h || f.leafy[i]) === 1 ? 2 : 1); };

const room: RoomDef = {
  id: 'rim-6', place: 0, name: 'Something Large, Asleep', size: [46, 16], variants: [81, 81], minutes: 5, keepsake: 2,
  valid: v => { const f = facts(v); const n = f.hollow.filter(Boolean).length; return n === 2 && f.hollow.every((h, i) => (h === 0) !== (f.leafy[i] === 0)); },
  build(b, v) {
    const f = facts(v);
    b.walls().ceil([[0, 2], [7, 1], [14, 1.5], [30, 1], [38, 2]]);
    b.floor([[0, REST], [X0, 17]]);
    for (let i = 0; i < COLS; i++) {
      const x = X0 + i * STEP;
      if (i < COLS - 1) b.rock(x + 5, REST, 2, 7);
      b.add('ledge', x + 1.4, REST - 1.4, 2.2, .4, { id: 'u' + i, solid: 2, hollow: f.hollow[i] === 1, leafy: f.leafy[i] === 1, up: true });
      b.add('ledge', x + 1.4, REST + 1.3, 2.2, .4, { id: 'd' + i, solid: 2, hollow: f.hollow[i] === 2, leafy: f.leafy[i] === 2, up: false });
    }
    b.rock(X0 + COLS * STEP - 2, REST, 20, 7);
    b.spawn(3.4, REST, 1.8, REST).exit(43, REST);
    b.add('grumble', 17.5, 4.2, 10, 11.8, { id: 'gr', mood: 0, t: 0, far: true });
    b.keepsake(6.6, REST, 'pom', 2);
    b.add('rimPup', 39.4, REST - .9, 1, .9, { n: 0 }); b.add('rimPup', 40.6, REST - .75, .8, .75, { n: 1 });     // it is somebody's parent
    b.vars = { safe: safe(v), trod: {}, dreams: 0, calm: -1 };
  },
  update(g) {
    const T = g.s.vars.trod;
    for (const e of g.all('ledge')) {
      e.jolt = Math.max(0, (e.jolt ?? 0) - 1 / 60);
      for (const a of [g.s.pom, g.s.wick]) {
        const key = a.who + e.id, on = g.standing(a, e);
        if (on && !T[key] && (e.hollow || e.leafy)) {
          e.jolt = .5; g.fx(e.hollow ? 'boom' : 'crunch', a.x, a.y, 'both');
          g.noise(a.x, a.y, 1);
        }
        T[key] = on;
      }
    }
    const V = g.s.vars, gr = g.ent('gr'), p = g.s.pom, w = g.s.wick;
    if (V.calm < 0 && gr.mood === 0 && V.dreams < 2 && w.x > 14 && p.x > 14 && ((p.ground && p.x > DREAMS[V.dreams]) || (w.ground && w.x > DREAMS[V.dreams]))) {
      V.dreams++; V.calm = 0; gr.mood = 1; gr.t = 0; g.fx('stir', gr.x + 5, gr.y, 'both');
    }
    if (V.calm >= 0) {
      if (gr.mood !== 1) V.calm = -1;                                        // woken, or already back to sleep
      else if (p.still > .1 && w.still > .1) { V.calm += DT; if (V.calm > 2.2) { V.calm = -1; gr.mood = 0; gr.t = 0; g.fx('settle', gr.x + 5, gr.y, 'both'); g.progress(); } }
      else { V.calm = 0; if (gr.t > 1.6 * g.ease) { V.calm = -1; wake(g, gr); } }   // time to shout, time to stop
    }
    if (g.s.pom.x > X0 + COLS * STEP - 2 && g.s.wick.x > X0 + COLS * STEP - 2) { if (!g.s.solved) { g.fx('purr', gr.x + 5, gr.y); g.fx('giggle', 40.4, REST - 1); } g.solve(); }
  },
  answer: v => safe(v).map(s => s === 1 ? 'up' : 'down').join(' '),
  hints: [
    { pom: 'Hum. It is quiet enough for sleepers. Some ledges sound hollow.', wick: 'Look at the ledges. Would any of them crunch?' },
    { pom: 'A dashed ledge is hollow and booms. If neither is dashed, ask Wick.', wick: 'Dry leaves crunch. Tell Pom before anyone jumps. Watch those eyes.' },
    { pom: 'It dreams. If its breath quickens, say stop! Let go of everything and count to three.', wick: 'If an eye opens, say stop! Both stay still until it closes. Then carry on.' },
  ],
  *bot(b, g) {
    const calm = () => b.until(() => g.ent('gr').mood === 0, 12, 'for it to settle');
    yield* b.walk('pom', 7.6); yield* b.voice(0);
    for (let i = 0; i < COLS; i++) {
      const x = X0 + i * STEP, up = g.s.vars.safe[i] === 1;
      for (const who of ['pom', 'wick'] as const) {
        const last = i === COLS - 1;
        yield* calm(); yield* b.walk(who, x - .5, { eps: .1 });
        yield* b.leap(who, x + 2.5, { glide: false, jump: up });
        yield* calm(); yield* b.walk(who, x + 3.1, { eps: .1 });
        yield* b.leap(who, x + (last ? 6.2 : 6 - (who === 'wick' ? .3 : 0)), { glide: false });
      }
      yield* calm(); yield* b.voice(0);
    }
    yield* calm(); yield* b.leave();
  },
};
export default room;
