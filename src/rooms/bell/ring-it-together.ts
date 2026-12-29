import type { RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { WORDS } from '../../render/words.ts';
import { mid, villager, villagers } from './common.ts';

/**
 * Two ropes, two voices, one bell. Then the line down the middle goes away, and for the first time both players see
 * everything. The oldest of each people meet under the gallery with one word between them: half of it notes, half of it
 * blinks. The friends say it for them, turn by turn, and that is what the story ends on.
 */
const WORD = WORDS[12]!, MARKS = [0, 1, 2, 3, 4, 5, 6].map(i => i % 2 ? { note: WORD.notes[i >> 1] } : { long: WORD.blinks[i >> 1] === 1 }), MEET = 47.4;
const BX = 17, TOP = .3, W = 12.6, H = 8.9, SPOTS = [-3, 0, 3], SY = 6.2, DECK = 9.1;
const heart = (g: Game) => { const a = g.ent('bell').a, x = SPOTS[g.s.vars.spot]; return [BX + x * Math.cos(a) - SY * Math.sin(a), TOP + x * Math.sin(a) + SY * Math.cos(a)]; };
const facts = (v: Variant) => ({ spot: v.p, note: v.w + 1 });

const room: RoomDef = {
  id: 'bell-6', place: 4, name: 'Ring It Together', size: [62, 16], variants: [3, 3], minutes: 5, word: 12,
  build(b, v) {
    const f = facts(v); b.walls().floor([[0, 12]]); b.spawn(3, 12, 1.8, 12).exit(58.6, 12);
    b.add('homecoming', 0, 0, 62, 16, { id: 'hc', glow: 0 }); b.add('haze', 0, -.5, 62, 1.6, { id: 'hz' });
    b.add('greatBell', BX - W / 2, TOP, W, H, { id: 'bell', a: 0, warm: .15, ropes: [], rung: false });
    b.add('festoon', -2, 1.8, 11, 1.8, { n: 9 }); b.add('festoon', 25, 1.8, 13, 2, { n: 10 }); b.add('festoon', 38, 1.8, 13, 2.2, { n: 10 }); b.add('festoon', 51, 1.8, 12, 2, { n: 9 });
    b.add('pullRope', 9, 9.3, .4, 1.5, { id: 'ra', use: 'both' }); b.add('pullRope', 24.6, 9.3, .4, 1.5, { id: 'rb', use: 'both' });
    b.add('bellHeart', BX + SPOTS[f.spot], TOP + SY, 0, 0, { id: 'heart', asleep: true });
    b.add('gallery', 28.6, DECK, 33.4, 12 - DECK);                                          // the crowd looks on from up here, and the way below stays clear
    villager(b, 27.4, 12, 2, 2, { id: 'elder', hold: f.note });
    [[29.6, 7], [32.2, 3], [35.4, 4], [38.6, 1], [41.4, 6], [45, 5], [48.6, 9], [52, 8]].forEach(([x, n], i) => villager(b, x, DECK, n, [1.05, 1.7, 1.9, 1.3, 2.1, 1.6, 1.4, 1.85][i], { id: 'v' + i }));
    [31, 33.8, 37, 40.2, 43.2, 46.8, 50.4, 53.6].forEach((x, i) => b.add('pomfolk', 63 + i * 1.7 + (i % 3), DECK - [1.15, .8, 1.3, 1, .7, 1.2, .95, 1.35][i], 1, [1.15, .8, 1.3, 1, .7, 1.2, .95, 1.35][i], { id: 'f' + i, n: i * 3 + 1, face: -1, walk: 0, joy: 0, tx: x }));
    villager(b, MEET + 1.3, 12, 8, 1.75, { id: 'oldW' }); b.add('pomfolk', 64, 12 - 1.3, 1.1, 1.3, { id: 'oldP', n: 4, face: -1, walk: 0, joy: 0, tx: MEET - 1.4 });
    b.add('oldWord', MEET - 4.2, 3.4, 8.4, 2, { id: 'word', got: 0, show: 0, all: 0, no: 0, marks: MARKS });
    for (let i = 0; i < 11; i++) b.add('pathLamp', 26 + i * 3 - .3, 10.5, .6, 1.5, { id: 'l' + i, on: 0, hue: HUES[i % 3], i });
    for (let i = 0; i < 6; i++) b.add('goldRing', BX, 9, 0, 0, { id: 'r' + i, t: 9, speed: 8, max: 46, gone: true });
    b.vars = { ...f, pull: 0, ph: 0, rung: 0, strikes: 0, locked: true, nextRing: 0 };
  },
  onNote(g, n) {
    const V = g.s.vars, p = g.s.pom; if (V.part === 1) speak(g, m => m.note === n);
    if (V.rung) { ringOut(g, p.x + p.face * .4, p.y - 1.2, 6); for (const e of [...g.all('villager'), ...g.all('pomfolk')]) if (Math.abs(mid(e) - p.x) < 7) e.joy = Math.max(e.joy, 1.6); g.fx('hum-' + ['low', 'mid', 'high'][n - 1], p.x, p.y); return; }
    if (V.pull < 1) return;
    const b = g.s.beam, [hx, hy] = heart(g), L = Math.hypot(b[2] - b[0], b[3] - b[1]) || 1, q = b.length ? Math.max(0, ((hx - b[0]) * (b[2] - b[0]) + (hy - b[1]) * (b[3] - b[1])) / L / L) : 0, d = b.length ? Math.hypot(b[0] + (b[2] - b[0]) * q - hx, b[1] + (b[3] - b[1]) * q - hy) : 99;
    if (n === V.note && d < 1.35) { V.rung = DT; V.ph = Math.round(V.ph / Math.PI) * Math.PI + .9; g.progress(); } else g.fx(n === V.note || d < 1.35 ? 'hum-low' : 'unsure', BX, 9);
  },
  onBlink(g, long) { const V = g.s.vars, w = g.s.wick; if (V.part === 1) speak(g, m => m.long === long); if (V.rung) { ringOut(g, ...g.eye(), 6); g.fx('chime', w.x, w.y - 2); for (const e of [...g.all('villager'), ...g.all('pomfolk')]) if (Math.abs(mid(e) - w.x) < 7) e.joy = Math.max(e.joy, 1.6); } },
  update(g) {
    const s = g.s, V = s.vars, bell = g.ent('bell'), ropes = [g.ent('ra'), g.ent('rb')]; villagers(g);
    const pa = ropes.find(r => g.holding('pom', r)), wa = ropes.find(r => g.holding('wick', r)), both = pa && wa && pa !== wa; for (const r of ropes) r.held = r === pa || r === wa;
    if (V.pull < 1) {
      V.pull = both ? Math.min(1, V.pull + DT / 4.5) : Math.max(0, V.pull - DT / 9); if (V.pull === 1) { g.progress(); g.fx('open', BX, 9); g.ent('elder').joy = 2; }
      if (both && s.tick % 90 === 0) g.progress(); if ((pa || wa) && s.tick % 50 === 0) g.fx('creak', BX, 4, 'pom');
    }
    const amp = V.rung ? .4 : .04 * (pa ? 1 : 0) + .04 * (wa ? 1 : 0) + V.pull * .22; V.amp = (V.amp ?? 0) + (amp - (V.amp ?? 0)) * DT * 1.2;
    const was = V.ph; V.ph += DT * 1.7; bell.a = Math.sin(V.ph) * V.amp; const [hx, hy] = heart(g), h = g.ent('heart'); h.x = hx; h.y = hy; h.asleep = !V.rung;
    for (const r of ropes) r.y = 9.3 + (r.held ? .35 : 0) + bell.a * (r.id === 'ra' ? -2 : 2) * .6;
    bell.warm += ((V.rung ? 1 : .15 + V.pull * .25) - bell.warm) * DT * 1.5;
    for (const e of g.all('goldRing')) { e.t += DT; if (e.t * e.speed > e.max + 12) e.gone = true; }
    if (V.rung) {
      V.rung += DT; bell.rung = true;
      if (Math.floor(V.ph / Math.PI + .5) !== Math.floor(was / Math.PI + .5) || V.rung <= DT * 2) { V.strikes++; if (V.strikes < 9 || V.strikes % 2) { ringOut(g, BX, 9, V.strikes < 5 ? 46 : 21); g.fx('ring', BX, 9, 'both', V.strikes === 1 ? 2 : 1); } }
      if (V.rung > 1.1) s.vars.joined = true;                                             // the line down the middle goes, and stays gone
      const word = g.ent('word'), old = g.ent('oldP'), near = V.rung > 5 && [s.pom, s.wick].every(a => Math.abs(a.x - MEET) < 8) && Math.abs(mid(old) - old.tx) < .2; if (near && !V.part) { V.part = 1; g.progress(); }
      word.show += Math.max(-DT, Math.min(DT * 1.2, (V.part ? 1 : 0) - word.show)); word.no = Math.max(0, word.no - DT);
      if (V.part === 2) { word.all += DT; if (word.all > .7 && !V.said) { V.said = 1; for (const a of [s.pom, s.wick]) { a.say = 12; a.sayT = 2.6; g.fx('say', a.x, a.y - a.h - .5, 'both', 12, a.who); } } if (word.all > 2.2) { V.locked = false; g.solve(); } }
      g.ent('hc').glow = Math.min(1, V.rung / 5); g.ent('hz').dusk = Math.min(1, V.rung / 5); for (const f of g.all('festoon')) f.lit = Math.min(1, Math.max(0, V.rung - 1 - Math.abs(mid(f) - BX) * .05));
      const el = g.ent('elder'); if (el.hold) { el.hold = 0; } for (const e of g.all('villager')) if (V.rung > .8 + Math.abs(mid(e) - BX) * .06) { e.joy = V.rung < 9 ? 9 : Math.max(e.joy < 9 ? e.joy : 0, .0); e.face = mid(e) > s.wick.x ? -1 : 1; }
      for (const e of g.all('pomfolk')) { const d = e.tx - mid(e); e.joy = Math.max(0, e.joy - DT); e.walk = 0; if (V.rung > 1.5 && Math.abs(d) > .06) { e.x += Math.sign(d) * Math.min(Math.abs(d), 3.1 * DT); e.walk = 1; if (Math.abs(d) < .1) e.joy = 4; } }
      for (const l of g.all('pathLamp')) { if (!l.lit2 && [s.pom, s.wick].some(a => Math.abs(a.x - mid(l)) < .9)) { l.lit2 = true; g.fx('chime', mid(l), l.y, 'both', l.i % 5); ringOut(g, mid(l), l.y + .5, 2.6); } l.on = Math.min(1, l.on + (l.lit2 ? DT * 3 : 0)); }
    }
  },
  answer: v => { const f = facts(v); return `shine ${['left', 'middle', 'right'][f.spot]}, sing ${f.note}`; },
  later: g => [[
    { pom: 'Two old friends have met. Walk over to them.', wick: 'Two old friends have met. Walk over to them.' },
    { pom: 'The round marks are notes, and they are yours. The higher the mark, the higher the note.', wick: 'The bright bars are blinks, and they are yours. Tap for a short one, hold for a long one.' },
    { pom: 'Take turns, from the left. Wick blinks first, then you sing.', wick: 'Take turns, from the left. You blink first, then Pom sings.' },
  ]][(g.s.vars.part ?? 0) - 1] as any ?? null,
  hints: [
    { pom: 'Two ropes, one on each side of the bell.', wick: 'Two ropes, one on each side of the bell.' },
    { pom: 'Take a rope each and hold on, both together.', wick: 'Take a rope each and hold on, both together.' },
    { pom: 'Something hums inside the bell. Tell Wick where to shine, then sing.', wick: 'How high does the old neighbour hold the lantern? Tell Pom. Shine where Pom hears humming.' },
  ],
  *bot(b, g) {
    const V = g.s.vars;
    if (V.pull < 1) { yield* b.both(b.walk('pom', 9.4, { eps: .2 }), b.walk('wick', 24.6, { eps: .2 })); b.latch('pom', { use: true }); b.latch('wick', { use: true }); yield* b.until(() => V.pull >= 1, 12, 'pull'); b.release('pom'); b.release('wick'); yield* b.wait(1); }
    if (!V.rung) {
      yield* b.walk('wick', 23.6, { eps: .3 }); yield* b.face('wick', -1);
      for (let i = 0; !V.rung; i++) { if (i > 40) throw new Error('bell stays quiet'); for (let k = 0; k < 14; k++) { const [x, y] = heart(g), [ex, ey] = g.eye(), d = Math.hypot(x - ex, y - ey); b.latch('wick', { sense: true, ax: (x - ex) / d, ay: (y - ey) / d }); if (k > 2 && k < 11) { b.pom.act = true; b.pom.my = V.note === 3 ? -1 : V.note === 1 ? 1 : 0; } yield; } }
      b.release('wick');
    }
    yield* b.both(b.walk('pom', 45), b.walk('wick', 44)); const word = g.ent('word'); yield* b.until(() => V.part > 0, 25, 'the old friends');
    for (let i = 0; V.part === 1; i++) { if (i > 40) throw new Error('word never said'); const m = MARKS[word.got]; if (m.note) yield* b.sing(m.note as 1 | 2 | 3); else yield* b.blink(m.long); yield* b.wait(.15); }
    yield* b.until(() => !V.locked, 12, 'after the word'); yield* b.leave();
  },
};
/** One mark of the last word. A wrong one gets a puzzled look from both old friends, and nothing is lost. */
function speak(g: Game, fits: (m: { note?: number; long?: boolean }) => boolean) {
  const V = g.s.vars, w = g.ent('word'), m = MARKS[w.got]; if (!m || w.show < .5) return;
  if (!fits(m)) { w.no = .6; g.ent('oldW').no = .7; g.fx('unsure', MEET, 6); return; }
  w.got++; g.progress(); g.fx('chime', MEET, 5, 'both', w.got); if (m.note) g.ent('oldP').joy = 1.6; else g.ent('oldW').joy = 1.6;
  if (w.got === MARKS.length) { V.part = 2; g.fx('ring', MEET, 6, 'both', 2); ringOut(g, MEET, 8, 46); for (const e of [...g.all('villager'), ...g.all('pomfolk')]) e.joy = 9; for (const l of g.all('pathLamp')) l.lit2 = true; }
}
function ringOut(g: Game, x: number, y: number, max: number) { const V = g.s.vars, e = g.ent('r' + V.nextRing); V.nextRing = (V.nextRing + 1) % 6; e.gone = false; e.x = x; e.y = y; e.t = 0; e.max = max; e.speed = max > 20 ? 8 : 5; }
export default room;
