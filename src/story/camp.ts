/**
 * Four campfires between places. Nothing to solve: warm feet, old keepsakes, new words.
 * The app sets `g.s.vars.owned` (keepsake numbers) and `g.s.vars.words` (phrasebook numbers) after construction.
 */
import type { Actor, RoomDef, Who } from '../core/types.ts';
import { DT, type Game } from '../core/game.ts';
import { PLAY } from './campKinds.ts';
import './campKinds.ts';

const FLOOR = 12, FIRE = 14;
/** Keepsakes keep their own spots from fire to fire: [middle x, foot y]. */
const SPOTS: [number, number][] = [[7.7, 11.4], [8.6, 11.4], [9.5, 11.4], [8.15, 10.3], [18.5, 11.4], [19.4, 11.4], [20.3, 11.4], [21.2, 11.4], [22.1, 11.4], [9.05, 10.3], [19, 10.3], [19.9, 10.3], [20.8, 10.3], [21.7, 10.3], [22.6, 10.3]];
interface Site { id: string; place: 0 | 1 | 2 | 3; name: string; word: number; pom: [number, 1 | -1, number]; wick: [number, 1 | -1, number]; ceil: [number, number][] }
/** Where each sits (x, facing, how far they tip). The gap closes from fire to fire. */
const SITES: Site[] = [
  { id: 'camp-1', place: 0, name: 'Fire under the Rim', word: 4, pom: [10.9, 1, 0], wick: [17.1, -1, 0], ceil: [[0, 6], [3, 3.5], [7, 2], [20, 2.5], [24, 4.5]] },
  { id: 'camp-2', place: 1, name: 'Fire among the Reeds', word: 6, pom: [12.1, 1, .02], wick: [15.9, -1, -.02], ceil: [[0, 5], [2.5, 2.5], [6, 1], [22, 1.5], [25, 4]] },
  { id: 'camp-3', place: 2, name: 'Fire behind the Glass', word: 8, pom: [12, 1, -.03], wick: [10.55, 1, .04], ceil: [[0, 5.5], [4, 3], [9, 1.5], [18, 2], [23, 3.5]] },
  { id: 'camp-4', place: 3, name: 'Fire by the Nest', word: 9, pom: [12.05, 1, -.12], wick: [11.28, 1, .15], ceil: [[0, 6], [3.5, 4], [7, 2.5], [21, 3], [24.5, 5]] },
];

function rest(g: Game, a: Actor, site: Site) {
  const V = g.s.vars, i = g.input(a.who), [x, face, tilt] = site[a.who], other = a.who === 'pom' ? g.s.wick : g.s.pom;
  const busy = Math.abs(i.mx) > .15 || i.jump || i.sense || i.use || Math.abs(a.vx) > .2 || !a.ground || a.poof > 0;
  V.rest[a.who] = busy ? 0 : V.rest[a.who] + DT;
  const d = Math.abs(a.x - FIRE), near = d < 5.6 && V.rest[a.who] > .8, own = Math.abs(a.x - x) < 2.4, sit = a.sit ?? 0;
  if (near) {
    if (own && Math.abs(a.x - x) > .01) { const st = Math.min(Math.abs(x - a.x), 1.5 * DT); a.x += Math.sign(x - a.x) * st; }
    a.face = own ? face : a.x < FIRE ? 1 : -1; a.sit = Math.min(1, sit + DT * 3);
    const lean = own && other.sit && Math.abs(a.x - x) < .1 ? tilt : 0; a.tilt = (a.tilt ?? 0) + (lean - (a.tilt ?? 0)) * Math.min(1, DT * 2.2);
  } else if (sit) { a.sit = Math.max(0, sit - DT * 6); a.tilt = (a.tilt ?? 0) * .85; }
}

const camp = (site: Site): RoomDef => ({
  id: site.id, place: site.place, name: site.name, mode: 'open', size: [28, 16], variants: [1, 4], word: site.word, minutes: 2,
  build(b, v) {
    b.walls().floor([[0, FLOOR]]).ceil(site.ceil).spawn(2.9, FLOOR, 1.7, FLOOR).exit(25.4, FLOOR);
    b.add('campNook', 0, 0, 28, 16, { id: 'nook', look: v.w }); b.add('campDusk', 0, 0, 28, 16, { id: 'dusk' });
    for (const [i, x] of [...new Set([site.pom[0], site.wick[0]])].entries()) if (site.place < 2 || !i) b.add('campSeat', site.place < 2 ? x - .75 : (site.pom[0] + site.wick[0]) / 2 - 1.35, FLOOR - .22, site.place < 2 ? 1.5 : 2.7, .3, { id: 'seat' + i, look: v.w });
    b.add('campFire', FIRE - .9, FLOOR - 1, 1.8, 1, { id: 'fire', flare: 0, note: 0, spark: 0 });
    b.add('campStone', 4.3, FLOOR - 2.5, 2.3, 2.5, { id: 'stone', use: 'both' as const, sel: 0, t: -1, gone: false });
    b.add('campShelf', 7.2, 11.4, 2.8, .6, { id: 'sh0' }); b.add('campShelf', 18, 11.4, 5, .6, { id: 'sh1' });
    SPOTS.forEach(([x, y], i) => b.add('campToy', x - .4, y - .8, .8, .8, { id: 'toy' + i, i, use: 'both' as const, gone: true, t: -1, n: 0 }));
    b.add('campHug', 0, 0, 28, 16, { id: 'hug', k01: 0 });
    b.vars = { owned: [], words: [], rest: { pom: 0, wick: 0 }, cosy: 0, told: 0 };
  },
  update(g) {
    const s = g.s, V = s.vars, f = g.ent('fire');
    f.flare = Math.max(0, f.flare - DT); f.spark = Math.max(0, f.spark - DT);
    for (const e of s.ents) if (e.k === 'campToy') { e.gone = !(V.owned ?? []).includes(e.i); if (e.t >= 0) { e.t += DT; const u = e.by === 'pom' ? s.pom : s.wick; if (e.i === 2) { e.ux = u.x; e.uy = u.y; e.uf = u.face; e.tall = u.who === 'pom' ? 0 : 1 - .3 * (u.sit ?? 0); } if (e.t > PLAY[e.i]) e.t = -1; } }
    const st = g.ent('stone'); if (st.t >= 0) { st.t += DT; if (st.t > 2.4) st.t = -1; }
    rest(g, s.pom, site); rest(g, s.wick, site);
    // settled together for a moment: the word of this fire, said once each
    const both = (s.pom.sit ?? 0) > .9 && (s.wick.sit ?? 0) > .9; V.cosy = both ? V.cosy + DT : 0;
    const say = (a: Actor) => { a.say = site.word; a.sayT = 2.2; g.fx('say', a.x, a.y - a.h - .5, 'both', site.word, a.who); };
    if (V.told === 0 && V.cosy > 1.6) { V.told = 1; say(s.pom); g.solve(); } else if (V.told === 1 && V.cosy > 4) { V.told = 2; say(s.wick); }
    if (site.id === 'camp-4') { const h = g.ent('hug'), close = both && Math.abs(s.pom.x - site.pom[0]) < .05 && Math.abs(s.wick.x - site.wick[0]) < .05; h.k01 = Math.max(0, Math.min(1, h.k01 + (close ? DT * .45 : -DT * 5))); }
  },
  onNote(g, n) { const f = g.ent('fire'); f.flare = 1.6; f.note = n; g.fx('rustle', FIRE, FLOOR - 1.4); },
  onBlink(g, long) { g.ent('fire').spark = long ? 3 : 1.8; g.fx('glow', FIRE, FLOOR - 2); },
  onUse(g, e, who) {
    const a = g.s[who], V = g.s.vars;
    if (e.k === 'campToy') {   // shelves are two deep: press again, or hold up, for the one behind
      const up = g.input(who).my < -.4, rank = (t: typeof e) => (t.t >= 0 ? 4 : 0) + (up && t.y > e.y - .5 && t.y > 10 ? 2 : 0) + Math.abs(a.x - t.x - .4) + (11 - t.y) * .2;
      e = g.all('campToy').filter(t => Math.abs(a.x - t.x - .4) < 1).sort((p, q) => rank(p) - rank(q))[0] ?? e; e.t = 0; e.by = who; e.n++; e.dir = a.x <= e.x + .4 ? 1 : -1; e.ux = a.x; e.uy = a.y; e.uf = a.face;
      g.fx(['ring', 'splash', 'clack', 'whoosh', 'rustle', 'pop', 'glow', 'click', 'chime', 'clack', 'whoosh', 'purr', 'ring', 'open', 'chime'][e.i], e.x + .4, e.y, 'both', e.i); g.progress(); }
    else if (e.k === 'campStone') { const w: number[] = V.words ?? []; e.t = 0; if (w.length) { e.sel = w[(w.indexOf(e.sel) + 1) % w.length]; a.say = e.sel; a.sayT = 2.2; g.fx('say', a.x, a.y - a.h - .5, 'both', e.sel, who); } else g.fx('glow', e.x + 1, e.y); g.progress(); }
  },
  answer: v => 'rest ' + v.w,
  hints: [
    { pom: 'Nothing to solve here. Sit still by the fire.', wick: 'Nothing to solve here. Sit still by the fire.' },
    { pom: 'Try your keepsakes, or sing to the fire.', wick: 'Try your keepsakes, or blink at the fire.' },
    { pom: 'When you are both ready, walk into the archway.', wick: 'When you are both ready, walk into the archway.' },
  ],
  *bot(b, g) {
    const toys = g.s.ents.filter(e => e.k === 'campToy' && (g.s.vars.owned ?? []).includes(e.i)), play = function* (who: Who, n: number) { const e = toys.length ? toys[n % toys.length] : g.ent('stone'); yield* b.walk(who, e.x + e.w / 2 + (toys.length ? 0 : n ? -.4 : .4), { eps: .2 }); yield* b.use(who); yield* b.wait(.6); };
    yield* b.both(play('pom', 0), play('wick', Math.max(1, toys.length - 1)));
    yield* b.both(play('pom', 6), play('wick', 3));
    yield* b.both(b.walk('pom', site.pom[0]), b.walk('wick', site.wick[0]));
    yield* b.wait(7.5);
    yield* b.leave();
  },
});
export const CAMPS: RoomDef[] = SITES.map(camp);
