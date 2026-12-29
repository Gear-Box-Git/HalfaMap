/**
 * Small button pictures beside things a friend could use or climb right now.
 * They must not give anything away, so a thing only counts if it is in that friend's own picture of the room.
 */
import type { Game } from '../core/game.ts';
import { echoOf, lightOf } from '../core/kinds.ts';
import type { Ent, Who } from '../core/types.ts';

export interface Prompt { kind: 'use' | 'climb'; x: number; y: number }

export function promptFor(g: Game, who: Who): Prompt | null {
  const s = g.s, a = s[who], both = g.def.mode === 'open' || s.vars.joined || s.lean > 0;
  if (g.def.mode === 'fog' || s.phase !== 'play' || a.poof > 0 || a.say) return null;
  let best: Ent | null = null, bd = 9;                       // the same choice the game makes when the button is pressed
  for (const e of s.ents) {
    if (e.gone || !e.use || e.use !== 'both' && e.use !== who || !g.touching(a, e, .45)) continue;
    const d = Math.abs(a.x - (e.x + e.w / 2)) + Math.abs(a.y - a.h / 2 - (e.y + e.h / 2)) * .5; if (d >= bd) continue;
    if (who === 'pom' ? echoOf(e, g) || both && lightOf(e, g) : lightOf(e, g) || both && echoOf(e, g)) { bd = d; best = e; }
  }
  const over = a.y - a.h;
  if (best) return { kind: 'use', x: best.x + best.w / 2, y: Math.max(over - 1.3, Math.min(over - .35, best.y - .3)) };
  if (who === 'wick' && a.ground && !a.climb && g.climbable(a)) return { kind: 'climb', x: a.x, y: over - .45 };
  return null;
}
