/**
 * Room tone. Rules: nothing here may be taken for a clue. So no ticking in the Mirror Works, no breathing in
 * the den, no swelling gusts in the reeds, and no bell stroke before the friends ring it. Beds drift slowly
 * at random, and the few details are quiet, distant and irregular.
 */
import { Rng } from '../core/rng.ts';
import type { MusicMode } from './score.ts';
import type { Synth } from './synth.ts';

interface Bed { type: BiquadFilterType; f: number; q: number; a: number; drift: number; pan: number; hum?: number }
interface Tone { beds: Bed[]; every?: [number, number]; detail?: (r: Rng, add: (o: { f: number; f2: number; d: number; a: number; atk: number; pan: number; at?: number; sine?: boolean }) => void) => void }
const N = (type: BiquadFilterType, f: number, q: number, a: number, drift: number, pan = 0): Bed => ({ type, f, q, a, drift, pan }), H = (hum: number, a: number, pan = 0): Bed => ({ type: 'lowpass', f: 0, q: 0, a, drift: .35, pan, hum });
const TONES: Record<string, Tone> = {
  rim: { beds: [N('bandpass', 340, .7, .15, .45, -.3), N('bandpass', 720, 1.6, .05, .6, .4)], every: [9, 22], detail: (r, add) => { const pan = r.next() * 1.4 - .7, n = 3 + r.int(4); for (let i = 0; i < n; i++) add({ at: i * (.11 + r.next() * .05), f: 520, f2: 300, d: .1, a: .05 * (1 - i / n), atk: .02, pan }); } },   // wind, and cloth flapping
  reed: { beds: [N('bandpass', 560, .6, .085, .12, .3), N('bandpass', 1500, .7, .035, .12, -.35), N('lowpass', 210, .7, .07, .15)], every: [5, 14], detail: (r, add) => { const f = 280 + r.next() * 160, pan = r.next() * 1.6 - .8; add({ f, f2: f * 1.5, d: .09, a: .02, atk: .02, pan, sine: true }); } },   // slow water, small bubbles
  mirror: { beds: [N('bandpass', 170, 1.2, .15, .2, -.2), H(146.8, .008, -.3), H(220.4, .006, .3)], every: [12, 26], detail: (r, add) => { const f = [880, 1174.7, 1318.5][r.int(3)]; add({ f, f2: f, d: 2.6, a: .007, atk: 1.1, pan: r.next() * 1.6 - .8, sine: true }); } },   // machinery far below, glass singing to itself
  den: { beds: [N('lowpass', 190, .7, .19, .12), N('bandpass', 420, .8, .035, .2, .2)], every: [8, 21], detail: (r, add) => { const f = 700 + r.next() * 260, pan = r.next() * 1.8 - .9; add({ f, f2: f * 1.5, d: .05, a: .018, atk: .004, pan, sine: true }); } },   // warm close air, far drips
  bell: { beds: [N('bandpass', 420, .6, .08, .3, -.2), H(73.4, .016), H(147.1, .011, .15), H(110.2, .008, -.15)], every: [10, 24], detail: (r, add) => { const f = [587.3, 659.3, 880][r.int(3)]; add({ f, f2: f, d: 1.2, a: .007, atk: .3, pan: r.next() * 1.4 - .7, sine: true }); } },   // the bell leaning on the wind
  fog: { beds: [N('lowpass', 150, .7, .085, .25), N('bandpass', 300, .8, .02, .4, .2)] },
  fire: { beds: [N('lowpass', 260, .7, .11, .2), N('bandpass', 900, .7, .018, .3)], every: [.25, 1.6], detail: (r, add) => add({ f: 900 + r.next() * 1100, f2: 700, d: .012 + r.next() * .02, a: .05 + r.next() * .09, atk: .002, pan: r.next() * .5 - .25 }) },
  rush: { beds: [N('bandpass', 420, .6, .2, .3, -.3), N('bandpass', 800, .7, .09, .4, .3)] },
  hush: { beds: [N('bandpass', 380, .6, .08, .4)] },
};
const PLACE = ['rim', 'reed', 'mirror', 'den', 'bell'];
export function toneFor(mode: MusicMode, place: number): string {
  return mode === 'off' ? '' : mode === 'fog' ? 'fog' : mode === 'camp' ? 'fire' : mode === 'ride' ? 'rush' : mode === 'title' || mode === 'credits' ? 'hush' : mode === 'bell' || mode === 'epilogue' ? 'hush' : PLACE[place] ?? 'rim';
}
/** One place's air: at most three beds plus an occasional detail. */
export class Air {
  readonly out: GainNode; dead = Infinity;
  private live: { g: GainNode; b: Bed; next: number }[] = []; private src: AudioScheduledSourceNode[] = []; private T: Tone; private r: Rng; private nextDetail: number; private y: Synth;
  constructor(y: Synth, name: string, to: AudioNode, t: number, seed: number) {
    this.y = y; const c = y.c; this.T = TONES[name]; this.r = new Rng(seed); this.out = c.createGain(); this.out.gain.value = 0; this.out.gain.setTargetAtTime(1, t, .8); this.out.connect(to);
    for (const [i, b] of this.T.beds.entries()) {
      const g = c.createGain(), p = c.createStereoPanner(); g.gain.setValueAtTime(b.a, t); p.pan.value = b.pan; g.connect(p).connect(this.out);
      if (b.hum) { const o = c.createOscillator(); o.setPeriodicWave(y.wave('pad')); o.frequency.value = b.hum; o.connect(g); o.start(t); this.src.push(o); }
      else { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = y.pink(); s.loop = true; s.playbackRate.value = 1 - i * .13; f.type = b.type; f.frequency.value = b.f; f.Q.value = b.q; s.connect(f).connect(g); s.start(t, i * 2.1); this.src.push(s); }
      this.live.push({ g, b, next: t });
    }
    this.nextDetail = t + 4;
  }
  pump(now: number, until: number, details: boolean) {
    for (const l of this.live) while (l.next < until) { const d = 3 + this.r.next() * 5; l.g.gain.linearRampToValueAtTime(l.b.a * (1 + (this.r.next() * 2 - 1) * l.b.drift), Math.max(now, l.next) + d); l.next = Math.max(now, l.next) + d; }
    if (!this.T.detail) return;
    while (this.nextDetail < until) { const t = this.nextDetail; if (details && t > now) this.T.detail(this.r, o => this.add(t, o)); const [a, b] = this.T.every!; this.nextDetail = Math.max(now, t) + a + this.r.next() * (b - a); }
  }
  private add(t0: number, o: { f: number; f2: number; d: number; a: number; atk: number; pan: number; at?: number; sine?: boolean }) {
    const c = this.y.c, t = t0 + (o.at ?? 0), g = c.createGain(), p = c.createStereoPanner(), all: AudioNode[] = [g, p]; p.pan.value = o.pan; g.connect(p).connect(this.out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.a, t + o.atk); g.gain.setTargetAtTime(0, t + o.atk, o.d / 3); const end = t + o.atk + o.d * 2.5; let s: AudioScheduledSourceNode;
    if (o.sine) { const q = s = c.createOscillator(); q.frequency.setValueAtTime(o.f, t); q.frequency.exponentialRampToValueAtTime(o.f2, t + o.atk + o.d); q.connect(g); }
    else { const q = s = c.createBufferSource(), f = c.createBiquadFilter(); q.buffer = this.y.pink(); f.type = 'bandpass'; f.frequency.setValueAtTime(o.f, t); f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); q.connect(f).connect(g); all.push(f); }
    if (s instanceof AudioBufferSourceNode) s.start(t, this.r.next() * 4); else s.start(t); s.stop(end); s.onended = () => { for (const n of [s, ...all]) n.disconnect(); };
  }
  fade(t: number, d: number) { this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, d / 4); this.dead = t + d * 1.6; }
  end() { for (const s of this.src) { s.stop(); s.disconnect(); } this.out.disconnect(); }
}
