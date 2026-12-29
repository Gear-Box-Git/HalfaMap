/**
 * The last job in bell-5. The village's lanterns have left the bell, so the way under it is dark. Pom carries a small
 * flame along the windy causeway and hears which side each gust is coming from; Wick sees the flame and the painted
 * order of the lamps, and stands on the windy side with both wings out. The bell is breathing, that is all.
 */
import type { Bot } from '../../core/bot.ts';
import type { Build } from '../../core/build.ts';
import { DT, type Game } from '../../core/game.ts';
import { HUES } from '../../core/kinds.ts';
import { Rng, perm } from '../../core/rng.ts';
import type { Variant } from '../../core/types.ts';
import { mid } from './common.ts';

export const HEARTH = 73, POSTS = [79.4, 84.8, 90.2], FLOOR = 12;
const CALM = 1.9, WARN = 1.75, BLOW = 1.2, REACH = 2.3;
export function flameFacts(v: Variant) {
  const r = new Rng(v.p * 31 + 7), winds: number[] = Array.from({ length: 12 }, () => r.next() < .5 ? -1 : 1); winds[1] = -winds[0];
  return { winds, lamps: perm((v.w * 5 + Math.floor(v.w / 6) + 2) % 6, 3), order: perm((v.w * 7 + Math.floor(v.w / 3) + 1) % 6, 3) };     // lamps: hue of each post. order: which post first, second, third
}
export function buildFlame(b: Build, v: Variant) {
  const f = flameFacts(v);
  b.add('mural', 74.4, 6.4, 3.6, 1.5, { id: 'lampSign', hues: f.order.map(i => HUES[f.lamps[i]]), needBeam: true });
  POSTS.forEach((x, i) => b.add('duskLamp', x - .5, FLOOR - 2.1, 1, 2.1, { id: 'dl' + i, hue: HUES[f.lamps[i]], on: 0, i, sneeze: 0 }));
  b.add('emberPot', HEARTH - .45, FLOOR - .8, .9, .8, { id: 'pot', fl: 0, held: false, lean: 0 });
  b.add('bellBreath', 0, 0, 0, 0, { id: 'gale', dir: 0, warn: 0, blow: 0, safe: false });
  return { ...f, carrying: false, home: HEARTH, lit: 0, gt: 0, gn: 0 };
}
export function useFlame(g: Game, e: { k: string; i?: number }) {
  const V = g.s.vars, pot = g.ent('pot');
  if (e.k === 'emberPot' && !V.carrying && pot.fl > 0) { V.carrying = true; V.gt = 0; g.fx('pop', g.s.pom.x, FLOOR); }
  else if (e.k === 'duskLamp' && V.carrying) {
    const l = g.ent('dl' + e.i);
    if (V.order[V.lit] === e.i) { l.on = .01; V.lit++; V.home = POSTS[e.i!] - 1.2; pot.fl = 3; g.fx('chime', mid(l), l.y, 'both', V.lit); g.fx('glow', mid(l), l.y, 'wick'); g.progress(); for (const n of ['a', 'b', 'c']) g.ent(n).joy = Math.max(g.ent(n).joy, 2.5); }
    else { l.sneeze = .8; g.fx('boing', mid(l), l.y); }                                     // not its turn: the paper blows a raspberry
  }
}
export function stepFlame(g: Game, ready: boolean) {
  const V = g.s.vars, p = g.s.pom, w = g.s.wick, pot = g.ent('pot'), gale = g.ent('gale'), done = V.lit === 3; g.ent('lampSign').done = V.lit;
  if (ready && !V.kindled) { const c = g.ent('c'); c.tx = HEARTH - 1.9; c.ty = FLOOR; c.pace = 4; if (Math.abs(c.x - c.tx) < .1) { V.kindled = true; pot.fl = 3; c.joy = 2; g.fx('glow', HEARTH, FLOOR, 'wick'); g.fx('pop', HEARTH, FLOOR); g.progress(); } }
  if (p.poof > 0) V.carrying = false;
  pot.use = V.kindled && !V.carrying ? 'pom' : undefined; pot.held = V.carrying;
  for (const l of g.all('duskLamp')) { l.use = V.carrying && !l.on ? 'pom' : undefined; if (l.on) l.on = Math.min(1, l.on + DT); l.sneeze = Math.max(0, l.sneeze - DT); }
  if (V.carrying) { pot.x += (p.x + p.face * .1 - .45 - pot.x) * .4; pot.y += (p.y - 1.5 - pot.h - pot.y) * .5; }
  else { pot.x += Math.max(-9 * DT, Math.min(9 * DT, V.home - .45 - pot.x)); pot.y += Math.min(6 * DT, FLOOR - pot.h - pot.y); if (V.kindled && pot.fl < 3 && Math.abs(pot.x + .45 - V.home) < .05) pot.fl = Math.min(3, pot.fl + DT * 4); }
  if (done) { V.carrying = false; gale.warn = gale.blow = 0; gale.dir = 0; pot.lean = 0; return; }
  // the bell breathes: a while of calm, a moan from one side that only Pom hears, and then the gust itself
  const warn = WARN * g.ease, T = CALM + warn + BLOW, was = V.gt; if (V.carrying) V.gt += DT; else V.gt = 0;
  const dir = V.winds[V.gn % V.winds.length], t = V.gt - CALM, side = (w.x - p.x) * -dir;      // side > 0: Wick is where the wind comes from
  gale.x = p.x; gale.y = p.y; gale.dir = t > 0 ? dir : 0; gale.warn = t > 0 && t < warn ? t / warn : 0; gale.blow = t >= warn ? Math.min(1, (t - warn) / BLOW) : 0; gale.safe = V.carrying && side > .25 && side < REACH && Math.abs(w.y - p.y) < 1.4;
  pot.lean = gale.blow && !gale.safe ? dir : 0;
  if (was <= CALM && V.gt > CALM) g.fx('gust', p.x - dir * 5, p.y - 1, 'pom');
  const hit = CALM + warn + .3;
  if (was <= hit && V.gt > hit) { if (gale.safe) { g.fx('rustle', w.x, w.y - 1, 'wick'); g.progress(); } else { pot.fl = Math.max(0, Math.ceil(pot.fl) - 1); g.fx('whoosh', p.x, p.y - 2); if (!pot.fl) { V.carrying = false; g.fx('poof', p.x, p.y - 2); g.fx('giggle', p.x, p.y - 1); } } }
  if (V.gt >= T) { V.gt = 0; V.gn++; }
}
export function* carryFlame(b: Bot, g: Game): Generator<void, void, void> {
  const V = g.s.vars, pot = g.ent('pot'), gale = g.ent('gale'), p = g.s.pom, w = g.s.wick; yield* b.until(() => V.kindled, 40, 'kindling');
  for (let n = 0; V.lit < 3; n++) {
    if (n > 60 * 400) throw new Error('flame keeps going out ' + b.where());
    if (!V.carrying) { yield* b.until(() => pot.fl >= 3, 12, 'relit'); yield* b.walk('wick', V.home - 1.2, { eps: .3 }); yield* b.walk('pom', V.home, { eps: .2 }); yield* b.use('pom'); continue; }
    const to = POSTS[V.order[V.lit]], far = to - p.x, mine = w.x - (p.x - gale.dir * 1.1);
    if (gale.dir) { if (Math.abs(mine) > .3) b.wick.mx = Math.max(-1, Math.min(1, -mine * 2)); }
    else if (Math.abs(far) > .3) b.pom.mx = Math.max(-1, Math.min(1, far * 2)); else { yield* b.use('pom'); continue; }
    yield;
  }
}
