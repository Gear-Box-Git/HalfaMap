import type { Ent, RoomDef, Variant, Who } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import type { Bot } from '../../core/bot.ts';
import { Rng } from '../../core/rng.ts';
import { ferry, fringe, pairing, pool, wetFeet } from './common.ts';

const SPOTS = 6, SX = 8.7, SD = 1.7, SW = 1.25;                       // stepping spots across the first water
const DECK = [4.4, 7.7, 11], DOCK = 24.5, LAND = 35;                    // three little streams, one above another
const RIDE0 = 40, FALL = 61.5, RIVER = 8.5, OX = (i: number) => 47.6 + i * 3.1, SPEED = 2.1;
const spotX = (i: number) => SX + i * SD + SW / 2;

/** Pom's: which spots have a stone, which streams hide a snag, where the river hides rocks. */
const pom = (p: number) => { const r = new Rng(p * 919 + 7), miss = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 1 + r.int(2)); return { stone: [0, 1, 2, 3, 4, 5].map(i => !miss.includes(i)), snag: r.shuffle([0, 1, 2]).slice(0, 1 + r.int(2)), rocks: r.shuffle([0, 1, 2, 3, 4]).slice(0, 2) }; };
/** Wick's: where the water whirls, which streams run the right way, where the river whirls. */
const wick = (w: number) => { const r = new Rng(w * 613 + 29); return { whirl: r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2), flow: r.shuffle([0, 1, 2]).slice(0, 1 + r.int(2)), eddies: r.shuffle([0, 1, 2, 3, 4]).slice(0, 2) }; };
function path(P: ReturnType<typeof pom>, W: ReturnType<typeof wick>) { return [0, 1, 2, 3, 4, 5].filter(i => P.stone[i] && !W.whirl.includes(i)); }
const lanes = (P: ReturnType<typeof pom>, W: ReturnType<typeof wick>) => [0, 1, 2].filter(i => W.flow.includes(i) && !P.snag.includes(i));
const valid = pairing(64, 64, pom, wick, (P, W) => {
  const s = [-1, ...path(P, W), SPOTS];
  return s.every((v, i) => !i || v - s[i - 1] <= 2) && W.whirl.some(i => P.stone[i]) && lanes(P, W).length === 1 && !P.rocks.some(i => W.eddies.includes(i));
});
const hops = (v: Variant) => [...pom(v.p).rocks, ...wick(v.w).eddies].sort();

const aboard = (g: Game, e: Ent) => (['pom', 'wick'] as Who[]).filter(w => g.standing(g.s[w], e));
function stepBoats(g: Game) {
  if (g.s.vars.mix && g.all('leafBoat').every(e => e.big || !e.go)) remix(g);
  for (const e of g.all('leafBoat')) if (!e.big) {
    const on = aboard(g, e), here = (['pom', 'wick'] as Who[]).filter(w => g.s[w].x < LAND - 1.5), home = DOCK + .15, end = LAND - e.w - .1;
    const full = on.length > 0 && here.every(w => on.includes(w));
    e.wob = Math.max(0, e.wob - DT);
    e.wait = full && !e.go ? e.wait + DT : 0;
    if (e.go === 1) {
      if (e.snag && e.x + e.w > e.snagX) { e.wob = 1; e.go = 2; g.fx('thud', e.snagX, e.y, 'pom'); g.fx('splash', e.snagX, e.y); for (const w of on) g.poof(g.s[w]); g.s.vars.mix = true; }
      else if (g.slide(e, end, e.y, 3.4)) { if (!on.length) { e.rest += DT; if (e.rest > 2) { e.go = 2; e.rest = 0; } } else { e.rest = 0; g.progress(); } }
    } else if (e.go === 2) { if (g.slide(e, home, e.y, 5)) e.go = 0; }
    else if (e.wait > .7) {
      if (e.flow > 0) { e.go = 1; e.rest = 0; g.fx('whoosh', e.x, e.y); }
      else if (e.wob <= 0) { e.wob = 1.6; e.wait = 0; g.s.vars.mix = true; g.fx('unsure', e.x + 1.5, e.y - .5); g.fx('splash', e.x + 1, e.y); g.fx('giggle', e.x + 1, e.y - 1); for (const w of on) g.poof(g.s[w]); }   // it backs into the dock and tips everyone out
    }
  }
}
/** A boat that went wrong stirs the water up: the three streams trade places, stones and all, so it is no use ticking them off. */
function remix(g: Game) {
  g.s.vars.mix = false;
  const boats = [0, 1, 2].map(i => g.ent('b' + i)), was = boats.map(b => [b.flow, b.snag]);
  boats.forEach((b, i) => { [b.flow, b.snag] = was[(i + 2) % 3]; });
  for (const q of g.all('brook')) q.flow = boats[q.seed].flow;
  for (const q of g.all('sunkStone')) if (q.lane !== undefined) { q.lane = (q.lane + 1) % 3; q.x = boats[q.lane].snagX; q.y = DECK[q.lane] + .15; }
  g.fx('whoosh', 29, 8, 'wick'); g.fx('drip', 29, 8, 'pom');
}
function stepRide(g: Game) {
  const V = g.s.vars, e = g.ent('raft'), s = g.s, both = ['pom', 'wick'] as Who[];
  e.wob = Math.max(0, e.wob - DT);
  for (const w of both) if (!s[w].ground && s[w].poof <= 0) V.air[w] = .75 * g.ease; else V.air[w] = Math.max(0, V.air[w] - DT);
  if (V.ride === 0) {
    V.wait = aboard(g, e).length === 2 ? V.wait + DT : 0;
    if (V.wait > .6) { V.ride = 1; g.progress(); g.fx('whoosh', e.x, e.y); }
    return;
  }
  if (V.ride === 2) {
    if (s.pom.x > 66.4 && s.wick.x > 66.4) g.solve();
    if (both.some(w => s[w].x < RIDE0) && both.every(w => s[w].poof <= 0) && !aboard(g, e).length && g.slide(e, RIDE0 + .55, RIVER, 9)) { V.ride = V.wait = V.k = V.hop = V.back = 0; }      // back at the start? The leaf comes to fetch them
    return;
  }
  let nx = e.x, ny = RIVER;
  if (V.back > 0) { V.back -= DT; nx = Math.max(RIDE0 + .55, nx - 4 * DT); }
  else nx += SPEED * (V.hop > 0 ? 1.5 : 1) * (g.o.relaxed ? .75 : 1) * DT * (nx + e.w / 2 > FALL ? 2.4 : 1);
  const next = V.obs[V.k];
  if (V.hop > 0) { V.hop -= DT; ny = RIVER - Math.sin(Math.max(0, V.hop) / .8 * Math.PI) * .9; if (V.hop <= 0) g.fx('splash', e.x + e.w, RIVER); }
  else if (next !== undefined && V.back <= 0 && nx + e.w > OX(next) - .5) {
    const ok = both.filter(w => V.air[w] > 0).length >= (g.o.solo ? 1 : 2), o = g.ent('o' + next);
    if (ok) { V.k++; V.hop = .8; g.progress(); g.fx('whoosh', nx + e.w, RIVER); }
    else { V.back = .85; e.wob = 1.2; o.bump = 1; g.fx(o.k === 'sunkStone' ? 'thud' : 'splash', OX(next), RIVER, 'both'); g.fx('giggle', e.x + 2, RIVER - 2); }
  }
  const mid = nx + e.w / 2 - FALL;                                     // over the little waterfall at the end
  if (mid > 0) ny = Math.min(11.5, RIVER + mid * mid * .55);
  if (nx >= 66.2 - e.w) { nx = 66.2 - e.w; ny = 11.5; V.ride = 2; g.fx('splash', nx + 2, 11.6); g.progress(); }
  ferry(g, e, nx, ny);
}

const room: RoomDef = {
  id: 'reed-2', place: 1, name: 'Under the Stream', size: [73, 16], variants: [64, 64], minutes: 7, keepsake: 3, valid,
  build(b, v) {
    const P = pom(v.p), W = wick(v.w);
    b.walls().ceil([[0, 2], [6, 1.5], [19, 1], [35, 1.5], [44, 1], [61, 1.5], [67, 3]]);
    b.floor([[0, 11], [8.5, 16], [19, 11], [24.5, 16], [35, 11], [36.5, 10], [38, 8.5], [40.5, 16], [66, 11.5]]);
    b.rock(24.5, 5, 10.5, .5).rock(24.5, 8, 10.5, .5).rock(40.5, 10.5, 20.5, 5.5);
    b.spawn(3.2, 11, 1.8, 11).exit(70, 11.5);
    pool(b, 8.5, 11.05, 10.5, { still: true }); pool(b, 24.5, 11.2, 10.5); pool(b, 40.5, 8.75, 20.6, { fast: true }); pool(b, 61, 11.75, 5);
    b.add('spill', 60.6, 8.7, 1.3, 3.3);
    for (let i = 0; i < SPOTS; i++) {
      if (P.stone[i]) b.add('sunkStone', SX + i * SD, 11.22, SW, .4, { id: 's' + i, solid: 2, deep: 1.6 });
      if (W.whirl.includes(i)) b.add('whirl', SX + i * SD - .2, 11, SW + .4, .4, { id: 'w' + i, needBeam: true });
    }
    b.add('ledge', 19.2, 9.35, 1.6, .4, { solid: 2 }); b.add('ledge', 19.2, 6.05, 1.6, .4, { solid: 2 }); b.add('ledge', 16.2, 5, 1.5, .4, { solid: 2 });
    b.keepsake(16.95, 5, 'pom', 3);
    for (let i = 0; i < 3; i++) {
      if (i < 2) b.add('ledge', 21.6, DECK[i], 2.9, .4, { solid: 2 });
      const flow = W.flow.includes(i) ? 1 : -1, snagX = 30 + ((i * 7 + v.p) % 3) * .9;
      b.add('brook', DOCK, DECK[i] + .15, LAND - DOCK, .5, { flow, seed: i });
      if (P.snag.includes(i)) b.add('sunkStone', snagX, DECK[i] + .15, .9, .5, { id: 'snag' + i, deep: .45, lane: i });
      b.add('leafBoat', DOCK + .15, DECK[i], 3, .3, { id: 'b' + i, solid: 2, flow, snag: P.snag.includes(i), snagX, go: 0, wait: 0, wob: 0, rest: 0, big: false });
    }
    b.add('leafBoat', RIDE0 + .55, RIVER, 4.2, .35, { id: 'raft', solid: 2, big: true, wob: 0 });
    for (const i of P.rocks) b.add('sunkStone', OX(i), RIVER + .05, 1.1, .5, { id: 'o' + i, deep: 1.4, bump: 0 });
    for (const i of W.eddies) b.add('whirl', OX(i) - .2, RIVER + .1, 1.7, .4, { id: 'o' + i, needBeam: true, bump: 0 });
    fringe(b, .5, 11, 5.5, 5, 21); fringe(b, 36.6, 10, 1.4, 3, 22); fringe(b, 66.6, 11.5, 6, 4, 23);
    fringe(b, -1, 16.4, 8.5, 3.6, 24, true); fringe(b, 19.6, 16.4, 4, 3.2, 25, true); fringe(b, 35, 16.4, 4.6, 3.4, 26, true); fringe(b, 66.6, 16.4, 6.6, 3.4, 27, true);
    b.vars = { ride: 0, wait: 0, k: 0, hop: 0, back: 0, obs: hops(v), air: { pom: 0, wick: 0 }, spin: { pom: 0, wick: 0 }, far: false, mix: false };
  },
  update(g) {
    const V = g.s.vars;
    for (const e of g.s.ents) if (e.bump) e.bump = Math.max(0, e.bump - DT);
    stepBoats(g);
    for (const w of ['pom', 'wick'] as const) {
      const a = g.s[w], e = a.on.startsWith('s') ? g.s.ents.find(q => q.id === 'w' + a.on.slice(1)) ?? null : null;
      V.spin[w] = e && a.poof <= 0 ? V.spin[w] + DT : 0;
      if (V.spin[w] > .3) { e!.lit = 2; g.fx('whoosh', a.x, a.y); g.fx('giggle', a.x, a.y - 1); g.poof(a); }
    }
    if (!V.far && g.s.pom.x > 19.2 && g.s.wick.x > 19.2) { V.far = true; g.progress(); }
    stepRide(g); wetFeet(g);
  },
  answer: v => { const P = pom(v.p), W = wick(v.w); return `step ${path(P, W).join('')} stream ${lanes(P, W)[0]} hop ${hops(v).join('')}`; },
  hints: [
    { pom: 'Call at the dark water. Something is hiding under it.', wick: 'Shine down at the water. Are there petals going round and round?' },
    { pom: 'Tell Wick where the stones are. In the little streams, a stone stops a boat.', wick: 'Whirling water spins you off. In the little streams, watch which way the petals float.' },
    { pom: 'Pick the stream with no stone that also runs to the right. If a boat tips you out, the streams change: call again. On the big leaf, call ahead and shout "hop!" for stones.', wick: 'Pick the stream that runs to the right with no stone. On the big leaf, shine ahead and shout "hop!" for whirls.' },
  ],
  *bot(b, g) {
    const P = pom(g.v.p), W = wick(g.v.w), safe = path(P, W), lane = () => { const e = [0, 1, 2].map(i => g.ent('b' + i)); return e.findIndex(q => q.flow > 0 && !q.snag); };
    if (g.s.pom.x < 19 || g.s.wick.x < 19) {
      if (g.s.pom.x < 8) { yield* b.walk('pom', 7.4); yield* b.voice(1); }
      if (g.s.wick.x < 8) { yield* b.walk('wick', 6.4); yield* b.face('wick', 1); yield* b.shineAt(12, 11, 1); }
      for (const who of ['pom', 'wick'] as const) for (let n = 0; n < 8 && g.s[who].x < 19; n++) {
        yield* b.until(() => g.s[who].poof <= 0, 5); yield* b.walk(who, 8.4, { hop: false, eps: .08 });
        for (const i of [...safe, 99]) { yield* b.leap(who, i === 99 ? 19.8 : spotX(i), { glide: false }); if (g.s[who].poof > 0) break; if (i !== 99) yield* b.walk(who, spotX(i) + .5, { eps: .08, hop: false }); }
      }
    }
    for (let n = 0; n < 6 && (g.s.pom.x < 35 || g.s.wick.x < 35); n++) { yield* b.until(() => !g.s.vars.mix, 10); yield* sail(b, g, lane()); }
    if (g.s.vars.ride < 2) yield* board(b, g);
    for (let i = 0; g.s.vars.ride < 2; i++) {
      if (i > 60 * 90) throw new Error('ride never ended');
      const r = g.ent('raft'), o = g.s.vars.obs[g.s.vars.k], near = o !== undefined && g.s.vars.back <= 0 && r.x + r.w > OX(o) - 1.3;
      if (near) b.pom.jump = b.wick.jump = true;
      else { if (i % 130 < 40) b.pom.sense = true; b.wick.sense = true; b.wick.ax = .8; b.wick.ay = .35; }
      yield;
    }
    yield* b.wait(.3); yield* b.leave();
  },
};
function* climbTo(b: Bot, g: Game, who: Who, lane: number): Generator<void, void, void> {
  yield* b.until(() => g.s[who].poof <= 0 && g.s[who].ground, 6);
  const steps: [number, number][] = [[20, 9.35], [22.6, 7.7], [20, 6.05], [22.6, 4.4]];
  yield* b.walk(who, 21.2);
  for (const [x] of steps.slice(0, (2 - lane) * 2)) { yield* b.leap(who, x, { glide: false }); yield* b.walk(who, x < 21 ? 20.4 : 21.9, { hop: false }); }
}
function* sail(b: Bot, g: Game, lane: number): Generator<void, void, void> {
  const e = g.ent('b' + lane), left = (['pom', 'wick'] as const).filter(w => g.s[w].x < 35);
  for (const w of left) yield* climbTo(b, g, w, lane);
  yield* b.until(() => e.go === 0, 20);
  for (const w of left) yield* b.walk(w, e.x + (w === 'pom' ? 2 : 1), { max: 6 });
  for (let i = 0; i < 60 * 12 && e.x < LAND - 3.3; i++) yield;
  for (const w of left) if (g.s[w].x > 30) yield* b.walk(w, 35.8, { max: 6 });
}
function* board(b: Bot, g: Game): Generator<void, void, void> {
  const r = g.ent('raft');
  yield* b.both(b.walk('pom', 39.9), b.walk('wick', 39.3));
  yield* b.both(b.walk('pom', r.x + 2.9), b.walk('wick', r.x + 1.4));
  yield* b.until(() => g.s.vars.ride > 0, 5);
}
export default room;
