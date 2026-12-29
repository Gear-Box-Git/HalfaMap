/**
 * The composer. `composeBar` turns (mode, place, bar number, closeness) into notes, with no clock and no
 * audio, so it can be tested. The same bar number always gives the same bar; a new seed gives a new evening.
 */
import { Rng } from '../core/rng.ts';
import { HOME, MODES, POM_MOTIF, UNITED, WICK_MOTIF, degree, lift, motifBar, type Chord, type ModeName } from './theory.ts';

export type MusicMode = 'title' | 'opening' | 'room' | 'fog' | 'camp' | 'ride' | 'bell' | 'epilogue' | 'credits' | 'off';
export type Inst = 'horn' | 'reed' | 'pad' | 'glasspad' | 'bass' | 'pluck' | 'celesta' | 'kalimba' | 'marimba' | 'glass' | 'handbell' | 'skin' | 'brush' | 'heart';
/** bed stays when a Grumble wakes; figure and lead step back. */
export type Layer = 'bed' | 'figure' | 'lead' | 'perc';
export interface Ev { t: number; d: number; m: number; v: number; i: Inst; pan: number; l: Layer }
export interface Bar { bpm: number; bpb: number; ev: Ev[]; chord: Chord; mode: ModeName }

interface Style { mode: ModeName; bpm: number; bpb: number; chords: Chord[]; bed: Inst; bass: boolean; figure: Inst; fig: number[][]; lead: Inst; leadOct: number; leadDegs: number[]; horn: Inst; hornOct: number; blink: Inst; perc?: (b: number) => [number, Inst, number][] }
/**
 * No chord ever holds C sharp or G sharp: those are the two notes that would rub against a sung D or A.
 * (The bell's own theme is the exception, and saves C sharp for its last cadence.)
 */
export const STYLES: Style[] = [
  { // The Rim: open canyon, plucked strings over long fifths, a brushed walking pulse
    mode: 'mixolydian', bpm: 84, bpb: 4, chords: [[0, 4, 7], [0, 4, 9], [6, 8, 10], [3, 5, 7], [0, 4, 8], [4, 6, 8], [6, 8, 10], [3, 7, 9]],
    bed: 'pad', bass: true, figure: 'pluck', fig: [[0, 1.5, 3], [0, 1, 2.5], [.5, 2, 3.5], [0, 2.5]], lead: 'kalimba', leadOct: 0, leadDegs: [0, 1, 2, 4, 5, 7, 8, 9], horn: 'horn', hornOct: 0, blink: 'celesta',
    perc: b => b % 2 ? [[0, 'skin', .3], [2.5, 'brush', .25]] : [[0, 'skin', .4], [3, 'brush', .3]] },
  { // The Reed Beds: three in a bar, wooden bars like drops, low reeds in thirds
    mode: 'dorian', bpm: 92, bpb: 3, chords: [[0, 2, 4], [3, 5, 7], [0, 2, 7], [3, 5, 8], [2, 4, 6], [6, 8, 10], [3, 5, 7], [0, 4, 7]],
    bed: 'reed', bass: true, figure: 'marimba', fig: [[0, 1, 1.5, 2.5], [0, .5, 2], [0, 1.5, 2], [1, 2]], lead: 'reed', leadOct: 0, leadDegs: [0, 1, 2, 3, 4, 5, 7, 8], horn: 'horn', hornOct: -1, blink: 'marimba' },
  { // The Mirror Works: five in a bar, glass and music box, no low end to speak of
    mode: 'lydian', bpm: 96, bpb: 5, chords: [[0, 4, 9], [4, 7, 8], [5, 7, 9], [0, 4, 8], [0, 2, 7], [1, 5, 9], [4, 7, 8], [5, 9, 11]],
    bed: 'glasspad', bass: false, figure: 'celesta', fig: [[0, 1, 3, 4], [0, 1.5, 3], [0, 3, 3.5, 4], [0, 2, 3]], lead: 'glass', leadOct: 1, leadDegs: [0, 1, 2, 3, 4, 5, 7, 8], horn: 'glasspad', hornOct: 0, blink: 'glass' },
  { // The Den: very slow, warm and low, thumb-piano drops, a lullaby trying to remember itself
    mode: 'aeolian', bpm: 58, bpb: 4, chords: [[0, 4, 7], [5, 7, 9], [2, 4, 6], [6, 8, 11], [0, 2, 4], [3, 5, 7], [5, 7, 9], [0, 4, 8]],
    bed: 'pad', bass: true, figure: 'kalimba', fig: [[0, 2], [0, 1.5], [1, 3], [0, 2, 3]], lead: 'reed', leadOct: -1, leadDegs: [0, 2, 3, 4, 5, 7, 8, 9], horn: 'horn', hornOct: -1, blink: 'kalimba' },
  { // The Bell: village warmth, hand bells and strings, almost the whole tune
    mode: 'ionian', bpm: 76, bpb: 4, chords: [[0, 4, 9], [3, 5, 7], [0, 4, 8], [4, 7, 8], [5, 7, 9], [3, 7, 9], [1, 5, 8], [0, 4, 7]],
    bed: 'pad', bass: true, figure: 'pluck', fig: [[0, 1, 2, 3], [0, 1.5, 2, 3], [0, 2, 2.5], [0, 1, 3]], lead: 'handbell', leadOct: 0, leadDegs: [0, 1, 2, 4, 5, 7, 8, 9], horn: 'horn', hornOct: 0, blink: 'handbell',
    perc: b => b % 4 === 0 ? [[0, 'skin', .3]] : [] },
];
type Section = 'rest' | 'bed' | 'song' | 'pom' | 'wick' | 'both';
/** Eight sections of eight bars: three minutes or so before a new shuffle. Songs never follow songs. */
export function form(seed: number, cycle: number, closeness: number): Section[] {
  const r = new Rng(seed * 7919 + cycle * 104729 + 17), a: Section = r.int(2) ? 'pom' : 'wick', b: Section = a === 'pom' ? 'wick' : 'pom';
  const third: Section = closeness > .55 ? 'both' : 'bed';
  return [cycle ? 'rest' : 'bed', 'song', a, 'rest', 'song', b, r.int(2) ? 'bed' : 'rest', third];
}
const sparse = (s: Section) => s === 'rest';

export function composeBar(mode: MusicMode, place: number, bar: number, closeness: number, seed = 1): Bar {
  const P = Math.max(0, Math.min(4, place | 0));
  if (mode === 'room') return roomBar(STYLES[P], bar, closeness, seed + P * 31);
  if (mode === 'camp') return campBar(bar, closeness, seed);
  if (mode === 'bell') return bellBar(bar, seed);
  if (mode === 'epilogue') return epilogueBar(bar, seed);
  if (mode === 'credits') return creditsBar(bar, seed);
  if (mode === 'ride') return rideBar(bar, seed);
  if (mode === 'title') return titleBar(bar, seed);
  if (mode === 'opening') return openingBar(bar, seed);
  if (mode === 'fog') return fogBar(bar, seed);
  return { bpm: 60, bpb: 4, ev: [], chord: HOME, mode: 'ionian' };
}
const PAN: Record<Inst, number> = { horn: -.18, reed: .15, pad: 0, glasspad: 0, bass: 0, pluck: .22, celesta: .3, kalimba: -.25, marimba: -.2, glass: .3, handbell: .25, skin: 0, brush: -.1, heart: 0 };
const note = (ev: Ev[], l: Layer, i: Inst, t: number, d: number, m: number, v: number, pan = PAN[i]) => ev.push({ t, d, m, v, i, pan, l });
/** Chord held for `d` beats, an octave below the sung notes. */
function bed(ev: Ev[], S: { mode: ModeName; bed: Inst; bass: boolean }, c: Chord, t: number, d: number, v: number) {
  c.forEach((g, k) => note(ev, 'bed', S.bed, t, d, degree(S.mode, g - 7), v * (k ? .8 : 1), (k - 1) * .35));
  if (S.bass) note(ev, 'bed', 'bass', t, d * .9, degree(S.mode, (c[0] % 7) - 14), v * .9);
}
function motif(ev: Ev[], who: 'pom' | 'wick', S: Style, half: number, v: number, inst = who === 'pom' ? S.horn : S.blink, oct = who === 'pom' ? S.hornOct : 0) {
  for (const n of motifBar(who === 'pom' ? POM_MOTIF : WICK_MOTIF, half, S.mode, S.bpb, oct)) note(ev, 'lead', inst, n.t, n.d, n.m, v);
}
function roomBar(S: Style, bar: number, close: number, seed: number): Bar {
  const cycle = Math.floor(bar / 64), sec = Math.floor(bar / 8) % 8, b = bar % 8, kind = form(seed, cycle, close)[sec];
  const r = new Rng(seed * 131 + cycle * 977 + sec * 53 + b * 7 + 3), sr = new Rng(seed * 17 + cycle * 389 + sec * 11 + 5), ev: Ev[] = [];
  const turn = sr.int(2) * 4, first = kind === 'pom' || kind === 'both' || kind === 'wick';
  // motif sections state it in bars 3-4, answered or echoed in bars 7-8
  const at = first && (b === 2 || b === 3) ? b - 2 : first && b >= 6 ? b - 6 : -1;
  let chord = S.chords[(b + turn) % 8];
  if (at >= 0) {
    chord = HOME; const v = b < 4 ? .55 : .38, L = lift(S.mode);
    if (at === 0) bed(ev, S, HOME, 0, S.bpb, .42); else { bed(ev, S, L, 0, 2, .4); bed(ev, S, HOME, 2, S.bpb - 2, .4); }
    if (kind === 'pom') { if (b < 4) motif(ev, 'pom', S, at, v); else if (close > .3) motif(ev, 'wick', S, at, v); }
    else if (kind === 'wick') { if (b < 4) motif(ev, 'wick', S, at, v); else if (close > .3) motif(ev, 'pom', S, at, v); }
    else if (b < 4) { motif(ev, 'pom', S, at, v); if (at === 0) motif(ev, 'wick', S, at, v * .8); } else motif(ev, 'wick', S, at, v);
  } else if (!sparse(kind)) bed(ev, S, chord, 0, S.bpb, .42);
  else if (b % 2 === 0) bed(ev, { ...S, bass: false }, HOME, 0, S.bpb * 2, b < 2 ? .22 : .3);
  if (at < 0 && !sparse(kind) && !(kind === 'bed' && b % 4 === 3)) {                      // the figure: a pattern kept for a section, with holes
    const pat = S.fig[sr.int(S.fig.length)];
    pat.forEach((t, k) => { if (k === 0 || r.next() < .78) note(ev, 'figure', S.figure, t, .9, degree(S.mode, chord[(k * 2 + b) % chord.length] + (k === pat.length - 1 && r.next() < .4 ? 7 : 0)), .3 + (k ? 0 : .08) + r.next() * .06); });
  }
  if (kind === 'song' && b !== 3 && b !== 7) song(ev, S, chord, b, new Rng(seed * 61 + cycle * 211 + sec * 5 + (b % 4 === 2 ? 0 : b % 4)), .4);
  if (S.perc && kind === 'song') for (const [t, i, v] of S.perc(b)) note(ev, 'perc', i, t, .3, 50, v);
  return { bpm: S.bpm, bpb: S.bpb, ev, chord, mode: S.mode };
}
/** One bar of tune: starts on a chord note and moves by step or small leap. Bars 1 and 3 of a phrase share a rhythm. */
function song(ev: Ev[], S: Style, c: Chord, b: number, r: Rng, v: number) {
  const D = S.leadDegs, shapes = S.bpb === 3 ? [[0, 2], [0, 1, 2], [0, 1.5]] : S.bpb === 5 ? [[0, 1.5, 3], [0, 3], [1, 2, 3]] : [[0, 1.5, 2], [0, 2, 3], [.5, 1, 2], [0, 2.5]];
  const sh = r.pick(shapes), start = c.map(x => x % 7).filter(x => D.includes(x)); let i = D.indexOf(start.length ? r.pick(start) : 0);
  if (b > 3 && i + 2 < D.length) i += 2;
  sh.forEach((t, k) => { if (k) i = Math.max(0, Math.min(D.length - 1, i + r.pick([-1, 1, -1, 1, 2, -2]))); if (k === sh.length - 1) while (i > 0 && !c.some(x => x % 7 === D[i] % 7)) i--;
    note(ev, 'lead', S.lead, t, (sh[k + 1] ?? S.bpb) - t, degree(S.mode, D[i]) + S.leadOct * 12, v * (k ? .85 : 1)); });
}
/** Around the fire. The two tunes start apart, then lean on each other, then almost finish together. */
export const campStage = (closeness: number) => closeness < .34 ? 0 : closeness < .67 ? 1 : 2;
const FIRE: Style = { ...STYLES[4], bpm: 66, bed: 'pad', figure: 'pluck', horn: 'horn', blink: 'celesta', perc: undefined };
function campBar(bar: number, close: number, seed: number): Bar {
  const b = bar % 16, st = campStage(close), S = FIRE, ev: Ev[] = [], r = new Rng(seed * 41 + bar);
  const pomAt = b === 2 ? 0 : b === 3 ? 1 : b === 10 && st ? 0 : b === 11 && st ? 1 : -1;
  const wickAt = st === 0 ? (b === 8 ? 0 : b === 9 ? 1 : -1) : st === 1 ? (b === 4 ? 0 : b === 5 ? 1 : b === 11 ? 0 : b === 12 ? 1 : -1) : pomAt;
  const chord = pomAt >= 0 || wickAt >= 0 ? HOME : S.chords[(b >> 1) % 8];
  if (pomAt === 1 || (wickAt === 1 && pomAt < 0)) { bed(ev, S, LIFTI, 0, 2, .34); bed(ev, S, HOME, 2, 2, .34); } else bed(ev, S, chord, 0, 4, .34);
  if (pomAt >= 0) motif(ev, 'pom', S, pomAt, .5);
  if (wickAt >= 0) motif(ev, 'wick', S, wickAt, .4);
  if (st === 2 && pomAt === 1) { ev.splice(ev.findLastIndex(e => e.i === 'celesta'), 1); }              // the last blink is left unsaid
  if (pomAt < 0 && b % 8 !== 7) [0, 1, 2, 3].forEach(k => { if (k === 0 || r.next() < .6) note(ev, 'figure', 'pluck', k + (r.next() < .25 ? .5 : 0), 1, degree('ionian', chord[(k + b) % chord.length] - (k ? 0 : 7)), .26); });
  return { bpm: S.bpm, bpb: 4, ev, chord, mode: 'ionian' };
}
const LIFTI = lift('ionian');
/** The theme whole. `full` 0..1 adds players. */
function theme(ev: Ev[], b: number, full: number, o: { pom?: Inst; wick?: Inst; v?: number } = {}) {
  const U = UNITED[b % 8], v = o.v ?? .6, deg = (d: number) => degree('ionian', d);
  U.chord.forEach((g, k) => note(ev, 'bed', 'pad', 0, 4, deg(g - 7), v * .75, (k - 1.5) * .35));
  note(ev, 'bed', 'bass', 0, 3.7, deg((U.chord[0] % 7) - 14), v * .8);
  for (const [t, d, n] of U.pom) { note(ev, 'lead', o.pom ?? 'horn', t, n, deg(d), v); if (full > .7) note(ev, 'lead', 'reed', t, n, deg(d - 7), v * .35, .3); }
  for (const [t, d, n] of U.wick) { note(ev, 'lead', o.wick ?? 'celesta', t, n, deg(d), v * .85); if (full > .7) note(ev, 'lead', 'handbell', t, n, deg(d - 7), v * .35, -.3); }
  if (full > .3) for (let k = 0; k < 4; k++) note(ev, 'figure', 'pluck', k + .5, 1, deg(U.chord[(k + b) % U.chord.length]), v * .45);
  if (full > .5) { note(ev, 'perc', 'skin', 0, .4, 50, v * .8); note(ev, 'perc', 'skin', 2.5, .4, 50, v * .4); if (b % 2) note(ev, 'perc', 'brush', 3, .3, 50, v * .5); }
  return U.chord;
}
function bellBar(bar: number, _seed: number): Bar {
  const ev: Ev[] = [];                                     // two bars of the bell alone, then the theme, growing, then resting
  if (bar < 2) { note(ev, 'bed', 'pad', 0, 4, 50, .25); note(ev, 'bed', 'pad', 0, 4, 57, .22); return { bpm: 69, bpb: 4, ev, chord: HOME, mode: 'ionian' }; }
  const n = bar - 2, round = Math.floor(n / 8), chord = theme(ev, n % 8, round === 0 ? .4 : round % 3 === 2 ? .2 : 1, { v: round % 3 === 2 ? .5 : .66 });
  return { bpm: 72, bpb: 4, ev, chord, mode: 'ionian' };
}
function epilogueBar(bar: number, seed: number): Bar {
  const n = bar % 20, ev: Ev[] = [];
  if (n < 8) return { bpm: 60, bpb: 4, chord: theme(ev, n, 0, { pom: 'kalimba', wick: 'celesta', v: .5 }), ev, mode: 'ionian' };
  if (n < 10 || n >= 18) { if (n % 2 === 0) bed(ev, { ...FIRE, bass: false }, HOME, 0, 8, .28); return { bpm: 60, bpb: 4, chord: HOME, ev, mode: 'ionian' }; }
  return { bpm: 60, bpb: 4, chord: theme(ev, n - 10, .4, { v: .48 + (seed % 2) * .02 }), ev, mode: 'ionian' };
}
/** The whole journey again: theme, then eight bars from each place, then the theme in full. */
function creditsBar(bar: number, seed: number): Bar {
  const sec = Math.floor(bar / 8) % 8, b = bar % 8, ev: Ev[] = [];
  if (sec === 0 || sec >= 6) return { bpm: 84, bpb: 4, chord: theme(ev, b, sec === 0 ? .4 : 1), ev, mode: 'ionian' };
  return roomBar(STYLES[sec - 1], 8 + b, 1, seed + sec);
}
function rideBar(bar: number, seed: number): Bar {
  const S: Style = { ...STYLES[0], mode: 'ionian', bpm: 132, chords: [[0, 4, 7], [3, 5, 7], [0, 4, 9], [4, 7, 8], [5, 7, 9], [3, 5, 7], [4, 7, 8], [0, 4, 7]], lead: 'marimba', horn: 'horn', blink: 'celesta', hornOct: 0 };
  const b = bar % 8, round = Math.floor(bar / 8), ev: Ev[] = [], r = new Rng(seed * 13 + bar), tune = round % 2 === 1; let chord = S.chords[b];
  if (tune && (b % 4 === 0 || b % 4 === 1)) { const h = b % 4; chord = HOME; if (h) { bed(ev, S, LIFTI, 0, 2, .4); bed(ev, S, HOME, 2, 2, .4); } else bed(ev, S, HOME, 0, 4, .4); motif(ev, 'pom', S, h, .55); if (round % 4 === 3) motif(ev, 'wick', S, h, .45); }
  else { bed(ev, S, chord, 0, 4, .36); if (b % 4 !== 3) song(ev, S, chord, b, new Rng(seed + round * 7 + b % 4), .5); }
  for (let k = 0; k < 8; k++) if (k % 2 === 0 || r.next() < .5) note(ev, 'figure', 'pluck', k / 2, .5, degree('ionian', chord[(k + b) % 3] + (k % 4 === 3 ? 7 : 0)), .3 + (k % 4 ? 0 : .08));
  for (const [t, v] of [[0, .6], [1.5, .3], [2, .5], [3.5, .25]]) note(ev, 'perc', 'skin', t, .3, 50, v);
  for (const t of [1, 3]) note(ev, 'perc', 'brush', t, .2, 50, .4);
  return { bpm: S.bpm, bpb: 4, ev, chord, mode: 'ionian' };
}
function titleBar(bar: number, seed: number): Bar {
  const S = { ...FIRE, bpm: 63 }, b = bar % 16, ev: Ev[] = [], h = b === 2 || b === 3 ? b - 2 : -1, w = b === 6 || b === 7 ? b - 6 : -1, r = new Rng(seed + bar * 3);
  const chord = h >= 0 || w >= 0 ? HOME : S.chords[(b >> 1) % 8];
  if (h === 1 || w === 1) { bed(ev, S, LIFTI, 0, 2, .36); bed(ev, S, HOME, 2, 2, .36); } else bed(ev, S, chord, 0, 4, .36);
  if (h >= 0) motif(ev, 'pom', S, h, .55); if (w >= 0) motif(ev, 'wick', S, w, .45);
  if (b >= 8 && b < 15) for (let k = 0; k < 4; k++) if (k === 0 || r.next() < .55) note(ev, 'figure', 'pluck', k, 1, degree('ionian', chord[(k + b) % chord.length]), .28);
  return { bpm: S.bpm, bpb: 4, ev, chord, mode: 'ionian' };
}
function openingBar(bar: number, _seed: number): Bar {
  const S = { ...FIRE, mode: 'aeolian' as ModeName, bpm: 56 }, b = bar % 12, ev: Ev[] = [];
  const chord = [HOME, HOME, STYLES[3].chords[1], STYLES[3].chords[2], HOME, HOME][b >> 1];
  if (b % 2 === 0) bed(ev, S, chord, 0, 8, .34);
  if (b === 3) note(ev, 'lead', 'horn', 0, 3, 62, .4);                                     // one note, then two: the tune is not found yet
  if (b === 7) { note(ev, 'lead', 'horn', 0, 1, 62, .4); note(ev, 'lead', 'horn', 1, 3, 69, .42); }
  if (b === 9) { note(ev, 'lead', 'celesta', 2.5, .4, 81, .3); note(ev, 'lead', 'celesta', 3, .4, 81, .28); }
  return { bpm: S.bpm, bpb: 4, ev, chord, mode: 'aeolian' };
}
function fogBar(bar: number, seed: number): Bar {
  const ev: Ev[] = [], r = new Rng(seed * 5 + bar), b = bar % 12;
  if (b !== 7) { note(ev, 'bed', 'heart', 0, .5, 50, .5); note(ev, 'bed', 'heart', .42, .5, 50, .32); }
  if (b % 6 === 0) { note(ev, 'bed', 'pad', 0, 10, 50, .16); note(ev, 'bed', 'pad', 0, 10, 57, .12); }
  if (b === 4) note(ev, 'lead', r.int(2) ? 'horn' : 'celesta', 1, 3, r.pick([57, 62, 69]), .16);
  return { bpm: 46, bpb: 2, ev, chord: HOME, mode: 'dorian' };
}
export const inMode = (mode: ModeName, m: number) => MODES[mode].includes((((m - 62) % 12) + 12) % 12);
