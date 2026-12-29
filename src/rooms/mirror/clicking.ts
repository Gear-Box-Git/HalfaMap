import type { RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { centred, cool, doorAt, doors, focus, mirrorAt, openDoor, star, struck, sub } from './kit.ts';

/**
 * Six bowls stand round each mirror. Pom hears which steps seat firmly, Wick sees which bowls still work.
 * The last bay turns the job round: the bowls stand still and what is wanted runs about. A glow beetle scuttles from hole to
 * hole behind the wall, always on the same round, which only Pom hears. Wick sees which holes are webbed over, and light
 * alone turns the mirror, so Wick has to creep it round, stop in the dark at the right hole and wait for Pom's "now".
 */
const SETS = sub([0, 1, 2, 3, 4, 5], 3), MIX = [3, 5, 1, 4, 0, 2];
const firm = (p: number) => [[2], SETS[p], [0, 1, 2, 3, 4, 5].filter(k => !SETS[p].includes(k)).map(k => MIX[k])];
const whole = (w: number) => [[2], SETS[w], SETS[w].map(k => MIX[k])];
const both = (v: Variant) => firm(v.p).map((f, i) => f.filter(k => whole(v.w)[i].includes(k)).sort());
const CX = [14, 31, 48], N = [4, 6, 6], FLOOR = 12, HUB = 4.1, NEED = [1, 1, 2];
const LAST = 65, HOLES = 6, STAY = [3.2, 2.5], RUN = .55, STEP = 1.9, SHY = 2;
const arc = (k: number, n: number) => { const a = (160 - 140 * k / (n - 1)) * Math.PI / 180; return [Math.cos(a) * 4.7, HUB + Math.sin(a) * 4.7] as const; };
/** Four different holes, never next door to the one before. With three of the six open there is always one to wait at. */
const round = (seed: number) => { const r = new Rng(seed); for (;;) { const o = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4); if (o.every((k, i) => Math.abs(k - o[(i + 1) % 4]) > 1)) return o; } };
const rounds = (p: number) => [round(p * 131 + 7), round(p * 197 + 23)], open = (w: number) => [SETS[(w * 7 + 3) % 20], SETS[(w * 11 + 8) % 20]];

const room: RoomDef = {
  id: 'mirror-1', place: 2, name: 'One Clicking Mirror', size: [80, 16], variants: [20, 20], minutes: 9, keepsake: 6,
  valid: v => SETS[v.p].filter(k => SETS[v.w].includes(k)).length === 1,
  build(b, v) {
    b.walls().floor([[0, 11.5], [8, FLOOR], [21, 11.5], [25, FLOOR], [38, 11], [42, FLOOR], [55, 11], [59, FLOOR], [72, 11], [74, 10.5]]);
    b.ceil([[0, 1.5], [6, 4.5], [8, 1.5], [10, 1], [19, 1.5], [21, 6], [24, 1.5], [27, 1], [36, 1.5], [38, 5.5], [41, 1.5], [44, 1], [53, 1.5], [55, 5], [58, 1.5], [61, 1], [70, 1.5], [72, 5], [75, 3]]);
    b.rock(.5, 5, 2.5, .5); b.add('vine', 3, 4.8, .8, 6.7, { climb: true });
    b.spawn(4.6, 11.5, 3.2, 11.5).exit(77, 10.5);
    b.keepsake(1.5, 5, 'wick', 6);
    CX.forEach((cx, i) => {
      b.add('brassWheel', cx - 3.4, HUB - 3.4, 6.8, 6.8, { spin: i % 2 ? -.12 : .12, teeth: 18 });
      b.add('brassWheel', cx + 4.4, 1.2, 3, 3, { spin: i % 2 ? .27 : -.27, teeth: 9 });
      mirrorAt(b, 'clickMirror', 'm' + i, cx, HUB, { at: 0, dir: 1, t: 0, held: 0, slip: 0, soot: 0, n: N[i], notch: firm(v.p)[i] });
      for (let k = 0; k < N[i]; k++) {
        const [x, y] = arc(k, N[i]);
        centred(b, 'sunBowl', `w${i}${k}`, cx + x, y, 1.7, 1.5, { good: whole(v.w)[i].includes(k), on: false, fill: 0, hx: cx, hy: HUB });
      }
      b.add('brakeHandle', cx + 1.6, FLOOR - 1.7, 1, 1.7, { id: 'b' + i, bay: i, use: 'pom', pull: 0 });
      doorAt(b, 'd' + i, cx + 8, [6, 5.5, 5][i], [11.5, 11, 11][i]);
    });
    b.add('brassWheel', LAST - 3.4, HUB - 3.4, 6.8, 6.8, { spin: -.12, teeth: 18 }); b.add('brassWheel', LAST + 4.4, 1.2, 3, 3, { spin: .27, teeth: 9 });
    mirrorAt(b, 'clickMirror', 'm3', LAST, HUB, { at: 0, dir: 1, t: 0, held: 0, slip: 0, soot: 0, n: HOLES, notch: [] });
    for (let k = 0; k < HOLES; k++) { const [x, y] = arc(k, HOLES); centred(b, 'peepHole', 'h' + k, LAST + x, y, 1.5, 1.5, { open: open(v.w)[0].includes(k), touch: 0 }); }
    b.add('brakeHandle', LAST - .5, FLOOR - 1.7, 1, 1.7, { id: 'b3', bay: 3, use: 'pom', pull: 0 });
    b.add('stowaway', 0, 0, .9, .7, { id: 'bug', on: 0, from: 0, t: 0, stare: 0, shy: 0, x0: 0, y0: 0, path: rounds(v.p)[0], fly: 0 });
    b.add('bugLamp', 70.6, 6.2, 1.5, 2, { id: 'jar', n: 0 });
    doorAt(b, 'd3', LAST + 8, 5, 11);
    star(b);
    b.vars = { want: both(v), caught: 0, fooled: 0 };
  },
  onUse(g, e) {
    if (e.k !== 'brakeHandle') return;
    const m = g.ent('m' + e.bay); e.pull = .5; g.fx('creak', e.x, e.y, 'pom');
    if (e.bay === 3) return grab(g);
    if (m.held > 0 || m.slip > 0 || m.soot > 0 || g.ent('d' + e.bay).open) return;
    if (!m.lit || m.lit < 2.5) { g.fx('unsure', m.x + 1.1, m.y + 1, 'pom'); return; }
    if (m.notch.includes(m.at)) { m.held = 2.6 * g.ease; g.fx('thud', m.x + 1.1, m.y + 1, 'pom'); }
    else { m.slip = .55; m.ring = .9; g.fx('squeak', m.x + 1.1, m.y + 1, 'both'); }
  },
  update(g) {
    doors(g);
    for (const e of g.all('brakeHandle')) e.pull = cool(e.pull);
    for (let i = 0; i < 3; i++) bay(g, i);
    chase(g);
  },
  answer: v => both(v).slice(1).map(s => s.map(k => k + 1).join('+')).join(' then ') + rounds(v.p).map((o, i) => `, beetle ${o.filter(k => open(v.w)[i].includes(k)).map(k => k + 1).join(' or ')} of ${o.map(k => k + 1).join('')}`).join(''),
  hints: [
    { pom: 'Not every click is the same. Listen for the heavy one.', wick: 'Shine at the big mirror. It only turns when it is lit.' },
    { pom: 'The brake only bites on a CLACK. But is the light on a good bowl? Ask.', wick: 'Clean bowls will burn. Sooty ones cough soot on the mirror. Say "now" when the light is on a clean one.' },
    { pom: 'Count along. Pull when you hear CLACK and Wick says now.', wick: 'Call out clean, sooty, clean… so Pom can match it to the clicks.' },
  ],
  later: g => !g.ent('d2').open || g.s.pom.x < 55 ? null : [
    { pom: 'Something small is running about behind the wall. Where does it stop? Tell Wick.', wick: 'No bowls here, only holes. Some are webbed over. The mirror turns only while you shine.' },
    { pom: 'It always runs the same round. Learn it, and say which holes it visits.', wick: 'Pick an open hole that Pom says it visits. Turn the mirror there with your light, then stop shining and wait.' },
    { pom: 'Say "now" when it reaches the hole where Wick is waiting. Pull the handle when Wick sees it.', wick: 'When Pom says "now", shine. It will stop and stare. Then tell Pom to pull.' },
  ],
  *bot(b, g) {
    for (let i = 0; i < 3; i++) {
      const m = g.ent('m' + i);
      if (g.ent('d' + i).open) continue;
      yield* b.both(b.walk('wick', CX[i] - 2.9), b.walk('pom', CX[i] + 2));
      yield* b.voice(1); yield* b.shineAt(CX[i], HUB, .4, undefined, true);
      while (!g.ent('d' + i).open) {
        yield* b.until(() => g.ent('d' + i).open || g.s.vars.want[i].includes(m.at) && !g.ent(`w${i}${m.at}`).on && m.held <= 0 && m.slip <= 0 && m.soot <= 0 && m.t > .2, 60, 'for the right click');
        if (!g.ent('d' + i).open) { yield* b.use('pom'); yield* b.wait(.3); }
      }
      b.release('wick'); yield* b.wait(1);
    }
    const V = g.s.vars, m = g.ent('m3'), bug = g.ent('bug');
    if (!g.ent('d3').open) { yield* b.both(b.walk('wick', LAST - 2.9), b.walk('pom', LAST - .6)); yield* b.voice(1); }
    while (!g.ent('d3').open) {
      const had = V.caught, ok = (k: number) => bug.path.includes(k) && g.ent('h' + k).open;
      const here = () => bug.path[bug.on];
      for (let i = 0; !ok(m.at) || m.t > STEP * .5; i++) { if (i > 3600) throw new Error('mirror-1: no hole to wait at'); const [x, y] = [LAST, HUB], [ex, ey] = g.eye(), d = Math.hypot(x - ex, y - ey); Object.assign(b.wick, { sense: true, ax: (x - ex) / d, ay: (y - ey) / d }); yield; }
      yield* b.until(() => here() !== m.at || bug.t < .5, 40, 'for the beetle to go'); yield* b.until(() => here() === m.at && bug.t > .1 && bug.t < 1.5 && bug.shy <= 0, 60, 'for the beetle');
      yield* b.shineAt(LAST, HUB, .45, undefined, true); yield* b.until(() => bug.stare > 0 || here() !== m.at, 5);
      if (bug.stare > 0) yield* b.use('pom');
      yield* b.wait(.3); b.release('wick'); if (V.caught > had) yield* b.wait(1.6);
    }
    yield* b.leave();
  },
};
function bay(g: Game, i: number) {
  const m = g.ent('m' + i), done = g.ent('d' + i).open, bowls = Array.from({ length: N[i] }, (_, k) => g.ent(`w${i}${k}`)), on = bowls[m.at];
  for (const w of bowls) { w.touch = cool(w.touch, 2); w.cough = cool(w.cough); }
  m.ring = cool(m.ring); m.slip = cool(m.slip);
  const light = struck(g, m) > 0, [tx, ty] = [on.x + on.w / 2, on.y + on.h / 2], landed = focus(g, m, tx, ty, { speed: m.slip > 0 ? 3 : 9 });
  if (landed) on.touch = 1;
  if (done) return;
  for (const w of bowls) if (w.on) { w.burn -= DT / (30 * g.ease); if (w.burn <= 0) { w.on = false; w.fill = 0; g.fx('poof', w.x + .8, w.y, 'wick'); } }
  if (m.held > 0) {
    m.held = cool(m.held);
    if (landed && !on.on) {
      on.fill += DT / .9;
      if (!on.good && on.fill > .6) {                                      // a sooty bowl sneezes over everything: guessing makes Wick do the dusting
        on.fill = 0; on.cough = 1.2; m.held = 0; m.t = 0; m.soot = 1; g.fx('crunch', tx, ty, 'wick'); g.fx('unsure', tx, ty, 'both'); g.fx('poof', m.x + 1.1, m.y + 1.1, 'wick');
        const flame = bowls.find(w => w.on); if (flame) { flame.on = false; flame.fill = 0; g.fx('poof', flame.x + .8, flame.y, 'wick'); }
      }
      else if (on.fill >= 1) { on.on = true; on.burn = 1; m.held = Math.min(m.held, .5); g.fx('glow', tx, ty, 'both'); g.progress(); }
    } else if (!on.on) on.fill = cool(on.fill);
    if (bowls.filter(w => w.on).length >= NEED[i]) { bowls.forEach(w => { if (w.on) w.burn = 1; }); m.held = 0; openDoor(g, 'd' + i); }
    return;
  }
  on.fill = on.on ? 1 : 0;
  if (!light) return;                                            // the clockwork runs on light
  if (m.soot > 0) { m.soot = cool(m.soot, 1 / 3.2); m.t = 0; if (m.soot <= 0) { m.ring = 1; g.fx('chime', m.x + 1.1, m.y + 1.1, 'both'); } return; }   // light burns it clean, and only then does it turn
  m.t += DT;
  if (m.t > (m.slip > 0 ? .18 : 1.5 * Math.min(2, g.ease))) {
    m.t = 0; m.at += m.dir;
    if (i === 2) { if (m.at >= m.n - 1 || m.at <= 0) m.dir = m.at <= 0 ? 1 : -1; } else m.at %= m.n;      // the last one swings back and forth
    m.at = Math.max(0, Math.min(m.n - 1, m.at)); const firm = m.notch.includes(m.at); m.ring = 1;
    g.fx(firm ? 'clack' : 'click', m.x + 1.1, m.y + 1.1, 'pom');
  }
}
/** Behind the last wheel: round and round goes the beetle, until a light it was not expecting makes it stop and stare. */
function chase(g: Game) {
  const m = g.ent('m3'), bug = g.ent('bug'), jar = g.ent('jar'), V = g.s.vars, done = g.ent('d3').open;
  m.ring = cool(m.ring); bug.shy = cool(bug.shy);
  const hole = g.ent('h' + m.at), light = struck(g, m) > 0, landed = focus(g, m, hole.x + .75, hole.y + .75, { speed: 9 });
  for (let k = 0; k < HOLES; k++) { const h = g.ent('h' + k); h.touch = landed && k === m.at ? 1 : cool(h.touch, 2); }
  if (bug.fly > 0) {                                                   // home to the lamp by the door
    bug.fly = Math.min(1, bug.fly + DT / 1.1); const f = bug.fly, q = 1 - f; bug.x = bug.x0 * q + (jar.x + .3) * f; bug.y = bug.y0 * q + (jar.y + .8) * f - Math.sin(f * Math.PI) * 1.6;
    if (f >= 1) { jar.n = V.caught; bug.fly = 0; g.fx('chime', jar.x + .7, jar.y, 'both', V.caught); if (V.caught > 1) { openDoor(g, 'd3'); bug.gone = true; g.solve(); } else { bug.path = rounds(g.v.p)[1]; bug.on = 0; bug.t = 0; for (let k = 0; k < HOLES; k++) g.ent('h' + k).open = open(g.v.w)[1].includes(k); } }
    return;
  }
  if (done) return;
  // about its business
  const at = bug.path[bug.on], [ax, ay] = arc(at, HOLES), [bx, by] = arc(bug.from, HOLES);
  const seen = landed && at === m.at && g.ent('h' + at).open && bug.t >= 0;
  bug.stare = seen ? bug.stare + DT : 0;
  if (seen && bug.stare <= DT * 1.5) g.fx('squeak', LAST + ax, ay, 'both');
  if (!seen || bug.stare > 5 * g.ease) bug.t += DT;
  if (bug.t > STAY[Math.min(1, V.caught)] * Math.min(1.8, g.ease)) { bug.from = at; bug.on = (bug.on + 1) % 4; bug.t = -RUN; bug.stare = 0; g.fx('rustle', LAST + ax, ay, 'pom'); }
  const f = bug.t < 0 ? 1 + bug.t / RUN : 1; bug.x = LAST + bx + (ax - bx) * f - .45; bug.y = by + (ay - by) * f - .35;
  // light alone turns the wheel; in the dark it waits where it is
  if (!light || bug.stare > 0) return;
  m.t += DT; if (m.t > STEP * Math.min(1.6, g.ease)) { m.t = 0; m.at = (m.at + 1) % HOLES; m.ring = 1; g.fx('click', m.x + 1.1, m.y + 1.1, 'pom'); }
}
/** The handle drops a glass over whatever is staring into the light. On thin air it only teaches the beetle a new round. */
function grab(g: Game) {
  const bug = g.ent('bug'), m = g.ent('m3'), V = g.s.vars; if (g.ent('d3').open || bug.fly > 0 || bug.shy > 0) return;
  if (bug.stare > .1) { V.caught++; bug.x0 = bug.x; bug.y0 = bug.y; bug.fly = .01; bug.stare = 0; m.t = 0; g.progress(); g.fx('glow', bug.x, bug.y, 'both'); return; }
  g.fx('unsure', m.x + 1.1, m.y + 1, 'pom'); bug.shy = SHY; g.fx('giggle', bug.x, bug.y, 'pom');
  bug.from = bug.path[bug.on]; bug.path = round(g.v.p * 131 + 7 + ++V.fooled * 991); bug.on = 0; bug.t = -RUN;
}
export default room;
