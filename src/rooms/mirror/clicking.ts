import type { RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { centred, cool, doorAt, doors, focus, mirrorAt, openDoor, star, struck, sub } from './kit.ts';

/** Six bowls stand round each mirror. Pom hears which steps seat firmly, Wick sees which bowls still work. */
const SETS = sub([0, 1, 2, 3, 4, 5], 3), MIX = [3, 5, 1, 4, 0, 2];
const firm = (p: number) => [[2], SETS[p], [0, 1, 2, 3, 4, 5].filter(k => !SETS[p].includes(k)).map(k => MIX[k])];
const whole = (w: number) => [[2], SETS[w], SETS[w].map(k => MIX[k])];
const both = (v: Variant) => firm(v.p).map((f, i) => f.filter(k => whole(v.w)[i].includes(k)).sort());
const CX = [14, 31, 48], N = [4, 6, 6], FLOOR = 12, HUB = 4.1, NEED = [1, 1, 2];

const room: RoomDef = {
  id: 'mirror-1', place: 2, name: 'One Clicking Mirror', size: [63, 16], variants: [20, 20], minutes: 6, keepsake: 6,
  valid: v => SETS[v.p].filter(k => SETS[v.w].includes(k)).length === 1,
  build(b, v) {
    b.walls().floor([[0, 11.5], [8, FLOOR], [21, 11.5], [25, FLOOR], [38, 11], [42, FLOOR], [55, 11], [57, 10.5]]);
    b.ceil([[0, 1.5], [6, 4.5], [8, 1.5], [10, 1], [19, 1.5], [21, 6], [24, 1.5], [27, 1], [36, 1.5], [38, 5.5], [41, 1.5], [44, 1], [53, 1.5], [55, 5], [58, 3]]);
    b.rock(.5, 5, 2.5, .5); b.add('vine', 3, 4.8, .8, 6.7, { climb: true });
    b.spawn(4.6, 11.5, 3.2, 11.5).exit(60, 10.5);
    b.keepsake(1.5, 5, 'wick', 6);
    CX.forEach((cx, i) => {
      b.add('brassWheel', cx - 3.4, HUB - 3.4, 6.8, 6.8, { spin: i % 2 ? -.12 : .12, teeth: 18 });
      b.add('brassWheel', cx + 4.4, 1.2, 3, 3, { spin: i % 2 ? .27 : -.27, teeth: 9 });
      mirrorAt(b, 'clickMirror', 'm' + i, cx, HUB, { at: 0, dir: 1, t: 0, held: 0, slip: 0, soot: 0, n: N[i], notch: firm(v.p)[i] });
      for (let k = 0; k < N[i]; k++) {
        const a = (160 - 140 * k / (N[i] - 1)) * Math.PI / 180;
        centred(b, 'sunBowl', `w${i}${k}`, cx + Math.cos(a) * 4.7, HUB + Math.sin(a) * 4.7, 1.7, 1.5, { good: whole(v.w)[i].includes(k), on: false, fill: 0, hx: cx, hy: HUB });
      }
      b.add('brakeHandle', cx + 1.6, FLOOR - 1.7, 1, 1.7, { id: 'b' + i, bay: i, use: 'pom', pull: 0 });
      doorAt(b, 'd' + i, cx + 8, [6, 5.5, 5][i], [11.5, 11, 11][i]);
     
    });
    star(b);
    b.vars = { want: both(v) };
  },
  onUse(g, e) {
    if (e.k !== 'brakeHandle') return;
    const m = g.ent('m' + e.bay); e.pull = .5; g.fx('creak', e.x, e.y, 'pom');
    if (m.held > 0 || m.slip > 0 || m.soot > 0 || g.ent('d' + e.bay).open) return;
    if (!m.lit || m.lit < 2.5) { g.fx('unsure', m.x + 1.1, m.y + 1, 'pom'); return; }
    if (m.notch.includes(m.at)) { m.held = 2.6 * g.ease; g.fx('thud', m.x + 1.1, m.y + 1, 'pom'); }
    else { m.slip = .55; m.ring = .9; g.fx('squeak', m.x + 1.1, m.y + 1, 'both'); }
  },
  update(g) {
    doors(g);
    for (const e of g.all('brakeHandle')) e.pull = cool(e.pull);
    for (let i = 0; i < 3; i++) bay(g, i);
  },
  answer: v => both(v).slice(1).map(s => s.map(k => k + 1).join('+')).join(' then '),
  hints: [
    { pom: 'Not every click is the same. Listen for the heavy one.', wick: 'Shine at the big mirror. It only turns when it is lit.' },
    { pom: 'The brake only bites on a CLACK. But is the light on a good bowl? Ask.', wick: 'Clean bowls will burn. Sooty ones cough soot on the mirror. Say "now" when the light is on a clean one.' },
    { pom: 'Count along. Pull when you hear CLACK and Wick says now.', wick: 'Hold the light still. Call out clean, sooty, clean… so Pom can match it to the clicks.' },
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
    if (bowls.filter(w => w.on).length >= NEED[i]) { bowls.forEach(w => { if (w.on) w.burn = 1; }); m.held = 0; openDoor(g, 'd' + i); if (i === 2) g.solve(); }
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
export default room;
