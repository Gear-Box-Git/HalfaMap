import type { Ent, RoomDef, Variant, Who } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';

/**
 * A climb beside a frozen waterfall. Every row has three slabs: one cracked (Pom hears it), one icy
 * (Wick sees it), one good. After someone gets up a flight it turns about, so nobody can simply copy.
 * The top flight will not keep still at all. A slip makes the whole flight tuck itself in, giggle and come out
 * in another order, so guessing one slab at a time gets nowhere.
 */
const BASE = 20, RISE = 1.5, SLAB = 2.3, PITCH = 2.55, LEFT = [4.6, 13.8, 4.6], BEAT = 7;
const pair = (n: number) => [n % 3, Math.floor(n / 3)];
/** One index covers two flights; the third is the first with its rows swapped and seen in a mirror. */
const bad = (n: number) => { const a = pair(n % 9), b = pair(Math.floor(n / 9)); return [a, b, [2 - a[1], 2 - a[0]]]; };
const good = (v: Variant) => { const c = bad(v.p), i = bad(v.w); return c.map((f, k) => f.map((q, r) => 3 - q - i[k][r])); };
const rowY = (f: number, r: number) => BASE - f * 4.5 - RISE * (r + 1);
const slabs = (g: Game, f: number) => g.all('slab').filter(e => e.f === f);

const room: RoomDef = {
  id: 'rim-5', place: 0, name: 'Cracked and Icy', size: [26, 22], variants: [81, 81], minutes: 7,
  valid(v) {
    const c = bad(v.p), i = bad(v.w);
    return c.every((f, k) => f.every((q, r) => q !== i[k][r])) && good(v).every(([a, b]) => Math.abs(a - b) <= 1 && !(a === 1 && b === 1));
  },
  build(b, v) {
    const c = bad(v.p), ic = bad(v.w);
    b.walls().floor([[0, BASE]]).ceil([[0, 2], [4, 1], [12, .5], [17, 1.5], [22, 2]]);
    b.rock(0, 15.5, 3, 1.5).rock(0, 16.5, 1.5, 4).rock(22.5, 15.5, 4, 1).rock(24, 16, 2, 4);     // broken shelves either side
    b.rock(0, 11, 3.5, 1.5).rock(22.5, 11, 4, 2).rock(24, 12, 2, 4).rock(13.5, 6.5, 13, 1.5).rock(0, 5.5, 2, 6);
    b.spawn(4, BASE, 2.8, BASE).exit(22.6, 6.5);
    b.add('icefall', 8.6, .5, 9, 19.6, { id: 'fall', thaw: 0 });
    b.add('flags', 2, 2.6, 10, 1.8, { s: 2 }); b.add('flags', 14, 2.2, 10, 1.2, { s: 1 }); b.add('flags', 14, 16.6, 9, 1, { s: 3 });
    b.add('landing', 3, 15.5, 19.5, .4, { id: 'l1', solid: 2 }); b.add('landing', 3.5, 11, 19, .4, { id: 'l2', solid: 2 }); b.add('landing', 3, 6.5, 10.5, .4, { id: 'l3', solid: 2 });
    for (let f = 0; f < 3; f++) for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++)
      b.add('slab', LEFT[f] + i * PITCH, rowY(f, r), SLAB, .4, { id: `s${f}${r}${i}`, solid: 2, f, r, spot: i, cracked: c[f][r] === i, icy: ic[f][r] === i, jolt: 0, drop: 0 });
    b.vars = { good: good(v), up: { pom: 0, wick: 0 }, beat: 0, flips: [0, 0, 0], slip: { pom: -1, wick: -1 }, slips: 0, tuck: [0, 0, 0] };
  },
  update(g) {
    const s = g.s, V = s.vars;
    for (let f = 0; f < 3; f++) if (V.tuck[f] > 0) V.tuck[f] = Math.max(0, V.tuck[f] - DT);
    for (const e of g.all('slab')) {
      const tuck = V.tuck[e.f] > .9;                         // huddled in the middle, too thin to stand on
      if (tuck) { g.slide(e, LEFT[e.f] + PITCH, rowY(e.f, e.r), 9); e.solid = 0; e.jolt = 0; continue; }
      if (V.tuck[e.f] > 0 && !e.drop) e.solid = 2;
      g.slide(e, LEFT[e.f] + e.spot * PITCH, rowY(e.f, e.r), V.tuck[e.f] > 0 ? 9 : 6.5);
      if (e.drop > 0) { e.drop = Math.max(0, e.drop - DT); if (e.drop === 0) { e.solid = 2; g.fx('click', e.x + 1, e.y); } continue; }
      const on = [s.pom, s.wick].filter(a => g.standing(a, e));
      if (e.jolt > 0) { e.jolt -= DT; if (e.jolt <= 0) { e.jolt = 0; e.solid = 0; e.drop = 2; g.fx('crunch', e.x + 1.1, e.y); } }
      else if (e.cracked && on.length) { for (const a of on) V.slip[a.who] = e.f; e.jolt = .4; g.fx('creak', e.x + 1, e.y, 'pom'); }
      if (e.icy) for (const a of on) { V.slip[a.who] = e.f;                      // whoops: feet go, and there is no pushing off
        const dir = V['skid' + a.who] ||= Math.abs(a.vx) > .6 ? Math.sign(a.vx) : a.face;
        if (!g.blocked(a.x - a.w / 2 + dir * .08, a.y - a.h, a.x + a.w / 2 + dir * .08, a.y - .02)) a.x += dir * 3.4 * DT; a.vx = dir * 2.2; a.prev |= 1; a.jumpBuf = 0;
        if (s.tick % 14 === 0) g.fx('squeak', a.x, a.y);
      }
    }
    for (const a of [s.pom, s.wick]) {
      if (!a.on.startsWith('s')) V['skid' + a.who] = 0;
      if (!a.ground || a.on.startsWith('s')) continue;
      if (V.slip[a.who] >= 0) { const f = V.slip[a.who]; V.slip[a.who] = -1; if (!V.tuck[f] && a.y > rowY(f, 0)) muddle(g, f); }
      const lv = a.y < 7 ? 3 : a.y < 11.5 ? 2 : a.y < 16 ? 1 : 0;
      if (lv > V.up[a.who]) { V.up[a.who] = lv; g.progress(); if (lv < 3) flip(g, lv - 1); }
      else if (lv < V.up[a.who]) V.up[a.who] = lv;
    }
    if (Math.max(V.up.pom, V.up.wick) >= 2) {               // the last flight turns to its own slow beat
      const T = BEAT * g.ease; V.beat += DT;
      if (Math.abs(V.beat - T + 1.2) < DT / 2 || Math.abs(V.beat - T + .6) < DT / 2) { g.fx('creak', LEFT[2] + 3.8, 9, 'pom'); for (const e of slabs(g, 2)) e.warn = .4; }
      if (V.beat >= T) { V.beat = 0; flip(g, 2); }
    }
    if (V.up.pom === 3 && V.up.wick === 3) { g.solve(); const ice = g.ent('fall'); ice.thaw = Math.min(1, ice.thaw + DT / 2.5); if (s.tick % 20 === 0 && ice.thaw < 1) g.fx('splash', 13 + (s.tick % 5) - 2, 18); }
  },
  answer: v => good(v).map(f => f.map(i => 'LMR'[i]).join('')).join(' '),
  hints: [
    { pom: 'Hum, then look inside the slabs. Which ones have cracks?', wick: 'Look on top of the slabs. Which ones are icy? Pom cannot hear ice.' },
    { pom: 'Each row has one cracked slab. Tell Wick: left, middle or right.', wick: 'Each row has one icy slab. Tell Pom. The one left over is good.' },
    { pom: 'When a friend gets up, the slabs turn about. Hum again before you go. A slip muddles them too.', wick: 'Say both rows before anyone jumps. At the top, go just after they turn.' },
  ],
  *bot(b, g) {
    const V = g.s.vars;
    for (let f = 0; f < 3; f++) for (const who of ['pom', 'wick'] as Who[]) {
      const lv = () => { const y = g.s[who].y; return y < 7 ? 3 : y < 11.5 ? 2 : y < 16 ? 1 : 0; };
      for (let go = 0; go < 6 && lv() <= f; go++) {
      if (who === 'pom') yield* b.voice(1);
      yield* b.until(() => slabs(g, f).every(e => !V.tuck[f] && Math.abs(e.x - LEFT[f] - e.spot * PITCH) < .01 && !e.drop && !e.jolt), 12, 'for slabs to settle');
      const pick = (r: number): Ent => slabs(g, f).find(e => e.r === r && !e.cracked && !e.icy)!;
      const c = (e: Ent) => e.x + SLAB / 2;
      yield* b.walk(who, c(pick(0)));
      if (f === 2) { yield* b.until(() => V.beat < 1 && V.beat > .85, BEAT * g.ease + 2, 'for a turn'); yield* b.walk(who, c(pick(0)), { eps: .2 }); }
      const A = pick(0), B = pick(1), d = Math.sign(c(B) - c(A));
      yield* b.leap(who, c(A) + d * .02 + .01, { glide: false });
      if (d) yield* b.walk(who, c(A) + d * .85, { eps: .1, hop: false });
      yield* b.leap(who, d ? c(B) - d * .5 : c(B) + .01, { glide: false });
      yield* b.leap(who, g.s[who].x + .02, { glide: false });
      }
    }
    yield* b.leave();
  },
};
/** The whole flight turns about: left goes right. Riders come too. */
function flip(g: Game, f: number) { for (const e of slabs(g, f)) e.spot = 2 - e.spot; g.s.vars.flips[f]++; g.fx('scrape', LEFT[f] + 3.8, rowY(f, 0), 'pom'); g.fx('whoosh', LEFT[f] + 3.8, rowY(f, 0), 'wick'); }
/** Somebody slipped. The flight huddles, giggles, and comes back with its rows swapped, or mirrored, by turns. */
function muddle(g: Game, f: number) {
  const V = g.s.vars, n = V.slips++;
  V.tuck[f] = 2.2;
  for (const e of slabs(g, f)) { if (n % 2) e.spot = 2 - e.spot; else e.r = 1 - e.r; e.drop = 0; }
  if (f === 2) V.beat = 0;
  g.fx('giggle', LEFT[f] + 3.8, rowY(f, 0)); g.fx('scrape', LEFT[f] + 3.8, rowY(f, 0), 'pom'); g.fx('whoosh', LEFT[f] + 3.8, rowY(f, 0), 'wick');
}
export default room;
