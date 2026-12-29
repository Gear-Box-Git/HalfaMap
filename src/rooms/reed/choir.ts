import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { answerEchoes, fringe, pool, wetFeet } from './common.ts';

const HUE5 = ['teal', 'yellow', 'coral', 'cream', 'plum'];
/** Where frogs sit (left edge, height of the leaf). The first three are the little pond. */
const SEAT: [number, number][] = [[7.2, 11], [9.9, 11], [12.6, 11], [24.2, 11], [27.4, 11], [28.3, 7.5], [35, 11], [38.2, 11]];
const SWAP = [[5, 6, 7, 3, 4], [6, 3, 5, 7, 4], [4, 7, 6, 5, 3], [7, 5, 3, 4, 6]];         // who sits where after the leap
const GATE = [20.4, 44], PERCH: [number, number][] = [[3.1, 11], [31.6, 11]];
const HOLD = 18;
/** In the light, or only just out of it: its colours still show, so it still counts. */
const lit = (f: Ent) => (f.lit ?? 0) > 1.5;

const voices = (p: number) => { const r = new Rng(p * 457 + 13), a = r.shuffle([1, 2, 3]); return [...a, ...r.shuffle([1, 2, 3, ...r.shuffle([1, 2, 3]).slice(1)])]; };
const score = (w: number) => { const r = new Rng(w * 811 + 23); return { hues: [...r.shuffle(HUE5).slice(0, 3), ...r.shuffle(HUE5)], parts: [r.shuffle([0, 1, 2]), r.shuffle([3, 4, 5, 6, 7]).slice(0, 4), r.shuffle([3, 4, 5, 6, 7])] }; };

/** The frog the heron wants next: the first in the part who is not already singing. */
const cued = (g: Game): Ent | null => { const V = g.s.vars, part = V.parts[V.part]; if (!part || V.rest > 0) return null; const i = part.find((i: number) => !(g.ent('f' + i).hold > 0)); return i === undefined ? null : g.ent('f' + i); };

const room: RoomDef = {
  id: 'reed-4', place: 1, name: 'The Frog Choir', size: [55, 16], variants: [24, 30], minutes: 6,
  build(b, v) {
    const notes = voices(v.p), s = score(v.w);
    b.walls().ceil([[0, 1.5], [9, 1], [19, 5.5], [23, 1], [33, .5], [42.5, 5.5], [46.5, 2]]);
    b.floor([[0, 11], [6.5, 16], [16, 11], [23.4, 16], [31, 11], [34, 16], [41.2, 11]]);
    b.spawn(2.6, 11, 1.4, 11).exit(51, 11);
    pool(b, 6.5, 11.3, 9.5); pool(b, 23.4, 11.3, 7.6); pool(b, 34, 11.3, 7.2);
    SEAT.forEach(([x, y], i) => b.add('frogPad', x - .35, y, 2.2, .3, { id: 'pad' + i, solid: 2, tall: y < 9, seed: i }));
    notes.forEach((n, i) => b.add('frog', SEAT[i][0], SEAT[i][1] - 1.1, 1.5, 1.1, { id: 'f' + i, solid: 2, note: n, hue: s.hues[i], needBeam: true, ring: 0, hold: 0, giggle: 0, duck: 0, squash: 0, at: 0, seat: i, from: i, leap: 0, pressed: false }));
    b.add('conductor', PERCH[0][0], PERCH[0][1] - 3.6, 2, 3.6, { id: 'heron', mood: '', moodT: 0, at: 0, fly: 0 });
    GATE.forEach((x, i) => b.add('reedGate', x, 5.5, 1.2, 5.5, { id: 'g' + i, solid: 1, block: true }));
    fringe(b, .5, 11, 6, 4.6, 41); fringe(b, 16.4, 11, 3.6, 3.8, 42); fringe(b, 41.4, 11, 2.4, 4, 43); fringe(b, 45.6, 11, 8.8, 5, 44);
    fringe(b, -1, 16.4, 8, 3.6, 45, true); fringe(b, 17.4, 16.4, 5.4, 3.2, 46, true); fringe(b, 41.6, 16.4, 13, 3.8, 47, true);
    b.vars = { part: 0, parts: s.parts, rest: 0, swap: SWAP[(v.p + v.w) % SWAP.length], best: 0 };
  },
  onNote(g, n, x) {
    const V = g.s.vars, want = cued(g), h = g.ent('heron');
    if (!want) return;
    // A frog only sings when it is standing in the light and hears its own note.
    const up = g.all('frog').filter(f => lit(f) && f.note === n && !f.duck && Math.abs(f.x - x) < 16);
    if (up.includes(want)) {
      want.at = g.s.tick; want.hold = V.part === 2 ? HOLD * g.ease : 999; want.ring = 2;
      g.fx('pipe', want.x + .75, want.y, 'pom', n); g.fx('ring', want.x + .75, want.y - .4, 'wick');
      const done = V.parts[V.part].filter((i: number) => g.ent('f' + i).hold > 0).length;
      if (done > V.best) { V.best = done; g.progress(); }
      h.mood = 'good'; h.moodT = 1;
      if (!cued(g)) { V.rest = 2.6; h.mood = 'joy'; h.moodT = 2.6; g.progress(); for (const f of g.all('frog')) if (f.hold > 0) f.hold = 3; g.fx('solved', h.x + 1, h.y); }
      return;
    }
    // Sung while the frog the heron wants sits in the dark: whoever has that voice perks up, but they only sing when lit.
    // Right note or not, the heron does not judge it yet: a wince here would tell a pair who had it right that they were wrong.
    if (!lit(want) && !up.some(f => !f.hold)) {
      for (const f of g.all('frog')) if (f.note === n && !f.hold && !f.duck && Math.abs(f.x - x) < 16) { f.squash = .5; f.ring = Math.max(f.ring, 1.5); g.fx('pipe', f.x + .75, f.y, 'pom', n); g.fx('squeak', f.x + .75, f.y, 'wick'); }
      return;
    }
    const silly = up.find(f => !f.hold);
    if (silly) { silly.giggle = 1.6; g.fx('giggle', silly.x + .75, silly.y); h.mood = 'oops'; h.moodT = 1.2; }
    else {
      g.fx('unsure', h.x + 1, h.y); h.mood = 'oops'; h.moodT = 1.2;
      if (lit(want) && !want.duck && Math.abs(want.x - x) < 16) {       // wrong note: it dives, and the last singer forgets the tune
        want.duck = 2.6; want.giggle = 1; g.fx('drip', want.x + .7, want.y + 1); g.fx('giggle', want.x + .7, want.y);
        const last = g.all('frog').filter(f => f.hold > 0).sort((a, b) => b.at - a.at)[0]; if (last && V.part < 2) { last.hold = 0; last.giggle = 1; }
      }
    }
  },
  update(g) {
    const V = g.s.vars, h = g.ent('heron');
    answerEchoes(g, 'frog', 4, 0, f => {                                   // a hum makes a frog hum back; anything louder makes it duck
      if (g.s.echoes.some(q => q.loud > 0 && q.t < .5)) { f.ring = 0; f.duck = 1.6; g.fx('drip', f.x + .7, f.y + 1); }
    });
    for (const f of g.all('frog')) {
      for (const k of ['hold', 'giggle', 'duck', 'squash']) if (f[k] > 0) f[k] = Math.max(0, f[k] - DT);
      const on = g.standing(g.s.pom, f) || g.standing(g.s.wick, f);
      if (on && !f.pressed) { f.squash = .5; if (g.standing(g.s.pom, f)) f.ring = 4 * g.ease; g.fx('pipe', f.x + .7, f.y, 'pom', f.note); g.fx('squeak', f.x + .7, f.y, 'wick'); }
      f.pressed = on;
      if (f.leap > 0) {
        f.lit = 1.5; f.leap = Math.max(0, f.leap - DT / 1.6); const [ax, ay] = SEAT[f.from], [bx, by] = SEAT[f.seat], k = 1 - f.leap;
        g.move(f, ax + (bx - ax) * k, ay + (by - ay) * k - 1.1 - Math.sin(k * Math.PI) * 3);
        if (!f.leap) g.fx('splash', f.x + .7, f.y + 1.1);
      }
    }
    h.moodT -= DT; if (h.moodT <= 0) h.mood = '';
    if (V.rest > 0) {
      V.rest -= DT;
      if (V.rest <= 0) {
        V.rest = 0; V.part++; V.best = 0;
        for (const f of g.all('frog')) f.hold = 0;
        if (V.part === 2) for (const f of g.all('frog')) { const i = +f.id.slice(1); if (i >= 3) { f.from = f.seat; f.seat = V.swap[i - 3]; f.leap = 1; } }
        if (V.part === 3) g.solve();
      }
    }
    const goal = V.part > 0 ? 1 : 0;                                       // the heron flaps over to the big pond
    if (h.at !== goal) { const [x, y] = PERCH[goal], far = Math.abs(h.x - x); h.fly = 1; if (g.slide(h, x, y - 3.6 - Math.min(4.2, far * .8), 7) || far < .3) { if (far < .3 && g.slide(h, x, y - 3.6, 7)) { h.at = goal; h.fly = 0; } } }
    GATE.forEach((x, i) => { const e = g.ent('g' + i), open = i === 0 ? V.part > 0 : V.part > 2; if (open) { if (e.y < 11) { g.slide(e, x, 11.05, 3); if (g.s.tick % 24 === 0) g.fx('rustle', x, 9); } } });
    wetFeet(g);
  },
  answer: v => { const n = voices(v.p), s = score(v.w); return s.parts.map(p => p.map(i => n[i]).join('')).join('/'); },
  hints: [
    { pom: 'Hop onto a frog. It will croak its own note.', wick: 'The heron shows a colour. Which frog is that colour? Shine about.' },
    { pom: 'A frog sings if Wick lights it and you sing its note. Loud calls make them hide. So do wrong notes!', wick: 'Keep your light on the frog the heron wants. Tell Pom which one it is.' },
    { pom: 'Remember each frog\'s note. After they swap seats, ask Wick who went where. Then sing them all together.', wick: 'Say "far left" or "up high" so Pom knows which frog. Watch the colours when they swap seats!' },
  ],
  *bot(b, g) {
    const V = g.s.vars, W = g.s;
    const play = function* (part: number): Generator<void, void, void> {
      for (let k = 0; V.part === part; k++) {
        if (k > 60) throw new Error('choir stuck');
        const f = cued(g); if (!f) { yield* b.wait(.2); continue; }
        yield* b.until(() => !f.duck && f.leap <= 0, 5);
        yield* b.face('wick', f.x + .75 > W.wick.x ? 1 : -1);
        yield* b.shineAt(f.x + .75, f.y + .55, 3, () => (f.lit ?? 0) > 2.95, true);
        yield* b.sing(f.note); b.release('wick');
      }
    };
    if (V.part === 0) {
      yield* b.walk('wick', 6); yield* b.walk('pom', 6.2); yield* b.leap('pom', 7.9, { glide: false }); yield* b.wait(.3); yield* b.walk('pom', 9.2, { hop: false });
      yield* play(0);
    }
    if (V.part < 3) for (const who of ['pom', 'wick'] as const) {
      const to = who === 'pom' ? 31.8 : 32.8, stops: [number, number][] = [[6.3, 7.9], [8.7, 10.6], [11.4, 13.3], [14.2, 16.8]];
      for (let n = 0; n < 9 && !(W[who].x > 30.9); n++) {
        yield* b.until(() => W[who].poof <= 0 && W[who].ground, 6);
        for (const [a, z] of W[who].x < 16 ? stops : []) { yield* b.walk(who, a, { hop: false, max: 5 }); yield* b.leap(who, z, { glide: false }); if (W[who].poof > 0) break; }
        yield* b.until(() => W[who].poof <= 0 && W[who].ground, 6);
        if (W[who].x < 16) continue;
        yield* b.until(() => g.ent('g0').y > 10.9, 20);
        for (const [a, z] of [[23.2, 24.9], [25.8, 28.1], [29, 31.7]]) { yield* b.walk(who, a, { hop: a < 24, max: 9 }); yield* b.leap(who, z, { glide: false }); if (W[who].poof > 0) break; }
      }
      yield* b.walk(who, to, { max: 6 });
    }
    if (V.part < 3) { yield* b.until(() => g.ent('heron').at === 1, 20); yield* play(1); yield* b.wait(1.5); yield* play(2); }
    for (const who of ['pom', 'wick'] as const) for (let n = 0; n < 9 && W[who].x < 41; n++) {
      yield* b.until(() => W[who].poof <= 0 && W[who].ground, 6);
      if (W[who].x < 16) { for (const [a, z] of [[6.3, 7.9], [8.7, 10.6], [11.4, 13.3], [14.2, 16.8]]) { yield* b.walk(who, a, { hop: false }); yield* b.leap(who, z, { glide: false }); } }
      if (W[who].x < 30.9) for (const [a, z] of [[23.2, 24.9], [25.8, 28.1], [29, 31.7]]) { yield* b.walk(who, a, { hop: a < 24, max: 9 }); yield* b.leap(who, z, { glide: false }); }
      for (const [a, z] of [[33.8, 35.7], [36.6, 38.9], [39.8, 41.8]]) { yield* b.walk(who, a, { hop: false, max: 6 }); yield* b.leap(who, z, { glide: false }); if (W[who].poof > 0) break; }
    }
    yield* b.until(() => g.ent('g1').y > 10.9, 20);
    yield* b.leave();
  },
};
export default room;
