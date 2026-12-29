import type { Note, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';
import { centred, cool, doorAt, doors, focus, mirrorAt, openDoor, star } from './kit.ts';

/**
 * Pom's secret is which note turns which mirror (and, in the last hall, which two are geared together).
 * Wick's is how the mirrors stand, which window is which colour, and the colours the sign asks for.
 */
const X0 = [5, 21, 37], CHAIN = [[1, 2], [0, 1, 2], [0, 1, 2]];                 // which of mirrors A, B, C each hall has
const SPOT = [[11.2, 10.1], [1.8, 5.2], [9, 5.9]], ARM = [[0, 1.8], [-2.2, 0], [3, 0]];
const BIRDS = [[6.4, 8.4], [13.1, 7.8], [3.7, 2.5]], PANES = [[6.2, 2.7], [9, 2.3], [11.8, 2.7]];
const AIM = [['next', 'b0', 'b1'], ['next', 'b0', 'b2'], ['l0', 'l1', 'l2']];

function facts(v: Variant) {
  const r = new Rng(v.p * 71 + 3), q = new Rng(v.w * 53 + 11);
  const notes = [perm(v.p, 6 / 2), perm(v.p + 2, 3), perm(v.p + 1 + r.int(5), 3)].map(a => a.map(n => n + 1));
  const link = [[0, 1], [1, 2], [2, 0], [0, 2], [1, 0], [2, 1]][v.p % 6];          // turning the first drags the second round too
  const halls = X0.map((_, i) => {
    const hues = q.shuffle([0, 1, 2]), want = q.shuffle([0, 1, 2]).slice(0, i === 2 ? 2 : 1), at = [q.int(3), i ? 1 + q.int(2) : 1, 0];
    at[2] = (hues.indexOf(want[0]) + 1 + q.int(2)) % 3;
    return { hues, want, at };
  });
  return { notes, link, halls };
}
/** Fewest notes from how things stand to light on the wanted window. */
function songs(notes: number[], link: number[] | null, chain: number[], at: number[], goal: number): Note[] {
  const need = [0, 1, 2].map(m => !chain.includes(m) ? 0 : ((m === 2 ? goal : 0) - at[m] + 3) % 3), out: Note[] = [];
  if (link) need[link[1]] = (need[link[1]] - need[link[0]] + 3) % 3;
  for (const m of chain) for (let k = 0; k < need[m]; k++) out.push(notes[m] as Note);
  return out;
}

const room: RoomDef = {
  id: 'mirror-2', place: 2, name: 'Three Mirrors', size: [60, 16], variants: [6, 30], minutes: 7,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, 12], [19, 11.5], [21, 12], [35, 11.5], [37, 12], [51, 11], [54, 10.5]]);
    b.ceil([[0, 3], [2, 6.5], [4.5, 1], [19, 6], [21, 1], [35, 6], [37, 1], [51, 5.5], [54, 3]]);
    b.spawn(3.4, 12, 2, 12).exit(57, 10.5);
    X0.forEach((x0, i) => {
      const h = f.halls[i];
      b.add('brassWheel', x0 + 2.4, 5.6, 5.4, 5.4, { spin: .08, teeth: 16 }); b.add('brassWheel', x0 + 7, 7.6, 3, 3, { spin: -.144, teeth: 9 });
      PANES.forEach(([x, y], k) => centred(b, 'roseWindow', `l${i}${k}`, x0 + x, y, 2, 2, { hue: HUES[h.hues[k]], fill: 0, on: false, sneeze: 0, floor: 12 }));
      BIRDS.forEach(([x, y], k) => { if (i || k !== 1) centred(b, 'dozyBird', `b${i}${k}`, x0 + x, y, 1.1, 1.2, { up: 0 }); });
      if (i === 2) b.add('gearRod', 0, 0, 0, 0, { id: 'rod', ends: f.link.map(m => [x0 + SPOT[m][0], SPOT[m][1]]) });
      CHAIN[i].forEach(m => mirrorAt(b, 'noteMirror', `m${i}${m}`, x0 + SPOT[m][0], SPOT[m][1], { at: h.at[m], note: f.notes[i][m], arm: ARM[m] }));
      b.add('mural', x0 + (i === 2 ? 11.7 : 12), 4.9, i === 2 ? 2.8 : 2, i === 2 ? 1.5 : 2, { id: 's' + i, hues: h.want.map(k => HUES[k]), needBeam: true });
      doorAt(b, 'd' + i, x0 + 14.6, i === 2 ? 5.5 : 6, i === 2 ? 11 : 11.5);
    });
    star(b);
    b.vars = { notes: f.notes, link: f.link, want: f.halls.map(h => h.want.map(k => h.hues.indexOf(k))), got: [0, 0, 0] };
  },
  onNote(g, n, x) {
    const i = hall(g, x); if (i < 0) return;
    for (const m of CHAIN[i]) if (g.s.vars.notes[i][m] === n) {
      turn(g, i, m); if (i === 2 && g.s.vars.link[0] === m) turn(g, i, g.s.vars.link[1]);
    }
  },
  update(g) {
    doors(g);
    for (const e of g.all('noteMirror')) e.ring = cool(e.ring);
    for (const e of g.all('dozyBird')) {
      if ((e.lit ?? 0) > 2.9 && g.s.beam.length > 4) { if (e.up <= 0) g.fx('squeak', e.x + .5, e.y, 'both'); e.up = 1.6; } else e.up = cool(e.up);
    }
    for (let i = 0; i < 3; i++) light(g, i);
  },
  answer: v => { const f = facts(v); return f.halls.map((h, i) => songs(f.notes[i], i === 2 ? f.link : null, CHAIN[i], h.at, h.hues.indexOf(h.want[0])).join('')).join('/'); },
  hints: [
    { pom: 'Sing to the mirrors. Each one likes a different note.', wick: 'Shine at the first mirror, then see where the light goes. Read the sign too.' },
    { pom: 'Each note turns one mirror a step. Tell Wick which: first, second or last.', wick: 'Follow the light. Which mirror sends it the wrong way? Ask Pom to turn that one.' },
    { pom: 'Start with the mirror nearest Wick and work along. In the last hall, two are geared together.', wick: 'First make the light reach every mirror. Then turn the last one to the colour on the sign.' },
  ],
  *bot(b, g) {
    for (let i = 0; i < 3; i++) {
      if (g.ent('d' + i).open) continue;
      const V = g.s.vars, first = CHAIN[i][0];
      yield* b.both(b.walk('wick', X0[i] + (i ? 5 : 7)), b.walk('pom', X0[i] + (i ? 7.5 : 4.5)));
      yield* b.face('wick', 1); yield* b.shineAt(X0[i] + 13, 5.8, 1);
      yield* b.voice(1);
      yield* b.shineAt(X0[i] + SPOT[first][0], SPOT[first][1], .3, undefined, true);
      while (!g.ent('d' + i).open) {
        const at = [0, 1, 2].map(m => CHAIN[i].includes(m) ? g.ent(`m${i}${m}`).at : 0), had = V.got[i];
        for (const n of songs(V.notes[i], i === 2 ? V.link : null, CHAIN[i], at, V.want[i][had])) { yield* b.sing(n); yield* b.wait(.35); }
        yield* b.until(() => V.got[i] > had, 12, 'for the window');
      }
      b.release('wick'); yield* b.wait(1);
    }
    yield* b.leave();
  },
};
const hall = (g: Game, x: number) => X0.findIndex((x0, i) => x > x0 - 2.5 && x < x0 + 15.5 && !g.ent('d' + i).open);
function turn(g: Game, i: number, m: number) {
  const e = g.ent(`m${i}${m}`); e.at = (e.at + 1) % 3; e.ring = 1.6;
  g.fx('ring', e.x + 1.1, e.y + 1.1, 'pom', e.note); g.fx('click', e.x + 1.1, e.y + 1.1, 'pom');
}
function light(g: Game, i: number) {
  const open = g.ent('d' + i).open, V = g.s.vars; let hit = -1;
  CHAIN[i].forEach((m, k) => {
    const e = g.ent(`m${i}${m}`), name = AIM[m][e.at], to = name === 'next' ? g.ent(`m${i}${m + 1}`) : g.ent(name[0] + i + name[1]);
    const there = focus(g, e, to.x + to.w / 2, to.y + to.h / 2, { speed: 6, from: k ? g.ent(`m${i}${m - 1}`) : undefined });
    if (there && m === 2) hit = e.at;
  });
  for (let k = 0; k < 3; k++) {
    const w = g.ent(`l${i}${k}`); w.sneeze = cool(w.sneeze);
    if (w.on) continue;
    if (k !== hit || open) { w.fill = cool(w.fill, 1.5); continue; }
    if (w.sneeze > 0) continue;
    w.fill += DT / 1.1;
    if (V.want[i][V.got[i]] === k) {
      if (w.fill >= 1) { w.on = true; w.fill = 1; V.got[i]++; g.ent('s' + i).done = V.got[i]; g.progress(); g.fx('chime', w.x + 1, w.y + 1, 'both'); if (V.got[i] === V.want[i].length) { openDoor(g, 'd' + i); if (i === 2) g.solve(); } }
    } else if (w.fill > .55) { w.fill = 0; w.sneeze = 1.4; g.fx('unsure', w.x + 1, w.y + 1, 'both'); g.fx('poof', w.x + 1, w.y + 1, 'wick'); }   // not the colour it was hoping for
  }
}
export default room;
