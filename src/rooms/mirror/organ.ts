import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';
import { cool, doorAt, doors, openDoor, star } from './kit.ts';

/**
 * Pom hears the tune in the wall and which note each pane sings. Wick sees the score: how long to hold the light,
 * which pane is broken (so Pom must sing for it), and in the last hall which colour of each pair is Pom's to sing.
 */
const X0 = [6, 23, 40], PANES = [[5.4, 3, 4.2], [8.3, 2.4, 4.2], [11.2, 3, 4.2]], FLOOR = 12;
function facts(v: Variant) {
  const r = new Rng(v.p * 61 + 7), q = new Rng(v.w * 83 + 29), deal = (z: Rng) => z.shuffle([0, 1, 2]);
  const notes = [perm(v.p, 3), perm(v.p + 3, 3), perm(v.p + 1 + Math.floor(v.p / 6), 3)].map(a => a.map(n => n + 1));
  const four = deal(r); four.push(four[r.int(2)]);
  const tunes = [deal(r).map(n => n + 1), four.map(n => n + 1)], omit = [r.int(3), r.int(3), r.int(3)].map(n => n + 1);
  if (omit[0] === omit[1] && omit[1] === omit[2]) omit[1] = 1 + omit[0] % 3;
  const hues = [deal(q), deal(q), deal(q)], long = [[0, 1, q.int(2)], [q.int(2), 1, 0, q.int(2)]].map((a, i) => i ? a : q.shuffle(a));
  const cue = [q.int(3), q.int(3), q.int(3)]; if (cue[0] === cue[1]) cue[1] = (cue[0] + 1) % 3;        // which hue lights each chord
  return { notes, tunes, omit, hues, long, cue, broken: q.int(3) };
}
type F = ReturnType<typeof facts>;
/** What has to happen on each beat. pane -1 = Pom sings alone. */
function beats(f: F, i: number): { pane: number; long: number; sing: number }[] {
  if (i === 2) return f.cue.map((h, k) => { const n = f.notes[2][f.hues[2].indexOf(h)]; return { pane: f.notes[2].indexOf(6 - n - f.omit[k]), long: 0, sing: n }; });
  return f.tunes[i].map((n, k) => { const pane = f.notes[i].indexOf(n), out = i === 1 && pane === f.broken; return { pane: out ? -1 : pane, long: out ? 0 : f.long[i][k], sing: out ? n : 0 }; });
}

const room: RoomDef = {
  id: 'mirror-4', place: 2, name: 'The Glass Organ', size: [64, 16], variants: [24, 24], minutes: 8,
  valid: v => { const f = facts(v); return f.cue.every((h, k) => f.notes[2][f.hues[2].indexOf(h)] !== f.omit[k]); },
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, 12], [4, 11.5], [6, FLOOR], [20, 11.5], [23, FLOOR], [37, 11.5], [40, FLOOR], [54, 11.5], [57, 11]]);
    b.ceil([[0, 3], [4, 7], [6, 1.5], [9, 1], [20, 6], [22.5, 1.5], [26, 1], [37, 6], [39.5, 1.5], [43, 1], [54, 6], [57, 3]]);
    b.spawn(2.9, 12, 1.6, 12).exit(61, 11);
    X0.forEach((x0, i) => {
      b.add('organCase', x0 + 4.3, 1, 9.8, 11, { id: 'case' + i, glory: 0 });
      b.add('musicBox', x0 + .7, FLOOR - 1.5, 1.8, 1.5, { id: 'box' + i, use: 'pom', hall: i, notes: i === 2 ? f.omit.map(o => [1, 2, 3].filter(n => n !== o)) : f.tunes[i].map(n => [n]), ring: 0, at: 0, play: 0 });
      b.add('lightScore', x0 + .6, i === 2 ? 5.1 : 5.4, 3.4, i === 2 ? 2.1 : 1.7, { id: 's' + i, needBeam: true, done: 0, marks: i === 2 ? f.cue.map(h => ({ hue: HUES[h] })) : f.long[i].map(long => ({ long })) });
      PANES.forEach(([x, y, h], k) => b.add('songPane', x0 + x, y + (i === 1 ? k * .4 - .4 : i === 2 ? .8 - k * .4 : 0), 2, h, { id: `p${i}${k}`, block: true, note: f.notes[i][k], hue: HUES[f.hues[i][k]], broken: i === 1 && k === f.broken, ring: 0, warm: 0, off: 0, on: false, judged: false, bloom: 0, shiver: 0, floor: FLOOR, full: 1.4 }));
      doorAt(b, 'd' + i, x0 + 14.7, 6, 11.5);
    });
    star(b);
    b.vars = { beats: [0, 1, 2].map(i => beats(f, i)), got: [0, 0, 0], sulk: 0, deal: 0 };
  },
  onUse(g, e) { if (e.k === 'musicBox') { e.play = .01; e.at = 0; e.ring = 0; g.fx('creak', e.x, e.y, 'pom'); } },
  onNote(g, n, x) {
    const i = hall(g, x); if (i < 0 || g.s.vars.sulk > 0) return;
    const b = g.s.vars.beats[i][g.s.vars.got[i]], on = panes(g, i).find(p => p.on);
    if (i === 2) { if (on) { if (b.pane === +on.id[2] && b.sing === n) right(g, i); else wrong(g, i, on, true); } }
    else if (b.pane < 0) { if (b.sing === n) right(g, i); else wrong(g, i, undefined, true); }
  },
  update(g) {
    doors(g); g.s.vars.sulk = cool(g.s.vars.sulk);
    const now = hall(g, g.s.wick.x), full = 1.4 * Math.min(1.6, g.ease);
    for (let i = 0; i < 3; i++) {
      const box = g.ent('box' + i), kase = g.ent('case' + i), open = g.ent('d' + i).open;
      if (open) kase.glory = Math.min(1, kase.glory + DT / 1.5);
      box.ring = cool(box.ring);
      if (box.play > 0) {                                                // the tune is wound up inside the wall
        const was = box.play; box.play += DT;
        for (let k = 0; k < box.notes.length; k++) if (was < .4 + k * .95 && box.play >= .4 + k * .95) { box.at = k; box.ring = .8; for (const n of box.notes[k]) g.fx('ring', box.x + 1, box.y, 'pom', n); }
        if (box.play > .4 + box.notes.length * .95) box.play = 0;
      }
      for (const p of panes(g, i)) {
        p.blaze = p.broken ? 0 : kase.glory;
        p.full = full; p.bloom = cool(p.bloom); p.shiver = cool(p.shiver); p.ring = cool(p.ring);
        if (g.s.beamHit === p.id && !p.broken) {
          p.off = 0; p.warm += DT;
          if (p.warm > .4 && !p.on) { p.on = true; g.fx('pipe', p.x + 1, p.y, 'pom', p.note); }
          if (p.on) p.ring = .25;
          if (p.warm > full && !p.judged) { p.judged = true; p.bloom = 1; if (i === now) held(g, i, p, 1); }
        } else if (p.warm > 0 && (p.off += DT) > .12) {
          if (p.on && !p.judged && i === now) held(g, i, p, 0);
          p.warm = 0; p.on = p.judged = false;
        }
      }
    }
  },
  answer: v => { const f = facts(v); return [0, 1, 2].map(i => beats(f, i).map(b => (b.pane < 0 ? '' : 'abc'[b.pane] + (b.long ? '-' : '')) + (b.sing || '')).join(' ')).join(' / '); },
  hints: [
    { pom: 'There is a box in the wall with a handle. Turn it and listen.', wick: 'Shine on the glass and hold still. Pom will hear it sing.' },
    { pom: 'Tell Wick which pane sings the next note: left, middle or right.', wick: 'The board shows how long. A dot is a quick touch. A bar means hold until the pane is full.' },
    { pom: 'If a pane is broken, sing its note yourself. In the last hall, tell Wick which two panes make each pair.', wick: 'In the last hall, the board shows the colour Pom should sing. Light the other pane of the pair and keep it lit.' },
  ],
  *bot(b, g) {
    for (let i = 0; i < 3; i++) {
      const V = g.s.vars;
      if (g.ent('d' + i).open) continue;
      yield* b.both(b.walk('pom', X0[i] + 2.2), b.walk('wick', X0[i] + 5.2)); yield* b.voice(1);
      yield* b.use('pom'); yield* b.face('wick', -1); yield* b.shineAt(X0[i] + 2.3, 6.2, 1);
      yield* b.walk('pom', X0[i] + 4.4);
      while (!g.ent('d' + i).open) {
        const t = V.beats[i][V.got[i]], had = V.got[i];
        if (t.pane < 0) { yield* b.sing(t.sing); yield* b.wait(.4); continue; }
        const p = g.ent(`p${i}${t.pane}`), x = p.x + 1, y = p.y + p.h / 2;
        yield* b.walk('wick', x - 2.2); yield* b.face('wick', 1);
        if (i === 2) { yield* b.shineAt(x, y, 4, () => p.on, true); yield* b.sing(t.sing); b.release('wick'); }
        else { yield* b.shineAt(x, y, 6, () => t.long ? p.judged : p.on); }
        yield* b.wait(.35);
        if (V.got[i] === had) yield* b.wait(.2);
      }
      yield* b.wait(1);
    }
    yield* b.leave();
  },
};
const panes = (g: Game, i: number) => [0, 1, 2].map(k => g.ent(`p${i}${k}`));
const hall = (g: Game, x: number) => X0.findIndex((x0, i) => x > x0 - 2 && x < x0 + 15.5 && !g.ent('d' + i).open);
/** Wick has let go of a pane, or held it until it bloomed. */
function held(g: Game, i: number, p: Ent, long: number) {
  if (i === 2 || g.s.vars.sulk > 0) return;
  const b = g.s.vars.beats[i][g.s.vars.got[i]];
  if (b.pane === +p.id[2] && b.long === long) right(g, i); else wrong(g, i, p, b.pane !== +p.id[2]);
}
function right(g: Game, i: number) {
  const V = g.s.vars; V.got[i]++; g.ent('s' + i).done = V.got[i]; g.progress(); g.fx('chime', X0[i] + 2.3, 6, 'both');
  if (V.got[i] === V.beats[i].length) { openDoor(g, 'd' + i); if (i === 2) g.solve(); }
}
/**
 * A slip in timing costs one note. A wrong pane or a wrong voice gives the organ hiccups: the box skips to another tune and
 * plays it over at once, so trying every pane in turn never gets anywhere, while asking Pom does.
 */
function wrong(g: Game, i: number, p?: Ent, muddle = false) {
  const V = g.s.vars, box = g.ent('box' + i), f = facts(g.v); if (p) p.shiver = .8; g.fx('unsure', X0[i] + 2.3, 6, 'both');
  V.got[i] = muddle ? 0 : Math.max(0, V.got[i] - 1); g.ent('s' + i).done = V.got[i];
  if (!muddle) return;
  for (const q of panes(g, i)) q.shiver = 1;
  if (i < 2) {
    const r = new Rng(g.v.p * 61 + 7 + ++V.deal * 389), was = f.tunes[i]; let t = was;
    for (let k = 0; k < 40; k++) { t = r.shuffle(was); if (t.every((n, j) => n !== t[j + 1]) && t.join() !== box.notes.map((n: number[]) => n[0]).join()) break; }
    box.notes = t.map(n => [n]); V.beats[i] = beats({ ...f, tunes: f.tunes.map((x, j) => j === i ? t : x) }, i);
  }
  V.sulk = 2; box.play = .01; box.at = 0; box.ring = 0; g.fx('squeak', box.x + 1, box.y, 'both'); g.fx('creak', box.x, box.y, 'pom');
}
export default room;

