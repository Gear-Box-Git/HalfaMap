import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { VISION, visionAt } from './kinds.ts';
import { beamPick, cy, mid, villager, villagers } from './common.ts';

/**
 * Seven plates tell one story twice. Engraved for Pom: a bell with six rings, then five … then none.
 * Painted for Wick: a bare frame, then one lantern … then six. More lanterns, fewer rings. Each half is
 * worn off some plates, so only together can the story be put in order. That is also what it means.
 */
const N = 7, X = (i: number) => 5.2 + i * 4.8, Y = 6.6, R = 1.3, SETS = [[2, 4], [1, 4]];
const pick = (i: number, k: number) => { const pool = [1, 2, 3, 4, 5], out: number[] = []; for (let n = 0, m = 5; n < k; n++, m--) { out.push(pool.splice(i % m, 1)[0]); i = Math.floor(i / m); } return out; };
const facts = (v: Variant) => {
  const set = Math.floor(v.p / 20), cut = SETS[set], paint = [1, 2, 3, 4, 5].filter(s => !SETS[Math.floor(v.w / 60)].includes(s));
  const at: Record<number, number> = {}; pick(v.p % 20, 2).forEach((slot, i) => { at[slot] = cut[i]; }); pick(v.w % 60, 3).forEach((slot, i) => { at[slot] = paint[i]; });
  const a = new Rng(v.p + 11), b = new Rng(v.w + 23), note: Record<number, number> = { 0: 2, 6: 2 };
  for (const s of cut) note[s] = a.int(3) + 1; for (const s of paint) note[s] = b.int(3) + 1;
  return { cut, paint, at, note };
};
/** Neither this order nor the one with Pom's two plates exchanged may be nearly right already. */
const muddled = (v: Variant) => { const at = facts(v).at, mine = pick(v.p % 20, 2), other = { ...at, [mine[0]]: at[mine[1]], [mine[1]]: at[mine[0]] }; return [at, other].every(o => [1, 2, 3, 4, 5].filter(i => o[i] !== i).length > 1); };
const room: RoomDef = {
  id: 'bell-4', place: 4, name: 'Inside the Bell', size: [44, 16], variants: [40, 120], minutes: 10, word: 11, keepsake: 14,
  valid: v => Math.floor(v.p / 20) === Math.floor(v.w / 60) && !pick(v.p % 20, 2).some(s => pick(v.w % 60, 3).includes(s)) && muddled(v),
  build(b, v) {
    const f = facts(v);
    b.rock(0, 12, 44, 4).rock(0, 0, .5, 16).rock(43.5, 0, .5, 16); b.spawn(3, 12, 1.8, 12).exit(40.6, 12);
    b.add('bellInside', -3, -14, 50, 26.2, { id: 'in', warm: 0 });
    b.add('clapper', 21, -.6, 2, 5.4, { id: 'clap', a: 0, free: 0 }); b.add('clapperRope', 21.8, 8.6, .4, 2.6, { id: 'rope', free: 0, pull: 0 });
    for (let i = 0; i < N; i++) {
      const s = i === 0 || i === 6 ? i : f.at[i], end = s === 0 || s === 6;
      b.add('storyPlate', X(i) - R, Y - R, R * 2, R * 2, { id: 'q' + i, stage: s, slot: i, cut: end || f.cut.includes(s), paint: end || f.paint.includes(s), note: f.note[s], fixed: end, seed: i, m: 1, from: X(i), pull: false, shut: false });
      b.add('plinth', X(i) - .5, 11, 1, 1, { id: 'p' + i, use: i === 0 || i === 6 ? undefined : 'both', fixed: i === 0 || i === 6, i });
    }
    b.add('storyVision', 0, 0, 44, 10, { id: 'vis', t: -1, cp: 7, cw: 7 });
    villager(b, 38.2, 12, 7, 1.1, { id: 'a' }); villager(b, 1.4, 12, 5, 2.1, { id: 'b' });
    b.add('ladder', 36.4, 7.2, .8, 4.8, { climb: true }); b.add('plank', 35.8, 7.2, 2.6, .3, { solid: 2 }); b.keepsake(37.9, 7.2, 'wick', 14);
    b.vars = { hold: 0, wait: false, sorted: false, told: 0, free: 0, notes: f.note, locked: true };
  },
  onNote(g, n) {
    const V = g.s.vars; if (!V.sorted || V.told >= N) return;
    const e = beamPick(g, g.all('storyPlate'), 1.1); if (!e) return;
    if (e.slot === V.told && n === e.note) { e.shut = true; V.told++; g.fx('hum-' + ['low', 'mid', 'high'][n - 1], mid(e), cy(e)); g.fx('glow', mid(e), cy(e)); g.progress(); if (V.told === N) for (const n of ['a', 'b']) g.ent(n).joy = 3; }
    else { e.shake = .5; g.fx('unsure', mid(e), cy(e)); }
  },
  update(g) {
    const s = g.s, V = s.vars, P = g.all('storyPlate'); villagers(g);
    const on = beamPick(g, P, 1.1); for (const e of P) { e.on = e === on; e.shake = Math.max(0, (e.shake ?? 0) - DT); }
    const slot = (w: 'pom' | 'wick') => g.all('plinth').find(p => g.input(w).use && s.phase === 'play' && Math.abs(s[w].x - mid(p)) < 1.15 && s[w].ground);
    const a = slot('pom'), b = slot('wick'); for (const p of g.all('plinth')) p.held = p === a || p === b;
    if (V.sorted) { V.beat = (V.beat ?? 0) + DT; for (const p of g.all('plinth')) p.use = undefined; }
    // in order: from now on the next plate of the story stirs now and then, for both of them
    for (const e of P) e.pull = !V.sorted && !e.fixed && ((!!a && a.i === e.slot) || (!!b && b.i === e.slot)) || e.shake > 0 || V.sorted && e.slot === V.told && V.beat % 4 > 3.3;
    if (!V.sorted) {
      if (!a || !b) { V.wait = false; V.hold = 0; }
      else if (a !== b && !a.fixed && !b.fixed && !V.wait) {
        V.hold += DT;
        if (V.hold > .4) { const p = P.find(e => e.slot === a.i)!, q = P.find(e => e.slot === b.i)!; [p.slot, q.slot] = [q.slot, p.slot]; for (const e of [p, q]) { e.from = mid(e); e.m = 0; } p.up = true; q.up = false; V.wait = true; V.hold = 0; g.fx('whoosh', (mid(p) + mid(q)) / 2, Y); }
      }
      if (P.every(e => e.slot === e.stage && e.m >= 1)) { V.sorted = true; g.progress(); g.fx('chime', 21, 6); g.fx('solved', 21, 6); }
    }
    for (const e of P) { if (e.m < 1) { e.m = Math.min(1, e.m + DT / .9); if (e.m === 1) g.fx('thud', X(e.slot), Y); } const k = e.m * e.m * (3 - 2 * e.m); e.x = e.from + (X(e.slot) - e.from) * k - R; e.y = Y - R + Math.sin(k * Math.PI) * (e.up ? -2.2 : 1.7); }
    // the last knot
    // both halves at last: every lantern hung with love, and the bell a little quieter each time
    const vis = g.ent('vis'), look = (a: typeof s.pom) => Math.max(7, Math.min(37, a.x + a.face * 1.2)), near = vis.t < 0 ? 1 : DT * 6; vis.cp += (look(s.pom) - vis.cp) * near; vis.cw += (look(s.wick) - vis.cw) * near; if (V.told === N && !V.seen) { V.after = (V.after ?? 0) + DT; if (V.after > 1.6) { const o = visionAt(vis.t); vis.t = Math.max(0, vis.t) + DT; const n = visionAt(vis.t); if (n.rings !== o.rings && vis.t > .1) { g.fx(n.rings > o.rings ? 'ring' : 'chime', 21, 4, 'both', n.rings > o.rings ? 0 : n.lamps % 5); g.progress(); } if (vis.t > VISION) { vis.t = -1; V.seen = true; for (const n of ['a', 'b']) { g.ent(n).ask = ['heart']; g.ent(n).talk = 6; } } } }
    const clap = g.ent('clap'), rope = g.ent('rope'), inside = g.ent('in'); rope.ready = V.told === N && !!V.seen && !V.free; rope.use = rope.ready ? 'both' : undefined; rope.pull = (g.holding('pom', rope) ? .5 : 0) + (g.holding('wick', rope) ? .5 : 0);
    if (rope.ready && rope.pull === 1) { V.tug = (V.tug ?? 0) + DT; if (V.tug > 1.1) { V.free = DT; g.progress(); g.fx('rustle', 21, 4); } } else V.tug = 0;
    if (V.free) {
      V.free += DT; clap.free = Math.min(1, V.free / 1.2); rope.free = clap.free; clap.a = V.free > 1 ? Math.sin((V.free - 1) * 2.1) * .42 * Math.min(1, (V.free - 1) / 1.5) * (V.free > 7 ? Math.exp(-(V.free - 7) * .5) : 1) : 0;
      inside.warm = Math.min(1, Math.max(0, (V.free - 2.6) / 3));
      if (V.free > 3.2 && V.free - DT <= 3.2) { g.s.ents.push({ id: 'ringA', k: 'goldRing', x: 22, y: 3.8, w: 0, h: 0, t: 0, speed: 7, max: 30 }); g.fx('ring', 22, 3.8, 'both', 1); for (const n of ['a', 'b']) g.ent(n).joy = 9; }
      if (V.free > 5.2) { V.locked = false; g.solve(); }
    }
    for (const e of g.all('goldRing')) { e.t += DT; if (e.t > 6) e.gone = true; }
  },
  answer: v => { const f = facts(v); return [1, 2, 3, 4, 5].map(i => f.at[i]).join('') + ' ' + [1, 2, 3, 4, 5].map(s => f.note[s]).join(''); },
  hints: [
    { pom: 'Call at the round plates. Count the rings around each bell.', wick: 'Look at the round plates. Count the lanterns in each picture.' },
    { pom: 'It is one story, left to right. As Wick\'s lanterns grow, your rings fade. Work out where the worn ones go.', wick: 'It is one story, left to right. More lanterns, fewer rings. To swap two plates, stand under one each and both hold on.' },
    { pom: 'When the plates chime, tell the story: Wick lights each one, first to last, and you sing its note.', wick: 'Light each plate from the left. If Pom cannot tell its note, look how high the little lantern is held.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, P = () => g.all('storyPlate');
    for (let n = 0; !V.sorted; n++) {
      if (n > 12) throw new Error('never sorted'); yield* b.until(() => P().every(e => e.m >= 1), 5); yield* b.wait(.1); if (V.sorted) break;
      const wrong = P().filter(e => e.slot !== e.stage).sort((x, y) => x.stage - y.stage)[0]; if (!wrong) continue;
      yield* b.both(b.walk('pom', X(wrong.slot)), b.walk('wick', X(wrong.stage)));
      b.latch('pom', { use: true }); b.latch('wick', { use: true }); for (let i = 0; i < 90 && !V.wait; i++) yield; b.release('pom'); b.release('wick'); yield* b.wait(.1);
    }
    while (V.told < N) {
      const i: number = V.told, e = P().find(e => e.slot === i) as Ent, left = i < 1;
      yield* b.both(b.walk('wick', X(i) + (left ? 2.4 : -2.4)), b.walk('pom', X(i) + .4)); yield* b.face('wick', left ? -1 : 1);
      yield* b.shineAt(mid(e), cy(e), .25, undefined, true); yield* b.sing(e.note); b.release('wick'); yield* b.wait(.35);
    }
    if (!V.free) { yield* b.both(b.walk('pom', 21.6), b.walk('wick', 22.4)); b.latch('pom', { use: true }); b.latch('wick', { use: true }); yield* b.until(() => V.free > 0, 30, 'knot'); b.release('pom'); b.release('wick'); }
    yield* b.until(() => g.s.solved, 10, 'ring'); yield* b.leave();
  },
};
export default room;
