import type { Ent, RoomDef } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { GAP, breath, ground, humAt, shed, touched, type Leg } from './common.ts';

/**
 * Something as big as a hill is walking over the canyon, and it has not noticed them. Its feet are the only way across:
 * ride one, change to the other out in the middle, then hum up into the dark to ask for a lift.
 */
const Y = 20, UP = 14, CYCLE = 11;                         // one foot: down, stay, stride, stay, up and round again
const STAY = 3.1, STRIDE = 2.3;
const facts = (n: number) => { const r = new Rng(n * 97 + 5); return { step: 9 + r.int(2), first: r.next() * CYCLE, second: r.next() * CYCLE, bump: 1 + r.int(2) * .5 }; };
/** Where a foot is, `t` seconds after it comes down. */
function tread(t: number, a: number, b: number): [number, number, boolean] {
  t = ((t % CYCLE) + CYCLE) % CYCLE; const s = (k: number) => k * k * (3 - 2 * k);
  if (t < STAY) return [a, Y, true]; if (t < STAY + STRIDE) { const k = (t - STAY) / STRIDE; return [a + (b - a) * s(k), Y - Math.sin(k * Math.PI) * 2.2, true]; }
  if (t < STAY * 2 + STRIDE) return [b, Y, true]; const q = (t - STAY * 2 - STRIDE) / (CYCLE - STAY * 2 - STRIDE);
  return q < .45 ? [b, Y - s(q / .45) * 13, false] : [a, Y - s((1 - q) / .55) * 13, false];
}
const FEET: [number, number][] = [[21.2, 27.2], [37.2, 43.4], [46.5, 52.7]], FX = 63.4;
const room: RoomDef = {
  id: 'fog-1', place: 0, name: 'Someone Enormous', mode: 'fog', size: [78, 26], variants: [1, 8], minutes: 4,
  build(b, v) {
    const f = facts(v.w), legs: Leg[] = [[0, Y], [f.step, GAP], [f.step + 2, Y], [15, Y - f.bump], [17.5, Y], [20, GAP], [31, Y], [36, GAP], [56.5, Y], [68.6, UP]];
    ground(b, legs); b.spawn(3, Y, 2.1, Y).exit(74, UP);
    FEET.forEach(([x], i) => b.add('bigFoot', x, Y, 2.6, .4, { id: 'foot' + i, solid: 2, tickle: 0, knee: 1.4, lean: 2, down: false }));
    b.add('bigFace', FX, 5, 3.2, .5, { id: 'face', solid: 2, eye: 0, sniff: 0 });
    b.vars = { ...breath(b, 2.8), first: f.first, second: f.second, clock: 0, call: 0, rode: 0, step: f.step };
  },
  update(g) {
    const s = g.s, V = s.vars, p = s.pom; V.clock += DT / (g.ease > 1 ? 1.35 : 1);
    const at = [V.clock + V.first, V.clock + V.second, V.clock + V.second - STAY - STRIDE + .3];
    FEET.forEach(([a, b], i) => {
      const e = g.ent('foot' + i), [x, y, near] = tread(at[i], a, b), down = near && y === Y; g.move(e, x, y); e.solid = near ? 2 : 0; e.knee = 1.2 + (Y - y) * .5; e.tickle = Math.max(0, e.tickle - DT);
      if (down && !e.down) { shed(g, x + 1.3, Y + .4, 5); g.fx('thud', x + 1.3, Y); if (g.standing(p, e)) g.progress(); } e.down = down;
      if (touched(g, x + 1.3, y + .4, .3)) { e.tickle = 1.1; g.fx('giggle', x + 1.3, 6); }
    });
    face(g, g.ent('face'));
  },
  answer: v => JSON.stringify(facts(v.w)),
  hints: [
    { pom: 'Turn your horn with the move buttons, then hum. Three puffs of breath, and they come back slowly.', wick: 'You steer both of you. Ask Pom to hum where you want to look.' },
    { pom: 'Those are feet! Hum ahead and say when one comes down.', wick: 'Hop on a foot when it lands, and let it carry you. In the middle, hop to the next foot.' },
    { pom: 'At the tall cliff, point your horn straight up and hum. Someone is up there.', wick: 'At the tall cliff, stand near it. When the big face comes down, hop on.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, p = g.s.pom, f = [0, 1, 2].map(i => g.ent('foot' + i)), on = (e: Ent) => g.standing(g.s.pom, e), s = () => g.s.pom; void p;
    if (s().x < V.step + 1) { yield* humAt(b, g, 12, Y); yield* b.walk('pom', V.step - .3, { eps: .08 }); yield* b.leap('pom', V.step + 3); }
    for (let k = 0; s().x < 56; k++) {
      if (k > 12) throw new Error('feet ' + b.where()); const far = s().x > 30.5;
      yield* b.walk('pom', far ? 35.5 : 19.5, { eps: .1 }); const e = far ? f[1] : f[0], home = FEET[far ? 1 : 0][0];
      yield* b.until(() => !e.down, 20); yield* humAt(b, g, home + 1, Y); yield* b.until(() => e.down && e.x === home, 40, 'foot'); yield* b.leap('pom', home + 1.4); if (!on(e)) continue;
      yield* b.until(() => e.x > home + 4 && e.down || s().poof > 0, 20); if (s().poof > 0) { yield* b.until(() => s().poof <= 0); continue; }
      yield* b.walk('pom', e.x + 2.3, { eps: .1 }); if (!far) { yield* b.leap('pom', 32.4); continue; }
      yield* b.until(() => f[2].down && f[2].x < 47 || s().poof > 0, 10); if (s().poof > 0) { yield* b.until(() => s().poof <= 0); continue; }
      yield* b.leap('pom', f[2].x + 1.2); if (!on(f[2])) { yield* b.until(() => s().poof <= 0 && s().ground, 5); continue; }
      yield* b.until(() => f[2].x > 52 && f[2].down || s().poof > 0, 20); if (s().poof > 0) { yield* b.until(() => s().poof <= 0); continue; } yield* b.walk('pom', f[2].x + 2.3, { eps: .1 }); yield* b.leap('pom', 58);
    }
    const face = g.ent('face');
    for (let k = 0; s().x < 68.4; k++) {
      if (k > 8) throw new Error('lift'); yield* b.walk('pom', 61.6, { eps: .1 }); if (!V.call) yield* humAt(b, g, FX + .6, 9.6);
      yield* b.until(() => V.call > 0 && face.y > 18.2, 15, 'face'); yield* b.leap('pom', FX + 1.7); if (!on(face)) continue; yield* b.until(() => face.y < UP + .05 || !on(face), 12); if (on(face)) { yield* b.walk('pom', face.x + 2.7, { eps: .1 }); yield* b.leap('pom', 70); }
    }
    yield* b.leave();
  },
};
/** Asleep on its feet, high up. A hum on the chin and it comes down to see who is there; a tickle on the nose and up it goes. */
function face(g: Game, e: Ent) {
  const V = g.s.vars, p = g.s.pom, on = g.standing(p, e), was = e.y; e.sniff = Math.max(0, e.sniff - DT);
  if (!V.call && p.x > 57 && g.s.echoes.some(q => q.aim !== undefined && Math.sin(q.aim) < -.62 && Math.abs(q.x - e.x - 1) < 6 && q.t < .1)) { V.call = DT; V.wait = 0; e.sniff = 1.6; g.fx('snort', e.x, 9); g.progress(); }
  if (!V.call) { g.move(e, e.x, e.y + (Math.max(5, 8.6 + Math.sin(g.time * .7) * .3) - e.y) * DT); e.eye = Math.max(0, e.eye - DT); return; }
  e.eye = Math.min(1, e.eye + DT * 2); V.call += DT;
  if (on) V.rode = Math.min(2, V.rode + DT); else if (p.y > Y - 3) V.rode = Math.max(0, V.rode - DT * .5);
  const up = V.rode > .7; if (up) V.wait = 0; else V.wait += DT; const ty = up ? UP : 18.6;
  if (p.x > 68.6 && p.y <= UP + .2) V.wait += DT * 3; if (V.wait > 14 * g.ease && !on) { V.call = 0; V.rode = 0; }
  g.move(e, e.x + ((up && e.y < 15 ? FX + .6 : FX) - e.x) * DT * 2, e.y + Math.max(-2.2 * DT, Math.min(3.4 * DT, ty - e.y))); if (Math.floor(was) !== Math.floor(e.y) && !on && e.y > 17) e.sniff = 1.2;
}
export default room;
