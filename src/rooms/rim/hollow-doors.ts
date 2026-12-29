import type { Ent, RoomDef, Variant } from '../../core/types.ts';
import { DT, type Game } from '../../core/game.ts';
import { Rng, perm } from '../../core/rng.ts';

/**
 * Three walls of painted doors. Pom hears what is behind each; Wick's sign crosses out a colour and says
 * how it feels about sleepers. A wrong door shows something silly and huffs both friends back to the start of
 * the hall. Then the wall shuffles along and whoever is behind it changes rooms, so nobody can tick doors off.
 * The doors of the last wall are shy: they shuffle once as soon as anybody comes near.
 */
type P2 = [number, number];
const W = 1.9, H = 2.8;
const SPOTS: P2[][] = [
  [[9, 12], [12.7, 11], [16.4, 10]],
  [[27.6, 12], [31.3, 11], [35, 11], [38.7, 12]],
  [[50.6, 12], [54.3, 11], [58, 10], [61.7, 11]],
];
const ARRIVE: P2[] = [[3, 12], [24.6, 12], [47.4, 12], [70, 12]];
const PAIRS: P2[] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const ALL = ['teal', 'yellow', 'coral', 'cream'];

function facts(v: Variant) {
  const p1 = Math.floor(v.p / 3) % 6, p2 = Math.floor(v.p / 18), want1 = Math.floor(v.w / 3) % 2, r = new Rng(v.w * 31 + 7);
  const hues = [r.shuffle(ALL).slice(0, 3), perm(r.int(24), 4).map(i => ALL[i]), perm(r.int(24), 4).map(i => ALL[i])];
  const asleep = (q: number) => [0, 1, 2, 3].map(i => PAIRS[q].includes(i) ? 2 : 1);
  return {
    inside: [[0, 1, 2].map(i => i === v.p % 3 ? 0 : 1), asleep(p1), asleep(p2)],
    hues, cross: [v.w % 3, Math.floor(v.w / 6) % 4, Math.floor(v.w / 24)],
    sleeper: [0, want1 ? 1 : -1, want1 ? -1 : 1],                     // the second sign's feeling is turned round on the third wall
  };
}
/** Does door i of wall k do what the sign wants? */
const right = (f: ReturnType<typeof facts>, k: number, i: number) => i !== f.cross[k] && (k === 0 ? f.inside[0][i] === 1 : f.inside[k][i] === (f.sleeper[k] > 0 ? 2 : 1));
const best = (g: Game, k: number): Ent => g.ent('d' + k + g.s.vars.answer[k]);

const room: RoomDef = {
  id: 'rim-3', place: 0, name: 'Hollow Doors', size: [80, 16], variants: [108, 96], keepsake: 1, minutes: 6,
  valid(v) { const f = facts(v); return [0, 1, 2].every(k => f.inside[k].filter((_, i) => right(f, k, i)).length === 1); },
  build(b, v) {
    const f = facts(v);
    b.walls().floor([[0, 12], [12, 11], [15.6, 10], [20, 12], [30.6, 11], [38, 12], [53.5, 11], [57.2, 10], [61, 11], [65, 12]]);
    b.ceil([[0, 1.5], [8, 2.5], [19, 1.5], [23, 2], [30, 1], [42, 2], [48, 1.5], [53, 1], [65, 2], [68, .5]]);
    b.rock(19.5, 0, 2.5, 16).rock(42, 0, 3.5, 16).rock(65, 0, 2.5, 16).carve(42, 10.5, 2.5, 1.5);      // a crawlway just Pom's size
    b.spawn(3.4, 12, 2.1, 12).exit(76, 12);
    b.keepsake(43.7, 12, 'wick', 1);
    ARRIVE.slice(1).forEach(([x, y]) => b.add('archway', x - .95, y - 2.8, W, H, {}));
    b.add('flags', 7.6, 2.6, 12, 2, { s: 0 }); b.add('flags', 22, 1.8, 9, 1.3, { s: 2 }); b.add('flags', 31, 1.6, 11, 1.8, { s: 3 }); b.add('flags', 49, 1.8, 16, 2.2, { s: 1 }); b.add('flags', 67.5, 2, 12, 2.2, { s: 2 });
    [[3.4, 6], [23.6, 5.4], [46.4, 5.4]].forEach(([x, y], k) => b.add('doorsign', x, y, k ? 3.6 : 2.2, 2, { id: 'sign' + k, needBeam: true, cross: f.hues[k][f.cross[k]], sleeper: f.sleeper[k] }));
    SPOTS.forEach((row, k) => row.forEach(([x, y], i) => b.add('odoor', x, y - H, W, H, { id: `d${k}${i}`, wall: k, spot: i, inside: f.inside[k][i], hue: f.hues[k][i], right: right(f, k, i), open: 0, pull: 0, heard: 0, t: 0 })));
    [72.9, 73.9, 78.2].forEach((x, i) => b.add('rimPup', x, 11.1, .9 + (i % 2) * .15, .9, { n: i }));
    b.vars = { wall: 0, answer: [0, 1, 2].map(k => f.inside[k].findIndex((_, i) => right(f, k, i))), busy: '', turn: 0, wrong: 0, shy: false };
  },
  onUse(g, e, who) {                                                  // Pom can also just knock and listen
    if (e.k === 'odoor' && who === 'pom') { e.heard = 5 * g.ease; g.fx('knock', e.x + 1, e.y + 1.6, 'pom', e.inside); }
  },
  update(g) {
    const s = g.s, V = s.vars, doors = g.all('odoor');
    for (const e of s.echoes) if (e.t < .5) for (const d of doors) if (Math.hypot(d.x + 1 - e.x, d.y + 1.5 - e.y) < Math.min(e.r, e.t * 26) + .6) d.heard = Math.max(d.heard, 4 * g.ease);
    V.turn = Math.max(0, V.turn - DT);
    if (!V.shy && !V.busy && V.wall === 2 && [s.pom, s.wick].some(a => a.poof <= 0 && a.ground && a.x > SPOTS[2][0][0] - .8)) {
      V.shy = true; g.fx('giggle', SPOTS[2][1][0], 8); shuffle(g, doors.find(d => d.wall === 2)!);
    }
    for (const d of doors) {
      d.heard = Math.max(0, d.heard - DT); d.use = V.busy || V.turn > 0 || d.open > 0 ? undefined : 'both';
      const [x, y] = SPOTS[d.wall][d.spot]; g.slide(d, x, y - H, 5);
      if (V.busy === d.id) {
        d.t += DT;
        if (d.right) {
          d.open = Math.min(1, d.open + DT * 2.2);
          if (d.t > .9) { V.busy = ''; if (V.wall === d.wall) V.wall = d.wall + 1; send(g, d.wall + 1); }
        } else {
          if (d.t < .3) for (const a of [s.pom, s.wick]) a.vx = (Math.abs(s.pom.x - s.wick.x) < .1 ? a.who === 'pom' : a.x === Math.min(s.pom.x, s.wick.x)) ? -6 : 6;   // out of the way, so both can see what fell out
          d.open = d.t < 1.9 * Math.min(2, g.ease) ? Math.min(1, d.open + DT * 3.5) : Math.max(0, d.open - DT * 3);
          if (d.t > 1 && d.open === 0) {
            V.busy = ''; send(g, d.wall); swapRooms(g, d.wall); shuffle(g, d);
          }
        }
        continue;
      }
      const both = !d.right || d.open === 0, hp = both && d.use && near(g, 'pom', d), hw = both && d.use && near(g, 'wick', d);
      if (hp && hw) {
        d.pull = Math.min(1, d.pull + DT / .6);
        if (d.pull >= 1) {
          d.pull = 0; d.t = 0; V.busy = d.id; g.fx('creak', d.x + 1, d.y + 1, 'pom');
          if (d.right) { g.fx('open', d.x + 1, d.y + 1); g.progress(); if (d.inside === 2) g.fx('giggle', d.x + 1, d.y + 1); }
          else { V.wrong++; g.fx(['thud', 'clack', 'purr'][d.inside], d.x + 1, d.y + 1); }
        }
      } else d.pull = hp || hw ? .25 : 0;
      // a door already found stays open: stand in front of it together to go through again
      if (d.right && d.open === 1 && !V.busy) { d.t = inFront(g, 'pom', d) && inFront(g, 'wick', d) ? Math.min(d.t, 9) + DT : 0; if (d.t > .5) { d.t = 0; send(g, d.wall + 1); } }
    }
    if (V.wall === 3) g.solve();
  },
  answer: v => { const f = facts(v); return [0, 1, 2].map(k => f.inside[k].findIndex((_, i) => right(f, k, i)) + 1).join(' '); },
  hints: [
    { pom: 'Hum by the doors, or knock. Is there space behind them? Is anybody in?', wick: 'Shine on the sign. It tells you which paint to leave alone.' },
    { pom: 'Tell Wick which doors are hollow, and which ones breathe. If the doors move, hum again.', wick: 'A cross means not that one. A heart means somebody wants letting out.' },
    { pom: 'Ask Wick if the sign likes sleepers this time. Then pick your sort of door.', wick: 'Rule out the crossed colour. Pom can rule out the rest. Hold the handle together. A wrong guess makes them all change rooms!' },
  ],
  *bot(b, g) {
    const V = g.s.vars;
    for (let k = 0; k < 3; k++) {
      yield* b.until(() => !V.busy && V.turn <= 0, 8);
      if (g.s.pom.x > ARRIVE[k + 1][0] - 1.5) continue;
      if (k === 2 && !V.shy) { yield* b.walk('pom', SPOTS[2][0][0]); yield* b.until(() => V.shy && V.turn <= 0, 5, 'for shy doors'); }
      const d = best(g, k), c = SPOTS[k][d.spot][0] + W / 2;
      if (d.open === 0) {
        const sg = g.ent('sign' + k);
        yield* b.walk('wick', ARRIVE[k][0] - .6); yield* b.face('wick', 1); yield* b.shineAt(sg.x + sg.w / 2 + .3, sg.y + 1, .8);
        yield* b.voice(1);
      }
      yield* b.both(b.walk('pom', c - .3), b.walk('wick', c + .3));
      if (d.open === 0) { b.latch('pom', { use: true }); b.latch('wick', { use: true }); yield* b.until(() => d.open > 0, 5, 'for a door'); b.release('pom'); b.release('wick'); }
      yield* b.until(() => g.s.pom.x > ARRIVE[k + 1][0] - 1.5 && g.s.pom.poof <= 0, 8, 'to go through');
    }
    yield* b.leave();
  },
};
/** The wall slides along by one door. */
function shuffle(g: Game, d: Ent) {
  g.s.vars.turn = 1.2; g.fx('scrape', d.x, d.y + H, 'pom'); g.fx('whoosh', d.x, d.y, 'wick');
  for (const o of g.all('odoor')) if (o.wall === d.wall) o.spot = (o.spot + 1) % SPOTS[d.wall].length;
}
/** Everyone behind a wall changes rooms, to the next arrangement that still leaves exactly one good door, and a new one. */
function swapRooms(g: Game, k: number) {
  const f = facts(g.v), V = g.s.vars, doors = g.all('odoor').filter(d => d.wall === k), now = doors.map(d => d.inside);
  const all = k ? PAIRS.map(q => [0, 1, 2, 3].map(i => q.includes(i) ? 2 : 1)) : [0, 1, 2].map(q => [0, 1, 2].map(i => i === q ? 0 : 1));
  const at = all.findIndex(a => a.join() === now.join());
  for (let n = 1; n < all.length; n++) {
    f.inside[k] = all[(at + n) % all.length]; const good = doors.filter((_, i) => right(f, k, i));
    if (good.length !== 1 || +good[0].id[2] === V.answer[k]) continue;
    doors.forEach((d, i) => { d.inside = f.inside[k][i]; d.right = right(f, k, i); d.heard = 0; }); V.answer[k] = +good[0].id[2]; return;
  }
}
function near(g: Game, who: 'pom' | 'wick', d: Ent) { return g.holding(who, d) && g.s[who].ground; }
function inFront(g: Game, who: 'pom' | 'wick', d: Ent) { const a = g.s[who]; return a.ground && a.poof <= 0 && Math.abs(a.x - d.x - W / 2) < 1; }
/** Both step through a door and out of the next arch, using the same soft fade as a fall. */
function send(g: Game, k: number) {
  const [x, y] = ARRIVE[k];
  g.fx('whoosh', g.s.pom.x, g.s.pom.y - 1);
  for (const [a, dx] of [[g.s.pom, .35], [g.s.wick, -.35]] as const) { a.sx = x + dx; a.sy = y; a.poof = .7; a.vx = a.vy = 0; a.face = 1; }
}
export default room;
