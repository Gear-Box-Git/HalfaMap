import test from 'node:test'; import assert from 'node:assert/strict';
import { captionFor } from '../src/audio/captions.ts';
import { campStage, composeBar, form, inMode, STYLES, type MusicMode } from '../src/audio/score.ts';
import { HOME, MODES, POM_MOTIF, SUNG, UNITED, WICK_MOTIF, degree, hz, lift, motifBar, sungHz, type ModeName } from '../src/audio/theory.ts';

const pc = (m: number) => ((m % 12) + 12) % 12, modes = Object.keys(MODES) as ModeName[];
/** A note rubs when it sits a semitone above something in the chord (a minor ninth). */
const rubs = (note: number, chord: number[]) => chord.some(c => pc(note - c) === 1);

test('the three sung notes are far apart and belong to every place', () => {
  assert.deepEqual(SUNG.slice(1), [62, 69, 76]); assert.ok(Math.abs(hz(69) - 440) < 1e-9); assert.ok(Math.abs(sungHz(1) - 293.66) < .01);
  for (const m of modes) for (const n of SUNG.slice(1)) assert.ok(inMode(m, n), `${n} in ${m}`);
});
test('a sung note never rubs against any chord a room can play', () => {
  for (const S of STYLES) for (const c of [...S.chords, HOME, lift(S.mode)]) for (const n of SUNG.slice(1)) assert.ok(!rubs(n, c.map(d => degree(S.mode, d))), `${S.mode} ${c} against ${n}`);
});
test('Pom rises three times then falls; Wick answers in the gaps and climbs', () => {
  for (const m of modes) {
    const p0 = motifBar(POM_MOTIF, 0, m, 4), p1 = motifBar(POM_MOTIF, 1, m, 4); assert.deepEqual(p0.map(n => n.m), [62, 69, 76]); assert.ok(p1[0].m > p1[1].m && p1[1].m > p1[2].m && p1[2].m !== 62);
    const w = motifBar(WICK_MOTIF, 0, m, 4); assert.ok(w.every(n => n.t > p0[2].t)); assert.ok(w[0].d < 1 && w[1].d < 1 && w[2].d > w[0].d); assert.ok(degree(m, WICK_MOTIF[5].deg) > degree(m, WICK_MOTIF[2].deg));
  }
});
test('the two motifs fit their harmony, and each other, in every place', () => {
  for (const { mode: m, bpb } of STYLES) for (const bar of [0, 1]) {   // every pairing the game uses (fires, title and bell share the last)
    const p = motifBar(POM_MOTIF, bar, m, bpb), w = motifBar(WICK_MOTIF, bar, m, bpb), chord = (t: number) => (bar && t < 2 ? lift(m) : HOME).map(d => degree(m, d));
    for (const n of [...p, ...w]) { assert.ok(inMode(m, n.m)); assert.ok(!rubs(n.m, chord(n.t)), `${m} bar ${bar} note ${n.m}`); }
    for (const a of p) for (const b of w) if (a.t < b.t + b.d && b.t < a.t + a.d) assert.ok(![1, 11, 6].includes(pc(a.m - b.m)), `${m}/${bpb}: ${a.m} with ${b.m}`);
  }
});
test('only the bell brings C sharp, and it leads home', () => {
  for (const S of STYLES) for (const c of S.chords) assert.ok(!c.some(d => [1, 8].includes(pc(degree(S.mode, d)))));
  const leads = UNITED.flatMap((b, i) => b.pom.filter(n => pc(degree('ionian', n[1])) === 1).map(() => i)); assert.deepEqual(leads, [6]);
  assert.equal(degree('ionian', UNITED[7].pom[0][1]), 74); assert.ok(UNITED[7].chord.includes(0));
  for (const b of UNITED) { const c = b.chord.map(d => degree('ionian', d)); for (const [, d] of [...b.pom, ...b.wick]) assert.ok(!rubs(degree('ionian', d), c)); for (const p of b.pom) for (const w of b.wick) if (p[0] < w[0] + w[2] && w[0] < p[0] + p[2]) assert.ok(![1, 11].includes(pc(degree('ionian', p[1]) - degree('ionian', w[1])))); }
});
test('every bar is in key, well formed and repeatable', () => {
  for (const mode of ['title', 'opening', 'room', 'fog', 'camp', 'ride', 'bell', 'epilogue', 'credits'] as MusicMode[]) for (let place = 0; place < 5; place++) for (const close of [0, .5, 1]) for (let bar = 0; bar < 140; bar++) {
    const B = composeBar(mode, place, bar, close, 7); assert.deepEqual(B, composeBar(mode, place, bar, close, 7)); assert.ok(B.ev.length < 40);
    for (const e of B.ev) { assert.ok(e.t >= 0 && e.t < B.bpb && e.d > 0 && e.v > 0 && e.v <= 1 && Math.abs(e.pan) <= 1, JSON.stringify(e)); if (!['skin', 'brush', 'heart'].includes(e.i)) { assert.ok(inMode(B.mode, e.m), `${mode} ${place} bar ${bar}: ${e.m} not in ${B.mode}`); assert.ok(e.m >= 34 && e.m <= 98, `${mode} ${e.i} ${e.m}`); } }
  }
});
test('music varies and rests', () => {
  for (let p = 0; p < 5; p++) { const bars = Array.from({ length: 192 }, (_, i) => JSON.stringify(composeBar('room', p, i, .5).ev)); assert.ok(new Set(bars).size > 75, `place ${p}: ${new Set(bars).size} different bars`); const cycle = (c: number) => bars.slice(c * 64, c * 64 + 64).join(); assert.notEqual(cycle(0), cycle(1)); assert.notEqual(cycle(1), cycle(2)); }
  for (let c = 0; c < 20; c++) { const f = form(3, c, 1); assert.ok(f.includes('rest') && f.includes('pom') && f.includes('wick') && f.includes('both')); f.forEach((s, i) => assert.ok(!(s === 'song' && f[i + 1] === 'song'))); assert.ok(!form(3, c, .2).includes('both')); }
});
test('the friends grow closer at each fire', () => {
  const overlap = (c: number) => { let n = 0; for (let b = 0; b < 16; b++) { const e = composeBar('camp', 0, b, c).ev.filter(e => e.l === 'lead'); if (e.some(x => x.i === 'horn') && e.some(x => x.i === 'celesta')) n++; } return n; };
  assert.deepEqual([.1, .5, .9].map(campStage), [0, 1, 2]); assert.equal(overlap(.1), 0); assert.ok(overlap(.5) > 0); assert.ok(overlap(.9) > overlap(.5));
});
test('captions are short and never give away what only Wick can see', () => {
  assert.equal(captionFor('note', 1), 'low note'); assert.equal(captionFor('pipe', 3), 'high pipe'); assert.equal(captionFor('hum-mid'), 'middle hum'); assert.equal(captionFor('wake'), 'the Grumble snorts awake'); assert.equal(captionFor('voice', 2), 'Pom shouts'); assert.equal(captionFor('say', 1, 'pom'), 'Pom sings “hello”'); assert.equal(captionFor('step', 0, 'pom'), null); assert.equal(captionFor('blink', 1), null); assert.equal(captionFor('zorp'), null); assert.equal(captionFor('note'), null);
  const names = 'hop land step poof note voice pipe creak click scrape thud open unsure solved keepsake crunch boom stir wake settle blink say exit chime splash whoosh pop rustle ring drip glow squeak purr giggle clack hum-low hum-mid hum-high knock snore inhale tok boing sting buzz chirr'.split(' ');
  for (const n of names) for (const v of [undefined, 0, 1, 2, 3]) for (const s of [undefined, 'pom', 'wick']) { const c = captionFor(n, v, s); if (c) { assert.ok(c.length < 45); assert.doesNotMatch(c, /colou?r|teal|yellow|coral|cream|plum|red|blue|green|gold|bright|paint/i); } }
});
