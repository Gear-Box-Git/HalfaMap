import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';
import { bury, echoed, putBack } from './help.ts';

/**
 * A plank snaps and the friends are apart: Wick above, Pom below. Everything that blocks one is worked from the other's
 * tunnel, and only the one who is safe can tell what is about to happen to the one who is not.
 *   Pom hears: the pitch of Wick's levers and of the stone that blocks Pom; stone teeth stirring in the rock over Wick.
 *   Wick sees: the colour of Pom's cords and of the shutter that blocks Wick; puffballs swelling in front of Pom.
 */
const UP = 7, LOW = 13;
const SHUT = [21, 46.6, 53.4], PLUG = [21, 48, 55];                          // the first pair, then the leapfrog
const CORDS = [[13.2, 15.6, 18], [44, 46], [50, 52.2]], LEVERS = [[13.2, 15.6, 18], [49, 51.2], [56, 58]];
const LANES = [26.4, 29.8, 33.2, 36.6], BACK = 24.4;
const WARN = 1.25, HIT = .75, REST = .5;
const facts = (v: Variant) => {
  const h = perm((v.w * 5 + 1) % 6, 3), n = perm((v.p * 5 + 2) % 6, 3), r = new Rng(v.w * 31 + 7), q = new Rng(v.p * 57 + 3);
  const hue = (i: number) => HUES[i], a = r.int(2), c = r.int(2), d = q.int(2), e = q.int(2);
  const flip = <T,>(p: [T, T], k: number) => k ? [p[1], p[0]] : p;
  const order = (g: Rng) => { const o: [number, number][] = []; let last = -1; for (let i = 0; i < 16; i++) { const all: [number, number][] = [[0, 2], [1, 3], [0, 3], [1, 2], [2, 3], [0, 1]]; let k = g.int(6); if (k === last) k = (k + 1 + g.int(4)) % 6; last = k; o.push(all[k]); } return o; };
  return {
    cords: [h.map(hue), flip([hue(h[0]), hue(h[1])], a), flip([hue(h[2]), hue(h[1])], c)], shut: [hue(r.int(3)), hue(h[0]), hue(h[2])],
    levers: [n.map(i => i + 1), flip([n[1] + 1, n[2] + 1], d), flip([n[0] + 1, n[2] + 1], e)], plug: [q.int(3) + 1, n[1] + 1, n[0] + 1],
    teeth: order(q), puffs: order(r),
  };
};
const which = (v: Variant) => { const f = facts(v); return { cord: f.cords.map((c, i) => c.indexOf(f.shut[i])), lever: f.levers.map((l, i) => l.indexOf(f.plug[i])) }; };

const room: RoomDef = {
  id: 'den-4', place: 3, name: 'Two Tunnels', size: [74, 16], variants: [12, 12], minutes: 10, keepsake: 11,
  build(b, v) {
    const f = facts(v);
    b.rock(0, 0, 74, 16);
    b.carve(.5, 2, 8.5, 5).carve(4, 7, 4, 2).carve(3, 8.5, 6, 4.5);                         // the ledge that breaks, and the drop
    b.carve(9, 3, 51.5, 4).carve(10, 2, 10, 1).carve(39, 1.5, 6, 2).carve(48.2, 2, 4, 1);  // Wick's tunnel
    b.carve(9, 11.5, 52.5, 1.5).carve(60.5, 10.5, 1, 1).carve(11.6, 9, 8.6, 2.5).carve(24.6, 9.5, 14, 2).carve(42.6, 9.5, 5, 2).carve(49.2, 9.5, 5.2, 2).carve(56.4, 10, 3, 1.5);
    b.carve(40.4, 13, 1.6, 1);
    b.carve(60, 1.5, 13.5, 5.5).carve(61.5, 2, 1, 10.5).carve(62.5, 2, 1, 10).carve(63.5, 2, 1, 9.5).carve(64.5, 1.5, 9, 9.5);
    b.spawn(2.4, UP, 1.3, UP).exit(70.6, 11);
    b.add('denPlank', 3.9, UP, 4.2, .4, { id: 'plank', solid: 2, t: 0 });
    b.add('vine', 7.3, 6.9, .8, 6.1, { climb: true });
    for (let k = 0; k < 3; k++) {
      CORDS[k].forEach((x, i) => b.add('denCord', x, 9.5, .5, 2.6, { id: `c${k}${i}`, k2: k, i, hue: f.cords[k][i], use: 'pom', pull: 0, knot: 0 }));
      LEVERS[k].forEach((x, i) => b.add('denLever', x, UP - 1.3, .6, 1.3, { id: `l${k}${i}`, k2: k, i, note: f.levers[k][i], use: 'wick', pull: 0, ring: 0, knot: 0 }));
      b.add('denShutter', SHUT[k], 3, .8, 4, { id: 's' + k, hue: f.shut[k], solid: 1, block: true, shake: 0, y0: 3 });
      b.add('denPlug', PLUG[k], 11.5, .9, 1.5, { id: 'p' + k, note: f.plug[k], solid: 1, block: true, shake: 0, ring: 0, y0: 11.5 });
    }
    LANES.forEach((x, i) => { b.add('denTooth', x - .9, -.9, 1.8, 3.8, { id: 't' + i, out: 0, warn: 0 }); b.add('denPuff', x - .8, LOW - .7, 1.6, .7, { id: 'f' + i, swell: 0, burst: 0 }); });
    b.add('heartRoot', 59.4, 3, 1.1, 10, { id: 'heart', p: 0, w: 0, open: 0 });
    b.add('denRootDoor', 59.4, 3, 1.1, 4, { id: 'rd0', solid: 1, block: true }); b.add('denRootDoor', 59.4, 11.5, 1.1, 1.5, { id: 'rd1', solid: 1, block: true });
    b.keepsake(41.2, 14, 'wick', 11);
    b.add('denDecor', .9, 5.4, 1.5, 1.6, { type: 'shroom', n: 0 }); b.add('denDecor', 3.3, 11.8, 1.1, 1.2, { type: 'shroom', n: 1 }); b.add('denDecor', 10, 5.6, 1.6, 1.4, { type: 'shroom', n: 2 }); b.add('denDecor', 11.8, 11.9, 1, 1.1, { type: 'shroom', n: 0 });
    b.add('denDecor', 22.8, 5.8, 1.3, 1.2, { type: 'shroom', n: 1 }); b.add('denDecor', 39.4, 5.2, 2.4, 1.8, { type: 'shroom', n: 2 }); b.add('denDecor', 42, 2.6, 2.8, 4.4, { type: 'ribs' }); b.add('denDecor', 42.7, 11.9, 1, 1.1, { type: 'shroom', n: 1 }); b.add('denDecor', 53, 11.7, 1.2, 1.3, { type: 'shroom', n: 0 }); b.add('denDecor', 57.8, 11.9, 1.2, 1.1, { type: 'shroom', n: 2 });
    b.add('denDecor', 1.5, 1.8, 3, 3, { type: 'roots' }); b.add('denDecor', 14, 1.6, 3, 2, { type: 'roots' }); b.add('denDecor', 48.6, 1.8, 3, 2.4, { type: 'roots' }); b.add('denDecor', 65, 1.4, 4, 4.6, { type: 'roots' }); b.add('denDecor', 65, 8.6, 3.8, 2.4, { type: 'hull' }); b.add('denDecor', 72, 9.4, 1.5, 1.6, { type: 'shroom', n: 0 });
    b.add('denFur', 64.6, 11, 8.8, .5);
    bury(b, 7.2, 9.5, 26); bury(b, 7.4, 26, 60); bury(b, 14, 10, 39); bury(b, 13.7, 43, 73);
    b.vars = { ...f, open: {}, T: { i: 0, t: 0 }, F: { i: 0, t: 0 }, near: 0, slips: 0, locked: true };
  },
  onUse(g, e) {
    const V = g.s.vars;
    if (e.k !== 'denCord' && e.k !== 'denLever') return;
    const cord = e.k === 'denCord', door = g.ent((cord ? 's' : 'p') + e.k2), right = cord ? e.hue === door.hue : e.note === door.note, key = door.id;
    if (e.knot > 0) { g.fx('squeak', e.x, e.y + 1, 'both'); return; }
    e.pull = .5; g.fx(cord ? 'creak' : 'click', e.x, e.y + 1, 'both');
    if (!cord) { e.ring = 1.6; g.fx('pipe', e.x, e.y, 'pom', e.note); }
    if (V.open[key]) return;
    if (right) { if (e.k2 === 0) { V.open[key] = true; g.progress(); g.fx('open', door.x + .4, door.y + door.h - .6); } }
    else {                                                        // the wrong one shakes dust loose on the other friend, and the whole row ties itself in knots
      for (const o of g.s.ents) if (o.k === e.k && o.k2 === e.k2) o.knot = 3.5;
      if (e.k2 === 0) {                                           // …and the first doors enjoy it so much that they change their minds
        const r = new Rng((cord ? g.v.w * 31 : g.v.p * 57) + 11 + ++V.slips * 401), was = cord ? HUES.indexOf(door.hue) : door.note - 1, now = (was + 1 + r.int(2)) % 3;
        if (cord) door.hue = HUES[now]; else { door.note = now + 1; door.ring = 2.4; }
        g.fx('rustle', door.x + .4, door.y + 2);
      }
      door.shake = .8; const o = g.s[cord ? 'wick' : 'pom'];
      g.fx('unsure', door.x + .4, door.y + 1); if (o.poof <= 0) { g.fx('poof', o.x, o.y - o.h - .6); g.fx('rustle', o.x, o.y - o.h); }
    }
  },
  onNote(g) { const p = g.s.pom, h = g.ent('heart'); if (p.x > 56 && p.y > 11) h.p = 1.4 * g.ease; },
  onBlink(g) { const w = g.s.wick, h = g.ent('heart'); if (w.x > 56 && w.x < 60 && w.y < 8) h.w = 1.4 * g.ease; },
  update(g) {
    const s = g.s, V = s.vars, { pom, wick } = s;
    const plank = g.ent('plank');
    if (!plank.gone && g.standing(pom, plank)) { if (!plank.t) g.fx('creak', 6, UP); plank.t += DT; if (plank.t > .55) { plank.gone = true; g.fx('crunch', 6, UP); g.fx('whoosh', 6, 9); } }
    for (const e of s.ents) if (e.pull !== undefined) { e.pull = Math.max(0, e.pull - DT); e.knot = Math.max(0, e.knot - DT); if (e.ring !== undefined) { e.ring = Math.max(0, e.ring - DT); if (echoed(g, e.x + .3, e.y + .6)) { e.ring = 2.4; } } }

    // shutters and plugs: held up by the other friend until you are through, then they stay
    for (let k = 0; k < 3; k++) for (const [c, me, by] of [['s', wick, 'pom'], ['p', pom, 'wick']] as const) {
      const d = g.ent(c + k), key = d.id; d.shake = Math.max(0, d.shake - DT);
      if (c === 'p') { d.ring = Math.max(0, d.ring - DT); if (echoed(g, d.x + .4, 12.2)) d.ring = 2.4; }
      let up = !!V.open[key];
      if (k && !up) {
        const set = (c === 's' ? CORDS : LEVERS)[k].map((_, i) => g.ent((c === 's' ? 'c' : 'l') + k + i)), a = s[by];
        const at = set.filter(e => e.knot <= 0 && g.holding(by, e)).sort((x, y) => Math.abs(x.x + .25 - a.x) - Math.abs(y.x + .25 - a.x))[0];
        if (at) { at.pull = .3; if (c === 's' ? at.hue === d.hue : at.note === d.note) up = true; }
        const side = c === 's' ? wick.y < 8 : pom.y > 8;
        if (side && me.poof <= 0 && me.x - me.w / 2 > d.x + d.w) { V.open[key] = true; g.progress(); g.fx('click', d.x, d.y0 + 1); up = true; }
      }
      const inside = me.x + me.w / 2 > d.x - .02 && me.x - me.w / 2 < d.x + d.w + .02 && (c === 's' ? me.y < 8 : me.y > 8);
      const goal = up ? d.y0 - d.h + .15 : inside ? d.y : d.y0;
      if (up && d.y === d.y0) g.fx('scrape', d.x, d.y0 + 2);
      g.slide(d, d.x, goal, up ? 6 : 3);
    }

    // stone teeth over Wick, puffballs before Pom: each shows itself only to the other friend
    if (wick.x > 22.4 && wick.y < 8) V.tGo = true; if (pom.x > 22.4 && pom.y > 8) V.fGo = true;
    for (const [q, seq, id, go] of [[V.T, V.teeth, 't', V.tGo], [V.F, V.puffs, 'f', V.fGo]] as const) {
      if (go) { q.t += DT / g.ease; if (q.t > WARN + HIT + REST) { q.t = 0; q.i = (q.i + 1) % 16; } }
      for (let i = 0; i < 4; i++) {
        const e = g.ent(id + i), on = go && seq[q.i].includes(i), warn = on && q.t < WARN ? q.t / WARN : 0, hit = on && q.t >= WARN && q.t < WARN + HIT;
        if (id === 't') {
          const was = e.out; e.warn = warn; e.out = Math.max(0, Math.min(1, e.out + (hit ? DT / .13 : -DT / .35)));
          e.y = -.9 + e.out * 3.95; e.solid = 0;
          if (was < 1 && e.out >= 1) { g.fx('boom', e.x + .9, UP - .1, 'pom'); g.fx('land', e.x + .9, UP, 'wick', 6); }
          if (warn && s.tick % 20 === 0) g.fx('scrape', e.x + .9, 2.5, 'pom');
          if (e.out > .25 && wick.poof <= 0 && wick.y < 8 && Math.abs(wick.x - e.x - .9) < 1.15 && wick.y - wick.h < e.y + e.h) { g.fx('pop', wick.x, wick.y - 2); g.fx('squeak', wick.x, wick.y - 2); putBack(g, wick, BACK, UP); }
        } else {
          e.swell = warn; if (hit && !e.burst) { g.fx('poof', e.x + .8, LOW - .8, 'wick'); g.fx('whoosh', e.x + .8, LOW - .8, 'pom'); } e.burst = hit ? 1 : Math.max(0, e.burst - DT * 2);
          if (hit && pom.poof <= 0 && pom.y > 8 && Math.abs(pom.x - e.x - .8) < 1.35) { g.fx('pop', pom.x, pom.y - 1, 'both'); g.fx('giggle', pom.x, pom.y - 1.4); putBack(g, pom, BACK, LOW); }
        }
      }
    }
    if (V.open.s0 && V.open.p0 && !V.saw1) V.saw1 = true;
    const past = (wick.x > 38.4 ? 1 : 0) + (pom.x > 38.4 ? 1 : 0); if (past > V.near) { V.near = past; g.progress(); }

    // the last knot of roots lets go when a note and a blink reach it together
    const h = g.ent('heart'); h.p = Math.max(0, h.p - DT); h.w = Math.max(0, h.w - DT);
    if (!V.free && h.p > 0 && h.w > 0) { V.free = true; V.locked = false; g.solve(); g.fx('open', 60, 9); g.fx('chime', 60, 9); }
    if (V.free && wick.x > 61.4 && pom.x > 61.4) V.joined = true;    // together again, so the picture is too
    if (V.free) { h.open = Math.min(1, h.open + DT * .9); g.slide(g.ent('rd0'), 59.4, 3 - 4.2, 4.5); g.slide(g.ent('rd1'), 59.4, 13.1, 1.8); }
  },
  answer: v => { const w = which(v), f = facts(v); return `cords ${w.cord.map(i => i + 1).join('')}, levers ${w.lever.map(i => i + 1).join('')}, teeth ${f.teeth.slice(0, 4).join(' ')}, puffs ${f.puffs.slice(0, 4).join(' ')}`; },
  hints: [
    { pom: 'You are apart, but you can still talk. Call out. You can hear the stones in Wick\'s tunnel.', wick: 'You can see down into Pom\'s tunnel. What colours are the cords there?' },
    { pom: 'Your stone hums a note. One of Wick\'s levers hums the same. Is it the left one?', wick: 'Your shutter has a colour. One of Pom\'s cords matches. Tell Pom which one to pull.' },
    { pom: 'Rumbling in the roof means a tooth will drop on Wick. Shout stop. Later, keep holding your cord until Wick is through.', wick: 'A puffball swells before it bursts. Tell Pom to wait. At the roots, count to three: Pom sings while you blink.' },
  ],
  *bot(b, g) {
    type Go = Generator<void, void, void>;
    const V = g.s.vars, { pom: p0 } = g.s; void p0;
    const right = (c: 'c' | 'l', k: number): Ent => { const d = g.ent((c === 'c' ? 's' : 'p') + k); return g.s.ents.find(e => e.id.startsWith(c + k) && e.k !== 'crate' && (c === 'c' ? e.hue === d.hue : e.note === d.note))!; };
    if (g.s.pom.y < 8) { yield* b.walk('pom', 5.6, { hop: false, eps: .4 }); yield* b.until(() => g.s.pom.y > 12 && g.s.pom.ground, 6); }
    if (g.s.wick.x < 4.4 && g.s.wick.y < 8) { yield* b.walk('wick', 3.4, { eps: .1 }); yield* b.leap('wick', 9); }
    yield* b.voice(1);
    if (!V.open.s0) { yield* b.walk('pom', right('c', 0).x + .25); yield* b.use('pom'); }
    if (!V.open.p0) { yield* b.walk('wick', right('l', 0).x + .3); yield* b.use('wick'); }
    yield* b.both(b.walk('pom', BACK), b.walk('wick', BACK));
    function* lanes(who: 'pom' | 'wick'): Go {
      const q = () => who === 'pom' ? V.F : V.T, seq = who === 'pom' ? V.puffs : V.teeth;
      for (let i = 0; i < 4; i++) {
        yield* b.walk(who, LANES[i] - 1.7, { hop: false });
        yield* b.until(() => { const t = q().t; return !seq[q().i].includes(i) && t < .5 && t > .36; }, 90, 'for a gap');
        yield* b.walk(who, LANES[i] + 1.7, { hop: false });
      }
    }
    yield* b.both(lanes('pom'), lanes('wick'));
    yield* b.both(b.walk('pom', 43.4), b.walk('wick', 45.6, { hop: false }));
    for (let k = 1; k < 3; k++) {
      if (!V.open['s' + k]) { yield* b.walk('pom', right('c', k).x + .25); b.latch('pom', { use: true }); yield* b.until(() => g.ent('s' + k).y < 0, 5, 'for a shutter'); }
      yield* b.walk('wick', SHUT[k] + 2); b.release('pom');
      if (!V.open['p' + k]) { yield* b.walk('wick', right('l', k).x + .3); b.latch('wick', { use: true }); yield* b.until(() => g.ent('p' + k).y < 10.2, 5, 'for a stone'); }
      yield* b.walk('pom', PLUG[k] + 1.8); b.release('wick');
    }
    yield* b.both(b.walk('pom', 58.6), b.walk('wick', 58.6));
    yield* b.both(b.sing(2), b.blink());
    yield* b.until(() => V.free && g.ent('rd1').y > 13, 8, 'for the roots');
    yield* b.walk('wick', 66); 
    yield* b.leave();
  },
};
export default room;
