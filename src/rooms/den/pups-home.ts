import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { bury, echoed, mid } from './help.ts';
import { perm } from '../../core/rng.ts';

/**
 * Six small grumblings are out of bed. Each trots to its own note, which Pom hears when a hum washes over it, and each has
 * a scarf in the colour of its own nest, which Wick sees. Light fascinates them: one that is shone upon sits and stares.
 * The last two are twins. They answer the same note, sleep at opposite ends, and will not settle for long alone.
 */
const Y = 12, WALK = 1.8, HEAR = 14.5;
const AREAS: [number, number][] = [[4.4, 21.4], [25, 44], [45.6, 63]];
/** Start x and which area. */
const PUPS: [number, number][] = [[13, 0], [29.2, 1], [38, 1], [54.6, 2], [56.8, 2], [50, 2]];
const NESTS: [number, number][] = [[6.2, 0], [19.4, 0], [26.4, 1], [33.5, 1], [42.4, 1], [47.2, 2], [52.4, 2], [61, 2]];
const facts = (v: Variant) => {
  const a = perm(v.p % 6, 3).map(n => n + 1), twin = v.p % 3 + 1;
  const notes = [a[2], a[0], a[1], twin, twin, (twin + Math.floor(v.p / 6)) % 3 + 1];
  const q = perm((v.w * 5 + 1) % 6, 3), side = v.w >> 1 & 1;                      // where the twins belong
  const homes = [v.w % 2, 2 + q[0], 2 + q[1], v.w % 3 === 0 ? 7 : 5 + side, v.w % 3 === 0 ? 5 + side : 7, 5 + (1 - side)];
  const h = perm((v.w * 7 + 2) % 6, 3), k = perm((v.w + 3) % 6, 3);
  const nestHue = [HUES[h[0]], HUES[h[1]], ...h.map(i => HUES[i]), ...k.map(i => HUES[i])];
  return { notes, homes, nestHue };
};
const groundAt = (g: Game, x: number, y: number) => { for (let k = Math.floor((y - .6) * 2) / 2; k < 15; k += .5) if (g.rockAt(x, k + .1)) return k; return y; };

const room: RoomDef = {
  id: 'den-3', place: 3, name: 'Lead the Pups Home', size: [70, 16], variants: [12, 12], minutes: 9, word: 10, keepsake: 10,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, Y], [28.6, 11.5], [29.6, 11], [30.6, 10.5], [36.4, 11], [37.4, 11.5], [38.4, Y], [57, 11.5], [58, Y]]);
    b.ceil([[0, 3], [4, 1.5], [20, 1], [26, 2], [31, 1], [45, 1.5], [63, 2.5], [67, 3.5]]);
    b.rock(22.4, 7.5, 2.2, 3);                                                     // over for Wick, under for Pom
    b.add('vine', 21.6, 7.4, .8, 4.6, { climb: true }); b.add('vine', 24.6, 7.4, .8, 4.6, { climb: true });
    b.spawn(3.2, Y, 1.8, Y).exit(66.6, Y);
    b.add('denWatcher', 46.4, 2.2, 15, 12.6, { id: 'watch', lid: .34, look: 0 });
    NESTS.forEach(([x], i) => b.add('nest', x - 1.1, (x > 30.6 && x < 36.4 ? 10.5 : Y) - .8, 2.2, .8, { id: 'n' + i, hue: f.nestHue[i], needBeam: true, known: false, full: false, shake: 0 }));
    PUPS.forEach(([x, a], i) => b.add('pup', x - .45, (x > 37.4 && x < 38.4 ? 11.5 : x > 28.6 && x < 29.6 ? 11.5 : Y) - .95, .9, .95, {
      id: 'u' + i, n: i, area: a, note: f.notes[i], hue: f.nestHue[f.homes[i]], nest: f.homes[i], at: x, face: i % 2 ? -1 : 1, needBeam: true, known: false, call: 0, tx: x, idle: 0, walk: 0, mood: 'awake', ring: 0, stare: 0, home: false, alone: 0, twin: i === 3 ? 'u4' : i === 4 ? 'u3' : '',
    }));
    b.keepsake(23.5, Y, 'wick', 10);
    b.add('denDecor', 8.4, 6.2, 5.6, 5.8, { type: 'ribs' }); b.add('denDecor', 1, 10.4, 1.7, 1.6, { type: 'shroom', n: 1 }); b.add('denDecor', 15.6, 10.7, 1.4, 1.3, { type: 'shroom', n: 2 });
    b.add('denDecor', 31.2, 8.9, 1.2, 1.6, { type: 'shroom', n: 0 }); b.add('denDecor', 39.6, 10.5, 1.6, 1.5, { type: 'shroom', n: 1 }); b.add('denDecor', 63.6, 10.2, 1.7, 1.8, { type: 'shroom', n: 2 });
    b.add('denDecor', 15, .9, 3.6, 4.6, { type: 'roots' }); b.add('denDecor', 27, 1.8, 3, 3.6, { type: 'roots' }); b.add('denDecor', 40, 1, 3.4, 5.4, { type: 'roots' }); b.add('denDecor', 22.6, 5.6, 1.8, 1.9, { type: 'shroom', n: 0 });
    for (const [x, w] of [[.5, 8], [25, 3.5], [40.5, 4], [45.4, 3.6], [59, 4]]) b.add('denFur', x, Y, w, .5);
    bury(b, 13, 0, 70);
    b.vars = { locked: true, home: 0, rest: 0 };
  },
  onNote(g, n) {
    const p = g.s.pom; let any = false;
    for (const e of g.all('pup')) {
      if (e.home || Math.abs(e.x + .45 - p.x) > HEAR) continue;
      if (e.note === n) { any = true; e.idle = 0; if (e.stare <= 0) { e.call = 3.8; e.tx = p.x; e.mood = 'awake'; g.fx('squeak', e.x + .4, e.y, 'pom', e.note); } }
      else if (Math.abs(e.x + .45 - p.x) < 8 && !e.call && e.stare <= 0) e.tilt = 1.1;
    }
    if (any) g.s.progress = Math.max(g.s.progress, g.s.tick - 1200);
  },
  update(g) {
    const s = g.s, V = s.vars, pups = g.all('pup');
    for (const e of g.all('nest')) { if (e.lit) e.known = true; e.shake = Math.max(0, e.shake - DT); }
    // the one most squarely in the light stares at it
    let star: Ent | null = null;
    if (s.beam.length) { const [ex, ey] = g.eye(); let bd = .2; for (const e of pups) { const [x, y] = mid(e), a = Math.atan2(y - ey, (x - ex) * s.wick.face), d = Math.abs(a - s.wick.aim) - (V.star === e.id ? .25 : 0); if (!e.home && (e.lit ?? 0) > 2.9 && d < bd) { bd = d; star = e; } } }
    V.star = (star as Ent | null)?.id ?? '';                    // and once it has their eye, another trotting past does not steal it
    for (const e of pups) {
      const x = e.x + .45, [x0, x1] = AREAS[e.area];
      if (e.lit) e.known = true;
      e.ring = Math.max(0, e.ring - DT); if (echoed(g, x, e.y + .5)) { e.ring = 2.2; if (!e.home) g.fx('squeak', x, e.y, 'pom', e.note); }
      e.tilt = Math.max(0, (e.tilt ?? 0) - DT); e.stare = e === star ? .8 : Math.max(0, e.stare - DT); e.walk = 0;
      if (e.home) {
        e.mood = 'asleep';
        if (e.twin && !g.ent(e.twin).home) {                                       // sits up again, looking for the other one
          e.alone += DT; if (e.alone > 6 * g.ease) e.mood = 'awake';
          if (e.alone > 9 * g.ease) { e.home = false; e.alone = 0; e.idle = 9 * g.ease; g.ent('n' + e.nest).full = false; e.x += e.nest === 7 ? -1.2 : 1.2; g.fx('squeak', x, e.y, 'both', e.note); }
        } else e.alone = 0;
        continue;
      }
      e.mood = e.stare > 0 ? 'stare' : e.tilt > 0 ? 'tilt' : 'awake';
      let to = x, v = 0;
      if (e.stare > 0) { e.call = 0; e.idle = 0; e.face = Math.sign(s.wick.x - x) || 1; }
      else if (e.call > 0) { e.call = Math.max(0, e.call - DT); to = e.tx; v = WALK; if (Math.abs(to - x) < .5) { e.call = 0; v = 0; } }
      else { e.idle += DT; if (e.idle > 7 * g.ease && Math.abs(x - e.at) > .2) { to = e.at; v = .7; } }
      to = Math.max(x0, Math.min(x1, to));
      if (v && Math.abs(to - x) > .06) {
        const d = Math.sign(to - x), nx = x + d * v * DT, gy = groundAt(g, nx + d * .2, e.y + .95);
        e.face = d; e.walk = v / WALK; e.x = nx - .45;
        const want = gy - .95; e.y += Math.max(-4 * DT, Math.min(6 * DT, want - e.y));
      } else { const want = groundAt(g, x, e.y + .95) - .95; e.y += Math.max(-4 * DT, Math.min(6 * DT, want - e.y)); }
      for (const [i, n] of g.all('nest').entries()) {
        const near = Math.abs(n.x + 1.1 - (e.x + .45)) < .8; if (!near) { if (e.sniff === i) e.sniff = -1; continue; }
        if (e.nest === i) {
          Object.assign(e, { home: true, call: 0, x: n.x + .65, y: n.y - .3, alone: 0, stare: 0 }); n.full = true; g.fx('purr', n.x + 1.1, n.y); g.fx('glow', n.x + 1.1, n.y); g.progress();
          if (e.twin && !g.ent(e.twin).home) g.fx('squeak', g.ent(e.twin).x, g.ent(e.twin).y, 'both', e.note);
        } else if (e.sniff !== i) { e.sniff = i; e.tilt = .9; n.shake = .6; g.fx('squeak', e.x, e.y, 'both', e.note); }
      }
    }
    // somebody very large and very tired has been watching all along
    const w = g.ent('watch'), home = pups.filter(e => e.home && (!e.twin || g.ent(e.twin).home)).length;
    if (home > V.home) V.home = home;
    const near = pups.filter(e => !e.home).sort((a, b) => Math.abs(a.x - s.wick.x) - Math.abs(b.x - s.wick.x))[0];
    w.look += (Math.max(-1, Math.min(1, ((near?.x ?? s.wick.x) - 54) / 8)) - w.look) * DT * 2;
    w.lid += ((home === 6 ? 1 : .3 + home * .06) - w.lid) * DT * .8;
    if (home === 6) { V.rest += DT; if (V.rest > 1.2 && V.locked) { V.locked = false; g.fx('settle', 54, 6, 'both'); g.fx('open', 66.6, 10); g.solve(); } }
    else if (V.locked) V.rest = 0;
  },
  answer: v => { const f = facts(v); return f.notes.map((n, i) => ['', 'low', 'mid', 'high'][n] + ' pup ' + (i + 1) + ' to nest ' + (f.homes[i] + 1)).join(', '); },
  hints: [
    { pom: 'Something small is about. Hum near it and it will squeak back.', wick: 'Shine at the little ones. What are they wearing round their necks?' },
    { pom: 'Each pup trots to its own note. Stand where you want it to go, then sing.', wick: 'Shine at the nests too. Tell Pom which nest matches the scarf.' },
    { pom: 'The twins share a note and wake if left alone. Bring one close to bed, then fetch the other. Hurry back.', wick: 'A pup in your light sits still and stares. Hold one twin beside its nest while Pom leads the other.' },
  ],
  *bot(b, g) {
    type Go = Generator<void, void, void>;
    const pup = (i: number) => g.ent('u' + i), p = g.s.pom, w = g.s.wick;
    function* over(x: number): Go {                                                // Wick crosses the block by its vines
      if (w.x < 22.4 && x > 24) { yield* b.walk('wick', 22, { hop: false }); yield* b.climb(7.45, 1); yield* b.walk('wick', 25.6, { hop: false }); }
      yield* b.walk('wick', x);
    }
    function* lead(i: number, x: number, ok: () => boolean): Go {
      for (let k = 0; !ok(); k++) {
        if (k > 30) throw new Error('den-3: pup will not come ' + JSON.stringify(pup(i)) + b.where());
        yield* b.walk('pom', Math.max(pup(i).x - 12, Math.min(pup(i).x + 12, x))); yield* b.sing(pup(i).note);
        yield* b.until(() => ok() || pup(i).call <= 0, 8);
      }
    }
    const bed = (i: number) => NESTS[pup(i).nest][0];
    for (const [k, ids] of [[0, [0]], [1, [1, 2]], [2, [5]]] as [number, number[]][]) for (const i of ids) {
      if (pup(i).home) continue;
      yield* b.both(b.walk('pom', PUPS[i][0] - 2), over(Math.max(AREAS[k][0], pup(i).x - 3)));
      yield* b.both(b.voice(0), (function* () { yield* b.face('wick', 1); yield* b.shineAt(pup(i).x + .4, pup(i).y + .5, .5); })());
      yield* lead(i, bed(i), () => pup(i).home);
    }
    for (let k = 0; !(pup(3).home && pup(4).home) || !g.s.solved && k < 1; k++) {
      if (k > 4) throw new Error('den-3: twins');
      const far = pup(3).nest === 7 ? 3 : 4, near = 7 - far;                       // first settle one beside its bed at the right-hand end
      yield* b.until(() => !pup(3).home || pup(4).home, 60); yield* b.until(() => !pup(4).home || pup(3).home, 60);
      if (pup(3).home) break;
      yield* b.both(b.walk('pom', 59.4), over(55.6));
      yield* b.until(() => [3, 4].every(i => Math.abs(pup(i).x + .45 - pup(i).at) < .3), 90);
      const hold = near === 3 ? 51.6 : 60; yield* over(hold); yield* b.face('wick', near === 3 ? 1 : -1); yield* b.shineAt(pup(near).x + .45, pup(near).y + .5, .3, undefined, true);
      yield* lead(far, 59.4, () => Math.abs(pup(far).x + .45 - 59) < 1);
      b.release('wick'); yield* over(55.6); yield* b.face('wick', 1); yield* b.shineAt(pup(far).x + .45, pup(far).y + .5, .3, undefined, true);
      yield* lead(near, bed(near), () => pup(near).home);
      yield* b.walk('pom', bed(far)); b.release('wick'); yield* b.until(() => pup(far).stare <= 0, 3);
      yield* lead(far, bed(far), () => pup(far).home);
    }
    yield* b.until(() => !g.s.vars.locked, 20);
    yield* b.leave();
  },
};
export default room;
