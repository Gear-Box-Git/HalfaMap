import type { RoomDef, Variant } from '../../core/types.ts';
import type { Bot } from '../../core/bot.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';
import { beamPick, carryStep, carryUse, cy, fetch, greet, mid, villager, villagers } from './common.ts';

const TICK = .8;                                            // four ticks to a bar, one of them strong
const WINDOWS = [[10.6, 7.2], [13.2, 9.1], [15.8, 6.7]], MATS = [25.6, 28.7, 31.8], TAPS = [27.7, 29.8, 31.9], SCAF = 6.4;
/** How far a tap's flow is from shut: 0 is silence, 1 is a gush. A tap goes round and round, and only one spot is quiet. */
const flow = (turn: number, quiet: number) => { const d = Math.abs(((turn - quiet) % 1 + 1.5) % 1 - .5); return Math.min(1, Math.max(0, (d - .07) * 4)); };
const facts = (v: Variant) => {
  const r = new Rng(v.w * 71 + 3), a = r.int(3), b = r.int(3), d = [1, 2, 3].map(n => (n + a) % 3 + 1);
  if (b === 1) d.reverse();
  return {
    window: v.p % 3, mat: Math.floor(v.p / 3) % 3, strong: (v.p * 5 + 1) % 4,
    hues: perm(v.w % 6, 3), want: Math.floor(v.w / 6), note: (v.w * 2 + Math.floor(v.w / 6)) % 3 + 1,
    order: (v.p % 2 ? [1, 2] : [2, 1]).map(n => (Math.floor(v.p / 3) + n) % 3), pipes: perm((v.p * 5 + 1) % 6, 3), quiet: [0, 1, 2].map(i => .38 + ((v.p * 2 + i * 3) % 5) * .11),
    dance: [[d[1]], [d[2], d[0]], [d[0], d[2], d[1]]],
  };
};
const room: RoomDef = {
  id: 'bell-1', place: 4, name: 'Lantern Village', size: [62, 16], variants: [9, 18], minutes: 8, keepsake: 12,
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, 12], [19, 11.5], [37, 12], [52, 11.5]]);
    b.spawn(3.2, 12, 1.9, 12).exit(58.4, 11.5);
    b.add('haze', 0, -.5, 62, 1.6);
    b.add('festoon', -1, 2.6, 19, 2, { n: 13, need: 1 }); b.add('festoon', 18, 2.4, 18, 2, { n: 13, need: 2 }); b.add('festoon', 36, 2.6, 17, 2, { n: 12, need: 3 });
    // the shaking house
    b.add('house', 8.8, 3.2, 9, 8.8, { style: 0, need: 1 });
    WINDOWS.forEach(([x, y], i) => b.add('burrow', x - .7, y - .7, 1.4, 1.4, { id: 'b' + i, in: i === f.window, on: false, rattle: 0 }));
    villager(b, 6.8, 12, 1, 1.5, { id: 'v0', ask: ['shake', 'n' + f.note] });
    b.add('burr', 7.4, 11.3, .8, .7, { id: 'burr', gone: true });
    // the dripping house
    b.add('house', 24, 2.7, 9.4, 8.8, { style: 1, need: 2 });
    MATS.forEach((x, i) => b.add('mat', x - .8, 11.3, 1.6, .2, { id: 'm' + i, drip: i === f.mat, use: 'pom' }));
    [20, 21.5, 23].forEach((x, i) => b.add('pail', x - .5, 10.6, 1, .9, { id: 'p' + i, hue: HUES[f.hues[i]], hx: x - .5, hy: 10.6, use: 'pom', full: 0 }));
    b.add('plank', 26.4, SCAF, 10.4, .3, { solid: 2 });
    TAPS.forEach((x, i) => b.add('tap', x - .45, SCAF - 1.35, .9, .9, { id: 'tap' + i, use: 'wick', i, turn: 0, wet: 0, foot: MATS[f.pipes[i]], jog: 7.6 + i * .8 })); b.add('ladder', 34.9, 6.4, .8, 5.1, { climb: true });
    villager(b, 34, 6.4, 2, 1.9, { id: 'v1', ask: ['drop', HUES[f.want]] });
    // a way up to somewhere quiet
    b.add('ladder', 18, 4.5, .8, 7, { climb: true }); b.add('plank', 17.4, 4.5, 2, .3, { solid: 2 }); b.keepsake(18.9, 4.5, 'pom', 12);
    // the dance
    b.add('danceFloor', 39.8, 11.8, 10, .5, { id: 'stage', beat: 0, strong: false, hum: 0 });
    [41.6, 44.6, 47.6].forEach((x, i) => villager(b, x, 12, i + 3, [1.35, 2, 1.7][i], { id: 'd' + i, ask: ['dance', 'heart'] }));
    b.add('lanternGate', 52.4, 3.5, 1, 8, { id: 'gate', solid: 1, block: true, n: 0 });
    b.vars = { ...f, carry: '', k: [0, 0, 0], round: 0, got: 0, leak: 0, rest: 0, hum: 0, shy: 0, soak: 0, tried: '' };
  },
  onUse(g, e, who) {
    if (who !== 'pom') return;
    carryUse(g, e, 'pail', c => {
      const m = g.all('mat').find(m => Math.abs(mid(m) - g.s.pom.x) < 1.1); if (!m || g.s.vars.k[1]) return false;
      c.x = mid(m) - c.w / 2; c.y = m.y - c.h + .1; g.s.vars.tried = c.id; g.s.vars.triedMat = m.id; g.s.vars.soak = 0; return true;
    });
  },
  onNote(g, n) {
    const V = g.s.vars, p = g.s.pom;
    if (!V.k[0] && V.shy <= 0) {
      const w = beamPick(g, g.all('burrow'));
      if (w && w.in && n === V.note) { V.k[0] = 1; w.in = false; w.open = true; const b = g.ent('burr'); b.gone = false; b.x = mid(w) - .4; b.y = w.y; b.hop = 1; g.ent('v0').ask = ['heart']; g.ent('v0').joy = 9; g.ent('v0').talk = 8; g.fx('giggle', mid(w), w.y); g.progress(); }
      else if (w) { w.rattle = .6; V.shy = .4; g.fx(w.in ? 'squeak' : 'clack', mid(w), cy(w), 'both'); }
    }
    if (V.k[1] !== undefined && V.dancing && !V.k[2] && V.hum <= 0 && p.x > 37 && p.x < 52) {
      const need = V.dance[V.round];
      if (n === need[V.got]) { V.got++; g.fx('hum-' + ['low', 'mid', 'high'][n - 1], p.x, p.y); g.progress(); if (V.got === need.length) { V.hum = 13 * g.ease; V.got = 0; g.fx('stir', 44.6, 12, 'pom'); } }
      else { V.got = n === need[0] ? 1 : 0; for (const d of g.all('villager')) if (d.id[0] === 'd') d.no = .8; }
    }
  },
  onBlink(g) {
    const V = g.s.vars, w = g.s.wick;
    if (V.dancing && !V.k[2] && V.hum > 0 && w.x > 37 && w.x < 52) {
      const t = (g.time / TICK - V.strong) % 4, late = (t > 2 ? t - 4 : t) * TICK;            // seconds after the strong beat
      if (late > -.32 * g.ease && late < .62 * g.ease) {
        V.round++; V.hum = 0; g.progress(); for (const d of g.all('villager')) if (d.id[0] === 'd') { d.joy = V.round > 2 ? 9 : 2.2; d.talk = 0; }
        g.fx('chime', 44.6, 9); if (V.round > 2) { V.k[2] = 1; for (const i of [0, 1, 2]) g.ent('d' + i).ask = ['heart']; }
      } else { for (const d of g.all('villager')) if (d.id[0] === 'd') d.no = .7; g.fx('giggle', 44.6, 10.5); }
      return;
    }
    const e = greet(g); if (e && e.id[0] === 'd' && !V.k[2] && !V.dancing) { V.dancing = true; g.progress(); }
  },
  update(g) {
    const V = g.s.vars, s = g.s;
    carryStep(g, 'pail'); villagers(g); V.shy = Math.max(0, V.shy - DT);
    const on = beamPick(g, g.all('burrow')); for (const b of g.all('burrow')) { b.on = b === on; b.rattle = Math.max(0, b.rattle - DT); }
    for (const [i, id] of ['v0', 'v1'].entries()) { const e = g.ent(id); if (!V.k[i] && !e.met && Math.abs(s.wick.x - mid(e)) < 3.6 && Math.abs(s.wick.y - e.y - e.h) < 3) { e.met = true; e.talk = 9 * g.ease; } }     // in trouble, they speak first
    const burr = g.ent('burr');
    if (burr.hop) { const d = 7.3 - burr.x; burr.x += Math.sign(d) * Math.min(Math.abs(d), 4 * DT); burr.y = Math.min(11.3, burr.y + 5 * DT); if (Math.abs(d) < .02 && burr.y >= 11.3) burr.hop = 0; }
    if (V.tried) {                                           // a pail is under something: wait for the plink
      V.soak += DT; const c = g.ent(V.tried), m = g.ent(V.triedMat), right = c.hue === HUES[V.want];
      if (c.back || V.carry === c.id) V.tried = '';
      else if (right && m.drip) { c.full = Math.min(1, V.soak / 1.6); if (s.tick % 24 === 0) g.fx('drip', mid(m), 11, 'pom'); if (c.full === 1) { V.tried = ''; V.leak = 1; c.stuck = true; g.ent('v1').ask = ['drop', 'tap']; g.ent('v1').joy = 1.5; g.ent('v1').talk = 12; g.fx('splash', mid(m), 10.5); g.progress(); } }
      else if (V.soak > 1.3) { if (!right) { g.ent('v1').no = 1.6; g.ent('v1').talk = 5; } g.fx(right ? 'unsure' : 'giggle', mid(c), c.y); c.back = 1; V.tried = ''; }
    }
    if (V.leak && !V.k[1]) taps(g); V.part = V.leak && !V.k[1] ? 1 : 0;
    for (const m of g.all('mat')) m.use = V.carry ? 'pom' : undefined;
    // something far above knocks, too deep for anyone but Pom
    const st = g.ent('stage'), beat = Math.floor(g.time / TICK), was = Math.floor((g.time - DT) / TICK);
    st.beat = g.time / TICK - beat; st.strong = beat % 4 === V.strong; st.live = !V.k[2];
    if (beat !== was && s.pom.x > 32 && !V.k[2]) g.fx(st.strong ? 'thud' : 'tok', 44.6, 12, 'pom');
    V.hum = Math.max(0, V.hum - DT); st.hum = Math.min(1, V.hum); st.step = V.round;
    for (const i of [0, 1, 2]) { const d = g.ent('d' + i), need = V.dance[V.round] ?? []; d.hold = V.dancing && !V.k[2] && V.hum <= 0 ? need[i] ?? 0 : 0; d.done = i < V.got; }
    const n = V.k[0] + V.k[1] + V.k[2], gate = g.ent('gate'); gate.n = n;
    if (n === 3) {
      V.bye = (V.bye ?? 0) + DT;
      if (V.bye > 2.5) { [['v0', 50.6], ['v1', 49.2], ['d0', 54.6], ['d1', 56], ['d2', 60.4]].forEach(([id, x]) => { const e = g.ent(id as string); e.tx = (x as number) - .5; e.ty = (x as number) > 52 ? 11.5 : 12; e.pace = 4.5; e.look2 = (x as number) > 58 ? -1 : 1; if ((x as number) > 52 && e.x < 52.8 && gate.y > -3) e.tx = Math.min(e.tx, 50); }); if (g.slide(gate, gate.x, -4.4, 5)) g.solve(); }
    }
    s.vars.locked = n < 3;
    for (const f of g.all('festoon')) f.lit = Math.min(1, Math.max(0, n >= f.need ? (f.lit ?? 0) + DT * .8 + (f.lit ? 0 : .01) : 0));
    for (const h of g.all('house')) h.glow = V.k[h.need - 1];
  },
  answer: v => { const f = facts(v); return `window ${f.window} note ${f.note} / pail ${f.hues.indexOf(f.want)} on mat ${f.mat} then taps ${[f.mat, ...f.order].map(m => f.pipes.indexOf(m)).join('')} / ${f.dance.map(d => d.join('')).join(' ')} on ${f.strong}`; },
  hints: [
    { pom: 'Someone small is stuck in a wall. Hear the rings? Tell Wick which window.', wick: 'Stand by a neighbour and blink. They will blink back what they need.' },
    { pom: 'Wick reads their little pictures. A lantern held high means a high note.', wick: 'Shine where Pom says. For pails, tell Pom which colour. They all feel the same to Pom.' },
    { pom: 'At the dance: sing the notes Wick reads out, then listen for the big TOK and say "now".', wick: 'Tell Pom: low, middle or high. When the floor glows, blink the moment Pom says "now".' },
  ],
  later: g => [[
    { pom: 'The pail is full, but the water still runs. Call at the wall and look for the pipes.', wick: 'There are three taps up on the planks. Pom can tell which one to turn.' },
    { pom: 'Follow the pipe up from the splashing. Tell Wick: left, middle or right tap.', wick: 'Hold on to turn a tap. It has one quiet spot, and only Pom can hear it.' },
    { pom: 'Say "stop" when the splashing goes quiet.', wick: 'Turn the tap Pom picks. Let go the moment Pom says "stop".' },
  ]][(g.s.vars.part ?? 0) - 1] as any ?? null,
  *bot(b, g) {
    const V = g.s.vars;
    for (let i = 0; !V.k[0]; i++) {
      if (i > 6) throw new Error('burr stays put');
      yield* b.both(b.walk('wick', 7.6), b.walk('pom', 9.4)); yield* b.blink(); yield* b.face('wick', 1);
      const w = g.ent('b' + V.window); yield* b.shineAt(mid(w), cy(w), .4, undefined, true); yield* b.sing(V.note); b.release('wick'); yield* b.wait(.5);
    }
    if (!V.k[1]) {
      yield* b.walk('wick', 35.3, { hop: true }); yield* b.climb(6.4, 0); yield* b.blink();
      for (let i = 0; !V.k[1]; i++) {
        if (i > 9) throw new Error('pail trouble');
        yield* b.wait(1.5); if (V.k[1]) break;
        if (V.leak) { yield* turnOff(b, g); continue; }
        yield* fetch(b, g, 'p' + V.hues.indexOf(V.want)); yield* b.walk('pom', MATS[V.mat], { eps: .2 }); yield* b.use('pom'); yield* b.wait(2);
      }
    }
    if (V.carry) yield* b.use('pom');
    if (!V.k[2]) {
      yield* b.both(b.walk('pom', 40.6), b.walk('wick', 43)); if (!V.dancing) yield* b.blink();
      for (let i = 0; !V.k[2]; i++) {
        if (i > 12) throw new Error('dance never ends');
        if (V.hum <= 0) { const need = V.dance[V.round]; for (let k = V.got; k < need.length && V.hum <= 0; k++) yield* b.sing(need[k]); }
        yield* b.until(() => { const t = (g.time / TICK - V.strong) % 4; return t > .05 && t < .3; }, 6); yield* b.blink(); yield* b.wait(.4);
      }
    }
    yield* b.until(() => g.s.solved, 15, 'gate');
    yield* b.leave();
  },
};
/**
 * The pail is full, so now the water has to be stopped. Pom's echo shows the pipes inside the wall, crossing on their
 * way up, and hears the rush die away as a tap comes to its quiet spot; Wick, up on the planks, has the taps in hand.
 * Water shut out of one pipe finds another, until all three are quiet.
 */
function taps(g: Game) {
  const V = g.s.vars, at = [V.mat, ...V.order][V.leak - 1], m = g.all('mat').find(m => Math.abs(mid(m) - MATS[at]) < .1)!, i = V.pipes.indexOf(at);
  for (const t of g.all('tap')) {
    const on = g.holding('wick', t) && !V.k[1]; t.wet = Math.max(0, t.wet - DT);
    if (on && t.i !== i && !t.was) { t.wet = .7; g.fx('boing', mid(t), t.y); }              // a dry one just squeaks
    if (on && !t.shut) { t.turn = (t.turn + DT * .13 / (g.ease > 1 ? 1.3 : 1)) % 1; if (g.s.tick % 30 === 0) g.fx('creak', mid(t), t.y, 'pom'); if (t.i === i) V.rest = 0; }
    t.was = on;
    if (t.i !== i || t.shut) continue;
    const f = flow(t.turn, V.quiet[i]); m.drip = f > 0; m.flow = f;
    if (f > 0 && g.s.tick % Math.round(44 - f * 26) === 0) g.fx('drip', mid(m), 11, 'pom');
    if (f === 0 && !on) { V.rest += DT; if (V.rest > .45) {
      t.shut = true; V.rest = 0; m.drip = false; m.flow = 0; g.fx('chime', mid(t), t.y); g.progress(); V.leak++; g.ent('v1').joy = 1.5;
      if (V.leak > 3) { V.k[1] = 1; const o = g.ent('v1'); o.ask = ['heart']; o.joy = 9; o.talk = 8; return; }
      const next = [V.mat, ...V.order][V.leak - 1], n = g.all('mat').find(q => Math.abs(mid(q) - MATS[next]) < .1)!, u = g.ent('tap' + V.pipes.indexOf(next)); u.turn = 0; n.drip = true; n.flow = 1; g.fx('splash', mid(n), 11, 'pom');
    } }
  }
}
function* turnOff(b: Bot, g: Game): Generator<void, void, void> {
  const V = g.s.vars, i: number = V.pipes.indexOf([V.mat, ...V.order][V.leak - 1]), t = g.ent('tap' + i), n = V.leak; if (g.s.wick.y > SCAF + .1) { yield* b.walk('wick', 35.3, { hop: true }); yield* b.climb(SCAF, 0); }
  yield* b.walk('wick', TAPS[i], { eps: .15 }); b.latch('wick', { use: true }); yield* b.until(() => flow(t.turn, V.quiet[i]) === 0 || V.leak !== n, 20, 'quiet tap'); b.release('wick'); yield* b.wait(.8);
}
export default room;
