/**
 * Pitches, modes, the two leitmotifs and the harmony that holds them. Plain data, no WebAudio.
 *
 * Everything in the game is centred on D. Pom's three sung notes are D, A and E: the stacked fifths that
 * all five places' modes have in common, so a sung note belongs wherever it is sung.
 */
export type ModeName = 'mixolydian' | 'dorian' | 'lydian' | 'aeolian' | 'ionian';
export const MODES: Record<ModeName, readonly number[]> = {
  mixolydian: [0, 2, 4, 5, 7, 9, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], aeolian: [0, 2, 3, 5, 7, 8, 10], ionian: [0, 2, 4, 5, 7, 9, 11],
};
export const TONIC = 62;                                   // D4
export const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Low, mid, high as MIDI. Index with v = 1..3. */
export const SUNG: readonly number[] = [69, 62, 69, 76];
export const sungHz = (v: number | undefined) => hz(SUNG[v === 1 || v === 2 || v === 3 ? v : 2]);
/** Scale degree (0 = D4, 7 = D5, -7 = D3) to MIDI. */
export function degree(mode: ModeName, d: number): number { const o = Math.floor(d / 7); return TONIC + o * 12 + MODES[mode][d - o * 7]; }

/** `bar` and `at` place a note; a negative `at` counts back from the barline, so a motif fits any metre. d = beats, 0 = to the barline. */
export interface MotifNote { bar: number; at: number; deg: number; d: number }
/** Pom: three rising sung notes, then a fall that stops short of home. */
export const POM_MOTIF: readonly MotifNote[] = [
  { bar: 0, at: 0, deg: 0, d: 1 }, { bar: 0, at: 1, deg: 4, d: 1 }, { bar: 0, at: 2, deg: 8, d: 0 },
  { bar: 1, at: 0, deg: 7, d: 1 }, { bar: 1, at: 1, deg: 5, d: 1 }, { bar: 1, at: 2, deg: 4, d: 0 },
];
/** Wick: short, short, long. Blinks that fall exactly where Pom is holding, and climb while Pom falls. */
export const WICK_MOTIF: readonly MotifNote[] = [
  { bar: 0, at: -1.5, deg: 11, d: .4 }, { bar: 0, at: -1, deg: 11, d: .4 }, { bar: 0, at: -.5, deg: 14, d: 1 },
  { bar: 1, at: -1.5, deg: 11, d: .4 }, { bar: 1, at: -1, deg: 11, d: .4 }, { bar: 1, at: -.5, deg: 16, d: 1.5 },
];
/** Chords are scale degrees above D3. Motif bars use HOME, then LIFT for two beats, then HOME. */
export type Chord = readonly number[];
export const HOME: Chord = [0, 4, 7], LIFT: Chord = [3, 5, 7];
export const LIFT_LYDIAN: Chord = [5, 7, 9];                // a fourth above D is sharp here, so B minor lifts instead
export const lift = (m: ModeName) => m === 'lydian' ? LIFT_LYDIAN : LIFT;

/**
 * The united theme, eight bars of four in D major, heard whole only once the bell has rung. Pom's fall
 * finally reaches home, over the first C sharp anywhere in the game's harmony. Degrees as above.
 */
export const UNITED: { chord: Chord; pom: [number, number, number][]; wick: [number, number, number][] }[] = [   // [beat, degree, beats]
  { chord: [0, 4, 7, 9], pom: [[0, 0, 1], [1, 4, 1], [2, 8, 2]], wick: [[2.5, 11, .4], [3, 11, .4], [3.5, 14, 1]] },
  { chord: [3, 7, 9], pom: [[0, 7, 1], [1, 5, 1], [2, 4, 2]], wick: [[2.5, 11, .4], [3, 11, .4], [3.5, 16, 1]] },
  { chord: [5, 7, 9], pom: [[0, 0, 1], [1, 4, 1], [2, 9, 2]], wick: [[2.5, 12, .4], [3, 12, .4], [3.5, 14, 1]] },
  { chord: [3, 5, 7], pom: [[0, 8, 1], [1, 7, 1], [2, 5, 2]], wick: [[2.5, 10, .4], [3, 10, .4], [3.5, 14, 1]] },
  { chord: [0, 4, 7, 9], pom: [[0, 0, 1], [1, 4, 1], [2, 8, 2]], wick: [[2.5, 11, .4], [3, 11, .4], [3.5, 14, 1]] },
  { chord: [1, 5, 8], pom: [[0, 10, 1], [1, 9, 1], [2, 8, 2]], wick: [[2.5, 12, .4], [3, 12, .4], [3.5, 15, 1]] },
  { chord: [4, 6, 8], pom: [[0, 9, 1], [1, 8, 1], [2, 6, 2]], wick: [[2.5, 11, .4], [3, 11, .4], [3.5, 15, .5]] },
  { chord: [0, 4, 7, 9], pom: [[0, 7, 4]], wick: [[1, 11, .4], [1.5, 11, .4], [2, 14, 2]] },
];

export interface Placed { t: number; d: number; m: number }
/** Lay one bar of a motif out in beats. */
export function motifBar(motif: readonly MotifNote[], bar: number, mode: ModeName, bpb: number, octave = 0): Placed[] {
  return motif.filter(n => n.bar === bar).map(n => { const t = n.at < 0 ? bpb + n.at : n.at; return { t, d: n.d || bpb - t, m: degree(mode, n.deg) + octave * 12 }; });
}
