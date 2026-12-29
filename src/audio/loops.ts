/** Continuous sounds near Pom. Smooth ones hold a few nodes; ticking ones replay a one-shot at their rate. */
import { Kit, playFx } from './effects.ts';
import type { Synth } from './synth.ts';

export interface LoopIn { id: string; k: string; rate: number; amp: number; pan: number; gain: number }
interface Smooth { f: number; q: number; air: number; tone?: number; wave?: string; ta?: number; sweep: number; rough?: number }
/** f: where the noise sits. tone: pitch under it. sweep: how far a cycle moves the filter. */
const SMOOTH: Record<string, Smooth> = {
  breath: { f: 330, q: .8, air: .62, tone: 73.4, wave: 'throat', ta: .1, sweep: 130 }, snore: { f: 300, q: 1, air: .5, tone: 62, wave: 'throat', ta: .2, sweep: 120 }, sniff: { f: 700, q: 1, air: .3, sweep: 260 },
  purr: { f: 260, q: .8, air: .25, tone: 74, wave: 'throat', ta: .2, sweep: 40, rough: 23 }, hum: { f: 300, q: .7, air: .03, tone: 146.8, wave: 'bass', ta: .16, sweep: 20 }, buzz: { f: 500, q: 1, air: .04, tone: 146.8, wave: 'small', ta: .14, sweep: 60, rough: 31 },
  water: { f: 640, q: .6, air: .34, sweep: 160 }, stream: { f: 640, q: .6, air: .34, sweep: 160 }, current: { f: 480, q: .8, air: .38, sweep: 200 }, wind: { f: 420, q: .8, air: .42, sweep: 160 }, gust: { f: 480, q: .8, air: .5, sweep: 200 },
  gear: { f: 220, q: 1.4, air: .5, tone: 55, wave: 'organ', ta: .1, sweep: 90, rough: 9 }, gears: { f: 220, q: 1.4, air: .5, tone: 55, wave: 'organ', ta: .1, sweep: 90, rough: 9 }, whirr: { f: 520, q: 1.6, air: .3, tone: 110, wave: 'reed', ta: .08, sweep: 120, rough: 17 }, rumble: { f: 110, q: .8, air: .8, tone: 55, wave: 'bass', ta: .14, sweep: 20 }, hiss: { f: 1500, q: .7, air: .13, sweep: 200 },
};
interface Live { k: string; g: GainNode; p: StereoPannerNode; wet: GainNode; src: AudioScheduledSourceNode[]; all: AudioNode[]; lfo?: OscillatorNode; mod?: GainNode; flat?: ConstantSourceNode; rate: number; last: number; level: number; pan: number; gone: number }

export class Loops {
  private y: Synth; private dry: AudioNode; private wet: AudioNode; private live = new Map<string, Live>(); private abs: Float32Array<ArrayBuffer>;
  constructor(y: Synth, dry: AudioNode, wet: AudioNode) { this.y = y; this.dry = dry; this.wet = wet; this.abs = Float32Array.from({ length: 129 }, (_, i) => .22 + .78 * Math.abs((i - 64) / 64) ** 1.4); }
  get size() { return this.live.size; }
  update(list: readonly LoopIn[], now: number) {
    const near = list.length > 8 ? [...list].sort((a, b) => b.gain * b.amp - a.gain * a.amp).slice(0, 8) : list, seen = new Set<string>();
    for (const l of near) {
      let L = this.live.get(l.id); if (L && L.k !== l.k) { this.drop(l.id, L, now); L = undefined; } if (!L) { if (l.amp * l.gain < .004) continue; L = this.open(l, now); this.live.set(l.id, L); }
      seen.add(l.id); const lev = Math.min(1, Math.max(0, l.amp)) * Math.min(1, Math.max(0, l.gain)) * (L.src.length ? 1 : (l.k === 'ring' || l.k === 'chime' ? .6 : 1) / Math.sqrt(Math.max(1, l.rate)));   // long rings pile up when quick
      if (L.gone || Math.abs(lev - L.level) > .004 + L.level * .02) { L.g.gain.cancelScheduledValues(now); L.g.gain.setTargetAtTime(lev, now, .07); L.level = lev; } L.gone = 0;
      if (Math.abs(l.pan - L.pan) > .02) { L.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, l.pan)), now, .06); L.pan = l.pan; }
      if (Math.abs(l.rate - L.rate) > .01) { L.lfo?.frequency.setTargetAtTime(Math.max(.02, l.rate), now, .2); L.rate = l.rate; }
    }
    for (const [id, L] of this.live) if (!seen.has(id) && !L.gone) { L.g.gain.cancelScheduledValues(now); L.g.gain.setTargetAtTime(0, now, .09); L.level = 0; L.gone = now + .6; }
    this.pump(now);
  }
  /** Keep ticking ones ticking and tidy away those that have faded. Only 0.12 s ahead, so a stopped mirror stops. */
  pump(now: number) {
    for (const [id, L] of this.live) {
      if (L.gone) { if (now > L.gone) this.drop(id, L, now); continue; }
      if (L.lfo || L.src.length || L.rate <= .02) continue;
      const gap = 1 / Math.min(12, L.rate); let t = Math.max(L.last + gap, now + .005); if (L.last < 0) t = now + .005;
      if (t < now + .12) { const k = new Kit(this.y, L.g, t); playFx(k, L.k, undefined, undefined); if (k.last) { const ns = k.nodes; k.last.onended = () => { for (const n of ns) n.disconnect(); }; } L.last = t; }
    }
  }
  private drop(id: string, L: Live, now: number) { for (const s of L.src) s.stop(now + .3); L.g.gain.setTargetAtTime(0, now, .05); if (L.src[0]) L.src[0].onended = () => { for (const n of L.all) n.disconnect(); }; else for (const n of L.all) n.disconnect(); if (this.live.get(id) === L) this.live.delete(id); }
  private open(l: LoopIn, now: number): Live {
    const c = this.y.c, g = c.createGain(), p = c.createStereoPanner(), wet = c.createGain(), S = SMOOTH[l.k]; g.gain.value = 0; wet.gain.value = .5; p.pan.value = l.pan; g.connect(p).connect(this.dry); p.connect(wet).connect(this.wet);
    const L: Live = { k: l.k, g, p, wet, src: [], all: [g, p, wet], rate: l.rate, last: -1, level: 0, pan: l.pan, gone: 0 }; if (!S) return L;
    // one cycle is in and out: loudness follows the size of a slow wave, brightness its sign
    const amp = c.createGain(), f = c.createBiquadFilter(), n = c.createBufferSource(), a = c.createGain(); f.type = 'bandpass'; f.frequency.value = S.f; f.Q.value = S.q; n.buffer = this.y.pink(); n.loop = true; a.gain.value = S.air * 1.6; n.connect(f).connect(a).connect(amp); amp.connect(g); n.start(now, (l.id.length * 1.3) % 6); L.src.push(n); L.all.push(amp, f, n, a);
    if (S.tone) { const o = c.createOscillator(), h = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; o.setPeriodicWave(this.y.wave(S.wave!)); o.frequency.value = S.tone; h.gain.value = S.ta!; o.connect(lp).connect(h).connect(amp); o.start(now); L.src.push(o); L.all.push(o, h, lp); if (S.rough) { const r = c.createOscillator(), rg = c.createGain(); r.frequency.value = S.rough; rg.gain.value = S.ta! * .6; r.connect(rg).connect(h.gain); r.start(now); L.src.push(r); L.all.push(r, rg); } }
    if (l.rate > .02) { const o = c.createOscillator(), w = c.createWaveShaper(), sw = c.createGain(); o.frequency.value = l.rate; w.curve = this.abs; sw.gain.value = S.sweep; amp.gain.value = 0; o.connect(w).connect(amp.gain); o.connect(sw).connect(f.frequency); o.start(now); L.src.push(o); L.all.push(o, w, sw); L.lfo = o; }
    else amp.gain.value = .7;                              // rate 0: the room shapes amp itself, so follow it exactly
    return L;
  }
}
