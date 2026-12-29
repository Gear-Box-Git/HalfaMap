import type { Ent, Note, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import type { Bot } from '../../core/bot.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';
import { cool, star } from './kit.ts';

/**
 * A Grumble sleeps in the old kiln. Gap one: bridges hold only while Wick keeps light on the moth of their colour, and
 * Pom hears which one rattles. Gap two: planks hold while Pom sings to them, and Wick sees which are cracked.
 * Gap three: a span only takes its note while its moth is glowing, which Pom cannot see, so Wick has to say when. Glass
 * sung to too soon buzzes, and somebody large opens an eye.
 */
const TOPS = [8.5, 10, 11.5], COLS = [24.4, 28.2, 32], ROWS = [9.4, 11], SPANS = [41, 47, 53], SPAN = 4.5, ISLE = 10.5;
function facts(v: Variant) {
  const r = new Rng(v.p * 59 + 17), q = new Rng(v.w * 43 + 31);
  return {
    quiet: v.p % 3, notes: COLS.map(() => perm(r.int(6), 3).slice(0, 2).map(n => n + 1)), tune: r.shuffle([1, 2, 3]),
    hues: perm(v.w % 6, 3), good: [q.int(2), q.int(2), q.int(2)], spans: q.shuffle([0, 1, 2]),
  };
}
const room: RoomDef = {
  id: 'mirror-6', place: 2, name: 'A Steady Hand', size: [65, 16], variants: [12, 12], minutes: 9,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, 10], [9, 17], [16, ISLE], [23, 17], [36, ISLE], [41, 17], [45.5, ISLE], [47, 17], [51.5, ISLE], [53, 17], [57.5, ISLE], [60, 10]]);
    b.ceil([[0, 2.5], [4, 7.5], [6, 1.5], [9, 1], [17, 2], [22, 1], [37, 2], [41, 1], [58, 2.5]]);
    b.spawn(3.4, 10, 2, 10).exit(62.2, 10);
    b.add('kilnMouth', 21.4, 2.4, 16.2, 13.6, {});
    b.add('grumble', 23.9, 5.7, 11, 10.3, { id: 'gr', mood: 0, t: 0 });
    b.add('snoreCue', 0, 0, 0, 0, { id: 'snore', nose: [29.4, 11], draw: 0, blow: 0 });
    TOPS.forEach((y, k) => b.add('mothBridge', 9, y, 7, .3, { id: 'br' + k, solid: 0, hue: HUES[f.hues[k]], loose: k !== f.quiet, firm: 0, kept: false, snap: 0 }));
    COLS.forEach((x, i) => ROWS.forEach((y, k) => b.add('sungPlank', x, y, 2.4, .35, { id: `pl${i}${k}`, solid: 0, note: f.notes[i][k], cracked: k !== f.good[i], ring: 0, firm: 0, kept: false, snap: 0 })));
    SPANS.forEach((x, i) => b.add('duetSpan', x, ISLE, SPAN, .35, { id: 'sp' + i, solid: 0, note: f.tune[i], hue: HUES[f.spans[i]], ring: 0, song: 0, light: 0, firm: 0, buzz: 0, kept: false }));
    for (const [n, x] of [[0, 11.9], [1, 45]]) HUES.forEach((hue, k) => b.add('glowMoth', x, 5, 1.4, 1.4, { id: `mo${n}${k}`, hue, home: x, n, lane: k, warm: 0, bx: x }));
    star(b);
    b.vars = { quiet: f.quiet, good: f.good, stage: 0, crept: 0 };
  },
  onNote(g, n) {
    // glass remembers one song at a time, though it will not forget somebody standing on it
    for (const e of g.all('sungPlank')) if (e.note !== n && g.s.pom.on !== e.id && g.s.wick.on !== e.id) e.firm = Math.min(e.firm, .15);
    for (const e of g.s.ents) if (e.k === 'duetSpan') {
      if (e.kept || g.s.vars.stage < 1 || Math.abs(e.x + e.w / 2 - g.s.pom.x) > 7 || e.buzz > 0) continue;
      if (e.note === n && e.light > 0) { e.song = 6 * g.ease; e.ring = 1.6; g.fx('ring', e.x + 1, e.y, 'pom', n); }
      else if (e.song <= 0) { e.buzz = 1.6; g.fx('rustle', e.x + 2, e.y, 'both'); g.fx('unsure', e.x + 2, e.y, 'pom'); g.noise(38, e.y, 1); }
    } else if (e.k === 'sungPlank' && e.note === n && Math.abs(e.x + e.w / 2 - g.s.pom.x) < 15) {
      e.ring = 1.6; g.fx('ring', e.x + 1, e.y, 'pom', n);
      if (e.snap <= 0) e.firm = 4.5 * g.ease;
    }
  },
  update(g) {
    const s = g.s, V = s.vars, snore = g.ent('snore'), c = g.time % 11;
    // every so often it draws a long breath (Pom hears it coming) and blows the moths about
    snore.draw = !g.o.solo && c > 7.6 && c <= 9.4 ? 1 : 0; snore.blow = !g.o.solo && c > 9.4 ? Math.sin((c - 9.4) / 1.6 * Math.PI) : 0;
    if (Math.abs(c - 7.6) < DT / 2) g.fx('whoosh', 29.4, 9, 'pom');
    for (const m of g.all('glowMoth')) {
      const lit = (m.lit ?? 0) > 2.9; m.warm = lit ? Math.min(1, m.warm + DT * 4) : cool(m.warm, 2);
      const t = g.time * .7 + m.lane * 2.1, drift = g.o.solo ? .15 : g.o.relaxed ? .6 : 1, want = m.n ? Math.max(43, Math.min(56, s.wick.x + 4)) : m.home;
      m.bx += Math.max(-3 * DT, Math.min(3 * DT, want - m.bx));
      m.x = m.bx - .7 + [-2.4, .2, 2.1][m.lane] + Math.sin(t) * .8 * drift + snore.blow * (m.n ? 1.9 : -1.9); m.y = [2.4, 4, 6.2][m.lane] + Math.sin(t * 1.7) * .55 * drift - snore.blow * .6;
      if (!lit) continue;
      if (!m.n) for (const e of g.all('mothBridge')) { if (e.hue === m.hue && e.snap <= 0) { if (e.firm <= 0) g.fx('glow', e.x + 1, e.y, 'both'); e.firm = 1.5 * g.ease; } }
      else for (const e of g.all('duetSpan')) if (e.hue === m.hue && Math.abs(e.x + SPAN / 2 - s.wick.x) < 11) e.light = 1.5 * g.ease;
    }
    for (const e of g.all('mothBridge')) hold(g, e, e.loose);
    for (const e of g.all('sungPlank')) { e.ring = cool(e.ring); hold(g, e, e.cracked); }
    for (const e of g.all('duetSpan')) {
      e.ring = cool(e.ring); e.buzz = cool(e.buzz); e.song = cool(e.song); e.light = cool(e.light); const was = e.firm; e.firm = Math.min(e.song, e.light);
      if (e.firm > 0 && was <= 0) g.fx('glow', e.x + 2, e.y, 'both'); e.solid = e.kept || e.firm > 0 ? 2 : 0;
    }
    // what has been crossed stays crossed
    const p = s.pom, w = s.wick, dry = p.ground && p.on === '';
    if (dry && p.x > 16 && !g.ent('br' + V.quiet).kept) { g.ent('br' + V.quiet).kept = true; g.progress(); }
    if (p.x > 36 && w.x > 36 && V.stage < 1) { V.stage = 1; V.good.forEach((k: number, i: number) => { g.ent(`pl${i}${k}`).kept = true; }); g.progress(); }
    SPANS.forEach((x, i) => { const e = g.ent('sp' + i); if (dry && p.x > x + SPAN && !e.kept) { e.kept = true; g.progress(); } });
    if (Math.min(p.x, w.x) > 57.5) g.solve();
  },
  answer: v => { const f = facts(v); return `${HUES[f.hues[f.quiet]]} ${f.good.map((k, i) => f.notes[i][k]).join('')} ${f.tune.map((n, i) => n + HUES[f.spans[i]]).join(' ')}`; },
  hints: [
    { pom: 'Shh. Only hum. Listen for bridges that rattle.', wick: 'The moths love your light. Watch what happens to the bridges while one is lit.' },
    { pom: 'Tell Wick which bridge is quiet: top, middle or bottom. When you hear a long sniff, warn Wick.', wick: 'Each bridge holds while the moth of its colour is lit. Follow the moth until Pom is over. Then hop and glide.' },
    { pom: 'Your song holds planks up for a few moments. Wick can see which are cracked. Hum to hear what the last spans want, but only sing when Wick says the moth is lit.', wick: 'Tell Pom upper or lower for each plank. At the end, light the moth that matches the span, then tell Pom to sing.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, q = g.ent('br' + V.quiet), y = TOPS[V.quiet];
    yield* b.both(b.walk('wick', 6.8), b.walk('pom', 8.2)); yield* b.voice(0);
    const over = function* () {
      yield* b.until(() => q.solid === 2, 10, 'for the bridge');
      if (y < 9) yield* b.leap('pom', 10.2); else yield* b.walk('pom', 10.4, { hop: false });
      yield* b.walk('pom', 15.4, { hop: false }); yield* b.leap('pom', 17.4);
    };
    yield* steady(b, g, g.ent('mo0' + HUES.indexOf(q.hue)), over());
    yield* b.walk('wick', 8.6, { eps: .08 }); yield* b.leap('wick', 17); yield* b.walk('wick', 21); yield* b.walk('pom', 22); yield* b.voice(0);
    for (const who of ['wick', 'pom'] as const) {
      for (let i = 0; i < 3; i++) {
        const e = g.ent(`pl${i}${V.good[i]}`); yield* b.walk(who, i ? COLS[i - 1] + 2 : 22.6, { eps: .08 });
        yield* b.sing(e.note as Note); yield* b.until(() => e.solid === 2, 5, 'for a plank'); yield* b.leap(who, COLS[i] + 1.1, { glide: false });
      }
      yield* b.sing(g.ent(`pl2${V.good[2]}`).note); yield* b.walk(who, COLS[2] + 2, { eps: .08 }); yield* b.leap(who, 36.8, { glide: false }); yield* b.walk(who, who === 'wick' ? 39 : 40);
    }
    for (let i = 0; i < 3; i++) {
      const e = g.ent('sp' + i), x = SPANS[i];
      yield* b.walk('wick', x - (i ? 1 : 1.6)); yield* b.walk('pom', x - .6); yield* b.voice(0);
      const go = function* () { yield* b.until(() => e.kept || e.light > 0 && e.buzz <= 0, 12, 'for the moth'); yield* b.sing(e.note); yield* b.until(() => e.solid === 2, 10, 'for the span'); yield* b.walk('pom', x + SPAN + .8, { hop: false }); };
      if (e.solid !== 2) yield* steady(b, g, g.ent('mo1' + HUES.indexOf(e.hue)), go()); else yield* go();
      yield* b.walk('wick', x - .4, { eps: .08 }); yield* b.leap('wick', x + SPAN + .6);
    }
    yield* b.leave();
  },
};
/** Wick follows a moth with the light until the other job is finished. Alone, the light is simply left where it is. */
function* steady(b: Bot, g: Game, m: Ent, job: Generator<void, void, void>) {
  yield* b.face('wick', m.x + .7 < g.s.wick.x ? -1 : 1); yield* b.shineAt(m.x + .7, m.y + .7, .4, undefined, true);
  if (b.solo) { yield* job; b.release('wick'); return; }
  while (!job.next().done) { const [ex, ey] = g.eye(), d = Math.hypot(m.x + .7 - ex, m.y + .7 - ey); b.latch('wick', { sense: true, ax: (m.x + .7 - ex) / d, ay: (m.y + .7 - ey) / d }); yield; }
  b.release('wick');
}
/** Something that is only solid for a while, and gives way noisily if it was unsound. */
function hold(g: Game, e: Ent, bad: boolean) {
  e.firm = cool(e.firm); e.snap = cool(e.snap);
  if (e.solid && bad && (g.s.pom.on === e.id || g.s.wick.on === e.id)) { e.firm = 0; e.snap = 2.4; g.fx('crunch', e.x + e.w / 2, e.y, 'both'); g.noise(Math.max(e.x, 18), e.y, 1); }
  e.solid = e.kept || e.firm > 0 ? 2 : 0;
}
export default room;
