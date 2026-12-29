/** Which button does what, for the device in each player's hands. Lines drop away once someone has got the hang of them. */
import type { Input, Who } from '../core/types.ts';
import type { Controls, Device } from './input.ts';

export type Skill = 'move' | 'jump' | 'sense' | 'act' | 'use' | 'say' | 'lean' | 'swap' | 'aim' | 'climb';
export interface Line { caps: string[]; text: string; skill: Skill }
export interface About { fog: boolean; solo: boolean; words: boolean }

/** Everything this friend can do, in the order worth learning it. */
export function linesFor(ctl: Controls, d: Device, who: Who, o: About): Line[] {
  const L = (skill: Skill, a: Parameters<Controls['caps']>[1], text: string): Line => ({ caps: ctl.caps(d, a), text, skill }), pad = d.startsWith('pad');
  if (o.fog && o.solo) return [L('move', 'move', 'walk'), L('jump', 'jump', 'hop'), L('sense', 'sense', 'hum'), { caps: pad ? ['Right stick'] : ['Mouse'], text: 'turn the horn', skill: 'aim' }];
  if (o.fog) return who === 'pom' ? [{ caps: pad ? ['Left stick'] : ['Mouse', ...ctl.caps(d, 'move'), ...ctl.caps(d, 'tilt')], text: 'turn the horn', skill: 'aim' }, L('sense', 'sense', 'hum')] : [L('move', 'move', 'walk'), L('jump', 'jump', 'hop')];
  const swap = o.solo ? [L('swap', 'swap', 'switch friend')] : [], out = who === 'pom'
    ? [L('move', 'move', 'move'), L('jump', 'jump', 'hop'), L('sense', 'sense', 'hum, hold for louder'), ...swap, { caps: [...ctl.caps(d, 'act'), ...(pad ? ['Stick'] : ctl.caps(d, 'tilt'))], text: 'sing high, low', skill: 'act' as Skill }]
    : [L('move', 'move', 'move'), L('jump', 'jump', 'hop, hold to glide'), { caps: [...ctl.caps(d, 'sense'), ...ctl.caps(d, 'tilt')], text: 'shine, tilt', skill: 'sense' as Skill }, ...swap, L('act', 'act', 'blink, hold for long')];
  out.push(L('use', 'use', 'use')); if (o.words) out.push(L('say', 'say', 'say a word')); return out;
}

const ENOUGH: Partial<Record<Skill, number>> = { move: 90, jump: 4, sense: 4, act: 4, say: 2, swap: 4, aim: 120, climb: 3, lean: 1 };
/** Counts what each friend's player has already done. */
export class Learned {
  private n: Record<Who, Partial<Record<Skill, number>>> = { pom: {}, wick: {} }; private was: Record<Who, Partial<Record<Skill, boolean>>> = { pom: {}, wick: {} };
  forget() { this.n = { pom: {}, wick: {} }; }
  count(who: Who, s: Skill) { this.n[who][s] = (this.n[who][s] ?? 0) + 1; }
  knows(who: Who, s: Skill) { return (this.n[who][s] ?? 0) >= (ENOUGH[s] ?? Infinity); }
  saw(who: Who, i: Input, climbing: boolean) {
    if (i.mx) this.count(who, 'move'); if (i.ax || i.ay) this.count(who, 'aim');
    for (const [s, on] of [['jump', i.jump], ['sense', i.sense], ['act', i.act], ['say', i.say > 0], ['climb', climbing]] as const) { if (on && !this.was[who][s]) this.count(who, s); this.was[who][s] = on; }
  }
}
