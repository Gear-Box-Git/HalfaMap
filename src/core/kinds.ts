/**
 * What each sense makes of each kind of thing. This is the only place where hidden state turns into
 * something a player may perceive, so clue leaks can only happen here (and tests look here).
 *
 *   echo(e)  → Pom: outline, hollowness, pitch, hidden movement. Never colour, paint or soft cloth.
 *   light(e) → Wick: colour, symbols, light, expressions. Never sound, pitch, hollowness, hidden things.
 */
import type { EchoView, Ent, LightView } from './types.ts';
import type { Game } from './game.ts';

export interface Kind {
  echo?(e: Ent, g: Game): EchoView | null;
  light?(e: Ent, g: Game): Record<string, any> | null;   // k, x, y, w, h are added for you
}
export const KINDS: Record<string, Kind> = {};
export function defineKinds(k: Record<string, Kind>) {
  for (const n in k) { if (KINDS[n] && KINDS[n] !== k[n]) throw new Error(`kind ${n} defined twice`); KINDS[n] = k[n]; }
}
/** Closed rectangle as an echo line. */
export const rectLine = (x: number, y: number, w: number, h: number, o: object = {}) => ({ p: [x, y, x + w, y, x + w, y + h, x, y + h], close: true, ...o });
/** Arch outline standing on y+h. */
export function archLine(x: number, y: number, w: number, h: number, o: object = {}) {
  const p = [x, y + h], r = w / 2;
  for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI; p.push(x + r + Math.cos(a) * r, y + r - Math.sin(a) * r); }
  p.push(x + w, y + h);
  return { p, ...o };
}
export const NOTE_NAME = ['', 'low', 'mid', 'high'];
export const HUES = ['teal', 'yellow', 'coral'] as const;

defineKinds({
  exit: {
    echo: e => ({ lines: [archLine(e.x, e.y, e.w, e.h, { dash: true })] }),
    light: (e, g) => ({ open: !g.s.vars.locked }),
  },
  keepsake: {
    echo: e => e.only === 'pom' ? { sound: { x: e.x + .4, y: e.y + .4, k: 'chime', rate: .5, amp: .5 }, lines: [rectLine(e.x + .15, e.y + .15, .5, .5)] } : null,
    light: e => e.only === 'wick' ? { index: e.index } : null,
  },
  /** Organ pipe. `note` is Pom's fact, `hue` is Wick's. `ring` counts down while it sounds. */
  pipe: {
    echo: e => ({ lines: [archLine(e.x, e.y, e.w, e.h)], hot: e.ring > 0, always: e.ring > 0, ...(e.ring > 0 && { label: NOTE_NAME[e.note], lx: e.x + e.w / 2, ly: e.y - .35 }) }),
    light: e => ({ hue: e.hue, shake: e.ring > 0 }),
  },
  /** Painted sign: a row of hues. Flat paint, so Pom gets nothing. */
  mural: { light: e => ({ hues: e.hues, lit: (e.lit ?? 0) > 0, done: e.done ?? 0 }) },
  /** Slab that slides up into the rock. Pom hears it as a slab; only Wick can see it slipping. */
  gate: {
    echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }),
    light: e => ({ slip: !!e.slip, hue: e.hue ?? 'yellow' }),
  },
  /** Cloth: too soft to echo. */
  cloth: { light: e => ({ sag: e.sag ?? 0, hue: e.hue ?? 'coral' }) },
  /** One-way ledge. `hollow` is Pom's fact, `leafy` is Wick's. */
  ledge: {
    echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h, { dash: !!e.hollow })] }),
    light: e => ({ leafy: !!e.leafy, jolt: e.jolt ?? 0 }),
  },
  crate: {
    echo: e => ({ lines: [rectLine(e.x, e.y, e.w, e.h)] }),
    light: () => ({}),
  },
  /** Soft climbing vine. */
  vine: { light: () => ({}) },
  grumble: {
    echo: e => ({
      lines: [{ p: grumblePath(e), smooth: true }],
      sound: { x: e.x + e.w * .45, y: e.y + e.h * .55, k: 'breath', rate: [.3, .75, 1.6][e.mood ?? 0], amp: [.8, .45, .7][e.mood ?? 0] },
    }),
    light: e => ({ mood: e.mood ?? 0, t: Math.round((e.t ?? 0) * 60) / 60, settle: e.settle ?? 0, reach: e.grab ?? 0 }),
  },
});
/** Body with two ears, sampled for the echo outline. */
export function grumblePath(e: { x: number; y: number; w: number; h: number }): number[] {
  const pts = [-.01, 1, 0, .8, .03, .55, .09, .32, .14, .19, .12, -.03, .3, .09, .46, .05, .63, .075, .85, -.06, .85, .18, .92, .34, .98, .57, 1, .8, 1.01, 1];
  return pts.map((v, i) => i % 2 ? e.y + v * e.h : e.x + v * e.w);
}

export function echoOf(e: Ent, g: Game): EchoView | null { return e.gone ? null : KINDS[e.k]?.echo?.(e, g) ?? null; }
export function lightOf(e: Ent, g: Game): LightView | null {
  if (e.gone) return null;
  const v = KINDS[e.k]?.light?.(e, g);
  return v ? { k: e.k, id: e.id, x: e.x, y: e.y, w: e.w, h: e.h, ...v } as LightView : null;
}
