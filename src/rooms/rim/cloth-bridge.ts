import type { RoomDef, Variant } from '../../core/types.ts';
import { DT } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';

/**
 * Three gaps. Cloth makes no echo, so Wick must talk Pom over the first. Stone inside cloud can't be
 * seen, so Pom must talk Wick over the second. The third has cloth *and* stone, so nobody knows alone.
 */
const facts = (v: Variant) => ({ stones: [0, 1, 2].map(i => (v.p >> i) & 1), hollow: v.p >> 3, whole: v.w % 2, torn: Math.floor(v.w / 2) });
const way = (v: Variant) => 3 - facts(v).hollow - facts(v).torn;
const HIGH = 10, LOW = 11.5, COL = [33.3, 36.7, 40.1], WAYS = [6, 8.75, 11.5], CLOTH = [9.5, 11];

const room: RoomDef = {
  id: 'rim-1', place: 0, name: 'The Cloth Bridge', size: [70, 16], variants: [24, 6], keepsake: 0, minutes: 3,
  valid: v => facts(v).hollow !== facts(v).torn,
  build(b, v) {
    const f = facts(v), r = new Rng(v.w + 40), hues = r.shuffle(['coral', 'yellow', 'cream']);
    b.walls().floor([[0, 12], [5.5, 11], [18, 17], [25.5, 11], [32, 17], [43.8, 11.5], [51, 17], [61, 11.5]]);
    b.ceil([[0, 2], [9.5, 7.5], [11.5, 3], [14.5, 7], [15, 2], [30, 1], [44, 1.5], [62, 2.5]]);
    b.spawn(3.2, 12, 1.8, 12).exit(66.5, 11.5);
    b.add('flags', 1, 3, 8, 1.4, { s: 1 }); b.add('flags', 19, 3, 11, 2, { s: 2 }); b.add('flags', 45, 2.6, 15, 1.6, { s: 3 });
    b.add('carving', 3.6, 8.9, 1.5, 1.4, { pic: 'hop' }); b.add('painting', 3.5, 8.8, 1.7, 1.6, { pic: 'hop' });
    b.add('snail', 11.6, 8.2, 2.8, 2.8, { id: 'snail', solid: 1, block: true, ear: 0, eye: 0, up: false });
    b.add('carving', 8, 7.6, 1.4, 1.4, { pic: 'hum' }); b.add('painting', 7.8, 7.5, 1.7, 1.6, { pic: 'shine' });
    b.add('ledge', 15.1, 9.2, 2, .4, { solid: 2 }); b.keepsake(16.1, 9.2, 'pom', 0);
    // first gap: two rolled bridges on the far side
    b.add('ledge', 28.2, 9.5, 2.6, .4, { solid: 2 });
    b.add('painting', 16.3, 5.4, 1.7, 1.6, { pic: 'glide' });
    CLOTH.forEach((y, i) => {
      const x1 = i ? 25.5 : 28.2, x0 = i ? 18 : 16.6;
      b.add('span', x0, y, x1 - x0, .5, { id: 's' + i, solid: 0, un: 0, torn: f.whole !== i, hue: hues[i], sag: 0, flap: 0 });
      b.add('roll', x1 + .15, y - .9, .9, .9, { id: 'r' + i, use: 'both', hue: hues[i] });
    });
    // second gap: clouds, some with a stone inside
    COL.forEach((x, i) => [HIGH, LOW].forEach((y, k) => b.add('puff', x, y, 2.2, .8, { id: `c${i}${k}`, solid: f.stones[i] === k ? 2 : 0, real: f.stones[i] === k, burst: 0 })));
    // third gap: three ways, each cloth and then a landing stone
    b.add('ledge', 46.2, 10.1, 1.9, .4, { solid: 2 }); b.add('ledge', 46.2, 7.35, 1.9, .4, { solid: 2 });
    WAYS.forEach((y, i) => {
      if (i < 2) b.add('ledge', 48.8, y, 2.4, .4, { solid: 2 });
      b.add('span', 51.1, y, 5.6, .5, { id: 't' + i, solid: f.torn === i ? 0 : 2, un: 1, torn: f.torn === i, hue: ['cream', 'coral', 'yellow'][i], sag: 0, flap: 0 });
      b.add('perch', 56.9, y, 2.1, .5, { id: 'p' + i, solid: 2, hollow: f.hollow === i, drop: 0, jolt: 0 });
    });
    b.add('snail', 62.2, 2.6, 2.2, 2.2, { id: 'fan', solid: 0, ear: 0, eye: 0, up: true });
    b.vars = { stones: f.stones, whole: f.whole, way: way(v), at: 0 };
  },
  onUse(g, e) {
    if (e.k !== 'roll') return;
    e.gone = true; const s = g.ent('s' + e.id[1]); s.un = .02; g.fx('unroll', e.x, e.y); g.progress();
  },
  update(g) {
    const s = g.s, V = s.vars, sn = g.ent('snail');
    if (!sn.up) {
      const x = sn.x + sn.w / 2, y = sn.y + sn.h / 2;
      if (s.echoes.some(e => e.t < .5 && Math.hypot(e.x - x, e.y - y) < e.r + 1.4)) { if (sn.ear <= 0) g.fx('yawn', x, sn.y, 'pom'); sn.ear = 9 * g.ease; }
      if ((sn.lit ?? 0) > 2.9) { if (sn.eye <= 0) g.fx('squeak', x, sn.y, 'wick'); sn.eye = 9 * g.ease; }
      if (sn.ear > 0 && sn.eye > 0) { sn.up = true; sn.solid = 0; sn.block = false; g.fx('giggle', x, sn.y); g.progress(); }
      sn.ear = Math.max(0, sn.ear - DT); sn.eye = Math.max(0, sn.eye - DT);
    } else g.slide(sn, sn.x, 3.3, 2.2);
    for (const e of g.all('span')) {
      if (e.un > 0 && e.un < 1) { e.un = Math.min(1, e.un + DT * 1.1); if (e.un === 1) { e.solid = e.torn ? 0 : 2; g.fx('land', e.x, e.y, 'wick', 5); } }
      e.flap = Math.max(0, e.flap - DT); let on = false;
      for (const a of [s.pom, s.wick]) {
        if (g.standing(a, e)) { on = true; e.sx = Math.round((a.x - e.x) / e.w * 100) / 100; if (!V['s' + e.id]) { V['s' + e.id] = 1; g.progress(); } }
        else if (e.torn && e.un === 1 && e.flap <= 0 && a.vy > 0 && a.x > e.x + .2 && a.x < e.x + e.w - .2 && a.y > e.y && a.y < e.y + .5) { e.flap = .9; g.fx('rustle', a.x, e.y); }
      }
      e.sag = Math.round(((e.sag ?? 0) + ((on ? .22 : 0) - (e.sag ?? 0)) * .12) * 1000) / 1000;
    }
    for (const e of g.all('puff')) {
      e.burst = Math.max(0, e.burst - DT);
      for (const a of [s.pom, s.wick]) {
        if (!e.real && e.burst <= 0 && a.vy > 0 && g.touching(a, e) && a.y > e.y && a.y < e.y + .6) { e.burst = 1.2; g.fx('pop', a.x, e.y); }
        if (e.real && g.standing(a, e) && !V[a.who + e.id]) { V[a.who + e.id] = 1; g.progress(); }
      }
    }
    for (const e of g.all('perch')) {
      if (e.drop > 0) { e.drop -= DT; if (e.drop <= 0) { e.drop = 0; e.solid = 2; e.jolt = 0; } continue; }
      if (e.jolt > 0) { e.jolt -= DT; if (e.jolt <= 0) { e.drop = 2.5; e.solid = 0; g.fx('crunch', e.x + 1, e.y); } }
      else if (e.hollow && (g.standing(s.pom, e) || g.standing(s.wick, e))) { e.jolt = .45; g.fx('creak', e.x + 1, e.y, 'pom'); }
    }
    const lead = Math.min(s.pom.x, s.wick.x), at = lead > 61 ? 3 : lead > 43.8 ? 2 : lead > 25.5 ? 1 : 0;
    if (at > V.at) { V.at = at; g.progress(); if (at === 3) g.solve(); }
  },
  answer: v => `${['top', 'bottom'][facts(v).whole]} ${facts(v).stones.map(k => k ? 'low' : 'high').join(' ')} ${['top', 'middle', 'bottom'][way(v)]}`,
  hints: [
    { pom: 'Hum, and listen to what comes back. Hold it longer to call further.', wick: 'Shine your light, and tell Pom what you see. Pom may not believe you.' },
    { pom: 'Cloth makes no echo. If Wick says there is a bridge, walk on nothing.', wick: 'You can glide a long way: hop, then hold. Clouds hide stones. Ask Pom which.' },
    { pom: 'At the three bridges, tell Wick which stone sounds hollow.', wick: 'At the three bridges, tell Pom which cloth has holes. That leaves one good way.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, sn = g.ent('snail');
    if (!sn.up) {
      yield* b.both(b.walk('pom', 9.4), b.walk('wick', 8.6)); yield* b.face('pom', 1); yield* b.face('wick', 1);
      yield* b.voice(0); yield* b.shineAt(sn.x + 1, sn.y + 1.4, .6); yield* b.until(() => sn.up, 5, 'for the snail'); yield* b.wait(1.4);
    }
    yield* b.both(b.walk('pom', 15.6), b.walk('wick', 17.7, { eps: .08 }));
    yield* b.leap('wick', 26.6);
    const roll = g.ent('r' + V.whole), up = V.whole === 0;
    if (!roll.gone) {
      if (up) { yield* b.walk('wick', 27.6); yield* b.leap('wick', 29.4, { glide: false }); yield* b.walk('wick', 29); } else yield* b.walk('wick', roll.x + .4);
      yield* b.use('wick');
    }
    yield* b.until(() => g.ent('s' + V.whole).un === 1, 4); yield* b.walk('wick', 30.9);
    yield* b.walk('pom', 17.2);
    if (up) yield* b.leap('pom', 17.6);
    yield* b.walk('pom', 29.6, { hop: false }); yield* b.walk('pom', 31);
    yield* b.voice(1);
    for (const who of ['pom', 'wick'] as const) {
      yield* b.walk(who, 31.7, { eps: .08 });
      for (let i = 0; i < 3; i++) { yield* b.leap(who, COL[i] + 1.1, { glide: false }); yield* b.walk(who, COL[i] + 1.9, { eps: .08, hop: false }); }
      yield* b.leap(who, 44.8, { glide: false }); yield* b.walk(who, who === 'pom' ? 45.8 : 45.2);
    }
    yield* b.voice(1);
    for (const who of ['pom', 'wick'] as const) {
      const w = V.way;
      if (w < 2) { yield* b.walk(who, 47.1); yield* b.leap(who, 47.2, { glide: false }); yield* b.leap(who, 49.5, { glide: false }); }
      if (w < 1) { yield* b.leap(who, 47.4, { glide: false }); yield* b.leap(who, 49.5, { glide: false }); }
      yield* b.walk(who, 56.2, { hop: false }); yield* b.walk(who, 58.7, { hop: false, eps: .08 });
      yield* b.leap(who, 62.2, { glide: false });
    }
    yield* b.leave();
  },
};
export default room;
