/**
 * Instruments made from arithmetic. Struck and plucked things are sums of decaying partials, worked out once
 * into a buffer and re-pitched; blown and bowed things are single oscillators with their own harmonic recipe.
 */
import { Rng } from '../core/rng.ts';
import { hz } from './theory.ts';
import type { Inst } from './score.ts';

type Partial = [ratio: number, amp: number, tau: number];
/** Sum of decaying partials by recurrence: two multiplies per sample each, so even the great bell takes a few dozen milliseconds. */
function modal(out: Float32Array, sr: number, f: number, parts: readonly Partial[], attack = .002, spread = 0) {
  for (const [k, [r, a, tau]] of parts.entries()) {
    const w = 2 * Math.PI * f * r * (1 + spread * (k % 2 ? 1 : -1)) / sr; if (w > 2.4) continue;
    const g = Math.exp(-1 / (tau * sr)), c = 2 * Math.cos(w) * g, g2 = g * g; let y1 = 0, y2 = -Math.sin(w) * a / g;
    const n = Math.min(out.length, Math.ceil(tau * 8 * sr));
    for (let i = 0; i < n; i++) { const y = c * y1 - g2 * y2; out[i] += y1; y2 = y1; y1 = y; }
  }
  const A = Math.ceil(attack * sr), Z = Math.min(out.length, Math.ceil(.08 * sr));
  for (let i = 0; i < A; i++) out[i] *= i / A;
  for (let i = 0; i < Z; i++) out[out.length - 1 - i] *= i / Z;
}
function normalise(chans: Float32Array[], peak = 1) {
  let m = 1e-9; for (const c of chans) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > m) m = v; }
  for (const c of chans) for (let i = 0; i < c.length; i++) c[i] *= peak / m;
}
const string = (bright: number, tau: number, n = 12): Partial[] => Array.from({ length: n }, (_, k) => [(k + 1) * (1 + .00012 * (k + 1) ** 2), Math.abs(Math.sin((k + 1) * Math.PI * .21)) / (k + 1) ** (2 - bright), tau / (1 + .45 * k)]);
interface Struck { bases: number[]; dur: number; parts: Partial[]; attack?: number; gain: number }
const STRUCK: Partial2 = {
  pluck: { bases: [45, 57, 69, 81], dur: 2.6, parts: string(.75, .75), attack: .003, gain: .5 },
  kalimba: { bases: [50, 62, 74, 86], dur: 1.9, parts: [[1, 1, .55], [2, .1, .3], [5.4, .13, .05], [8.9, .05, .02]], attack: .003, gain: .46 },
  marimba: { bases: [50, 62, 74, 86], dur: 1.1, parts: [[1, 1, .24], [3.93, .22, .07], [9.2, .06, .025]], attack: .002, gain: .5 },
  celesta: { bases: [62, 74, 86], dur: 2.2, parts: [[1, 1, .6], [2, .12, .4], [4.02, .16, .16], [7.1, .03, .05]], attack: .003, gain: .36 },
  glass: { bases: [62, 74, 86], dur: 3, parts: [[1, 1, 1], [1.004, .5, .9], [2.76, .18, .35], [5.2, .07, .12]], attack: .008, gain: .34 },
  handbell: { bases: [57, 69, 81], dur: 3.4, parts: [[.5, .16, 1.2], [1, 1, 1.1], [2, .3, .7], [3.01, .2, .35], [4.2, .06, .16], [5.4, .03, .1]], attack: .003, gain: .36 },
};
type Partial2 = Record<string, Struck>;

const WAVES: Record<string, number[]> = {
  horn: [1, .2, .1, .035, .015], sing: [1, .24, .1, .05, .02], reed: [1, .05, .4, .04, .17, .02, .07, .01, .03], pad: [1, .4, .22, .12, .07, .04, .02], glasspad: [1, .02, .12, 0, .03], bass: [1, .5, .22, .08, .03],
  organ: [1, .7, .12, .42, .05, .1, .02, .16], throat: [1, .8, .62, .5, .4, .33, .27, .22, .18, .15, .12, .1, .08, .07, .06], small: [1, .5, .12, .2, .05, .04],
};
/** Bell partials. The third is major, unlike most bells, because this one was cast to be rung with a tune in D. */
const GREAT_BELL: Partial[] = [[.5, .62, 5.6], [1, .8, 4.2], [1.253, .42, 3], [1.507, .26, 2.3], [2.004, .75, 2.4], [2.52, .22, 1.3], [2.67, .12, 1.1], [3.01, .32, 1.2], [4.11, .22, .75], [5.42, .14, .5], [6.83, .08, .32], [8.3, .045, .2], [9.9, .03, .13]];

/** Reverbs, generated. Echo pairs are [seconds, level] single reflections before the tail. */
export type Space = 0 | 1 | 2 | 3 | 4 | 'fog';
const SPACES: Record<string, { len: number; tau: number; dark: number; pre: number; echoes: [number, number][]; send: number }> = {
  0: { len: 2.4, tau: .5, dark: .35, pre: .03, echoes: [[.17, 1], [.31, .6], [.47, .36], [.7, .2]], send: .5 },      // open canyon, separate walls answer
  1: { len: 1, tau: .17, dark: .55, pre: .008, echoes: [[.04, .4]], send: .34 },                                     // reeds soak it up
  2: { len: 2.6, tau: .62, dark: .08, pre: .012, echoes: [[.023, .8], [.037, .7], [.059, .6]], send: .42 },           // hard bright hall
  3: { len: 1.5, tau: .3, dark: .72, pre: .006, echoes: [[.018, .6], [.031, .5]], send: .5 },                         // close, warm, furry
  4: { len: 3.4, tau: .85, dark: .3, pre: .035, echoes: [[.09, .5], [.21, .35]], send: .5 },                          // square under a great bell
  fog: { len: 1.2, tau: .24, dark: .88, pre: .02, echoes: [], send: .4 },
};
export const spaceSend = (s: Space) => SPACES[s].send;

export class Synth {
  readonly c: BaseAudioContext;
  private bufs = new Map<string, AudioBuffer>(); private waves = new Map<string, PeriodicWave>();
  constructor(c: BaseAudioContext) { this.c = c; }
  wave(n: string): PeriodicWave {
    let w = this.waves.get(n); if (w) return w;
    const h = WAVES[n], im = new Float32Array([0, ...h]); w = this.c.createPeriodicWave(new Float32Array(im.length), im); this.waves.set(n, w); return w;
  }
  private make(key: string, ch: number, dur: number, fill: (d: Float32Array[], sr: number) => void, sr = this.c.sampleRate): AudioBuffer {
    let b = this.bufs.get(key); if (b) return b;
    b = this.c.createBuffer(ch, Math.ceil(dur * sr), sr); fill(Array.from({ length: ch }, (_, i) => b!.getChannelData(i)), sr); this.bufs.set(key, b); return b;
  }
  /** Buffer and playback rate for a struck instrument at a MIDI pitch. */
  struck(i: string, m: number): { b: AudioBuffer; rate: number; gain: number } {
    const S = STRUCK[i], base = S.bases.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a);
    return { b: this.make(i + base, 1, S.dur, (d, sr) => { modal(d[0], sr, hz(base), S.parts, S.attack); normalise(d); }), rate: hz(m) / hz(base), gain: S.gain };
  }
  bell(): AudioBuffer {                                    // strike note D3; each partial is a slightly mistuned pair, one in each ear, so it slowly beats
    return this.make('great', 2, 17, (d, sr) => { d.forEach((x, i) => { modal(x, sr, 146.832, GREAT_BELL, .004, i ? .0011 : -.0006); modal(x, sr, 146.832, GREAT_BELL.slice(0, 5).map(([r, a, t]) => [r, a * .45, t * .9]), .004, i ? -.0009 : .0013); }); normalise(d); }, 22050);   // nothing in it above 1.5 kHz, so half rate is plenty
  }
  /** Soft looping noise with equal energy per octave. */
  pink(): AudioBuffer {
    return this.make('pink', 2, 7, (d, sr) => { d.forEach((x, k) => {
      const r = new Rng(91 + k), n = x.length, f = Math.floor(sr * .5), y = new Float32Array(n + f); let a = 0, b = 0, c = 0;
      for (let i = 0; i < n + f; i++) { const w = r.next() * 2 - 1; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; y[i] = (a + b + c + w * .1848) * .16; }
      for (let i = 0; i < n; i++) x[i] = i < f ? y[i] * Math.sqrt(i / f) + y[n + i] * Math.sqrt(1 - i / f) : y[i];
    }); });
  }
  skin(): AudioBuffer {
    return this.make('skin', 1, .6, (d, sr) => { const x = d[0], r = new Rng(5); let p = 0, l = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += 2 * Math.PI * (78 + 60 * Math.exp(-t * 28)) / sr; l += .12 * (r.next() * 2 - 1 - l); x[i] = (Math.sin(p) + .35 * Math.sin(p * 1.59) * Math.exp(-t * 14)) * Math.exp(-t * 8.5) * Math.min(1, t * 350) + l * Math.exp(-t * 55) * .7; } normalise(d); });
  }
  heart(): AudioBuffer {
    return this.make('heart', 1, .5, (d, sr) => { const x = d[0]; let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += 2 * Math.PI * (58 + 22 * Math.exp(-t * 16)) / sr; x[i] = (Math.sin(p) + .4 * Math.sin(2 * p) + .16 * Math.sin(3 * p)) * Math.exp(-t * 13) * Math.min(1, t * 60); } normalise(d); });
  }
  impulse(s: Space): AudioBuffer {
    const S = SPACES[s];
    return this.make('ir' + s, 2, S.len, (d, sr) => {
      d.forEach((x, k) => {
        const r = new Rng(300 + k * 7 + String(s).charCodeAt(0)); let l = 0;
        for (let i = Math.floor(S.pre * sr); i < x.length; i++) { const t = i / sr, dark = Math.min(.96, S.dark + (1 - S.dark) * .55 * t / S.len); l += (1 - dark) * (r.next() * 2 - 1 - l); x[i] = l * Math.exp(-t / S.tau) * Math.min(1, (t - S.pre) * 90); }
        for (const [t, a] of S.echoes) { const at = Math.floor((t * (1 + (k ? .035 : 0))) * sr), w = Math.floor(sr * (.0012 + S.dark * .004)); for (let i = -w; i <= w; i++) if (at + i > 0 && at + i < x.length) x[at + i] += a * (k === 0 === (t > .1 && a < .7) ? .5 : 1) * (1 + Math.cos(Math.PI * i / w)) * 3 / w * Math.sqrt(sr / 48000) * 4; }
        for (let i = 0; i < 400; i++) x[x.length - 1 - i] *= i / 400;
      });
      let e = 0; for (const x of d) for (let i = 0; i < x.length; i++) e += x[i] * x[i]; const g = 1 / Math.sqrt(e / 2); for (const x of d) for (let i = 0; i < x.length; i++) x[i] *= g;
    });
  }
  /** Play one musical note into `out`. Times in seconds. Returns when it will be over. */
  play(out: AudioNode, i: Inst, t: number, d: number, m: number, v: number, pan: number): number {
    const c = this.c, g = c.createGain(), p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(out); const all: AudioNode[] = [g, p]; let last: AudioScheduledSourceNode, end: number;
    const osc = (w: string, f: number, det = 0) => { const o = c.createOscillator(); o.setPeriodicWave(this.wave(w)); o.frequency.value = f; o.detune.value = det; o.connect(g); all.push(o); o.start(t); o.stop(end); last = o; return o; };
    const env = (a: number, peak: number, rel: number, sag = 1) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + Math.min(a, d * .6)); if (sag !== 1) g.gain.linearRampToValueAtTime(peak * sag, t + Math.max(d, a + .01)); else g.gain.setValueAtTime(peak, t + Math.max(d, a + .01)); g.gain.setTargetAtTime(0, t + Math.max(d, a + .01), rel / 4); end = t + Math.max(d, a) + rel * 1.6; };
    if (i in STRUCK || i === 'skin' || i === 'heart' || i === 'brush') {
      const s = c.createBufferSource(); let k = v;
      if (i === 'skin') { s.buffer = this.skin(); k *= .5; } else if (i === 'heart') { s.buffer = this.heart(); k *= .3; }
      else if (i === 'brush') { s.buffer = this.pink(); k *= .16; }
      else { const q = this.struck(i, m); s.buffer = q.b; s.playbackRate.value = q.rate; k *= q.gain; }
      end = t + s.buffer!.duration / s.playbackRate.value;
      if (i === 'brush') { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + .03); g.gain.setTargetAtTime(0, t + .04, .05); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .6; s.connect(f).connect(g); all.push(f); s.start(t, (t * 1.7) % 5); s.stop(end = t + .4); }
      else { g.gain.value = k; s.connect(g); s.start(t); }
      all.push(s); last = s;
    } else if (i === 'horn') { env(.09, v * .2, .5, .72); const o = osc('horn', hz(m)); vibrato(c, o, t, d, 5, 7, all); }
    else if (i === 'reed') { env(.14, v * .13, .45, .85); osc('reed', hz(m)); }
    else if (i === 'glasspad') { env(Math.min(1.1, d * .4), v * .085, 1.4); osc('glasspad', hz(m), -4); osc('glasspad', hz(m), 5); }
    else if (i === 'bass') { env(.08, v * .19, .5, .6); osc('bass', hz(m)); }
    else { env(Math.min(1.2, d * .4), v * .062, 1.6); osc('pad', hz(m), -5); osc('pad', hz(m), 4); }
    last!.onended = () => { for (const n of all) n.disconnect(); };
    return end!;
  }
}
export function vibrato(c: BaseAudioContext, o: OscillatorNode, t: number, d: number, rate: number, cents: number, all: AudioNode[]) {
  if (d < .5) return; const l = c.createOscillator(), g = c.createGain(); l.frequency.value = rate; g.gain.setValueAtTime(0, t + .25); g.gain.linearRampToValueAtTime(cents, t + Math.max(.5, d * .7)); l.connect(g).connect(o.detune); l.start(t); l.stop(t + d + .8); all.push(l, g);
}
