import type { Note, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng } from '../../core/rng.ts';
import { centred, cool, doorAt, doors, focus, openDoor, star, struck, sub } from './kit.ts';

/**
 * Halls one and two: every colour has two mirrors, one of them only a picture in the glass. Pom hears which are there.
 * Last hall: the friends' own reflections play up. Each friend can only perceive the *other* friend's reflection.
 */
const S4 = sub([0, 1, 2, 3], 2), S6 = sub([0, 1, 2, 3, 4, 5], 3);
const HALL = [{ x0: 9, at: [[2, 4.1], [5.3, 5.3], [8.6, 4.7], [11.9, 4.1]], cup: 7, end: 14.6 }, { x0: 26, at: [[1.6, 4.2], [4.5, 5.4], [7.4, 4.2], [10.3, 5.3], [13.2, 4.3], [16.1, 5.3]], cup: 8.9, end: 18.2 }];
const FLOOR = 12, PANE = 49, STEPS = 5;
function facts(v: Variant) {
  const r = new Rng(v.p * 37 + 5), q = new Rng(v.w * 91 + 2);
  const real = [S4[v.p % 6], S6[v.p]], hues = [q.shuffle([0, 0, 1, 1]), q.shuffle([0, 0, 1, 1, 2, 2])];
  const two = q.shuffle([0, 1, 2]);                                          // which two colours hall one uses
  const want = [[q.int(2)], q.shuffle([0, 1, 2])], blinks = Array.from({ length: STEPS }, () => r.int(2)), notes = Array.from({ length: STEPS }, () => 1 + q.int(3));
  if (blinks.every(x => x === blinks[0])) blinks[1 + r.int(3)] ^= 1;
  if (notes.every(x => x === notes[0])) notes[1 + q.int(3)] = 1 + notes[0] % 3;
  return { real, hues, want, blinks, notes, two };
}
const one = (v: Variant, i: number) => { const f = facts(v); return f.want[i].map(h => f.real[i].filter(k => f.hues[i][k] === h)); };

const room: RoomDef = {
  id: 'mirror-3', place: 2, name: 'False Reflections', size: [68, 16], variants: [20, 40], minutes: 8, word: 7, keepsake: 7,
  valid: v => { const f = facts(v); return [0, 1].every(i => f.real[i].every((k, n, a) => a.every((j, m) => m === n || f.hues[i][j] !== f.hues[i][k]))); },
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, 12], [6.5, 11.5], [8.5, 12], [23, 11.5], [25.5, 12], [43.5, 11], [47, 12], [60, 11.5], [63, 11]]);
    b.ceil([[0, 2.5], [5, 8.5], [8.5, 1.5], [12, 1], [23, 6], [25.5, 1], [43.5, 5.5], [46.5, 1.5], [60, 6], [62.5, 3]]);
    b.spawn(3, 12, 1.7, 12).exit(65.2, 11);
    HALL.forEach((H, i) => {
      for (const [x, w] of i ? [[1, 3.6], [6.6, 4.6], [13.4, 3.6]] : [[.6, 4], [8.6, 4.6]]) b.add('tallPane', H.x0 + x, 2, w, FLOOR - 2.2, {});
      centred(b, 'glassTulip', 't' + i, H.x0 + H.cup, FLOOR - 1.25, 2.4, 2.5, { petals: [], n: f.want[i].length, fed: -1, fill: 0, sneeze: 0, glow: 'cream' });
      H.at.forEach(([x, y], k) => {
        const real = f.real[i].includes(k), hue = HUES[i ? f.hues[1][k] : f.two[f.hues[0][k]]];
        centred(b, 'swingMirror', `m${i}${k}`, H.x0 + x, y, 2.1, 2.1, { ...(real && { mirror: 0 }), ang: 0, real, hue, ripple: 0, tug: 0, phase: k * 1.7 + i });
        b.add('pullRing', H.x0 + x - .4, FLOOR - 2, .8, .9, { id: `r${i}${k}`, real, hue, use: 'pom', tug: 0, top: y + 1.1 });
      });
      b.add('mural', H.x0 + H.cup - (i ? 1.25 : 1), 7, i ? 2.5 : 2, i ? 1.1 : 1.6, { id: 's' + i, hues: f.want[i].map(h => HUES[i ? h : f.two[h]]), needBeam: true });
      doorAt(b, 'd' + i, H.x0 + H.end, i ? 5.5 : 6, i ? 11 : 11.5);
    });
    b.keepsake(45.2, 11, 'pom', 7);
    b.add('truantGlass', PANE, 2.4, 10, FLOOR - 2.4, { id: 'glass', note: f.notes, blink: f.blinks, step: 0, t: 0, sang: 0, blinked: 0, laugh: 0, done: false, ring: 0, n: STEPS });
    doorAt(b, 'd2', 60.6, 6, 11.5);
    star(b);
    b.vars = { want: [0, 1].map(i => one(v, i).map(k => k[0])), got: [0, 0] };
  },
  onUse(g, e) {
    if (e.k !== 'pullRing') return;
    e.tug = .6; if (!e.real) { g.ent('m' + e.id.slice(1)).ripple = 1; g.fx('giggle', e.x, e.y, 'wick'); } else g.fx('creak', e.x, e.y, 'pom');
  },
  onNote(g, n) {
    const e = g.ent('glass'); if (!facing(g) || e.laugh > 0 || e.sang > 0) return;
    if (n === e.note[e.step]) { e.sang = pair(g, e.step); g.fx('chime', PANE + 3, 7, 'both'); } else oops(g);
  },
  onBlink(g, long) {
    const e = g.ent('glass'); if (!facing(g) || e.laugh > 0 || e.blinked > 0) return;
    if (+long === e.blink[e.step]) { e.blinked = pair(g, e.step); g.fx('chime', PANE + 7, 7, 'both'); } else oops(g);
  },
  update(g) {
    doors(g);
    for (let i = 0; i < 2; i++) shine(g, i);
    const e = g.ent('glass');
    e.laugh = cool(e.laugh); e.ring = cool(e.ring);
    if (e.done || !g.s.vars.met && !(g.s.vars.met = facing(g))) return;
    const was = e.t; e.t = (e.t + DT) % 2.6;
    if (e.laugh <= 0 && was < .2 && e.t >= .2) { e.ring = e.blink[e.step] ? 1.4 : .5; g.fx(e.blink[e.step] ? 'ring' : 'clack', PANE + 7, 8, 'pom'); }
    if (e.step >= 2) for (const k of ['sang', 'blinked']) if (e[k] > 0) e[k] = cool(e[k]);          // now it has to be nearly together
    if (e.sang > 0 && e.blinked > 0) {
      e.sang = e.blinked = 0; e.step++; e.t = 2; g.progress(); g.fx('glow', PANE + 5, 5, 'both');
      if (e.step === STEPS) { e.done = true; e.ring = 0; openDoor(g, 'd2'); g.solve(); g.fx('giggle', PANE + 5, 8, 'both'); }
    }
  },
  answer: v => { const f = facts(v); return [0, 1].map(i => one(v, i).join('')).join('/') + ' ' + f.notes.join('') + ' ' + f.blinks.join(''); },
  hints: [
    { pom: 'Call out. Wick can see more mirrors than you can hear.', wick: 'Read the sign by shining on it. It names a colour. Which mirrors have that colour?' },
    { pom: 'Some mirrors are only pictures. Tell Wick which are really there, then hold their ring.', wick: 'Two mirrors share each colour. Ask Pom which is real, then shine at it while Pom holds the ring.' },
    { pom: 'In the last hall, tell Wick if you hear a short tink or a long tiiing.', wick: 'In the last hall, tell Pom where the other Pom points: up, level or down. Then copy what Pom hears.' },
  ],
  *bot(b, g) {
    for (let i = 0; i < 2; i++) {
      const H = HALL[i], V = g.s.vars;
      if (g.ent('d' + i).open) continue;
      yield* b.both(b.walk('wick', H.x0 + H.cup - 3), b.walk('pom', H.x0 + 2)); yield* b.voice(1);
      yield* b.face('wick', 1); yield* b.shineAt(H.x0 + H.cup, 7.6, .8);
      while (!g.ent('d' + i).open) {
        const k = V.want[i][V.got[i]], had = V.got[i], m = g.ent(`m${i}${k}`), x = m.x + 1.05;
        yield* b.both(b.walk('pom', x), b.walk('wick', x + (x > H.x0 + H.cup ? -3 : 3)));
        b.latch('pom', { use: true });
        yield* b.shineAt(x, m.y + 1.05, .2, undefined, true);
        yield* b.until(() => V.got[i] !== had, 12, 'for the tulip');
        b.release('pom'); b.release('wick'); yield* b.wait(.2);
      }
      yield* b.wait(1);
    }
    const e = g.ent('glass');
    if (!e.done) {
      yield* b.both(b.walk('pom', PANE + 3.4), b.walk('wick', PANE + 6)); yield* b.voice(0);
      while (!e.done) {
        yield* b.until(() => e.laugh <= 0, 5); yield* b.wait(.6);
        if (e.sang <= 0) yield* b.sing(e.note[e.step] as Note);
        if (e.blinked <= 0) yield* b.blink(!!e.blink[e.step]);
        yield* b.wait(.3);
      }
      yield* b.wait(1.5);
    }
    yield* b.leave();
  },
};
const facing = (g: Game) => !g.ent('glass').done && g.s.pom.x > PANE - .5 && g.s.wick.x > PANE - .5;
const pair = (g: Game, step: number) => step < 2 ? 1 : 3 * g.ease;
/** Caught out! The reflections fall about laughing and think of new moves, so a guess that failed teaches nothing. */
function oops(g: Game) {
  const e = g.ent('glass'), n = g.s.vars.oops = (g.s.vars.oops ?? 0) + 1, q = new Rng(g.v.w * 91 + 2 + n * 977), r = new Rng(g.v.p * 37 + 5 + n * 977);
  e.laugh = 1.6; e.t = 1; e.sang = e.blinked = 0; e.step = Math.max(0, e.step - 1); g.fx('giggle', PANE + 5, 7, 'both');
  e.note = e.note.map((x: number, i: number) => i < e.step ? x : 1 + q.int(3)); e.blink = e.blink.map((x: number, i: number) => i < e.step ? x : r.int(2));
}
function shine(g: Game, i: number) {
  const H = HALL[i], V = g.s.vars, t = g.ent('t' + i), done = g.ent('d' + i).open; let hue = '', which = -1;
  t.sneeze = cool(t.sneeze);
  H.at.forEach((_, k) => {
    const m = g.ent(`m${i}${k}`), r = g.ent(`r${i}${k}`);
    r.tug = cool(r.tug); m.ripple = cool(m.ripple, .8);
    if (!m.real && (m.lit ?? 0) > 2.9) m.ripple = Math.max(m.ripple, .7);
    const held = m.real && g.holding('pom', r); m.held = held;
    if (held) { r.tug = .3; if (focus(g, m, t.x + 1.2, t.y + .6, { speed: 5 }) && struck(g, m)) { hue = m.hue; which = k; } m.ang = m.mirror; }
    else { const a = Math.sin(g.time * 1.5 + m.phase) * .42, d = a - m.ang; m.ang += Math.max(-.05, Math.min(.05, d)); if (m.real) m.mirror = m.ang; }
  });
  // A light that has just done its work does no harm by staying a while.
  if (t.fed >= 0 && !g.ent(`m${i}${t.fed}`).held) t.fed = -1;
  if (done || which < 0 || which === t.fed || t.sneeze > 0) { t.fill = cool(t.fill, 1.5); return; }
  t.glow = hue; t.fill += DT / 1.2;
  if (V.want[i][V.got[i]] === which) {
    if (t.fill >= 1) { t.fill = 0; t.fed = which; t.petals = [...t.petals, hue]; V.got[i]++; g.ent('s' + i).done = V.got[i]; g.progress(); g.fx('chime', t.x + 1.2, t.y, 'both'); if (V.got[i] === V.want[i].length) openDoor(g, 'd' + i); }
  } else if (t.fill > .6) {                                       // atchoo! Off comes the last petal too
    t.fill = 0; t.sneeze = 2.2; g.fx('unsure', t.x + 1.2, t.y, 'both'); g.fx('pop', t.x + 1.2, t.y, 'both');
    if (V.got[i]) { V.got[i]--; t.petals = t.petals.slice(0, -1); g.ent('s' + i).done = V.got[i]; }
  }
}
export default room;
