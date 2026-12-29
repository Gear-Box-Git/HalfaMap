import type { Actor, Ent, RoomDef, Variant, Who } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import type { Bot } from '../../core/bot.ts';
import { Rng, perm } from '../../core/rng.ts';
import { cool } from './kit.ts';

/**
 * Three shafts of lifts. `a` lifts wait at the bottom, `b` lifts at the gallery, joined in hidden pairs (Pom's secret).
 * Each carries painted weights (Wick's). With somebody on both ends the heavier end sinks and the other friend rises.
 */
const LOW = 13, HIGH = 7, REST = 12.88, W = 1.5, GAP = 2.5;
interface Shaft { x: number; order: string; crate?: number; end: number; hatch?: number }
const SHAFTS: Shaft[] = [{ x: 6, order: 'ababab', end: 20 }, { x: 30.5, order: 'baabba', end: 44.5, hatch: 27 }, { x: 57.5, order: 'bbbaaa', end: 71.5, hatch: 52, crate: 55.3 }];
const spots = (S: Shaft, k: string) => [...S.order].flatMap((c, i) => c === k ? [S.x + i * GAP] : []);
/** Does a pair with these weights lift the friend waiting below? In the last shaft a crate (2) stands in for Pom (1). */
const rises = (a: number, b: number, i: number) => i === 2 ? b + 2 > a + 1 : b > a;
const PERMS = [0, 1, 2, 3, 4, 5].map(n => perm(n, 3));
const works = (w: number[], m: number[], i: number) => [0, 1, 2].filter(k => rises(w[k], w[3 + m[k]], i));
/** Weights that Wick cannot solve alone: which pair works really depends on how they are joined. */
const GOOD = [0, 1, 2].map(i => Array.from({ length: 729 }, (_, n) => Array.from({ length: 6 }, (_, k) => 1 + Math.floor(n / 3 ** k) % 3)).filter(w => {
  const all = PERMS.map(m => works(w, m, i)); return all.filter(s => s.length === 1).length >= 3 && new Set(PERMS.flatMap((m, j) => all[j].length === 1 ? [all[j][0] + '' + m[all[j][0]]] : [])).size >= 3;
}));
const joins = (p: number) => [PERMS[p % 6], PERMS[(p * 5 + 2 + Math.floor(p / 6)) % 6], PERMS[(p + 3 + Math.floor(p / 6) * 2) % 6]];
const weights = (w: number) => { const r = new Rng(w * 47 + 13); return GOOD.map(l => r.pick(l)); };

const room: RoomDef = {
  id: 'mirror-5', place: 2, name: 'Linked Lifts', size: [79, 16], variants: [12, 30], minutes: 9, keepsake: 8,
  valid: v => { const j = joins(v.p); return weights(v.w).every((w, i) => works(w, j[i], i).length === 1); },
  build(b, v) {
    const j = joins(v.p), w = weights(v.w);
    b.walls().floor([[0, LOW]]).ceil([[0, 3]]); b.climbRock(.5, HIGH, 2.5, 6);
    SHAFTS.forEach((S, i) => {
      b.rock(S.x - 1, HIGH, 1, 1); for (let k = 0; k < 5; k++) b.rock(S.x + k * GAP + W, HIGH, 1, 1);
      b.rock(S.end, HIGH, i === 2 ? 8 : 3, 9);
      if (S.hatch) { b.rock(S.hatch - 1, 0, 3.5, 10).carve(S.hatch, 5.5, W, 4.5).carve(S.hatch + W, 5.5, 1, 1.5); b.add('dumbwaiter', S.hatch, LOW - .1, W, .3, { id: 'hatch' + i, solid: 2, t: 0, up: false }); }
      if (i === 2) b.rock(S.x - 3, HIGH, 3, 1);
      b.add('brassWheel', S.x + 1.4, 8.4, 4.4, 4.4, { spin: .1, teeth: 14 }); b.add('brassWheel', S.x + 5.6, 9.6, 2.6, 2.6, { spin: -.17, teeth: 8 }); b.add('brassWheel', S.x + 9, 3.2, 3.6, 3.6, { spin: -.1, teeth: 12 });
      const lift = (k: 'a' | 'b', n: number, x: number, pips: number) => {
        b.add('chainLift', x, k === 'a' ? REST : HIGH, W, .4, { id: `${k}${i}${n}`, solid: i === 2 && k === 'b' ? 1 : 2, roof: 3, shake: 0, go: false, odd: 0, flap: 0 });
        b.add('weightPlaque', x + .2, 0, 1.1, 1.1, { id: `q${k}${i}${n}`, needBeam: true, pips, clean: false, of: `${k}${i}${n}` });
      };
      spots(S, 'a').forEach((x, n) => lift('a', n, x, w[i][n])); spots(S, 'b').forEach((x, n) => lift('b', n, x, w[i][3 + n]));
      j[i].forEach((m, n) => b.add('chainRun', 0, 0, 0, 0, { id: `c${i}${n}`, a: `a${i}${n}`, b: `b${i}${m}`, run: .5 + n * .8, sing: 0, groan: false, load: '', idle: 0, creak: 0, up: 0 }));
      if (S.crate) b.add('glassCrate', S.crate, HIGH - 1.1, 1.1, 1.1, { id: 'crate', solid: 1, push: true, hx: S.crate, hy: HIGH - 1.1, lost: 0 });
    });
    b.spawn(5.4, LOW, 4, LOW).exit(75.6, HIGH);
    b.keepsake(43.6, LOW, 'pom', 8);
    b.vars = { join: j, fit: w.map((x, i) => works(x, j[i], i)[0]), past: 0 };
  },
  update(g) {
    for (const q of g.all('weightPlaque')) { const e = g.ent(q.of); q.y = e.y - 3.1; if (((q.lit ?? 0) > 2.9 || (e.lit ?? 0) > 2.9) && !q.clean) { q.clean = true; g.fx('glow', q.x + .5, q.y + .5, 'wick'); } }
    for (const S of [1, 2]) hatch(g, g.ent('hatch' + S));
    const c = g.ent('crate');
    for (let i = 0; i < 3; i++) for (let n = 0; n < 3; n++) pair(g, g.ent(`c${i}${n}`), c);
    for (let i = 0; i < 3; i++) strangers(g, i, c);
    // the crate finds its own way home when it has fallen or been forgotten
    const away = Math.abs(c.x - c.hx) > .1 || c.y > c.hy + .1, busy = g.all('chainRun').some(r => r.up > 0 && r.load === 'ab');
    c.lost = away && !busy && (c.y > HIGH || Math.abs(g.s.pom.x - c.x) > 5) ? c.lost + DT : 0;
    if (c.lost > 3) { g.fx('poof', c.x + .5, c.y + .5); c.x = c.hx; c.y = c.hy; c.vy = 0; c.lost = 0; }
    const V = g.s.vars, both = Math.min(g.s.pom.x, g.s.wick.x);
    if (V.past < 3 && both > SHAFTS[V.past].end && g.s.pom.y < HIGH + .2 && g.s.wick.y < HIGH + .2) { V.past++; g.progress(); g.fx('chime', g.s.pom.x, g.s.pom.y - 2, 'both'); if (V.past === 3) g.solve(); }
  },
  answer: v => { const j = joins(v.p), w = weights(v.w); return w.map((x, i) => { const k = works(x, j[i], i)[0]; return `a${k + 1}-b${j[i][k] + 1}`; }).join(' '); },
  hints: [
    { pom: 'Call out. Chains run through the rock above. Which lifts do they join?', wick: 'Wipe the dusty plates with light. The dots are weights.' },
    { pom: 'A lift only moves with someone on both ends. Follow a chain and tell Wick which two go together.', wick: 'The heavier end sinks. Tell Pom how many dots each lift has. Two lifts with no chain between them just get cross.' },
    { pom: 'Whoever wants to go up needs the lighter end. In the last shaft, let the crate be your weight.', wick: 'The friend above needs more dots than the friend below. The crate is worth two dots, a friend one.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, up = (who: Who) => g.s[who].y < HIGH + .1;
    for (let i = V.past; i < 3; i++) {
      const S = SHAFTS[i], n: number = V.fit[i], a = g.ent(`a${i}${n}`), t = g.ent(`b${i}${V.join[i][n]}`), top: Who = i ? 'pom' : 'wick', low: Who = i ? 'wick' : 'pom', mid = (e: Ent) => e.x + W / 2;
      if (i) { yield* b.both(b.walk('pom', S.hatch! - 1.6), b.walk('wick', S.hatch! - 2.6)); }
      yield* b.voice(1);
      for (const e of [a, t]) if (!g.ent('q' + e.id).clean) { yield* b.face('wick', mid(e) < g.s.wick.x ? -1 : 1); yield* b.shineAt(mid(e), e.y + .2, .5); }
      function* ascend() { if (up(top)) return; if (i) yield* ride(b, g, S.hatch! + W / 2, S.hatch! + 2.4); else { yield* b.walk('wick', 3.4); yield* b.climb(HIGH, -1); } }
      yield* b.walk(low, mid(a), { eps: .1 });
      yield* ascend();
      if (i === 2) {
        const c = g.ent('crate'); yield* b.until(() => Math.abs(c.x - c.hx) < .1 && c.y < HIGH, 12, 'for the crate');
        for (let k = 0; a.y > HIGH + .1; k++) { if (k > 3000) throw new Error('mirror-5 crate never landed ' + b.where()); if (c.x + .55 < t.x + W / 2 - .3) b.pom.mx = .8; yield; }
      } else { yield* along(b, g, top, S, mid(t)); yield* b.until(() => a.y < HIGH + .05, 15, 'for the lift'); }
      yield* along(b, g, low, S, S.end + 1.4);
      if (i < 2) yield* ascend();
      yield* along(b, g, top, S, S.end + .7);
      yield* b.wait(.1);
    }
    yield* b.leave();
  },
};
/** Take the little hatch lift. */
function* ride(b: Bot, g: Game, x: number, out: number) {
  yield* b.walk('pom', x, { eps: .1 }); yield* b.until(() => g.s.pom.y < HIGH + .05, 20, 'for the hatch'); yield* b.walk('pom', out);
}
/** Cross a gallery, hopping the holes whose lifts are down. */
function* along(b: Bot, g: Game, who: Who, S: Shaft, x: number) {
  if (who === 'wick' && g.s.wick.x < 4) yield* b.leap('wick', 5.5);
  const lifts = g.all('chainLift').filter(e => e.x >= S.x && e.x < S.end).sort((p, q) => p.x - q.x), dir = Math.sign(x - g.s[who].x);
  for (const e of dir > 0 ? lifts : lifts.reverse()) {
    const m = e.x + W / 2; if ((m - g.s[who].x) * dir < .5 || (x - m) * dir < .5) continue;
    yield* b.walk(who, m - dir * (W / 2 + .4), { eps: .1 });
    if (e.y > HIGH + .1) yield* b.leap(who, m + dir * (W / 2 + .5), { glide: false }); else yield* b.walk(who, m + dir * (W / 2 + .4));
  }
  yield* b.walk(who, x, { eps: .1 });
}
/** Pom's own way up: a box that trundles between floors, too low for Wick to get out of. */
function hatch(g: Game, e: Ent) {
  if (g.s.wick.on === e.id) { if (e.t > 1.6) { e.t = .6; g.fx('creak', e.x, e.y, 'both'); } if (!e.up) { e.t += DT; return; } }      // Wick is too tall for it
  e.t += DT; if (e.t < 1.6) return;
  if (g.slide(e, e.x, e.up ? LOW - .1 : HIGH, 2.4)) { e.up = !e.up; e.t = 0; g.fx('clack', e.x, e.y, 'pom'); }
}
/**
 * Two lifts that are not joined, with somebody waiting hopefully on each: the upper one loses patience, opens its floor
 * and lets them drop. So it pays to ask which chain goes where before walking out along the gallery.
 */
function strangers(g: Game, i: number, crate: Ent) {
  const P = [g.s.pom, g.s.wick], low = [0, 1, 2].find(n => P.some(p => on(g, p, g.ent(`a${i}${n}`))));
  for (let n = 0; n < 3; n++) {
    const b = g.ent(`b${i}${n}`), r = g.all('chainRun').find(c => c.b === b.id)!;
    if (b.flap > 0) { b.flap = cool(b.flap); if (b.flap <= 0) { if (P.some(p => g.touching(p, b))) b.flap = .1; else { b.solid = i === 2 ? 1 : 2; g.fx('clack', b.x, b.y, 'both'); } } continue; }
    const box = i === 2 && Math.abs(crate.x + .55 - b.x - W / 2) < .55 && Math.abs(crate.y + crate.h - b.y) < .1;
    if (low === undefined || r.a === `a${i}${low}` || r.up > 0 || !(box || P.some(p => on(g, p, b)))) { b.odd = 0; continue; }
    b.odd += DT; if (b.odd > .5) b.shake = .5;
    if (b.odd > 1.3 * g.ease) { b.odd = 0; b.flap = 1.1; b.solid = 0; r.sing = 1.4; r.groan = true; g.fx('whoosh', b.x + .7, b.y, 'both'); g.fx('giggle', b.x + .7, b.y, 'both'); }
  }
}
const on = (g: Game, a: Actor, e: Ent) => a.poof <= 0 && a.on === e.id;
function pair(g: Game, r: Ent, crate: Ent) {
  const a = g.ent(r.a), b = g.ent(r.b), P = [g.s.pom, g.s.wick], box = Math.abs(crate.x + crate.w / 2 - b.x - W / 2) < .55 && Math.abs(crate.y + crate.h - b.y) < .1;
  const la = P.filter(p => on(g, p, a)).length, lb = P.filter(p => on(g, p, b)).length + (box ? 2 : 0), was = r.load;
  r.sing = cool(r.sing); a.shake = cool(a.shake); b.shake = cool(b.shake); r.load = (la ? 'a' : '') + (lb ? 'b' : ''); a.go = b.go = false;
  if (r.load.length === 1 && r.load !== was && r.up === 0) { r.sing = 1.6; r.groan = false; g.fx('clack', b.x, b.y, 'pom'); }
  if (r.load === 'ab') {
    r.idle = 0;
    const d = g.ent('q' + r.b).pips + lb - g.ent('q' + r.a).pips - la;
    if (d <= 0 && r.up === 0) { if ((r.creak += DT) > .4) { r.creak = -1; r.sing = 1.2; r.groan = true; a.shake = b.shake = 1; g.fx('creak', b.x, b.y, 'both'); } return; }
    if (r.up >= 1) return;
    let set = true;                                                      // ease riders clear of the shaft walls first
    for (const [who, e] of [[P[0], a], [P[1], a], [P[0], b], [P[1], b]] as const) if (on(g, who, e)) { const o = who.x - e.x - W / 2; if (Math.abs(o) > .28) { who.x -= Math.sign(o) * 1.6 * DT; set = false; } }
    if (box) { const o = crate.x + crate.w / 2 - b.x - W / 2; if (Math.abs(o) > .1) { crate.x -= Math.sign(o) * 1.2 * DT; set = false; } }
    if (!set) return;
    if (r.up === 0) { g.progress(); g.fx('open', b.x + .75, b.y, 'both'); }
    r.up = Math.min(1, r.up + DT * 2.6 / (REST - HIGH)); r.sing = .3; r.groan = false; a.go = b.go = true;
    if (g.s.tick % 14 === 0) g.fx('clack', b.x + .7, b.y, 'pom');
  } else {
    if (r.up === 0 || r.load) return;
    if ((r.idle += DT) < 1.4) return;
    r.up = Math.max(0, r.up - DT * 2.6 / (REST - HIGH));
  }
  const f = r.up * r.up * (3 - 2 * r.up);
  g.move(a, a.x, REST + (HIGH - REST) * f); g.move(b, b.x, HIGH + (REST - HIGH) * f);
}
export default room;

