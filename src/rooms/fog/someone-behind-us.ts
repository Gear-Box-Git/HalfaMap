import type { Ent, RoomDef } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { GAP, breath, ground, humAt, shed, touched, type Leg } from './common.ts';

/**
 * Little footsteps, a moment behind theirs. Hum back and they stop. It is shy, so it only comes while nobody looks, and
 * it turns out to be just the right height for a step. Then the dark ahead frightens it, and it only comes while they do
 * look: Pom's player lights the way behind, Wick's player walks ahead from memory. At the end, the great bell answers.
 */
const W1 = 24, PIT = 37, FAR = 42.6, DROP = 47, W2 = 73, LOW = 12, HIGH = 9, PW = 2.6, PH = 1.5;
const facts = (n: number) => { const r = new Rng(n * 29 + 11), a = 51 + r.int(3), c = 61 + r.int(3); return { early: 9.5 + r.int(3) * .5, bump: 15 + r.int(3), mid: 28 + r.int(3), a, hill: a + 4.5, c, second: 66 + r.int(3) }; };
const plan = (n: number): Leg[] => { const f = facts(n); return [[0, LOW], [f.early, GAP], [f.early + 2, LOW], [f.bump, LOW - 1], [f.bump + 2, LOW], [W1, HIGH], [f.mid, GAP], [f.mid + 2, HIGH], [PIT, GAP], [FAR, HIGH], [DROP, LOW], [f.a, GAP], [f.a + 2.2, LOW], [f.hill, LOW - 1], [f.hill + 1.5, LOW], [f.c, GAP], [f.c + 2.2, LOW], [f.second, LOW - 1], [f.second + 1.5, LOW], [W2, HIGH]]; };
/** Ground under x; over a drop, the ground just before it. */
const under = (L: Leg[], x: number) => { let y = LOW; for (const [a, h] of L) { if (a > x) break; if (h !== GAP) y = h; } return y; };
const room: RoomDef = {
  id: 'fog-4', place: 3, name: 'Someone Behind Us', mode: 'fog', size: [97, 16], variants: [1, 8], minutes: 5,
  build(b, v) {
    const L = plan(v.w); ground(b, L); b.spawn(6, LOW, 5.1, LOW).exit(91, HIGH);
    b.add('shyPup', 1, LOW - PH, PW, PH, { id: 'pup', solid: 0, seen: 0, ready: false, mode: 'walk', mood: 'shy', say: 0, word: '', pat: 0, lone: 0 });
    b.add('farBell', 84, -.6, 0, 0, { id: 'far', t: -1, near: 0, hx: 20, hy: 5 });
    b.vars = { ...breath(b, 2.4), legs: L, trust: false, ask: 0, locked: true };
  },
  update(g) {
    const s = g.s, V = s.vars, p = s.pom, e = g.ent('pup'); pup(g, e);
    const far = g.ent('far'); far.near = Math.max(0, Math.min(1, (p.x - 14) / 66)); far.hx = Math.min(84, p.x + 10.5); far.hy = 4.6;
    if (p.x > W2 + 1 && !V.ask && s.echoes.some(q => q.aim !== undefined && q.t < .1 && Math.cos(q.aim) > .2)) { V.ask = DT; g.progress(); }
    if (V.ask) {
      const was = V.ask; V.ask += DT; if (was <= 1.2 && V.ask > 1.2) { far.t = 0; shed(g, 84, 5, 40); g.fx('ring', 84, 6, 'both', 2); } if (far.t >= 0) { const o = far.t; far.t += DT; if (Math.floor(o / 2.6) !== Math.floor(far.t / 2.6)) { shed(g, 84, 5, 40); g.fx('ring', 84, 6, 'both', 1); } }
      if (far.t > 2.2 && V.locked) { V.locked = false; g.solve(); say(e, 'arooo!', 2.4); }
    }
  },
  answer: v => JSON.stringify(plan(v.w)),
  hints: [
    { pom: 'Did you hear feet behind you? Try humming back the way you came.', wick: 'Stop for a moment. Someone takes one step too many.' },
    { pom: 'It is very shy. It only moves when you are not looking. Point your horn away and wait.', wick: 'Stand still next to the wall or the drop, in the dark. It wants to help.' },
    { pom: 'After the bridge it is afraid of the dark. Now hum back at it, and it will come.', wick: 'Walk slowly and remember the ground, so that Pom can light the way behind. It can be your step again.' },
  ],
  *bot(b, g) {
    const s = () => g.s.pom, V = g.s.vars, e = g.ent('pup'), L: Leg[] = V.legs;
    const go = function* (to: number): Generator<void, void, void> {
      for (let k = 0; Math.abs(s().x - to) > .3; k++) {
        if (k > 60) throw new Error('fog-4 walk ' + b.where()); const x = s().x, i = L.findIndex(([a, h]) => h === GAP && a + 2.3 > x && a !== PIT && a < to && a + 2 > x + .3);
        if (i < 0) { yield* b.walk('pom', to, { eps: .25 }); return; } yield* b.walk('pom', L[i][0] - .3, { eps: .08 }); yield* b.leap('pom', L[i + 1][0] + .9); yield* b.until(() => s().poof <= 0 && s().ground, 6);
      }
    };
    const up = function* (wall: number): Generator<void, void, void> {
      for (let k = 0; s().x < wall; k++) { if (k > 10) throw new Error('wall ' + b.where()); yield* b.walk('pom', wall - 1.4, { eps: .15, hop: false }); yield* b.wait(.2); if (!g.standing(s(), e)) { for (let i = 0; i < 26; i++) { b.wick.jump = true; yield; } yield* b.until(() => s().ground, 4); } if (!g.standing(s(), e)) continue; yield* b.leap('pom', wall + 1.2); yield* b.until(() => s().ground && s().poof <= 0, 5); }
    };
    if (s().x < W1) { yield* go(W1 - 4.5); if (!e.ready) yield* humAt(b, g, s().x - 5, 11); yield* b.until(() => e.ready, 25, 'shy one'); yield* b.walk('pom', W1 - 5); yield* up(W1); }
    if (s().x < FAR) { yield* go(PIT - 3); yield* b.until(() => e.ready && e.mode === 'bridge', 30, 'bridge'); yield* b.walk('pom', FAR + 1.4, { hop: false }); }
    for (let k = 0; s().x < W2; k++) {
      if (k > 60) throw new Error('lead ' + b.where()); if (s().x < DROP + 1.6) yield* go(DROP + 1.6);
      if (e.ready) { yield* b.walk('pom', W2 - 5); yield* up(W2); break; }
      const next = Math.min(W2 - 4.5, e.x + PW / 2 + 7), stops = L.filter(([a, h], i) => h !== GAP && a > DROP && (L[i + 1]?.[0] ?? 99) - a > 1.6).map(([a]) => a + 1); void stops;
      const safe = L.some(([a, h], i) => h === GAP && next > a - .5 && next < L[i + 1][0] + .6) ? next + 3 : next; if (safe > s().x + .4) yield* go(Math.min(W2 - 4.5, safe)); yield* humAt(b, g, e.x + PW / 2, e.y + .6); yield* b.wait(1.6);
    }
    if (V.locked) { yield* b.walk('pom', W2 + 7); if (!V.ask) yield* humAt(b, g, 90, 6); yield* b.until(() => !V.locked, 10, 'answer'); } yield* b.leave();
  },
};
const say = (e: Ent, w: string, t = 1.3) => { e.word = w; e.say = t; };
function pup(g: Game, e: Ent) {
  const s = g.s, V = s.vars, p = s.pom, L: Leg[] = V.legs, on = g.standing(p, e), m = e.x + e.w / 2; e.say = Math.max(0, e.say - DT); e.pat = Math.max(0, e.pat - DT);
  if (!V.trust && p.x > FAR + .8 && p.ground && p.y <= HIGH + .1 && e.mode === 'bridge') { V.trust = true; e.mood = 'glad'; say(e, 'prrr', 2.4); g.fx('purr', m, e.y); g.progress(); }
  const brave = V.trust && p.x > DROP - .5 && p.x < W2;                                      // from here on it wants to be seen
  if (touched(g, m, e.y + .6, .3) || touched(g, m + 1, e.y + .4, .2)) { if (e.seen <= 0) { if (brave) { say(e, 'prr!'); g.fx('purr', m, e.y); } else if (!e.ready) { say(e, V.trust ? 'prr' : '…!'); g.fx('squeak', m, e.y); } } e.seen = 2.6 * g.ease; }
  e.seen = Math.max(0, e.seen - DT); if (on) { if (!e.on2) { say(e, 'mrrp'); g.fx('purr', m, e.y); g.progress(); } e.on2 = true; } else e.on2 = false;
  const wall = p.x < W1 && p.x > W1 - 8 ? W1 : p.x < W2 && p.x > W2 - 8 ? W2 : 0, pit = p.x > PIT - 6 && p.x < FAR + .6 && p.y < HIGH + 1.5;
  if (on || e.ready && (wall && Math.abs(e.x + PW - wall) < .1 || pit && e.mode === 'bridge')) { e.solid = 2; if (e.mode === 'bridge') stretch(g, e, true); return; }
  if (e.mode === 'bridge' && !pit && (e.rest = (e.rest ?? 0) + DT) > .7) { e.ready = false; e.solid = 0; stretch(g, e, false); if (e.w > PW + .05) return; e.mode = 'walk'; e.w = PW; e.h = PH; e.rest = 0; }
  if (e.mode === 'bridge' && !pit) return;
  e.ready = false; e.solid = 0; const tx = pit ? PIT - PW - .1 : wall ? wall - PW : p.x > W2 ? Math.max(W2 + .3, p.x - 5) : Math.max(.8, p.x - 5.4), d = tx - e.x, lost = Math.abs(d) > 16 && !brave;
  const may = brave ? e.seen > 0 : e.seen <= 0; if (brave && e.seen <= 0) { e.lone += DT; if (e.lone > 3.4) { e.lone = 0; if (Math.abs(d) > 1.5) { say(e, 'mew?', 1.5); g.fx('squeak', m, e.y); } } }
  if (may && Math.abs(d) > .04) { const v = lost ? 14 : brave ? 4.2 : 3; e.x += Math.sign(d) * Math.min(Math.abs(d), v * DT); e.pat = .3; if (s.tick % 14 === 0) { g.fx('step', m, e.y + PH, 'both', 0); if (!brave && s.tick % 70 === 0) say(e, 'pat pat', .9); } }
  else if (may && pit) { e.mode = 'bridge'; e.ready = true; e.solid = 2; say(e, 'hnnng', 1.4); g.progress(); g.fx('creak', m, e.y); }
  else if (wall && Math.abs(d) <= .04) { e.ready = true; e.solid = 2; say(e, 'mrp?', 2); g.progress(); }
  const ty = under(L, e.x + PW / 2) - PH; e.y += Math.sign(ty - e.y) * Math.min(Math.abs(ty - e.y), 9 * DT);
}
/** A small cat-shaped person can be a very long one if somebody needs it. */
function stretch(g: Game, e: Ent, out: boolean) { const w = out ? FAR - PIT + 1.6 : PW, h = out ? 1.05 : PH, k = Math.min(1, DT * 5); if (out) { g.move(e, e.x + (PIT - .8 - e.x) * k, e.y + (HIGH - e.y) * k); if (Math.abs(e.y - HIGH) < .01) e.y = HIGH; } else e.y += (HIGH - PH - e.y) * k; const right = e.x + e.w; e.w += (w - e.w) * k; e.h += (h - e.h) * k; if (!out) e.x = right - e.w; }
export default room;
