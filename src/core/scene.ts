/** The two halves of the map, as plain data. Renderers get these and the rock, nothing else. */
import type { Actor, Echo, EchoView, Fx, LightView, State, Who } from './types.ts';
import type { Game } from './game.ts';
import { echoOf, lightOf } from './kinds.ts';

export interface Pose { who: Who; x: number; y: number; vx: number; vy: number; face: 1 | -1; ground: boolean; climb: boolean; glide: boolean; push: boolean; poof: number; say: number; still: number; charge: number; acting: number; aim: number; blink: number; sit?: number; tilt?: number }
export interface PomScene { items: EchoView[]; echoes: Echo[]; pom: Pose; wick: Pose; fx: Fx[] }
export interface WickScene { items: LightView[]; beam: number[]; pom: Pose; wick: Pose; fx: Fx[] }

const pose = (a: Actor, own: boolean): Pose => ({
  who: a.who, x: a.x, y: a.y, vx: a.vx, vy: a.vy, face: a.face, ground: a.ground, climb: a.climb, glide: a.glide, push: a.push, poof: a.poof, say: a.sayT > 0 ? a.say : 0, still: a.still,
  charge: own ? a.charge : 0, acting: own ? a.acting : 0, aim: own ? a.aim : 0, blink: 0, ...(a.sit && { sit: a.sit, tilt: a.tilt ?? 0 }),
});
const fxFor = (s: State, who: Who) => s.fx.filter(f => f.to === who || f.to === 'both');
/** Sounds never reach Wick's half, whatever they are tagged. */
const SILENT_TO_WICK = new Set(['note', 'voice', 'scrape', 'creak', 'click', 'stir', 'wake', 'settle', 'thud']);
export function pomScene(g: Game): PomScene {
  const s = g.s, items: EchoView[] = [];
  for (const e of s.ents) { const v = echoOf(e, g); if (v) items.push(v); }
  return { items, echoes: s.echoes, pom: pose(s.pom, true), wick: pose(s.wick, false), fx: fxFor(s, 'pom') };
}
export function wickScene(g: Game): WickScene {
  const s = g.s, items: LightView[] = [];
  for (const e of s.ents) { const v = lightOf(e, g); if (v) items.push(v); }
  return { items, beam: s.beam, pom: pose(s.pom, false), wick: pose(s.wick, true), fx: fxFor(s, 'wick').filter(f => !SILENT_TO_WICK.has(f.t)) };
}
