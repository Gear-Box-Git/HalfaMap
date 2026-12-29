import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng, perm } from '../../core/rng.ts';
import { beamPick, carryStep, carryUse, cy, fetch, mid, villager, villagers } from './common.ts';

const LANES = [5.6, 8.6, 11.6], COLS = [45.6, 51.6, 57.6], DOCK = [39.25, 60.4], BOAT = 3;
const facts = (v: Variant) => {
  const p = new Rng(v.p * 37 + 2), w = new Rng(v.w * 53 + 9);
  return { one: perm(v.p % 6, 3).map(n => n + 1), two: perm((v.p * 5 + 2) % 6, 3).map(n => n + 3), marks: [v.w % 3 + 1, Math.floor(v.w / 3) % 3 + 2], iron: COLS.map(() => p.int(3)), net: COLS.map(() => w.int(3)) };
};
/** Two sets of scales. x: pan, lever, plate. y: floor and the ledge above. */
const S = [{ pan: 9.6, lever: 8.2, plate: 14, low: 12, top: 7, homes: [3.9, 5.3, 6.7] }, { pan: 28.6, lever: 26.8, plate: 32, low: 10.5, top: 6, homes: [21.6, 23.1, 24.6] }];

const room: RoomDef = {
  id: 'bell-3', place: 4, name: 'Counterweights', size: [69, 16], variants: [12, 12], minutes: 11,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, 12], [17, 7], [20.5, 10.5], [35, 6], [39, 17], [63.6, 9]]);
    b.spawn(2.6, 12, 1.4, 12).exit(66.4, 9);
    b.add('haze', 0, -.5, 69, 1.6);
    b.add('festoon', -1, 2, 22, 2.2, { n: 15, lit: 1 }); b.add('festoon', 21, 1.4, 18, 1.8, { n: 13, lit: 1 }); b.add('festoon', 39, .6, 30, 1.4, { n: 20, lit: 1 });
    S.forEach((s, k) => {
      b.add('pan', s.pan, s.low - .5, 2.6, .5, { id: 'pan' + k });
      b.add('tally', s.pan - .1, s.low - 3, 2.8, 1.1, { id: 't' + k, n: f.marks[k], needBeam: true });
      b.add('brassLever', s.lever - .3, s.low - 1.2, .6, 1.2, { id: 'l' + k, use: 'wick', throw: -.5, set: k });
      b.add('liftPlate', s.plate, s.low - .05, 3, .35, { id: 'up' + k, solid: 2, top: s.top });
      s.homes.forEach((x, i) => b.add('parcel', x - .55, s.low - 1, 1.1, 1, { id: `s${k}${i}`, hx: x - .55, hy: s.low - 1, weight: (k ? f.two : f.one)[i], wrap: i, use: 'pom', set: k, at: '' }));
    });
    [27.5, 29.9, 32.3].forEach((x, i) => b.add('skyLantern', x - .5, [4.6, 3.3, 4.6][i], 1, 1.1, { id: 'sky' + i, on: false, warm: 0, up: 0, tx: S[1].pan + .4 + i * .9, ty: S[1].low - .6, hue: ['coral', 'yellow', 'teal'][i] }));
    COLS.forEach((x, i) => {
      b.add('mistBank', x - .5, 0, 1, 15); b.add('mistIron', x - .4, LANES[f.iron[i]] - 2, .8, 1.9, { id: 'i' + i, hit: 0 }); b.add('garland', x - .4, LANES[f.net[i]] - 2, .8, 1.9, { id: 'n' + i, hit: 0, seed: i });
    });
    b.add('paperBoat', DOCK[0] + .1, 6, BOAT, .4, { id: 'boat', solid: 2, warm: 0, bump: 0 }); b.add('bowLamp', DOCK[0] + BOAT - .75, 3.75, .7, .9, { id: 'bow' }); b.add('ballast', DOCK[0] + .1, 4.6, .8, 1.4, { id: 'bal', use: 'pom' });
    villager(b, 18.6, 7, 6, 1.6, { id: 'a' }); villager(b, 37.6, 6, 4, 1.8, { id: 'b' }); villager(b, 64.6, 9, 3, 1.2, { id: 'c' }); villager(b, 68, 9, 8, 2, { id: 'd' });
    b.vars = { carry: '', ok: [0, 0], res: [null, null], far: false };
  },
  onUse(g, e, who) {
    const V = g.s.vars;
    if (who === 'pom') { if (V.carry || e.k === 'parcel') carryUse(g, e, 'parcel', c => {
      const pan = g.ent('pan' + c.set), n = load(g, c.set).length; if (V.ok[c.set] || n > 1 || Math.abs(g.s.pom.x - mid(pan)) > 1.9) return false;
      c.at = pan.id; c.x = pan.x + .15 + (load(g, c.set).some(o => o !== c && o.x < mid(pan)) ? 1.2 : 0); c.y = pan.y - c.h + .05; return true;
    }); return; }
    if (e.k === 'brassLever' && !V.ok[e.set] && !V.res[e.set]) {
      const k = e.set, d = weigh(g, k) - g.ent('t' + k).n; e.throw = .5; g.fx('clack', mid(e), e.y);
      if (d === 0) { V.ok[k] = 1; g.ent('pan' + k).ok = g.ent('t' + k).ok = g.ent('up' + k).ok = true; for (const c of load(g, k)) c.stuck = true; g.fx('chime', mid(g.ent('pan' + k)), g.ent('pan' + k).y); g.progress(); for (const n of ['a', 'b']) g.ent(n).joy = 3; }
      else { V.res[k] = { d, t: 0 }; g.fx(d > 0 ? 'boing' : 'creak', g.ent('up' + k).x, g.ent('up' + k).y); }
    }
  },
  update(g) {
    const s = g.s, V = s.vars; carryStep(g, 'parcel'); villagers(g);
    S.forEach((q, k) => {
      const up = g.ent('up' + k), R = V.res[k], lev = g.ent('l' + k), pan = g.ent('pan' + k);
      if (R) {                                              // too light: a tired little heave. Too heavy: whee!
        R.t += DT; const T = R.d > 0 ? 1.5 : 1.1, h = q.low - q.top, a = Math.sin(Math.min(1, R.t / T) * Math.PI) * (R.d > 0 ? h * .62 : .45);
        g.move(up, up.x, q.low - .05 - a); pan.dip = R.d > 0 ? Math.min(1, R.t * 3) * (1 - R.t / T) : 0;
        if (R.t >= T) { V.res[k] = null; pan.dip = 0; for (const c of load(g, k)) { c.back = 1; c.at = ''; g.fx('rustle', mid(c), c.y); } }
      } else if (V.ok[k]) {
        const wait = [s.pom, s.wick].filter(a => a.y > q.top + 1.2 && a.x > (k ? 20.5 : 0) && a.x < q.plate + 3.2 && !g.standing(a, up)).length;
        if (!wait) g.slide(up, up.x, q.top, 2.2); else if (!g.standing(s.pom, up) && !g.standing(s.wick, up)) g.slide(up, up.x, q.low - .05, 4);         // it waits for both
      }
      if (!R && !V.ok[k]) lev.throw += (-.5 - lev.throw) * .1;
    });
    const hit = beamPick(g, g.all('skyLantern'), .75);
    for (const l of g.all('skyLantern')) {
      if (V.ok[1]) { l.warm = 0; } else if (l === hit && !l.spent) { l.warm += DT / .55; if (l.warm >= 1) { l.on = !l.on; l.warm = 0; l.spent = true; g.fx('glow', mid(l), cy(l), 'wick'); g.progress(); } } else { l.warm = 0; if (l !== hit) l.spent = false; }
      l.up += ((l.on ? 1 : 0) - l.up) * .06;
    }
    sail(g);
  },
  answer: v => { const f = facts(v); return `${f.one.indexOf(f.marks[0])} / ${f.two.map(n => n - f.marks[1]).join(' ')} / ${COLS.map((_, i) => [0, 1, 2].filter(l => l !== f.iron[i] && l !== f.net[i]).join('')).join(' ')}`; },
  hints: [
    { pom: 'Hum close to the parcels. How many lumps are inside each one?', wick: 'Shine at the wooden sign by the scales. How many marks?' },
    { pom: 'Put the parcel that matches Wick\'s number on the scales. Wick pulls the lever.', wick: 'Each floating lantern you light lifts one lump off. Shine again to put it out.' },
    { pom: 'In the boat, hold the rope to sink. Call ahead to find the iron in the mist.', wick: 'In the boat, shine at the front lantern to rise. Tell Pom where the lantern nets hang.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, s = g.s;
    for (const k of [0, 1]) {
      const q = S[k], up = g.ent('up' + k), mark = g.ent('t' + k).n;
      if (k) yield* b.both(b.walk('pom', 22.4), b.walk('wick', 21.4));
      for (let i = 0; !V.ok[k]; i++) {
        if (i > 8) throw new Error('scales'); yield* b.until(() => !V.res[k], 4);
        if (load(g, k).length) { yield* b.walk('wick', q.lever, { eps: .2 }); yield* b.use('wick'); yield* b.wait(.3); yield* b.until(() => !V.res[k], 4); continue; }
        if (V.carry && +V.carry[1] !== k) yield* b.use('pom');
        const c = g.all('parcel').find(c => c.set === k && c.weight - mark >= 0 && c.weight - mark <= (k ? 3 : 0))!, lit = c.weight - mark;
        yield* fetch(b, g, c.id); yield* b.walk('pom', q.pan + 1.3, { eps: .2 }); yield* b.use('pom');
        if (k) { yield* b.walk('wick', 25.2, { eps: .2 }); yield* b.face('wick', 1); for (let i = 0; i < 3; i++) { const l = g.ent('sky' + i); if (l.on !== i < lit) { const w = !l.on; yield* b.wait(.1); yield* b.shineAt(mid(l), cy(l), 3, () => l.on === w); yield* b.wait(.1); } } }
        yield* b.walk('wick', q.lever, { eps: .2 }); yield* b.use('wick'); yield* b.wait(.3);
      }
      if (V.carry) yield* b.use('pom');
      yield* b.until(() => up.y > q.low - .1, 10, 'plate'); yield* b.both(b.walk('pom', q.plate + 2.2, { eps: .15 }), b.walk('wick', q.plate + 1, { eps: .15 })); yield* b.until(() => up.y < q.top + .02, 8, 'up');
      yield* b.both(b.walk('pom', q.plate + 4.6), b.walk('wick', q.plate + 3.8));
    }
    const boat = g.ent('boat'); yield* b.until(() => boat.x < DOCK[0] + .15, 40, 'boat');
    yield* b.both(b.walk('pom', DOCK[0] + .75, { eps: .12 }), b.walk('wick', DOCK[0] + 1.75, { eps: .12 })); yield* b.face('wick', 1);
    let want = 6;
    const helm = (n: number) => { const e = boat.y - n; b.release('pom'); b.release('wick'); if (e > .25) b.latch('wick', { sense: true, ax: .99, ay: .1 }); else if (e < -.25) b.latch('pom', { use: true }); };
    for (let i = 0; boat.x < DOCK[1] - .05; i++) {
      if (i > 60 * 200) throw new Error('boat lost'); const c = COLS.findIndex(x => boat.x < x + .5); want = c < 0 ? 9 : LANES[[0, 1, 2].find(l => g.ent('i' + c).y !== LANES[l] - 2 && g.ent('n' + c).y !== LANES[l] - 2)!]; helm(want); yield;
    }
    b.release('pom'); b.release('wick'); yield* b.until(() => Math.abs(boat.y - 9) < .05, 10, 'dock');
    yield* b.leave();
  },
};
const load = (g: Game, k: number): Ent[] => g.all('parcel').filter(c => c.at === 'pan' + k && !c.back);
const weigh = (g: Game, k: number) => load(g, k).reduce((n, c) => n + c.weight, 0) - (k ? g.all('skyLantern').filter(l => l.on).length : 0);
/** The paper boat drifts across by itself. Warmth lifts it, Pom's weight on the rope sinks it, and bumps only bounce. */
function sail(g: Game) {
  const s = g.s, V = s.vars, e = g.ent('boat'), bow = g.ent('bow'), bal = g.ent('bal'), pom = g.standing(s.pom, e), wick = g.standing(s.wick, e);
  bow.warm = beamPick(g, [bow], .7) ? 1 : Math.max(0, (bow.warm ?? 0) - DT * 3); e.warm = bow.warm; e.sink = g.holding('pom', bal) && pom; e.bump = Math.max(0, e.bump - DT);
  let x = e.x, y = e.y; const docked = x >= DOCK[1] - .001;
  if (V.far && docked) { y += Math.max(-2 * DT, Math.min(2 * DT, 9 - y)); if (!pom && !wick && (s.pom.x < 44 || s.wick.x < 44)) V.far = false; }
  else if (pom && wick) {
    x = Math.min(DOCK[1], x + (e.bump > 0 ? -2.6 * e.bump : .95 / Math.sqrt(g.ease)) * DT); x = Math.max(DOCK[0] + .1, x);
    if (x > 60) y += Math.max(-2 * DT, Math.min(2 * DT, 9 - y)); else if (x > DOCK[0] + .8) y += ((bow.warm > .8 ? -2.3 : 0) + (e.sink ? 2.3 : 0)) * DT; else y += Math.max(-2 * DT, Math.min(2 * DT, 6 - y));
    y = Math.max(5.1, Math.min(12.2, y));
    for (const o of [...g.all('mistIron'), ...g.all('garland')]) {
      o.hit = Math.max(0, o.hit - DT);
      if (e.bump <= 0 && x + BOAT > o.x && x < o.x + o.w && y - 2 < o.y + o.h && y + .3 > o.y) {
        if (x + BOAT > o.x + .5) { y = e.y; const up = y < o.y + 1; y += (up ? -1 : 1) * 2 * DT; }            // brushed from the side: slide along it
        else { e.bump = 1.1; o.hit = 1; g.fx('boing', o.x, cy(o)); g.fx(o.k === 'garland' ? 'rustle' : 'clack', o.x, cy(o)); g.fx('giggle', mid(e), e.y - 2); }
      }
    }
    if (x >= DOCK[1]) { V.far = true; g.progress(); for (const n of ['c', 'd']) g.ent(n).joy = 9; }
  } else { const d = DOCK[0] + .1 - x; x += Math.sign(d) * Math.min(Math.abs(d), 5 * DT); y += Math.max(-2 * DT, Math.min(2 * DT, 6 - y)); }
  g.move(e, x, y); bow.x = x + BOAT - .75; bow.y = y - 2.25; bal.x = x - .05; bal.y = y - 1.4;
  if (V.far && s.pom.x > 63.4 && s.wick.x > 63.4) g.solve();
}
export default room;
