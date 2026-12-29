import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';
import { beamPick, carryStep, carryUse, cy, fetch, mid, villager, villagers } from './common.ts';
import { buildFlame, carryFlame, flameFacts, stepFlame, useFlame } from './flame.ts';

/**
 * Five lanterns have to move so that the bell can swing. Each asks for something the friends learned on the way:
 * notes and a crank (the Rim), weights (this place), a mirror and a beam (the Mirror Works),
 * a blink in time (the Reeds) and a very quiet pull (the Den). Then the bell breathes, and there is a flame to carry.
 */
const ROWS = [8.1, 5.8, 3.5], LOW = 9.9, AX = 9.6, MIRRORS = [30.6, 35, 39.4], POSTS = [28, 33.2, 41.6], KNOTS = [45.6, 48, 50.4], BX = 60.4;
const facts = (v: Variant) => ({
  row: v.p % 3, weights: perm((v.p * 5 + 2) % 6, 3).map(n => n + 1), mirror: Math.floor(v.p / 3) % 3, strong: (v.p + Math.floor(v.p / 6)) % 4,
  way: v.w % 3, mark: Math.floor(v.w / 3) % 3 + 3, post: (v.w + Math.floor(v.w / 3)) % 3, hues: perm((v.w * 7 + 1) % 6, 3), knot: (Math.floor(v.w / 6) + v.w) % 3,
});
const room: RoomDef = {
  id: 'bell-5', place: 4, name: 'Hang the Lanterns', size: [96, 16], variants: [18, 18], minutes: 12,
  build(b, v) {
    const f = facts(v); b.walls().floor([[0, 12]]); b.spawn(3, 12, 1.8, 12).exit(93.4, 12);
    b.add('haze', 0, -.5, 96, 1.6); b.add('valley', 0, 6, 70, 6, { id: 'val', n: 0 });
    b.add('greatBell', 29.6, .35, 10.8, 6.2, { id: 'bell', rail: 6.95, a: 0, warm: 0, ropes: [[AX, 3, -.44], [24.2, 5, -.3], [35, 9, -.05], [48, 4.4, .3], [BX, 6, .44]].map(([x, y, f]) => ({ x, y, f, on: 1 })) });
    // 1: crank it up, sing it round
    b.add('threeWays', 6.4, 8.4, 6.4, 3.6, { id: 'ways', dark: f.way }); b.add('swingArm', AX - .2, 2.4, .4, 9.6, { id: 'arm', ly: LOW, dir: 0 });
    ROWS.forEach((y, i) => b.add('oldHook', AX, y - .1, .9, .6, { id: 'h' + i, creaky: i !== f.row })); b.add('winch', 4.6, 10.8, 1.1, 1.2, { id: 'win', use: 'wick', turn: 0 }); b.add('hangLantern', AX - .5, LOW, 1, 1.6, { id: 'L0', hue: 'coral', on: 0 });
    // 2: weigh it
    [15.4, 16.8, 18.2].forEach((x, i) => b.add('parcel', x - .55, 11, 1.1, 1, { id: 's' + i, hx: x - .55, hy: 11, weight: f.weights[i], wrap: i, use: 'pom', at: '' }));
    b.add('tally', 21, 8.9, 2.8, 1.1, { id: 'tal', n: f.mark, needBeam: true }); b.add('pan', 21.1, 11.5, 2.6, .5, { id: 'pan' }); b.add('brassLever', 19.6, 10.8, .6, 1.2, { id: 'lev', use: 'wick', throw: -.5 }); b.add('hangLantern', 24.4, 9, 1, 1.6, { id: 'L1', hue: 'teal', on: 0 });
    // 3: three mirrors, one of them there
    MIRRORS.forEach((x, i) => b.add('hangMirror', x - .9, 7.5, 1.8, .4, { id: 'm' + i, real: i === f.mirror, notch: 1, ang: 0 })); POSTS.forEach((x, i) => b.add('lampPost', x - .5, 9.3, 1, 2.7, { id: 'o' + i, way: i === f.post, on: 0, warm: 0 }));
    // 4: the right knot, then the right moment
    KNOTS.forEach((x, i) => b.add('tiedKnot', x - .4, 10, .8, .8, { id: 'k' + i, hue: HUES[f.hues[i]], loose: 0, use: 'pom', i })); b.add('clockPost', 52.4, 9.2, 1.2, 2.8, { id: 'clk', on: 0, beat: 0, strong: false }); b.add('hangLantern', 47.5, 5.2, 1, 1.6, { id: 'L3', hue: HUES[f.hues[f.knot]], on: 0 });
    // 5: hush
    b.add('pullRope', 57, 9.2, .4, 1.6, { id: 'ra', use: 'both' }); b.add('pullRope', 63.4, 9.2, .4, 1.6, { id: 'rb', use: 'both' }); b.add('napBasket', BX - 1.4, 10.4, 2.8, 1.1, { id: 'nap', snort: 0, peek: 0, woke: 0, on: 0 }); b.add('hangLantern', BX - .5, 11.3, 1, 1.6, { id: 'L4', hue: 'yellow', on: 0 });
    villager(b, 25.8, 12, 4, 1.8, { id: 'a' }); villager(b, 54.6, 12, 2, 1.7, { id: 'b' }); villager(b, 65.2, 12, 6, 1.3, { id: 'c' });
    b.vars = { ...f, ...buildFlame(b, v), carry: '', done: [0, 0, 0, 0, 0], rest: 0, res: null, hold: 0, free: 0, calm: 0, busy: 0, locked: true };
  },
  onNote(g, n) {
    const V = g.s.vars, x = g.s.pom.x;
    if (x < 15 && !V.done[0]) { V.dir = n - 2; V.rest = 0; g.fx('creak', AX, 6, 'pom'); }
    if (x > 25 && x < 45 && !V.done[2]) { for (const m of g.all('hangMirror')) m.notch = n - 1; g.fx('click', mid(g.ent('m' + V.mirror)), 7.6, 'pom'); g.fx('clack', 35, 7.6, 'wick'); }
  },
  onBlink(g) {
    const V = g.s.vars; if (V.done[3] || V.free <= 0 || Math.abs(g.s.wick.x - 48) > 8) return;
    const t = (g.time - V.strong + 400) % 4, late = t > 2 ? t - 4 : t;
    if (late > -.32 * g.ease && late < .65 * g.ease) hung(g, 3); else { g.ent('b').no = .8; g.ent('L3').tilt = .5; g.fx('giggle', 48, 6); }
  },
  onUse(g, e, who) {
    const V = g.s.vars; if (who === 'pom' && !V.carry && (e.k === 'emberPot' || e.k === 'duskLamp')) return useFlame(g, e);
    if (who === 'pom' && (V.carry || e.k === 'parcel')) return carryUse(g, e, 'parcel', c => {
      const n = load(g).length, pan = g.ent('pan'); if (V.done[1] || n > 1 || Math.abs(g.s.pom.x - mid(pan)) > 1.9) return false;
      c.at = 'pan'; c.x = pan.x + .15 + (load(g).some(o => o !== c && o.x < mid(pan)) ? 1.2 : 0); c.y = pan.y - c.h + .05; return true;
    });
    if (e.k === 'brassLever' && !V.done[1] && !V.res) {
      const d = load(g).reduce((n, c) => n + c.weight, 0) - V.mark; e.throw = .5; g.fx('clack', mid(e), e.y);
      if (!d) { hung(g, 1); g.ent('pan').ok = g.ent('tal').ok = true; for (const c of load(g)) c.stuck = true; } else { V.res = { d, t: 0 }; g.fx(d > 0 ? 'boing' : 'creak', 24.9, 9); }
    }
    if (e.k === 'tiedKnot' && who === 'pom' && !V.done[3] && V.free <= 0 && V.busy <= 0) {
      e.loose = 1.2; if (e.i === V.knot) { V.free = 14 * g.ease; g.progress(); g.fx('open', mid(e), cy(e)); } else { V.busy = 1.2; g.ent('b').no = 1.2; g.fx('boing', mid(e), cy(e)); }
    }
  },
  update(g) {
    const s = g.s, V = s.vars, p = s.pom, w = s.wick; carryStep(g, 'parcel'); villagers(g); V.busy = Math.max(0, V.busy - DT);
    for (let i = 0; i < 5; i++) if (i !== 2 && i !== 4) { const L = g.ent('L' + i); L.on = Math.min(1, L.on + (V.done[i] ? DT : 0)); L.tilt = (L.tilt ?? 0) * .95; }
    // 1
    const arm = g.ent('arm'), win = g.ent('win'), L0 = g.ent('L0'); arm.dir += ((V.dir ?? 0) - arm.dir) * .12;
    if (!V.done[0]) {
      if (V.slip) { arm.ly = Math.min(LOW, arm.ly + 9 * DT); if (arm.ly >= LOW) V.slip = false; }
      else if (g.holding('wick', win)) { win.turn += DT * 3; arm.ly -= 1.7 * DT; V.rest = 0; if (arm.ly < 2.9) { V.slip = true; g.fx('whoosh', AX, 4); } if (s.tick % 30 === 0) g.fx('creak', 5, 11, 'pom'); }
      else {
        const r = [LOW, ...ROWS].reduce((a, y) => Math.abs(y - arm.ly) < Math.abs(a - arm.ly) ? y : a); arm.ly += Math.sign(r - arm.ly) * Math.min(Math.abs(r - arm.ly), 1.4 * DT);
        const i = ROWS.indexOf(r); if (arm.ly === r && i >= 0 && (V.dir ?? 0) + 1 === V.way) { V.rest += DT; if (V.rest > .9) { if (i === V.row) { hung(g, 0); g.ent('ways').ok = true; } else { V.slip = true; V.rest = 0; g.fx('creak', AX, r, 'pom'); g.fx('boing', AX, r); } } } else V.rest = 0;
      }
    }
    L0.x = AX + arm.dir * 1.5 - .5; L0.y = arm.ly;
    // 2
    const lev = g.ent('lev'), L1 = g.ent('L1'), pan = g.ent('pan'); if (V.res) { V.res.t += DT; const d = V.res.d > 0; L1.y = 9 - Math.sin(Math.min(1, V.res.t / 1.2) * Math.PI) * (d ? 3.6 : .5); pan.dip = d ? 1 : 0; if (V.res.t > 1.2) { V.res = null; L1.y = 9; for (const c of load(g)) { c.back = 1; c.at = ''; g.fx('rustle', mid(c), c.y); } } }
    else if (V.done[1]) L1.y = Math.max(3.6, L1.y - 2.4 * DT); else lev.throw += (-.5 - lev.throw) * .1;
    // 3: the mirrors are kind, and turn to suit wherever Wick stands
    const [ex, ey] = g.eye(); let hot: Ent | null = null;
    for (const m of g.all('hangMirror')) { const x = mid(m), y = cy(m), t = g.ent('o' + m.notch), a = Math.hypot(x - ex, y - ey) || 1, d = Math.hypot(mid(t) - x, t.y + .6 - y) || 1; let u = Math.atan2((y - ey) / a + (t.y + .6 - y) / d, (x - ex) / a + (mid(t) - x) / d); while (u > Math.PI / 2) u -= Math.PI; while (u < -Math.PI / 2) u += Math.PI; m.ang += Math.max(-4 * DT, Math.min(4 * DT, u - m.ang)); if (m.real) m.mirror = Math.abs(u - m.ang) < .02 ? m.ang = u : m.ang; }
    if (!V.done[2]) hot = beamPick(g, g.all('lampPost').map(o => ({ ...o, h: 1.2 })), 1, 2);
    for (const o of g.all('lampPost')) { const h = hot?.id === o.id; if (!o.on || o.way) o.warm = Math.max(0, Math.min(1, o.warm + (h ? DT / 1.1 : -DT))); if (o.on && !o.way) { o.on = Math.max(0, o.on - DT); if (!o.on) g.fx('poof', mid(o), o.y); } if (o.warm >= 1 && !V.done[2]) { if (o.way) { o.on = 1; hung(g, 2); } else { o.on = 1; o.warm = 0; g.fx('squeak', mid(o), o.y); } } }
    // 4
    const clk = g.ent('clk'), beat = Math.floor(g.time); clk.beat = g.time - beat; clk.strong = beat % 4 === V.strong; clk.live = !V.done[3]; clk.on = V.done[3]; if (beat !== Math.floor(g.time - DT) && !V.done[3] && p.x > 42 && p.x < 58) g.fx(clk.strong ? 'thud' : 'click', 53, 10, 'pom');
    V.free = Math.max(0, V.free - DT); for (const k of g.all('tiedKnot')) k.loose = V.done[3] || (V.free > 0 && k.i === V.knot) ? 1 : Math.max(0, k.loose - DT); const L3 = g.ent('L3'); L3.y = 5.2 + (V.free > 0 ? 1 + Math.sin(g.time * 3) * .3 : V.done[3] ? -1.3 : 0); L3.x = 47.5 + (V.free > 0 ? Math.sin(g.time * 2.1) * .7 : 0);
    // 5: it stirs by ear for Pom, by eye for Wick
    const nap = g.ent('nap'), ropes = [g.ent('ra'), g.ent('rb')], pa = ropes.find(r => g.holding('pom', r)), wa = ropes.find(r => g.holding('wick', r)); for (const r of ropes) r.held = r === pa || r === wa;
    nap.woke = Math.max(0, nap.woke - DT); nap.on = V.done[4] ? Math.min(1, nap.on + DT) : 0;
    if (!V.done[4]) {
      const T = 3.7, n = Math.floor(g.time / T), t = g.time % T, stir = t > 2 && nap.y < 10.2, ear = new Rng(n + 3).next() > .5; nap.snort = stir && ear ? 1 : 0; nap.peek = stir && !ear ? 1 : 0;
      if (stir && t - DT <= 2) g.fx(ear ? 'snort' : 'glow', BX, nap.y, ear ? 'pom' : 'wick');
      if (stir && (pa || wa) && t > 2 + .95 * g.ease && nap.woke <= 0) { nap.woke = 1.6; V.drop = 2.2; g.fx('squeak', BX, nap.y); }
      if (V.drop > 0) { V.drop -= 3 * DT; nap.y = Math.min(10.4, nap.y + 3 * DT); }
      else if (nap.woke <= 0 && pa && wa && pa !== wa) { nap.y -= .95 * DT; if (s.tick % 60 === 0) g.fx('creak', BX, nap.y, 'pom'); if (s.tick % 120 === 0) g.progress(); if (nap.y <= 4.6) hung(g, 4); }
      else if (!pa && !wa && nap.y < 10.4 && !stir) nap.y += .12 * DT;
    }
    const L4 = g.ent('L4'); L4.y = nap.y + 1; L4.on = nap.on;
    // the bell remembers how to move
    const n = V.done.reduce((a: number, b: number) => a + b, 0), bell = g.ent('bell'); g.ent('val').n = n;
    V.amp = (V.amp ?? 0) + (n * .022 + (n === 5 ? .06 : 0) - (V.amp ?? 0)) * DT * .5; V.ph = (V.ph ?? 0) + DT * 1.15; bell.a = Math.sin(V.ph) * V.amp; bell.warm += (n / 5 - bell.warm) * DT; bell.ropes.forEach((r: any, i: number) => { if (V.done[i]) r.on = Math.max(0, r.on - DT * .8); });
    stepFlame(g, n === 5); V.part = n === 5 ? 1 : 0;
    if (n === 5 && V.lit === 3) { V.end = (V.end ?? 0) + DT; if (V.end > 2.5) { V.locked = false; g.solve(); for (const k of ['a', 'b', 'c']) g.ent(k).joy = 9; } }
  },
  answer: v => { const f = facts(v); return `hook ${f.row} way ${f.way} / ${f.weights.map((n, i) => 6 - n === f.mark ? i : '').join('')} / mirror ${f.mirror} lamp ${f.post} / knot ${f.knot} on ${f.strong} / lamps ${flameFacts(v).order.join('')} wind ${flameFacts(v).winds.join('')}`; },
  hints: [
    { pom: 'Every lantern that moves lets the bell swing a little more. Try them in any order.', wick: 'Look for the small neighbour with a dark lantern. That is the way to light.' },
    { pom: 'Tell Wick which hook does not creak, which mirror is really there, and when it goes CLUNK.', wick: 'Tell Pom which way is dark, how many marks are on the sign, and the colour of the lantern\'s knot.' },
    { pom: 'At the basket, both hold a rope. If you hear a snort, say stop and let go.', wick: 'At the basket, both hold a rope. If an eye opens, say stop and let go.' },
  ],
  later: g => [[
    { pom: 'Carry the little flame. You will hear the wind coming before it blows.', wick: 'Shine at the painted sign. It shows which lamp comes first.' },
    { pom: 'Stop when you hear the wind. Tell Wick which side it is on.', wick: 'Stand close to Pom, on the side the wind comes from. Your wings keep it off the flame.' },
    { pom: 'Say "left" or "right" as soon as you hear it. Walk while it is calm.', wick: 'Tell Pom the way to the next lamp on the sign, and stay near for the next gust.' },
  ]][(g.s.vars.part ?? 0) - 1] as any ?? null,
  *bot(b, g) {
    const V = g.s.vars, s = g.s;
    if (V.carry) yield* b.use('pom');
    if (!V.done[0]) {
      const arm = g.ent('arm'); yield* b.both(b.walk('wick', 4.4, { eps: .2 }), b.walk('pom', 7.4)); yield* b.sing(V.way + 1 as 1 | 2 | 3);
      for (let i = 0; !V.done[0]; i++) { if (i > 6) throw new Error('crank'); yield* b.until(() => !V.slip, 5); b.latch('wick', { use: true }); yield* b.until(() => Math.abs(arm.ly - ROWS[V.row]) < .1 || V.slip, 12); b.release('wick'); if (V.slip) continue; yield* b.until(() => V.done[0] || V.slip, 6); }
    }
    for (let i = 0; !V.done[1]; i++) {
      if (i > 9) throw new Error('scales'); yield* b.until(() => !V.res, 4);
      const want = (c: Ent) => 6 - c.weight !== V.mark, on = load(g), miss = g.all('parcel').filter(c => want(c) && !on.includes(c));
      if (miss.length && on.every(want)) { yield* fetch(b, g, miss[0].id); yield* b.walk('pom', 22.6, { eps: .2 }); yield* b.use('pom'); continue; }
      yield* b.walk('wick', 19.9, { eps: .2 }); yield* b.use('wick'); yield* b.wait(.3);
    }
    if (V.carry) yield* b.use('pom');
    if (!V.done[2]) { const m = g.ent('m' + V.mirror); yield* b.both(b.walk('wick', 26.8), b.walk('pom', 36)); yield* b.face('wick', 1); yield* b.sing(V.post + 1 as 1 | 2 | 3); yield* b.shineAt(mid(m), cy(m), 6, () => !!V.done[2]); }
    for (let i = 0; !V.done[3]; i++) {
      if (i > 5) throw new Error('knot'); yield* b.both(b.walk('pom', KNOTS[V.knot], { eps: .15 }), b.walk('wick', 49.5)); yield* b.until(() => V.busy <= 0, 3); if (V.free < 6) { yield* b.until(() => V.free <= 0, 60); yield* b.use('pom'); }
      yield* b.until(() => { const t = (g.time - V.strong + 400) % 4; return t > .03 && t < .3; }, 6); yield* b.blink(); yield* b.wait(.3);
    }
    if (!V.done[4]) {
      yield* b.both(b.walk('pom', 57.2, { eps: .15 }), b.walk('wick', 63.6, { eps: .15 })); const nap = g.ent('nap');
      for (let i = 0; !V.done[4]; i++) { if (i > 60 * 120) throw new Error('nap'); const go = !nap.snort && !nap.peek && nap.woke <= 0; b.latch('pom', { use: go }); b.latch('wick', { use: go }); yield; }
      b.release('pom'); b.release('wick');
    }
    yield* carryFlame(b, g); yield* b.until(() => s.solved, 10, 'swing'); yield* b.leave();
  },
};
const load = (g: Game): Ent[] => g.all('parcel').filter(c => c.at === 'pan' && !c.back);
function hung(g: Game, i: number) { const V = g.s.vars; if (V.done[i]) return; V.done[i] = 1; g.progress(); if (!i) for (const h of g.all('oldHook')) h.creaky = false; const x = [AX, 25, POSTS[V.post], 48, BX][i]; g.fx('chime', x, 6); g.fx('open', x, 6); for (const k of ['a', 'b', 'c']) g.ent(k).joy = Math.max(g.ent(k).joy, 2.5); }
export default room;
