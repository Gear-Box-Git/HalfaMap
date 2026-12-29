import type { RoomDef, Variant } from '../../core/types.ts';
import { DT } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import type { Game } from '../../core/game.ts';
import { ferry } from '../reed/common.ts';

/**
 * Three gaps. Cloth makes no echo, so Wick must talk Pom over the first. Stone inside cloud can't be
 * seen, so Pom must talk Wick over the second. The third has cloth *and* stone, so nobody knows alone.
 * Then a snail carries both of them over the last one, and keeps stopping. With its eyes shut only a call wakes it;
 * humming to itself it hears nothing, and only light will do; now and then it just likes the view. Wick sees the eyes, Pom hears the
 * humming, and what each of them notices is always a job for the other.
 */
/** At which of its four stops the snail hums, or shuts its eyes. At the ones left over it looks at the view. */
const STOPS = [[0], [1], [2], [3], [0, 2], [1, 3]], HALTS = [1.3, 3.4, 5.6, 7.7], BED = 67.1, FAR = 81;
const facts = (v: Variant) => ({ stones: [0, 1, 2].map(i => (v.p >> i) & 1), hollow: v.p >> 3, whole: v.w % 2, torn: Math.floor(v.w / 2) % 3, hums: STOPS[(v.p * 5 + (v.p >> 3)) % 6], naps: STOPS[(v.w * 7 + 2) % 6] });
const way = (v: Variant) => 3 - facts(v).hollow - facts(v).torn;
const HIGH = 10, LOW = 11.5, COL = [33.3, 36.7, 40.1], WAYS = [6, 8.75, 11.5], CLOTH = [9.5, 11];

const room: RoomDef = {
  id: 'rim-1', place: 0, name: 'The Cloth Bridge', size: [88, 16], variants: [24, 12], keepsake: 0, minutes: 5,
  valid: v => { const f = facts(v); return f.hollow !== f.torn && !f.hums.some(i => f.naps.includes(i)); },
  build(b, v) {
    const f = facts(v), r = new Rng(v.w % 6 + 40), hues = r.shuffle(['coral', 'yellow', 'cream']);
    b.walls().floor([[0, 12], [5.5, 11], [18, 17], [24.5, 11], [32, 17], [43.8, 11.5], [51, 17], [61, 11.5], [67, 15], [FAR, 11.5]]);
    b.ceil([[0, 2], [9.5, 7.5], [11.5, 3], [14.5, 7], [15, 2], [30, 1], [44, 1.5], [62, 2.5], [67, 1], [80, 2]]);
    b.spawn(3.2, 12, 1.8, 12).exit(85, 11.5);
    b.add('flags', 1, 3, 8, 1.4, { s: 1 }); b.add('flags', 19, 3, 11, 2, { s: 2 }); b.add('flags', 45, 2.6, 15, 1.6, { s: 3 });
    b.add('carving', 3.6, 8.9, 1.5, 1.4, { pic: 'hop' }); b.add('painting', 3.5, 8.8, 1.7, 1.6, { pic: 'hop' });
    b.add('snail', 11.6, 8.2, 2.8, 2.8, { id: 'snail', solid: 1, block: true, ear: 0, eye: 0, up: false });
    b.add('carving', 8, 7.6, 1.4, 1.4, { pic: 'hum' }); b.add('painting', 7.8, 7.5, 1.7, 1.6, { pic: 'shine' });
    b.add('ledge', 15.1, 9, 2, .4, { solid: 2 }); b.keepsake(16.1, 9, 'pom', 0);
    // first gap: two rolled bridges on the far side
    b.add('ledge', 28.2, 9.5, 2.6, .4, { solid: 2 });
    b.add('painting', 16.3, 5.4, 1.7, 1.6, { pic: 'glide' });
    CLOTH.forEach((y, i) => {
      const x1 = i ? 24.5 : 28.2, x0 = i ? 18 : 16.6;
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
    b.add('flags', 67.2, 2.4, 13.6, 1.8, { s: 0 }); b.add('snail', 63.4, 2.5, 1.7, 1.7, { id: 'fan', solid: 0, ear: 0, eye: 0, up: true });
    b.add('snailRide', BED, 11.5, 4.6, 3.5, { id: 'ride', solid: 2, shut: false, hums: false, tuck: 0, squint: false, still: false, gait: 0 });
    b.vars = { ride: 0, wait: 0, k: 0, halt: '', t: 0, crew: [], naps: f.naps, hums: f.hums, stones: f.stones, whole: f.whole, way: way(v), at: 0 };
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
      if ((sn.lit ?? 0) > 2.9 || s.beamHit === 'snail') {     // any part of it will do
        if (sn.eye <= 0) g.fx('squeak', x, sn.y, 'wick'); sn.eye = 9 * g.ease; }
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
    stepSnail(g);
    const lead = Math.min(s.pom.x, s.wick.x), at = lead > FAR + .2 ? 4 : lead > 61 ? 3 : lead > 43.8 ? 2 : lead > 25.5 ? 1 : 0;
    if (at > V.at) { V.at = at; g.progress(); if (at === 4) { g.solve(); g.fx('giggle', g.ent('ride').x + 5, 10); } }
  },
  answer: v => `${['top', 'bottom'][facts(v).whole]} ${facts(v).stones.map(k => k ? 'low' : 'high').join(' ')} ${['top', 'middle', 'bottom'][way(v)]} ${[0, 1, 2, 3].map(i => facts(v).hums.includes(i) ? 'shine' : facts(v).naps.includes(i) ? 'call' : 'wait').join(' ')}`,
  hints: [
    { pom: 'Hum, and listen to what comes back. Hold it longer to call further.', wick: 'Shine your light, and tell Pom what you see. Pom may not believe you.' },
    { pom: 'Cloth makes no echo. If Wick says there is a bridge, walk on nothing.', wick: 'You can glide a long way: hop, then hold. Clouds hide stones. Ask Pom which.' },
    { pom: 'At the three bridges, tell Wick which stone sounds hollow. When the snail hums to itself, it cannot hear you. Tell Wick!', wick: 'At the three bridges, tell Pom which cloth has holes. That leaves one good way. When the snail shuts its eyes, light is no use. Tell Pom!' },
  ],
  *bot(b, g) {
    const V = g.s.vars, sn = g.ent('snail');
    const ride = g.ent('ride');
    if (V.ride !== 1) {
      if (!sn.up) {
        yield* b.both(b.walk('pom', 9.4), b.walk('wick', 8.6)); yield* b.face('pom', 1); yield* b.face('wick', 1);
        yield* b.voice(0); yield* b.shineAt(sn.x + 1, sn.y + 1.4, .6); yield* b.until(() => sn.up, 5, 'for the snail'); yield* b.wait(1.4);
      }
      yield* b.both(b.walk('pom', 15.6), b.walk('wick', 17.7, { eps: .08 }));
      yield* b.leap('wick', 26);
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
        yield* b.leap(who, 62.2, { glide: false }); yield* b.walk(who, who === 'pom' ? 65.8 : 64.8);
      }
    }
    if (V.ride === 0) { yield* b.until(() => ride.x === BED, 12); yield* b.both(b.walk('pom', BED + 2.8), b.walk('wick', BED + 1.5)); }
    yield* b.until(() => V.ride > 0, 5);
    yield* b.face('wick', 1);
    while (V.ride === 1) {
      if (V.halt === 'hums') { const [x, y] = eyes(ride); yield* b.shineAt(x, y, 1); }
      else if (V.halt === 'shut') yield* b.voice(0);
      yield* b.wait(.3);
    }
    yield* b.leave();
  },
};
/** Where its eyes are, out on their stalks in front. */
const eyes = (e: { x: number; y: number; w: number }): [number, number] => [e.x + e.w + .35, e.y - 1.75];
function stepSnail(g: Game) {
  const s = g.s, V = s.vars, e = g.ent('ride'), both = ['pom', 'wick'] as const, [ex, ey] = eyes(e), end = FAR - e.w - .1;
  for (const w of both) if (s[w].x > BED - .1 && s[w].x < FAR && s[w].y > 13.4) g.poof(s[w]);       // no climbing out from under a snail
  e.tuck = Math.max(0, e.tuck - DT);
  if (V.ride !== 1) {
    const left = both.filter(w => s[w].x < FAR - .1 && !(V.ride === 2 && g.standing(s[w], e)));
    if (V.ride === 2) { if (left.some(w => s[w].x < BED + .4) && !both.some(w => g.standing(s[w], e))) { e.gait += DT * 3; if (g.slide(e, BED, e.y, 3)) V.ride = 0; } return; }   // someone went back for something
    V.wait = left.length && left.every(w => g.standing(s[w], e)) ? V.wait + DT : 0;
    if (V.wait > .7) { V.ride = 1; V.wait = 0; V.crew = left; g.progress(); g.fx('chime', ex, ey); }
    return;
  }
  // light straight in its eyes makes it dawdle, so there is no use shining all the way
  const b = s.beam, L = b.length > 3 ? Math.hypot(b[2] - b[0], b[3] - b[1]) || 1 : 0, q = L ? Math.max(0, Math.min(L, ((ex - b[0]) * (b[2] - b[0]) + (ey - b[1]) * (b[3] - b[1])) / L)) : 0;
  const shone = L > 0 && Math.hypot(b[0] + (b[2] - b[0]) * q / L - ex, b[1] + (b[3] - b[1]) * q / L - ey) < .75;
  let x = e.x; e.squint = false;
  if (V.halt) {
    V.t += DT;
    const called = s.echoes.some(o => o.t < DT * 1.5 && Math.hypot(o.x - ex, o.y - ey) < o.r + 2), was = V.halt;
    if (V.halt === 'hums') { if (V.t % 1.6 < DT) g.fx(['hum-low', 'hum-mid', 'hum-low', 'hum-high'][Math.floor(V.t / 1.6) % 4], ex, ey, 'pom'); if (shone && V.t > .4) V.halt = ''; }
    else if (V.halt === 'shut') { if (called) V.halt = ''; }
    else if (e.tuck > 0) { if (e.tuck < 1.2) x = Math.max(BED, x - .7 * DT); }
    else if ((shone || called) && V.t > .4 && V.t < 90) { e.tuck = 2.4; V.t = 90; g.fx('hiccup', ex, ey); g.fx('giggle', ex, ey - 1); }           // it was only looking, and in it goes
    else if (V.t > (V.t > 89 ? 92.4 : 3.4 * Math.min(1.5, g.ease))) V.halt = '';
    if (!V.halt) { V.k++; g.progress(); g.fx(was === 'view' ? 'purr' : 'giggle', ex, ey); }
  } else {
    e.squint = shone; x = Math.min(end, x + (shone ? .45 : 1.5) * DT); e.gait += (x - e.x);
    if (V.k < 4 && x - BED >= HALTS[V.k]) { V.halt = V.hums.includes(V.k) ? 'hums' : V.naps.includes(V.k) ? 'shut' : 'view'; V.t = 0; }
  }
  e.shut = V.halt === 'shut'; e.hums = V.halt === 'hums'; e.still = !!V.halt;
  ferry(g, e, x, e.y, V.crew);
  if (x >= end) { V.ride = 2; g.progress(); g.fx('purr', ex, ey); }
}
export default room;
