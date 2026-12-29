import type { Build } from '../../core/build.ts';
import type { RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng } from '../../core/rng.ts';
import { FRIENDS, putBack, voiceNow } from './help.ts';

/**
 * It has slept, and it wants to run. One undivided picture, four long galleries down through the cave. Pom's voice makes
 * it leap for the bell-fruit that only Pom hears; Wick's blink wakes the paper lanterns that only Wick's folk hang. Where
 * the friends stand on its back leans it faster or slower. Nothing can be lost: whatever is missed follows them down.
 * Half way it stops in the dark to teach them its own song, a note for Pom and a blink for Wick, and the cave lights up.
 */
const W = 104, GAP = 14, BASE = 12, RUNS = 4, LEFT = 11, RIGHT = 93, BACK = 3.4, LONGBACK = 7.4, DROP = 11;
const RUN = RIGHT - LEFT, LEG = RUN + DROP, END = LEG * (RUNS - 1) + RUN - 9, STOP = LEG * 2 + 30;
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Height of the ground in gallery k. Level at both ends, rolling between. */
export const ground = (x: number, k: number) => BASE + k * GAP + (Math.sin(x * .13 + k * 2) * 1 + Math.sin(x * .31 + k) * .45) * smooth((x - 17) / 8) * smooth((87 - x) / 8);
/** Where the Grumble is after running s units: middle of its back, ground beneath, facing. */
function along(s: number): { x: number; y: number; f: 1 | -1; k: number; fall: number } {
  const k = Math.min(RUNS - 1, Math.floor(s / LEG)), d = s - k * LEG, right = k % 2 === 0, f = right ? 1 : -1;
  if (d <= RUN) { const x = right ? LEFT + d : RIGHT - d; return { x, y: ground(x, k), f, k, fall: 0 }; }
  const t = (d - RUN) / DROP, x = (right ? RIGHT : LEFT) + f * Math.sin(t * Math.PI) * 2.4;      // over the edge, turn, and down
  return { x, y: BASE + k * GAP - Math.sin(Math.min(1, t * 2) * Math.PI) * .9 + GAP * smooth(Math.max(0, t - .18) / .82) ** 1.25, f: (t < .5 ? f : -f) as 1 | -1, k, fall: t };
}
// the fourteenth stands aside so that no bell-fruit hides the mark on the great lantern
const slots = Array.from({ length: 24 }, (_, i) => ({ k: Math.floor(i / 6), x: i === 13 ? 28.4 : 22 + (i % 6) * 11.6 })).filter((_, i) => i > 0);
const facts = (v: Variant) => {
  const p = new Rng(v.p * 41 + 5), q = new Rng(v.w * 67 + 9), bell = slots.filter((_, i) => i % 2 === 0), lamp = slots.filter((_, i) => i % 2 === 1);
  return { bells: p.shuffle(bell).slice(0, 9).sort((a, b) => bell.indexOf(a) - bell.indexOf(b)), lamps: q.shuffle(lamp).slice(0, 9).sort((a, b) => lamp.indexOf(a) - lamp.indexOf(b)).map(s => ({ ...s, hue: HUES[q.int(3)] })), song: p.shuffle([1, 2, 3]), beat: q.shuffle([0, 1, q.int(2)]) };
};

function cave(b: Build) {
  b.rock(0, 0, W, 58);
  for (let k = 0; k < RUNS; k++) for (let x = .5; x < W - .5; x += .5) {
    const y = Math.round(ground(x + .25, k) * 2) / 2, top = BASE + k * GAP - 10.5 + Math.round((Math.sin(x * .4 + k * 3) * .7 + Math.sin(x * .17) * .8) * 2) / 2;
    b.carve(x, top, .5, y - top);
  }
  b.carve(89, 2, 14.5, 24).carve(.5, 16, 14.5, 24).carve(89, 30, 14.5, 24);
}

const room: RoomDef = {
  id: 'den-6', place: 3, name: 'The Ride', mode: 'open', size: [W, 58], variants: [6, 6], minutes: 4,
  build(b, v) {
    const f = facts(v);
    cave(b);
    b.spawn(3.6, BASE, 2.2, BASE).exit(4.2, BASE + 3 * GAP);
    b.add('denRide', LEFT - LONGBACK / 2, BASE - 1.4, LONGBACK, .5, { id: 'ride', solid: 2, f: 1, lie: 1, awake: 0, tilt: 0, air: 0, run: 0, sing: 0, got: [], pups: 6 });
    f.bells.forEach((s, i) => b.add('bellFruit', s.x - .6, ground(s.x, s.k) - BACK - 6.1, 1.2, 1.3, { id: 'b' + i, k2: s.k, ring: 0, fly: 0 }));
    f.lamps.forEach((s, i) => b.add('sleepLantern', s.x - .6, ground(s.x, s.k) - BACK - 4.6 - (i % 3) * .7, 1.2, 1.5, { id: 'l' + i, k2: s.k, hue: s.hue, wake: 0, fly: 0 }));
    const r = new Rng(61);
    for (let k = 0; k < RUNS; k++) for (let i = 0; i < 9; i++) { const x = 16.5 + i * 8.6 + r.next() * 2.5, h = 1.2 + r.next() * 1.8; b.add('rideShroom', x, ground(x + .6, k) - h + .1, 1.4, h, { n: r.int(3) }); if (i % 3 === 1) b.add('leafHeap', x + 3.6, ground(x + 4.6, k) - .7, 2.4, .8, { k2: k, x0: x + 3.6, hit: 0 }); }
    for (let k = 0; k < RUNS; k++) { for (let i = 0; i < 3; i++) b.add('denDecor', 23 + i * 25 + k * 3, BASE + k * GAP - 9.6, 3.6, 4, { type: 'roots' }); const x = 34 + k * 9; b.add('denDecor', x, ground(x + 2, k) - 4.6, 5.4, 4.9, { type: k % 2 ? 'hull' : 'ribs' }); }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) b.add('denBuried', 18 + i * 9.5 + k * 2, BASE + k * GAP + 1.5, 2, 2, { n: i + k * 3 });
    for (let i = 0; i < 12; i++) b.add('denBuried', 2 + i * 8.6, BASE + 3 * GAP + 1.8, 2, 2, { n: i });
    b.add('denFur', .5, BASE, 18, .5); b.add('denFur', .5, BASE + 3 * GAP, 24, .5);
    b.add('howlCue', LEFT + 30 - 8.5, ground(LEFT + 22, 2) - 9.9, 2, 3, { id: 'howl', on: false, n: 0, note: f.song, blink: f.beat, t: 0, flash: 0, gotP: 0, gotW: 0, glory: 0, tog: [0, 0] });
    b.add('homeLight', .5, BASE + 3 * GAP - 9, 9, 9, { id: 'light' });
    b.vars = { locked: true, s: 0, sp: 0, jy: 0, jv: 0, voice: 0, blink: 0, on: 0, go: false, home: false, late: 0, echo: 0, note: 0 };
  },
  onNote(g, n) {
    const V = g.s.vars, h = g.ent('howl');
    if (h.on) { if (h.n > 2) h.tog[0] = 2.5 * g.ease; else if (n === h.note[h.n]) { if (!h.gotP) g.fx('chime', h.x + 14, h.y + 3); h.gotP = 1; } else { g.fx('giggle', h.x + 14, h.y + 3); h.t = 0; } }
    V.voice = 2; V.want = .35; V.echo = .55; V.note = n; },
  onBlink(g, long) {
    const V = g.s.vars, w = g.s.wick, h = g.ent('howl'); V.blink = 2;
    if (h.on) { if (h.n > 2) h.tog[1] = 2.5 * g.ease; else if (+long === h.blink[h.n]) { if (!h.gotW) g.fx('chime', h.x + 1, h.y + 1); h.gotW = 1; } else { g.fx('giggle', h.x + 1, h.y + 1); h.t = 0; } }
    for (const e of g.all('sleepLantern')) if (!e.wake && !e.fly && Math.hypot(e.x + .6 - w.x, e.y + .7 - w.y + 1.5) < 13) { e.wake = .01; g.fx('chime', e.x + .6, e.y); }
  },
  update(g) {
    const s = g.s, V = s.vars, e = g.ent('ride');
    if (voiceNow(g) >= 0) { V.voice = 2; V.want = .35; }
    if (s.beam.length) { V.blink = 2; for (const l of g.all('sleepLantern')) if ((l.lit ?? 0) > 2.9 && !l.wake) { l.wake = .01; g.fx('chime', l.x + .6, l.y); } }
    V.voice = Math.max(0, V.voice - DT); V.blink = Math.max(0, V.blink - DT); V.want = Math.max(0, (V.want ?? 0) - DT);

    // a song and a light together: the kindest way to be woken
    if (!V.up && V.voice > 0 && V.blink > 0) { V.up = true; g.progress(); g.fx('hum-high', LEFT + 4, BASE - 3); g.fx('giggle', LEFT, BASE - 3); }
    if (V.up) e.awake = Math.min(1, e.awake + DT * .8);
    if (V.echo > 0) { V.echo -= DT; if (V.echo <= 0 && V.up && !g.ent('howl').on) { e.sing = 1.1; g.fx(['', 'hum-low', 'hum-mid', 'hum-high'][V.note], e.x + 4, e.y - 1); } }   // it sings back
    e.sing = Math.max(0, e.sing - DT);

    // its own song: three calls to answer, in either order and any time, then everybody at once
    const howl = g.ent('howl');
    howl.tog = howl.tog.map((x: number) => Math.max(0, x - DT)); howl.glory = howl.n > 3 ? Math.min(1, howl.glory + DT * .9) : 0;
    if (howl.on) {
      const was = howl.t; howl.t = (was + DT) % 3.4; const l = howl.n > 2 ? 3 : howl.blink[howl.n] ? 1.5 : .3;
      howl.flash += ((howl.t > .6 && howl.t < .6 + l && !howl.gotW ? 1 : 0) - howl.flash) * Math.min(1, DT * 16);
      if (was <= .6 && howl.t > .6 && !howl.gotP) { e.sing = .9; g.fx(howl.n > 2 ? 'hum-high' : ['', 'hum-low', 'hum-mid', 'hum-high'][howl.note[howl.n]], e.x + 4, e.y - 1); }
      if (howl.n < 3 ? howl.gotP && howl.gotW : howl.tog[0] > 0 && howl.tog[1] > 0) {
        howl.n++; howl.gotP = howl.gotW = 0; howl.t = 0; g.progress(); g.fx('chime', howl.x + 1, howl.y, 'both', howl.n);
        if (howl.n > 3) { howl.on = false; howl.flash = 0; e.sing = 2.6; for (const q of ['hum-low', 'hum-mid', 'hum-high', 'solved', 'glow']) g.fx(q, e.x + 4, e.y - 2); for (const h of g.all('leafHeap')) if (h.k2 === 2) h.hit = 1; }
      }
    }

    const both = g.standing(s.pom, e) && g.standing(s.wick, e);
    if (!V.go && V.up && e.awake >= 1) { V.on = both ? V.on + DT : 0; if (V.on > .7) { V.go = true; g.progress(); g.fx('whoosh', e.x + 4, e.y); } }
    if (V.go && !V.home) V.lie = Math.max(0, (V.lie ?? 1) - DT * 1.4);
    if (V.go && !V.home && V.lie === 0) {
      const lean = ((s.pom.x + s.wick.x) / 2 - e.x - LONGBACK / 2) / (LONGBACK / 2) * e.f;
      e.tilt += (lean - e.tilt) * DT * 3;
      const at = along(V.s), halt = howl.n < 5 && V.s > STOP - 8 && V.s <= STOP, want = halt ? 1 + (STOP - V.s) * .5 : V.s > END - 7 ? 1.2 + (END - V.s) * .55 : 4.7 + Math.max(-1, Math.min(1, lean)) * 1.7 + (at.fall ? 2.6 : 0);
      V.sp += (want - V.sp) * DT * (halt ? 4 : 2.2); V.s = Math.min(END, V.s + V.sp * DT);
      if (howl.n < 5 && V.s >= STOP) { V.s = STOP; V.sp = 0; if (howl.n > 3) { if (howl.glory >= 1 && e.sing <= 0) howl.n = 5; } else if (!howl.on) { howl.on = true; howl.t = 0; g.progress(); g.fx('settle', e.x + 4, e.y); } }
      if (V.want > 0 && V.jy === 0 && !at.fall) { V.jv = 9.4; V.want = 0; g.fx('whoosh', e.x + 4, e.y + 2); g.fx('giggle', e.x + 3, e.y); }
      if (V.s >= END) { V.home = true; V.sp = 0; g.progress(); g.fx('settle', e.x + 4, e.y); }
      const near = Math.floor(V.s / LEG); if (near > (V.leg ?? 0)) { V.leg = near; g.progress(); g.fx('boom', at.x, at.y); }
    }
    if (V.jy > 0 || V.jv > 0) { V.jv -= 17 * DT; V.jy = Math.max(0, V.jy + V.jv * DT); if (V.jy === 0) { V.jv = 0; g.fx('thud', e.x + 4, e.y + 3); g.fx('land', e.x + 4, e.y + BACK, 'both', 7); } }
    if (V.home) { V.lie = Math.min(1, V.lie + DT * .7); V.late += DT; e.tilt *= 1 - DT * 3; }
    const at = along(V.s), lie = smooth(V.go ? V.lie : 1), gait = V.go && !V.home ? Math.sin(V.s * 1.35) * .1 * Math.min(1, V.sp / 4) : 0;
    e.f = at.f; e.lie = lie; e.air = V.jy; e.fall = at.fall; e.run = V.s; e.sp = V.sp;
    // the ground is smoothed under so big a stride, so nobody is shaken
    g.move(e, at.x - LONGBACK / 2, (at.fall ? at.y : (ground(at.x - 1.6, at.k) + at.y + ground(at.x + 1.6, at.k)) / 3) - (BACK - 2 * lie) - V.jy + gait * (V.jy ? 0 : 1));

    for (const [i, who] of FRIENDS.entries()) {
      const a = s[who];
      if (!V.go) { if (a.x > 26 || a.y > 15) putBack(g, a, 5 + i, BASE); continue; }
      if (V.home) { if (a.y < BASE + 2 * GAP) putBack(g, a, 7 + i, BASE + 3 * GAP); continue; }      // walked back to the start after it all? The way out is down here
      const mx = e.x + LONGBACK / 2 + (i ? -.9 : .9) * e.f;
      if (a.poof <= 0 && (Math.abs(a.x - mx) > 7 || a.y > e.y + 2.2 || a.y < e.y - 9)) g.poof(a);          // tumbled off? A tail scoops them up
      if (a.poof > 0) { a.sx = mx; a.sy = e.y; if (a.poof < .35) { a.x = mx; a.y = e.y; } continue; }
      if (!a.ground) { a.x += e.dx!; if (e.dy! > 0 || a.y > e.y - 1) a.y += e.dy!; if (a.vy >= 0 && a.y > e.y - .02) { a.y = e.y; a.vy = 0; } }
      a.x = Math.max(e.x + .6, Math.min(e.x + LONGBACK - .6, a.x));
    }

    // treasures
    const cx = e.x + LONGBACK / 2, take = (t: any, hue: string) => { t.gone = true; e.got = [...e.got, hue]; g.fx('glow', cx, e.y); g.fx('chime', cx, e.y - 2, 'both', e.got.length); g.s.progress = g.s.tick; };
    const fly = (t: any, i: number, hue: string) => { t.fly += DT; const k = Math.min(1, DT * (2 + t.fly * 5)), tx = cx + Math.sin(i * 2.4) * 2, ty = e.y - 1.4; t.x += (tx - t.x) * k; t.y += (ty - t.y) * k; if (Math.hypot(tx - t.x, ty - t.y) < .7 || t.fly > 2.5) take(t, hue); };
    g.all('bellFruit').forEach((t, i) => {
      t.ring = Math.max(0, t.ring - DT);
      if (t.fly) return fly(t, i, 'bell');
      const x = t.x + .6, y = t.y + .7;
      if ((Math.abs(x - cx) < 4.4 && y > e.y - 4.9 && y < e.y + 2) || FRIENDS.some(w => Math.hypot(s[w].x - x, s[w].y - s[w].h - y) < 1.3)) { t.fly = .01; t.ring = 1; g.fx('ring', x, y, 'both', i); }
      else if (V.home && V.late > .6 + i * .22) { t.x = cx + 15; t.y = e.y - 5 - i % 3; t.fly = .01; g.fx('ring', cx + 8, y, 'both', i); }
    });
    g.all('sleepLantern').forEach((t, i) => {
      if (t.wake) { t.wake = Math.min(1, t.wake + DT * 2.5); if (t.wake >= 1) fly(t, i + 5, t.hue); }
      else if (V.home && V.late > .7 + i * .22) { t.wake = .4; t.x = cx + 14; t.y = e.y - 4 - i % 4; }
    });
    for (const h of g.all('leafHeap')) { h.hit = Math.max(0, h.hit - DT * .6); if (!h.hit && V.go && at.k === h.k2 && V.jy < .4 && Math.abs(h.x0 + 1.2 - cx) < 3.4 && V.sp > 1) { h.hit = 1; g.fx('crunch', h.x0 + 1.2, e.y + 2.6); g.fx('rustle', h.x0 + 1.2, e.y + 2.6); } }

    if (V.home && V.late > 3.2 && V.locked && !g.all('bellFruit').length && !g.all('sleepLantern').length) { V.locked = false; g.solve(); g.fx('open', 4.2, BASE + 3 * GAP - 2); }
  },
  answer: v => { const f = facts(v); return 'leap at ' + f.bells.map(b => `${b.k + 1}:${Math.round(b.x)}`).join(' ') + '; blink at ' + f.lamps.map(b => `${b.k + 1}:${Math.round(b.x)}${b.hue[0]}`).join(' '); },
  hints: [
    { pom: 'It is fast asleep and smiling. Sing it awake, gently.', wick: 'Give it a little light while Pom sings.' },
    { pom: 'It is awake! Hop up on its back. Any song or call makes it leap.', wick: 'Climb aboard with Pom. Blink at sleeping lanterns to wake them. If a big one blinks at you, copy it: quick or long.' },
    { pom: 'Leap for the chimes over your heads. When it stops and howls, sing the same note back. Then all together!', wick: 'Nothing can go wrong. Whatever you miss will follow you home.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, e = g.ent('ride');
    if (!V.up) { yield* b.sing(3); yield* b.blink(); yield* b.sing(2); yield* b.blink(); }
    yield* b.until(() => e.awake >= 1, 5);
    if (!V.go) {
      for (const who of ['pom', 'wick'] as const) if (!g.standing(g.s[who], e)) { yield* b.walk(who, e.x - .6 + (g.s[who].x > e.x + 4 ? 8.6 : 0), { hop: false }); yield* b.leap(who, e.x + LONGBACK / 2 + (who === 'pom' ? 1 : -1)); }
      yield* b.until(() => V.go, 8, 'to set off');
    }
    let sing = 0, blink = 0;
    while (!V.home) {
      const h = g.ent('howl');
      if (h.on) { b.release('pom'); sing = blink = 0; yield* b.wait(.5); if (!h.gotP) yield* b.sing(h.n > 2 ? 2 : h.note[h.n]); if (h.on && !h.gotW) yield* b.blink(h.n > 2 || !!h.blink[h.n]); yield* b.wait(.4); continue; }
      const cx = e.x + LONGBACK / 2, k = Math.floor(V.s / LEG);
      if (!sing && V.jy === 0 && g.all('bellFruit').some(t => t.k2 === k && !t.fly && (t.x + .6 - cx) * e.f < 5.6 && (t.x + .6 - cx) * e.f > 1)) sing = 9;
      if (!blink && g.all('sleepLantern').some(t => t.k2 === k && !t.wake && (t.x + .6 - cx) * e.f < 7 && (t.x + .6 - cx) * e.f > -3)) blink = 9;
      if (sing > 1) { b.pom.act = true; b.pom.my = -1; } if (sing) sing--;
      if (blink > 1) b.wick.act = true; if (blink) blink--;
      yield;
    }
    yield* b.until(() => !V.locked, 15, 'for the last lanterns');
    yield* b.leave();
  },
};
export default room;
