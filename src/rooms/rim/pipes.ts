import type { RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';

/** Pitches, and the notes carved in the second wall, are Pom's. Pipe colours and painted orders are Wick's. */
function facts(v: Variant) {
  const notes = perm(v.p, 3).map(n => n + 1);
  const hues = perm(v.w % 6, 3), r = new Rng(v.w * 977 + 5);
  const first = perm(Math.floor(v.w / 6) % 6, 3);
  const second = r.shuffle([0, 1, 2]).slice(0, 2), cuts = new Rng(v.p * 613 + 29).shuffle([1, 2, 3]).slice(0, 2);
  const tune = (o: number[]) => o.map(h => notes[hues.indexOf(h)]), t2 = tune(second);
  // the second wall is half carved and half painted, turn about
  return { notes, hues, first, second, cuts, tunes: [tune(first), [cuts[0], t2[0], cuts[1], t2[1]]] };
}
const GATES = [22, 36], TOP = 4.5, OPEN = 1;

const room: RoomDef = {
  id: 'rim-2', place: 0, name: 'The Pipe Gate', size: [46, 16], variants: [6, 36], word: 2, minutes: 3,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, 12.5], [6, 12], [27, 11.5], [30, 12]]).ceil([[0, 1.5], [12, 1], [21, 4.5], [24, 1.5], [35, 4.5], [38, 2]]);
    b.spawn(3, 12.5, 1.6, 12.5).exit(42.5, 12);
    b.add('mural', 6.2, 5.2, 4.6, 1.8, { id: 'm0', hues: f.first.map(i => HUES[i]), needBeam: true });
    [12.2, 14.8, 17.4].forEach((x, i) => b.add('pipe', x, [6.2, 5.4, 6.8][i], 1.5, 12 - [6.2, 5.4, 6.8][i], { id: 'p' + i, note: f.notes[i], hue: HUES[f.hues[i]], ring: 0, use: 'both' }));
    b.add('frieze', 25.4, 4.6, 6.4, 1.9, { id: 'm1', hues: f.second.map(i => HUES[i]), cuts: f.cuts, needBeam: true });
    b.add('flags', .8, 2, 11, 1.6, { s: 1 }); b.add('flags', 37.6, 2.6, 8, 1.4, { s: 3 });
    [12.95, 15.55, 18.15].forEach((x, i) => b.add('puffer', x, [6.2, 5.4, 6.8][i] - .2, .1, .1, { id: 'q' + i, puff: 0, bad: 0 }));
    GATES.forEach((x, i) => b.add('gate', x, TOP, 1.2, 12 - TOP, { id: 'g' + i, solid: 1, block: true, open: 0 }));
    b.vars = { stage: 0, got: [], tunes: f.tunes, hold: 0 };
  },
  onNote(g, n) {
    const s = g.s, V = s.vars;
    for (const p of g.all('pipe')) if (p.note === n) { p.ring = 1.6; g.ent('q' + p.id[1]).puff = 1; g.fx('pipe', p.x + p.w / 2, p.y, 'pom', n); }
    if (V.stage > 1 || V.hold > 0) return;
    const tune = V.tunes[V.stage];
    const heard = [...V.got, n], tuneful = () => heard.every((q, i) => q === tune[i]);
    if (!tuneful()) {                                        // keep whatever end of it still fits the start of the tune
      if (V.got.length) { g.fx('unsure', g.ent('g' + V.stage).x, 9, 'both'); for (const q of g.all('puffer')) q.bad = 1.4; }
      while (!tuneful()) heard.shift();
    }
    V.got = heard;
    if (V.got.length === tune.length) { V.hold = 9 * g.ease; V.got = []; g.progress(); g.fx('open', g.ent('g' + V.stage).x, 8, 'both'); }
  },
  onUse(g, e) { if (e.k === 'pipe') { e.ring = 1.6; g.fx('pipe', e.x + e.w / 2, e.y, 'pom', e.note); } },
  update(g) {
    const V = g.s.vars, s = g.s;
    for (const p of g.all('pipe')) p.ring = Math.max(0, p.ring - DT);
    for (const q of g.all('puffer')) { q.puff = Math.max(0, q.puff - DT); q.bad = Math.max(0, q.bad - DT); }
    for (let i = 0; i < 2; i++) {
      const e = g.ent('g' + i), past = s.pom.x > e.x + 1.9 && s.wick.x > e.x + 1.8;
      const mural = g.ent('m' + i); mural.done = i < V.stage ? 9 : i === V.stage ? V.got.length : 0;
      if (i < V.stage) { g.slide(e, e.x, TOP - e.h + OPEN, 5); e.slip = false; }       // both came through: stays up for good
      else if (i === V.stage && V.hold > 0) {
        V.hold -= DT;
        const slip = V.hold < 6 * g.ease;
        e.slip = slip;
        if (!slip) g.slide(e, e.x, TOP - e.h + OPEN, 7);
        else g.slide(e, e.x, TOP, (e.h - OPEN) / (6 * g.ease));
        if (slip && s.tick % 40 === 0) g.fx('creak', e.x, 11, 'pom');
        if (past) { V.stage++; V.hold = 0; V.got = []; g.progress(); if (V.stage === 2) g.solve(); }
      } else { e.slip = false; g.slide(e, e.x, TOP, 5); }
    }
  },
  answer: v => facts(v).tunes.map(t => t.join('')).join('/'),
  hints: [
    { pom: 'Try singing. Something here might answer.', wick: 'Shine at the wall. Tell Pom what is painted there.' },
    { pom: 'Each note wakes one pipe. Which one? Tell Wick: left, middle or right.', wick: 'When Pom sings, one pipe wobbles. What colour is it?' },
    { pom: 'Wick knows an order of colours. You know which note each colour is. On the second wall, some notes are carved for you.', wick: 'Read the painted colours to Pom, left to right. Past the gate, Pom has the other half of the row.' },
  ],
  *bot(b, g) {
    for (let k = g.s.vars.stage; k < 2; k++) {
      const m = g.ent('m' + k);
      yield* b.walk('wick', m.x + 1 - (k ? 2 : 3)); yield* b.face('wick', 1);
      yield* b.shineAt(m.x + m.w / 2, m.y + .9, 1.5);
      yield* b.both(b.walk('pom', GATES[k] - 1.4), b.walk('wick', GATES[k] - 2));
      for (const n of g.s.vars.tunes[k]) yield* b.sing(n);
      yield* b.wait(.8);
      yield* b.both(b.walk('pom', GATES[k] + 3.4), b.walk('wick', GATES[k] + 3));
      yield* b.wait(.2);
    }
    yield* b.leave();
  },
};
export default room;
