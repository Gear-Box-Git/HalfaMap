import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';

/**
 * Pom follows gear trains through the rock to learn what each lever does. Wick sees which opening is
 * wanted and which pins hold the door. First one friend lifts the other ("stop!"), then the reverse, to a
 * different opening that only the friend on the far side can read,
 * then both pull at once, on opposite sides of a hill only one of them fits through or over. That sets the great wheel turning
 * with four doors in it. Pom hears which are hollow as they go by, Wick sees which are nailed shut, and letting go stops it.
 */
const FLOOR = 12.5, LEVEL = [10, 7, 4], START = [4.4, 7.2, 10], BACK = [23.2, 26], PRANK = [2, 12.2, 28.2], PINS = [37, 41, 42];
const PULL: [number, number][] = [[33.2, FLOOR], [33.4, 9], [35.8, FLOOR]];      // in the crawlway, on the hill, beyond it
const LIFT_X = 14.2, SPEED = 1.7;
/** Two of the wheel's four doors: hollow for Pom, nailed up for Wick. The one at the bottom to begin with is never the way. */
const TWO = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], STEP = 2.3;
const facts = (v: Variant) => {
  const r = new Rng(v.w * 13 + 3);
  return { first: perm(v.p % 6, 3), back: Math.floor(v.p / 6) % 2, pins: perm(Math.floor(v.p / 12), 3), level: v.w % 3, loose: Math.floor(v.w / 3) % 3, level2: (v.w % 3 + 1 + Math.floor(v.w / 9)) % 3, hues: r.shuffle([...HUES]), hollow: TWO[(v.p * 5 + Math.floor(v.p / 6)) % 6], nailed: TWO[(v.w * 5 + 1) % 6], doors: r.shuffle(['teal', 'yellow', 'coral', 'cream']) };
};
const ways = (v: Variant) => { const f = facts(v); return f.hollow.filter(i => !f.nailed.includes(i)); };
/** The lever of the last three that must be left alone. */
const idle = (v: Variant) => { const f = facts(v); return f.pins.indexOf(f.loose); };

const room: RoomDef = {
  id: 'rim-4', place: 0, name: 'The Two Levers', size: [51, 16], variants: [72, 18], word: 3, minutes: 7,
  valid: v => { const w = ways(v); return w.length === 1 && w[0] > 0; },
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, FLOOR]]).ceil([[0, 2], [6, 1.5], [13.5, .5], [18, 1.5], [29, 2], [36.5, 5], [44, 2.5]]);
    b.rock(17.5, 0, 2, 16); for (const y of LEVEL) b.carve(17.5, y - 2.5, 2, 2.5);
    b.rock(30.5, 9, 4, 3.5).carve(30.5, 11, 4, 1.5); b.add('vine', 29.6, 8.8, .8, 3.7, { climb: true });
    b.spawn(3.2, FLOOR, 2, FLOOR).exit(47.6, FLOOR);
    b.add('flags', .8, 2.4, 12, 2, { s: 1 }); b.add('flags', 20, 2, 10, 2, { s: 0 }); b.add('flags', 43.6, 2.9, 7, 1.3, { s: 2 });
    b.add('mural', 5.4, 5.2, 2.4, 2, { id: 'want', hues: [f.hues[f.level]], needBeam: true });
    b.add('mural', 24.6, 5.2, 2.4, 2, { id: 'want2', hues: [f.hues[f.level2]], needBeam: true });
    b.add('lift', LIFT_X, FLOOR, 3.2, .5, { id: 'lift', solid: 2 });
    LEVEL.forEach((y, i) => b.add('shutter', 17.5, y - 2.5, .5, 2.5, { id: 'sh' + i, solid: 1, block: true, top: y - 2.5, hue: f.hues[i], peep: 0 }));
    PRANK.forEach((x, i) => b.add('prank', x - .6, FLOOR - 1.2, 1.2, 1.2, { id: 'k' + i, v: i % 2, up: 0 }));
    const lever = (id: string, x: number, y: number, what: string, lane: number, tx: number, ty: number) => {
      b.add('lever', x - .5, y - 1.4, 1, 1.4, { id, use: 'both', what, on: false }); b.add('train', x, y, .1, .1, { id: 't' + id, lane, tx, ty, on: false });
    };
    const to: [string, number][] = [['lift', LIFT_X + 1.6], ['k0', PRANK[0]], ['k1', PRANK[1]]];
    f.first.forEach((k, i) => lever('a' + i, START[i], FLOOR, to[k][0], 13.4 + i * .75, to[k][1], FLOOR));
    [0, 1].forEach(i => { const up = f.back === i; lever('b' + i, BACK[i], FLOOR, up ? 'lift' : 'k2', 13.5 + i * .8, up ? LIFT_X + 1.6 : PRANK[2], FLOOR); });
    f.pins.forEach((k, i) => lever('c' + i, ...PULL[i], 'p' + k, 13.4 + i * .75, PINS[k], FLOOR));
    PINS.forEach((x, i) => b.add('pin', x - .4, FLOOR - 1.7, .8, 1.7, { id: 'p' + i, up: f.loose === i ? 0 : 1, holds: f.loose !== i }));
    b.add('cogdoor', 36.3, 5, 5.4, 7.5, { id: 'door', turn: 0, hollow: f.hollow, nailed: f.nailed, hues: f.doors, knock: 0, open: false }); b.add('stopper', 38.1, 5, 1.8, 7.5, { id: 'stop', solid: 1, block: true });
    b.vars = { dir: -1, level: f.level, levels: [f.level, f.level2], lifter: f.first.indexOf(0), back: f.back, idle: idle(v), both: 0, spin: false, jam: 0, way: ways(v)[0], open: false, docked: -1, moved: 0 };
  },
  update(g) {
    const s = g.s, V = s.vars, lift = g.ent('lift');
    V.level = V.levels[s.wick.x > 19.6 && s.pom.x < 19.6 ? 1 : 0];              // the second rider is wanted somewhere else
    let drive = false;
    const levers = g.all('lever'), own = (who: 'pom' | 'wick') => levers.filter(l => g.holding(who, l)).sort((a, b) => Math.abs(s[who].x - a.x - .5) - Math.abs(s[who].x - b.x - .5) || Math.abs(s[who].y - a.y - a.h) - Math.abs(s[who].y - b.y - b.h))[0];
    const held = [own('pom'), own('wick')];
    for (const l of levers) {
      const on = held.includes(l); if (on !== l.on) { g.fx('creak', l.x, l.y, 'pom'); if (on) g.fx('clack', l.x + .5, l.y); }
      l.on = on; g.ent('t' + l.id).on = on; if (on && l.what === 'lift') drive = true;
    }
    for (const k of g.all('prank')) {
      const on = levers.some(l => l.on && l.what === k.id); if (on && k.up < .05) g.fx(k.v ? 'rustle' : 'boing', k.x + .6, k.y);
      k.up = on ? Math.min(1, k.up + DT * 7) * (k.v ? 1 : .86 + Math.sin(g.time * 14) * .14) : Math.max(0, k.up - DT * 3);
      if (on && !k.v) for (const a of [s.pom, s.wick]) if (a.ground && g.touching(a, k)) { a.vy = -7; a.ground = false; a.y -= .02; g.fx('hop', a.x, a.y, 'both', 0, a.who); }
    }
    // the lift goes up and down for as long as its lever is held, and settles at the nearest sill when let go
    const stops = [FLOOR, ...LEVEL], near = stops.reduce((a, y) => Math.abs(y - lift.y) < Math.abs(a - lift.y) ? y : a);
    if (drive) {
      V.moved += DT; if (g.slide(lift, LIFT_X, V.dir < 0 ? LEVEL[2] : FLOOR, SPEED / Math.min(2, g.ease))) { V.dir = -V.dir; g.fx('thud', lift.x + 1.6, lift.y, 'pom'); }
      if (s.tick % 30 === 0) g.fx('creak', lift.x + 1.6, lift.y, 'pom'); V.docked = -1;
    } else if (Math.abs(near - lift.y) < 1.1) {
      if (g.slide(lift, LIFT_X, near, 1.6) && V.docked < 0) { V.docked = stops.indexOf(near); g.fx('click', lift.x + 1.6, lift.y); if (V.docked > 0 && V.moved > .5) { if (V.docked - 1 === V.level) g.progress(); else { g.ent('sh' + (V.docked - 1)).peep = 2.2; g.fx('giggle', 17.5, near - 1); } } V.moved = 0; }
    }
    LEVEL.forEach((y, i) => {
      const e = g.ent('sh' + i), at = V.docked === i + 1; e.peep = Math.max(0, e.peep - DT);
      const doorway = [s.pom, s.wick].some(a => a.x > 17 && a.x < 18.6 && a.y > y - 2.5 && a.y < y + .4);
      const open = i === V.level && (at || (e.y < e.top - .2 && doorway));
      g.slide(e, e.x, open ? e.top - 2.2 : e.top, 6);
    });
    // the pins
    const door = g.ent('door'), stop = g.ent('stop'); let down = 0;
    for (const p of g.all('pin')) {
      const on = levers.some(l => l.on && l.what === p.id), want = V.open ? 0 : p.holds ? (on ? 0 : 1) : on ? 1 : 0;
      const was = p.up; p.up += Math.max(-DT * 5, Math.min(DT * 5, want - p.up)); if (was < .5 && p.up >= .5) g.fx(p.holds ? 'click' : 'boing', p.x, p.y); if (was >= .5 && p.up < .5) g.fx('clack', p.x, p.y);
      if (p.up < .05) down++;
    }
    // both pulling: the wheel goes round for as long as they hold on, then rolls to rest on its nearest door
    V.both = down === 3 ? V.both + DT : 0; V.jam = Math.max(0, V.jam - DT); door.knock = Math.max(0, door.knock - DT);
    if (!V.open) {
      const was = door.turn;
      if (V.both > .4 && V.jam <= 0) {
        if (!V.spin) { V.spin = true; g.progress(); g.fx('boom', door.x + 2.7, door.y + 6); }
        door.turn += DT / (STEP * Math.min(1.6, g.ease)); if (s.tick % 80 === 0) g.fx('creak', door.x + 2.7, door.y + 7, 'pom');
      } else if (V.spin) {
        const rest = Math.round(door.turn), d = rest - door.turn; door.turn = Math.abs(d) < DT ? rest : door.turn + Math.sign(d) * DT;
        if (door.turn === rest) {
          V.spin = false; const at = rest % 4, x = door.x + 2.7;
          if (at === V.way) { V.open = door.open = true; stop.gone = true; g.fx('open', x, 11); g.fx('boom', x, 11); g.solve(); }
          else { V.jam = 1.6; g.fx('thud', x, 11); g.fx('giggle', x, 11); door.shake = 1; }
        }
      }
      if (Math.floor(door.turn) > Math.floor(was)) { door.knock = 1.1; g.fx('knock', door.x + 2.7, 11, 'pom', door.hollow.includes(Math.floor(door.turn) % 4) ? 1 : 0); }
    }
    door.shake = Math.max(0, (door.shake ?? 0) - DT);
  },
  answer: v => { const f = facts(v); return `${['left', 'middle', 'right'][f.first.indexOf(0)]} to ${['low', 'middle', 'high'][f.level]} then ${['low', 'middle', 'high'][f.level2]}, not ${['crawl', 'hill', 'far'][idle(v)]}, door ${ways(v)[0]}`; },
  hints: [
    { pom: 'Hum by a lever. Gears run through the rock. Where do they go?', wick: 'Shine on the sign. One opening in the shaft has the same mark.' },
    { pom: 'Hold the lever that runs to the lift. Let go when Wick says stop! When you ride, ask which opening is yours.', wick: 'Ride up. Say stop! when you reach your mark. Then Pom rides. Is there a new sign on your side?' },
    { pom: 'Follow each gear line to its pin. Tell Wick which lever moves which. When the wheel turns, listen for hollow doors.', wick: 'Two gold pins hold the big wheel. Tell Pom which. Pull both at the same time. The wheel has doors in it, and two are nailed shut. Let go to stop it!' },
  ],
  *bot(b, g) {
    const V = g.s.vars, lift = g.ent('lift'), W = g.s.wick, P = g.s.pom, S = g.s;
    void W; void P;
    const send = function* (rider: 'pom' | 'wick', holder: 'pom' | 'wick', lv: Ent) {
      const to = function* (y: number) { b.latch(holder, { use: true }); yield* b.until(() => Math.abs(lift.y - y) < .3, 30, 'for the lift'); b.release(holder); yield* b.until(() => lift.y === y, 5, 'for the lift to settle'); };
      yield* b.walk(holder, lv.x + .5);
      if (S[rider].x > 13.6) yield* b.walk(rider, 13);
      if (lift.y !== FLOOR) yield* to(FLOOR);
      yield* b.walk(rider, 15.8); yield* to(LEVEL[V.level]);
      yield* b.wait(.5); yield* b.walk(rider, 21.4);
      yield* b.until(() => S[rider].ground, 5);
    };
    if (S.wick.x < 19) {
      if (S.tick < 60) { yield* b.walk('wick', 3.6); yield* b.shineAt(6.6, 6.2, .8); yield* b.voice(1); }
      yield* send('wick', 'pom', g.ent('a' + V.lifter));
    }
    if (S.wick.x > 19 && S.pom.x < 19) { yield* b.walk('wick', 23.6); yield* b.face('wick', 1); yield* b.shineAt(25.8, 6.2, .8); }
    if (S.pom.x < 19) yield* send('pom', 'wick', g.ent('b' + V.back));
    if (!V.open) {
      yield* b.walk('pom', 29.6); yield* b.voice(1);
      const wickTo = V.idle === 1 ? 'c2' : 'c1', pomTo = V.idle === 0 ? 'c2' : 'c0';
      yield* b.walk('pom', g.ent(pomTo).x + .5, { hop: false });
      yield* b.walk('wick', 30, { eps: .05 }); yield* b.climb(9, 1); yield* b.walk('wick', 33.4);
      if (wickTo === 'c2') yield* b.walk('wick', PULL[2][0]);
      const door = g.ent('door');
      for (let n = 0; n < 5 && !V.open; n++) {
        b.latch('pom', { use: true }); b.latch('wick', { use: true });
        yield* b.until(() => V.spin && Math.abs(door.turn % 4 - V.way) < .12, 40, 'for the right door'); b.release('pom'); b.release('wick');
        yield* b.until(() => !V.spin && V.jam <= 0, 8, 'for the wheel to rest');
      }
    } else { yield* b.walk('pom', 36, { hop: false }); yield* b.walk('wick', 30, { eps: .05 }); yield* b.climb(9, 1); }
    yield* b.until(() => !!g.ent('stop').gone, 6);
    yield* b.leave();
  },
};
export default room;
