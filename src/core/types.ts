/**
 * Shared interfaces. The rule that matters most in this codebase:
 *
 *   The simulation knows everything. A renderer knows only what one sense returned.
 *
 * `EchoView` is all Pom's half may ever draw, and `LightView` is all Wick's half may ever draw.
 * Both are plain JSON so tests can compare them between variants and catch leaked clues.
 */
export type Who = 'pom' | 'wick';
export type Note = 1 | 2 | 3;           // low, mid, high
export type Loud = 0 | 1 | 2;           // hum, call, shout
export type Hue = 'teal' | 'yellow' | 'coral' | 'cream' | 'plum';

/** One player's controls for one tick. Quantised so it can be sent over a network unchanged. */
export interface Input {
  mx: number; my: number;               // -1..1, my negative = up
  ax: number; ay: number;               // aim, 0,0 = none (right stick / mouse)
  jump: boolean; sense: boolean; act: boolean; use: boolean; lean: boolean;
  say: number;                          // 1..12 speaks a phrasebook word this tick, 0 none
}
export const NO_INPUT: Readonly<Input> = Object.freeze({ mx: 0, my: 0, ax: 0, ay: 0, jump: false, sense: false, act: false, use: false, lean: false, say: 0 });

export interface Actor {
  who: Who; x: number; y: number;       // x centre, y feet
  w: number; h: number; vx: number; vy: number;
  face: 1 | -1; ground: boolean; climb: boolean; glide: boolean; push: boolean;
  on: string;                           // id of the thing stood on, '' for rock
  sx: number; sy: number;               // last safe footing
  poof: number;                         // >0 while being returned to safe footing
  charge: number;                       // Pom: seconds holding sense
  acting: number;                       // seconds holding act
  aim: number;                          // beam or fog-hum angle, radians, 0 = right, up negative
  coyote: number; jumpBuf: number; cool: number; still: number;
  say: number; sayT: number;
  prev: number;                         // button bits last tick
  sit?: number; tilt?: number;          // campfires: 0..1 seated, and leaning over (radians, + is to the right)
}

/** Anything in a room that is not rock. Extra fields are per kind and must stay JSON-safe. */
export interface Ent {
  id: string; k: string;
  x: number; y: number; w: number; h: number;  // top left
  solid?: 0 | 1 | 2;                    // 1 full, 2 one-way platform
  dx?: number; dy?: number;             // movement this tick, filled in by the engine for riders
  climb?: boolean;                      // Wick can climb it
  push?: boolean; vy?: number;          // Pom can push it; falls under gravity
  mirror?: number;                      // radians: beam reflects off it
  block?: boolean;                      // blocks the beam even if not solid
  use?: Who | 'both';                   // can be used with the use button by
  needBeam?: boolean;                   // Wick only sees detail after shining on it
  lit?: number;                         // seconds of remaining beam-light
  gone?: boolean;                       // not present at all
  [key: string]: any;
}

export interface Echo { x: number; y: number; r: number; t: number; loud: Loud; aim?: number }

/** One-shot happenings for sound, particles and captions. `to` says which sense perceives it. */
export interface Fx { n: number; tick: number; t: string; x: number; y: number; to: Who | 'both'; v?: number; s?: string }

export interface EchoView {
  /** In fog only: x of something crossing ahead that the picture should keep in view along with the friends. */
  watch?: number;
  lines?: { p: number[]; close?: boolean; smooth?: boolean; dash?: boolean; w?: number }[];
  label?: string; lx?: number; ly?: number;   // e.g. 'low'
  sound?: { x: number; y: number; k: string; rate: number; amp: number }; // audible without an echo
  hot?: boolean;                              // drawn in yellow: sounding right now
  always?: boolean;                           // drawn without an echo (noisy thing)
}
export interface LightView { k: string; x: number; y: number; w: number; h: number; [key: string]: any }

export interface State {
  tick: number; phase: 'play' | 'caught' | 'exit' | 'done'; phaseT: number;
  pom: Actor; wick: Actor; ents: Ent[]; echoes: Echo[]; fx: Fx[]; fxN: number;
  beam: number[];                       // polyline x,y,x,y… while Wick shines, else empty
  beamHit: string;                      // id of the thing the beam ends on
  lean: number; leanLeft: number;       // seconds remaining, charges
  progress: number;                     // tick of last progress, drives hints
  keepsake: boolean; solved: boolean;
  vars: Record<string, any>;            // room-specific, JSON-safe
}

export interface Level {
  w: number; h: number;                 // units
  cw: number; ch: number; cells: Uint8Array;   // half-unit grid: 0 empty, 1 rock, 2 climbable rock
  spawn: { pom: [number, number]; wick: [number, number] };
  exit: { x: number; y: number; w: number; h: number };
}

export interface Variant { p: number; w: number }  // Pom-only secret index, Wick-only secret index

export interface Hint { pom: string; wick: string }

export interface RoomDef {
  id: string; place: 0 | 1 | 2 | 3 | 4; name: string;
  /** 'fog' shares one echo view and one body; 'open' has no split. */
  mode?: 'split' | 'fog' | 'open';
  size: [number, number];
  /** How many Pom-only and Wick-only secrets. Variants are every pair. */
  variants: [number, number];
  /** Some rooms pair secrets so that not every combination makes sense. */
  valid?(v: Variant): boolean;
  build(b: import('./build.ts').Build, v: Variant): void;
  update?(g: import('./game.ts').Game): void;
  onNote?(g: import('./game.ts').Game, n: Note, x: number, y: number): void;
  onBlink?(g: import('./game.ts').Game, long: boolean, x: number, y: number): void;
  onUse?(g: import('./game.ts').Game, e: Ent, who: Who): void;
  /** The answer for a variant, as text. Used to prove neither half is enough alone. */
  answer(v: Variant): string;
  hints: [Hint, Hint, Hint];
  /** Hints for the part the friends have reached, where it works differently from the start. Null: use `hints`. */
  later?(g: import('./game.ts').Game): [Hint, Hint, Hint] | null;
  /** Plays the room with real inputs. Used by proofs and full playthroughs. */
  bot(b: import('./bot.ts').Bot, g: import('./game.ts').Game): Generator<void, void, void>;
  /** Phrasebook word (1..12) learned on finishing. */
  word?: number;
  /** Room holds an optional keepsake with this index 0..14. */
  keepsake?: number;
  minutes?: number;
}
