import type { Actor, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng, perm } from '../../core/rng.ts';
import { mid, villager, villagers } from './common.ts';

const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const ROPES = [12, 15, 18], PEGS = [21.4, 23.2, 25, 26.8], L = 12, PX = 13.8, PY = 5.4, PEAK = 2.75;
const facts = (v: Variant) => {
  const t = perm((v.w * 7 + 5) % 24, 4), lampPegs = PAIRS[v.w % 6];
  return { creak: Math.floor(v.p / 6), lamp: Math.floor(v.w / 6), badPegs: PAIRS[v.p % 6], lampPegs, ends: t };
};
const good = (v: Variant) => { const f = facts(v); return { rope: [0, 1, 2].find(i => i !== f.creak && i !== f.lamp)!, peg: [0, 1, 2, 3].find(i => !f.badPegs.includes(i) && !f.lampPegs.includes(i))! }; };

const room: RoomDef = {
  id: 'bell-2', place: 4, name: 'Ropes That Creak', size: [32, 34], variants: [18, 18], minutes: 10, keepsake: 13,
  valid: v => { const f = facts(v); return f.creak !== f.lamp && f.badPegs.filter(i => f.lampPegs.includes(i)).length === 1; },
  build(b, v) {
    const f = facts(v), r = new Rng(v.w + 40);
    b.walls().rock(0, 31, 32, 3).rock(20, 25, 12, 1.5).rock(17.5, 18, 10.5, 1).rock(.5, 17, 6.5, 1.5);
    b.spawn(3.2, 31, 1.9, 31).exit(2.8, 17);
    b.add('timbers', 0, -1, 32, 35);
    b.add('haze', 0, -.5, 32, 1.6);
    b.add('plank', 10, 25, 10, .35, { solid: 2 });
    ROPES.forEach((x, i) => b.add('creakRope', x - .2, 22.4, .4, 7.8, { id: 'r' + i, climb: true, creaky: i === f.creak, lamp: i === f.lamp, slip: 0, fall: 0 }));
    b.add('basket', 7, 30.95, 2.7, .3, { id: 'bk', solid: 2, top: 25 }); b.add('winch', 10.6, 23.8, 1.1, 1.2, { id: 'win', use: 'wick', turn: 0 });
    b.add('tangle', 20, 19.5, 8, 4.2, { id: 'tan', drop: -1, dropT: 0, ropes: PEGS.map((x, i) => ({ x0: x, x1: PEGS[f.ends[i]] - .5, my: 0, bow: (r.next() - .5) * 3.4, lamp: f.lampPegs.includes(i) })) });
    PEGS.forEach((x, i) => b.add('knotPeg', x - .4, 23.7, .8, 1.3, { id: 'k' + i, use: 'pom', creaky: f.badPegs.includes(i), lamp: f.lampPegs.includes(i), i }));
    b.add('hoist', 28.3, 18, 3, .35, { id: 'ho', solid: 2, use: 'both', top: 18, tilt: 0 });
    b.add('swingSeat', PX - 2.2, 17.4, 4.4, .45, { id: 'sw', solid: 2, px: PX, py: PY, a: 0, v: 0 });
    villager(b, 23.4, 31, 5, 2.1, { id: 'a' }); villager(b, 25.4, 31, 7, 1.05, { id: 'b' }); villager(b, 26.6, 18, 2, 1.8, { id: 'c' }); villager(b, 5.6, 17, 6, 1.5, { id: 'd' });
    b.keepsake(29.6, 31, 'wick', 13);
    b.vars = { rope: good(v).rope, peg: good(v).peg, open: false, busy: 0, hold: 0, high: { pom: false, wick: false }, side: 0 };
  },
  onUse(g, e, who) {
    const V = g.s.vars, t = g.ent('tan');
    if (e.k !== 'knotPeg' || who !== 'pom' || V.busy > 0 || V.open) return;
    if (e.i === V.peg) { V.open = true; e.loose = true; g.fx('open', 29.8, 20); g.progress(); return; }
    V.busy = 2; if (e.lamp) { t.drop = e.i; t.dropT = 0; for (const n of ['a', 'b', 'c']) g.ent(n).no = 1.6; }
    if (e.creaky) g.fx('creak', mid(e), e.y, 'pom'); g.fx('boing', mid(e), e.y);
  },
  update(g) {
    const s = g.s, V = s.vars, p = s.pom, w = s.wick; villagers(g); V.busy = Math.max(0, V.busy - DT);
    const tan = g.ent('tan'); if (tan.drop >= 0) { tan.dropT += DT; if (tan.dropT > 2) tan.drop = -1; }
    // ropes that let go
    for (const e of g.all('creakRope')) {
      if (e.slip > 0) { e.slip = Math.max(0, e.slip - DT); e.fall = Math.sin(Math.min(1, (2.2 - e.slip) / 2.2) * Math.PI) * 2.6; e.climb = e.slip <= 0; if (!e.slip) e.fall = 0; continue; }
      if (w.climb && Math.abs(w.x - mid(e)) < .5 && w.y > e.y && w.y < 30.2 && (e.creaky || e.lamp)) {
        e.grip = (e.grip ?? 0) + DT;
        if (e.grip > .35) { e.slip = 2.2; e.grip = 0; e.climb = false; if (e.creaky) g.fx('creak', mid(e), 26, 'pom'); g.fx('whoosh', w.x, w.y); if (e.lamp) for (const n of ['a', 'b']) g.ent(n).no = 1.8; }
      } else e.grip = 0;
    }
    // the basket: Wick winds, Pom rides
    const bk = g.ent('bk'), win = g.ent('win'), wind = g.holding('wick', win);
    if (wind) { if (!g.slide(bk, bk.x, 24.9, 1.9)) { win.turn += DT * 3; if (s.tick % 30 === 0) g.fx('creak', win.x, win.y, 'pom'); if (bk.y < 25.2 && g.standing(p, bk)) g.progress(); } }
    else if (bk.y > 25 || (!g.standing(p, bk) && p.y > 28)) g.slide(bk, bk.x, 30.95, 1.1);
    // the hoist: only two pairs of hands will do
    const ho = g.ent('ho'), pull = (['pom', 'wick'] as const).filter(a => g.holding(a, ho) && s[a].on === ho.id), below = p.y > 19.5 || w.y > 19.5, on = g.standing(p, ho) || g.standing(w, ho);
    ho.tilt += ((pull.length === 1 ? (pull[0] === 'pom' ? s.pom.x : s.wick.x) > mid(ho) ? -.07 : .07 : 0) - ho.tilt) * .12;
    if (V.open) {
      if (pull.length === 2) { if (g.slide(ho, ho.x, 18, 1.2)) g.progress(); else if (s.tick % 40 === 0) g.fx('creak', ho.x, ho.y, 'pom'); }
      else if (pull.length === 1) g.slide(ho, ho.x, Math.min(ho.y, 23.6), .9);
      else if (below && (!on || ho.y > 18.1)) g.slide(ho, ho.x, 24.95, on ? .5 : 3);
    }
    swing(g);
    // a net of neighbours' hands under the swing
    for (const a of [p, w]) { if (a.y > 28) V.high[a.who] = false; else if (a.ground && a.y < 18.2) V.high[a.who] = true; }
    if (V.high.pom && V.high.wick) for (const a of [p, w]) if (a.x > 7 && a.x < 17.5 && a.y > 20 && a.y < 23 && !a.ground && !a.climb) { a.sx = 18.6; a.sy = 18; g.poof(a); }
    if (p.x < 7 && w.x < 7 && p.y < 17.2 && w.y < 17.2) g.solve();
  },
  answer: v => { const a = good(v); return `rope ${a.rope}, knot ${a.peg}`; },
  hints: [
    { pom: 'Hum at the ropes. A frayed one looks fuzzy to you, and it will slip.', wick: 'Some ropes are holding up lit lanterns. Leave those alone.' },
    { pom: 'Tell Wick which rope is frayed. Up on the ledge, only you can untie knots.', wick: 'Follow each tangled rope from its knot to its end. Which ones hold a lantern?' },
    { pom: 'Hold tight together on the lift. On the swing, run the way it is going.', wick: 'Hold tight together on the lift. On the swing, both run the same way, side to side.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, s = g.s, ho = g.ent('ho'), bk = g.ent('bk'), sw = g.ent('sw');
    const rx = ROPES[V.rope]; yield* b.walk('wick', rx, { eps: .1 }); yield* b.climb(24.6); yield* b.walk('wick', 11.4, { eps: .1 });
    yield* b.until(() => bk.y > 30.9, 12, 'basket down'); yield* b.walk('pom', 8.3, { eps: .15 });
    b.latch('wick', { use: true }); yield* b.until(() => bk.y < 24.95, 12, 'basket'); b.release('wick');
    if (!V.open) { yield* b.walk('pom', PEGS[V.peg], { eps: .1 }); yield* b.voice(1); yield* b.until(() => V.busy <= 0, 4); yield* b.use('pom'); }
    yield* b.until(() => ho.y > 24.9, 12, 'hoist down');
    yield* b.both(b.walk('pom', 30.5, { eps: .15 }), b.walk('wick', 29, { eps: .15 }));
    b.latch('pom', { use: true }); b.latch('wick', { use: true }); yield* b.until(() => ho.y < 18.05, 15, 'hoist'); b.release('pom'); b.release('wick');
    yield* b.both(b.walk('pom', 18, { eps: .1 }), b.walk('wick', 19, { eps: .1 }));
    // climb aboard one at a time, build it up, hop off at the far end; anyone who drops is caught and tries again
    const on = (w: 'pom' | 'wick') => g.standing(s[w], sw), run = (a: Actor) => { const d = Math.sign(sw.v || -1), off = a.x - mid(sw); return Math.abs(off - d * 1.6) < .15 ? 0 : Math.sign(d * 1.6 - off); };
    for (let n = 0; s.pom.x > 7.2 || s.wick.x > 7.2; n++) {
      if (n > 14) throw new Error('swing trouble ' + b.where());
      for (const who of ['pom', 'wick'] as const) if (s[who].x > 17.4) {
        yield* b.until(() => s[who].poof <= 0 && s[who].ground, 5); yield* b.walk(who, 17.95, { eps: .08 });
        yield* b.until(() => Math.abs(sw.a) < .03 || (sw.a > 0 && sw.a < .1 && sw.v > 0), 40, 'swing near'); yield* b.leap(who, 14.4); yield* b.wait(.2);
      }
      if (!on('pom') && !on('wick')) continue;
      const want = on('pom') ? -.235 : -.06, legs = (['pom', 'wick'] as const).filter(on);
      for (let i = 0; !(sw.a < want && sw.v > -.06) && i < 1500; i++) { for (const w of b.solo ? legs.slice(0, 1) : legs) b[w].mx = run(s[w]); yield; }
      for (const who of legs) {
        if (who === 'wick' && s.pom.x > 7.2) break;
        for (let i = 0; i < 90 && s[who].x > sw.x + .85; i++) { b[who].mx = -1; yield; }
        if (who === 'wick') yield* b.until(() => sw.a < -.02 && sw.v > -.03, 12, 'swing back');
        yield* b.leap(who, 5.4);
      }
    }
    yield* b.leave();
  },
};
/** Low rails keep feet aboard; a hop clears them. A pendulum that answers to feet: running with it builds it up. One pair of feet is never quite enough. */
function swing(g: Game) {
  const e = g.ent('sw'), k = g.o.solo ? 2 : 1; let push = 0, n = 0;
  for (const a of [g.s.pom, g.s.wick]) if (g.standing(a, e)) { n++; const l = e.x + .5, r = e.x + e.w - .5; if (a.x < l || a.x > r) { a.x = a.x < l ? l : r; a.vx = 0; } push += Math.max(-1, Math.min(1, (a.x - mid(e)) / 1.2)) * .068 * k; }
  const was = e.v; e.v += (-2.2 * Math.sin(e.a) + push - e.v * (n ? .24 : 2.4)) * DT; e.a = Math.max(-PEAK * 1.18 / 10, Math.min(PEAK * 1.18 / 10, e.a + e.v * DT));
  const x = PX + Math.sin(e.a) * L - e.w / 2, y = PY + Math.cos(e.a) * L; g.move(e, x, y);
  e.turn = Math.max(0, (e.turn ?? 0) - DT);
  if (n && was * e.v < 0 && Math.abs(e.a) > .06) { e.turn = .45; g.fx('creak', mid(e), e.y - 2, 'pom'); if (n === 2) { g.s.vars.side++; if (g.s.vars.side % 4 === 0) g.progress(); } }
}
export default room;
