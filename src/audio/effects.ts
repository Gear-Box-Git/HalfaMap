/** One-shot sounds. Each recipe adds a few nodes to a voice that the mixer has already placed, panned and scaled. */
import { WORDS } from '../render/words.ts';
import { hz, sungHz, SUNG } from './theory.ts';
import { vibrato, type Synth } from './synth.ts';

/** A small workbench for one sound: everything is relative to its start time, and `end` tracks how long it lasts. */
export class Kit {
  end = 0; nodes: AudioNode[] = []; last: AudioScheduledSourceNode | null = null;
  readonly y: Synth; readonly out: AudioNode; readonly t: number;
  constructor(y: Synth, out: AudioNode, t: number) { this.y = y; this.out = out; this.t = t; }
  private keep(s: AudioScheduledSourceNode, end: number) { if (end > this.end) { this.end = end; this.last = s; } this.nodes.push(s); }
  private env(at: number, d: number, a: number, atk: number, to: AudioNode): GainNode {
    const g = this.y.c.createGain(), t = this.t + at; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + atk); g.gain.setValueAtTime(a, t + Math.max(atk, d * .45)); g.gain.setTargetAtTime(0, t + Math.max(atk, d * .45), d * .16); g.connect(to); this.nodes.push(g); return g;
  }
  filter(type: BiquadFilterType, f: number, q = .7, to: AudioNode = this.out): BiquadFilterNode { const b = this.y.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); this.nodes.push(b); return b; }
  /** Held or gliding tone. */
  tone(o: { f: number; f2?: number; f3?: number; at?: number; d: number; a: number; w?: string; atk?: number; vib?: number; det?: number; to?: AudioNode }): OscillatorNode {
    const at = o.at ?? 0, t = this.t + at, c = this.y.c, s = c.createOscillator(); s.setPeriodicWave(this.y.wave(o.w ?? 'sing')); s.detune.value = o.det ?? 0;
    s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + o.d * (o.f3 ? .45 : .9)); if (o.f3) s.frequency.exponentialRampToValueAtTime(o.f3, t + o.d);
    s.connect(this.env(at, o.d, o.a, o.atk ?? .015, o.to ?? this.out)); if (o.vib) vibrato(c, s, t, o.d, 5.4, o.vib, this.nodes);
    s.start(t); s.stop(t + o.d * 1.55); this.keep(s, at + o.d * 1.55); return s;
  }
  /** Breath, cloth, stone and water: a band of soft noise that can slide. */
  air(o: { f: number; f2?: number; q?: number; at?: number; d: number; a: number; atk?: number; type?: BiquadFilterType; to?: AudioNode }) {
    const at = o.at ?? 0, t = this.t + at, s = this.y.c.createBufferSource(), b = this.filter(o.type ?? 'bandpass', o.f, o.q ?? 1, this.env(at, o.d, o.a, o.atk ?? .01, o.to ?? this.out));
    if (o.f2) { b.frequency.setValueAtTime(o.f, t); b.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); }
    s.buffer = this.y.pink(); s.loop = true; s.connect(b); s.start(t, (t * 2.31) % 6); s.stop(t + o.d * 1.55); this.keep(s, at + o.d * 1.55);
  }
  /** Struck instrument from the orchestra. */
  hit(i: string, m: number, a: number, at = 0, to: AudioNode = this.out) {
    const q = this.y.struck(i, m), s = this.y.c.createBufferSource(), g = this.y.c.createGain(); s.buffer = q.b; s.playbackRate.value = q.rate; g.gain.value = a; s.connect(g).connect(to); s.start(this.t + at); this.nodes.push(g); this.keep(s, at + q.b.duration / q.rate);
  }
  skin(a: number, rate = 1, at = 0) { const s = this.y.c.createBufferSource(), g = this.y.c.createGain(); s.buffer = this.y.skin(); s.playbackRate.value = rate; g.gain.value = a; s.connect(g).connect(this.out); s.start(this.t + at); this.nodes.push(g); this.keep(s, at + .6 / rate); }
  great(a: number, rate = 1, at = 0) { const s = this.y.c.createBufferSource(), g = this.y.c.createGain(); s.buffer = this.y.bell(); s.playbackRate.value = rate; g.gain.value = a; s.connect(g).connect(this.out); s.start(this.t + at); this.nodes.push(g); this.keep(s, at + 17 / rate); }
  /** Big tired creature: two rough low voices through a moving mouth. */
  grumble(at: number, d: number, f: number, f2: number, a: number, mouth: number, mouth2 = mouth) {
    const lp = this.filter('lowpass', mouth, 1.1), t = this.t + at; lp.frequency.setValueAtTime(mouth, t); lp.frequency.linearRampToValueAtTime(mouth2, t + d);
    this.tone({ at, d, f, f2, a: a * .6, w: 'throat', atk: d * .3, to: lp }); this.tone({ at, d, f: f * 1.013, f2: f2 * .99, a: a * .45, w: 'throat', atk: d * .35, to: lp }); this.air({ at, d, f: mouth * .9, f2: mouth2 * .8, q: .8, a: a * .9, atk: d * .35 });
  }
}
type Recipe = (k: Kit, v: number | undefined, s: string | undefined) => void;
const n3 = (v: number | undefined): v is 1 | 2 | 3 => v === 1 || v === 2 || v === 3;
const D = 62, A = 69, E = 76, up = (m: number) => m + 12;

/** Pitched recipes: v is 1 low, 2 middle, 3 high, always at the sung pitches. */
const PITCHED: Record<string, Recipe> = {
  note: (k, v) => { const f = sungHz(v); k.tone({ f: f * .965, f2: f, d: .09, a: .02 }); k.tone({ f, d: .95, a: .3, atk: .035, vib: 11 }); k.tone({ f, d: .9, a: .05, w: 'throat', atk: .06, to: k.filter('bandpass', 900, 2.5) }); k.air({ f: f * 2, q: 3, d: .5, a: .035 }); },
  pipe: (k, v) => { const f = sungHz(v); k.tone({ f, d: 1.5, a: .19, w: 'organ', atk: .06, det: -3 }); k.tone({ f, d: 1.5, a: .16, w: 'organ', atk: .08, det: 4 }); k.air({ f: f * 3, q: 1.5, d: .14, a: .12 }); },
  frog: (k, v) => { const f = sungHz(v), g = k.y.c.createGain(), l = k.y.c.createOscillator(), h = k.y.c.createGain(); g.gain.value = .55; h.gain.value = .45; l.type = 'triangle'; l.frequency.value = 27; l.connect(h).connect(g.gain); g.connect(k.out); l.start(k.t); l.stop(k.t + .8); k.nodes.push(g, l, h); k.tone({ f, d: .42, a: .34, w: 'small', atk: .02, to: g }); k.tone({ f: f * .5, d: .3, a: .06, w: 'throat', to: g }); },
  pup: (k, v) => { const f = sungHz(v); k.tone({ f, d: .3, a: .22, w: 'small', atk: .04 }); k.tone({ f, at: .34, d: .5, a: .2, w: 'small', atk: .05, vib: 22 }); k.air({ f: 500, q: .8, d: .3, a: .06 }); },
  pane: (k, v) => { k.hit('glass', SUNG[v!], .55); k.tone({ f: sungHz(v), d: 1, a: .07, w: 'glasspad', atk: .2 }); },
  chime: (k, v) => k.hit('celesta', SUNG[v!], .6),
  pod: (k, v) => { const f = sungHz(v); k.tone({ f, d: .8, a: .22, w: 'horn', atk: .12, vib: 14 }); k.air({ f: 700, f2: 1200, d: .5, a: .06, atk: .2 }); },
  shell: (k, v) => { k.hit('kalimba', SUNG[v!], .62); k.air({ f: 2200, q: 2, d: .05, a: .12 }); },
  sigh: (k, v) => { const f = sungHz(v); k.tone({ f, d: 1.1, a: .15, w: 'horn', atk: .3 }); k.tone({ f: f / 2, d: 1.1, a: .12, w: 'throat', atk: .3, to: k.filter('lowpass', 420) }); k.air({ f: 420, f2: 260, d: 1.1, a: .25, atk: .35 }); },
  hum: (k, v) => { const f = sungHz(v); k.tone({ f, d: 1.1, a: .24, w: 'bass', atk: .12, vib: 8 }); k.tone({ f: f / 2, d: 1.1, a: .05, w: 'horn', atk: .15 }); },
  ring: (k, v) => k.hit('handbell', SUNG[v!], .6),
  squeak: (k, v) => { const f = sungHz(v); k.tone({ f: f * .9, f2: f, d: .06, a: .05, w: 'small' }); k.tone({ f, at: .03, d: .36, a: .22, w: 'small', atk: .03 }); },
};
for (const [a, b] of [['tone', 'chime'], ['croak', 'frog'], ['lily', 'pod'], ['reed', 'pod'], ['bowl', 'ring'], ['organ', 'pipe'], ['sing', 'note'], ['glass', 'pane'], ['pupnote', 'pup']]) PITCHED[a] = PITCHED[b];

/** Pom's own voice: a rounded animal call that always slides, so it is never mistaken for a sung note. */
const voice: Recipe = (k, v = 0) => {
  const call = (at: number, d: number, f: [number, number, number], a: number, m1: number, m2: number) => {
    const lp = k.filter('lowpass', m2 * 1.5, .8), o = { at, d, f: f[0], f2: f[1], f3: f[2], w: 'throat', atk: .05 };
    k.tone({ ...o, a: a * .5, to: lp }); k.tone({ ...o, a: a * 1.4, to: k.filter('bandpass', m1, 4) }); k.tone({ ...o, a: a * .7, det: 6, to: k.filter('bandpass', m2, 5) }); k.air({ at, d, f: m2, q: 1, a: a * .22, atk: .06 });
  };
  if (v >= 2) { call(0, .85, [185, 330, 208], .5, 620, 1080); k.tone({ f: 92, f2: 165, f3: 104, d: .85, a: .12, w: 'bass' }); }
  else if (v === 1) call(0, .6, [208, 294, 233], .36, 480, 880);
  else call(0, .5, [175, 196, 165], .24, 290, 560);
};
const step: Recipe = (k, _v, s) => { if (s === 'wick') { k.hit('marimba', 81 + (k.t * 7 | 0) % 3, .035); k.air({ f: 1500, q: 1, d: .035, a: .06 }); } else { k.air({ f: 330, q: .9, d: .07, a: .22 }); k.skin(.05, 2.1); } };
const FIXED: Record<string, Recipe> = {
  voice, step,
  hop: (k, _v, s) => s === 'wick' ? k.air({ f: 700, f2: 1700, q: .8, d: .22, a: .18, atk: .05 }) : (k.tone({ f: 196, f2: 330, d: .14, a: .11, w: 'horn' }), k.air({ f: 400, f2: 700, d: .1, a: .1 })),
  land: (k, v = 5) => { const a = Math.min(1, v / 14); k.skin(.12 + a * .3, 1.3 - a * .3); k.air({ f: 420, f2: 200, d: .12, a: .16 + a * .2 }); },
  poof: k => { k.air({ f: 500, f2: 1600, q: .6, d: .35, a: .3, atk: .04 }); [81, 78, 74].forEach((m, i) => k.hit('kalimba', m, .22, .05 + i * .07)); },
  creak: (k, v) => { const p = n3(v) ? .75 + v * .2 : 1, to = k.filter('bandpass', 760 * p, 2.2); for (let i = 0; i < 7; i++) k.tone({ at: i * .055 + (i % 3) * .012, f: (190 + i * 14) * p, f2: (215 + i * 12) * p, d: .1, a: .75 * (1 - Math.abs(i - 3) * .12), w: 'throat', to }); },
  click: (k, v) => { k.hit('marimba', v === 1 ? 67 : 79, .42); k.air({ f: 2300, q: 1.5, d: .025, a: .28 }); if (v === 1) k.skin(.14, 1.8); },
  clack: k => { k.hit('marimba', 74, .4); k.hit('marimba', 69, .34, .07); k.air({ f: 1500, q: 1.2, d: .04, a: .3 }); },
  tick: k => { k.hit('marimba', 86, .26); k.air({ f: 2600, q: 2, d: .02, a: .16 }); },
  scrape: k => { k.air({ f: 380, f2: 520, q: 1.4, d: .36, a: .42, atk: .06 }); k.air({ f: 1300, f2: 1000, q: 2, d: .3, a: .1, atk: .08 }); },
  thud: k => { k.skin(.5, .72); k.air({ f: 260, f2: 120, d: .2, a: .35 }); },
  open: k => { k.air({ f: 260, f2: 460, q: 1.2, d: .9, a: .34, atk: .15 }); k.skin(.25, .8, .85); [D, A, up(D)].forEach((m, i) => k.hit('kalimba', m, .3, .12 + i * .13)); },
  close: k => { k.air({ f: 460, f2: 240, q: 1.2, d: .7, a: .32, atk: .1 }); k.skin(.32, .75, .65); },
  unsure: k => { k.tone({ f: 330, f2: 294, d: .16, a: .15, w: 'horn' }); k.tone({ at: .2, f: 300, f2: 247, d: .28, a: .15, w: 'horn', vib: 30 }); },
  solved: k => { [D, A, E, up(D), up(66)].forEach((m, i) => { k.hit('celesta', m, .3, i * .11); k.hit('kalimba', m - 12, .16, i * .11); }); k.tone({ at: .45, f: hz(D), d: 1.2, a: .07, w: 'horn', atk: .2 }); k.tone({ at: .45, f: hz(A), d: 1.2, a: .06, w: 'horn', atk: .2 }); },
  keepsake: (k, v = 0) => { const T = [[74, 76, 81], [76, 74, 81], [69, 76, 74], [81, 76, 86], [74, 81, 76]][v % 5]; T.forEach((m, i) => k.hit('glass', m, .38, i * .17)); k.hit('celesta', up(T[2]) - (v > 7 ? 12 : 0), .22, .6); },
  crunch: k => { for (let i = 0; i < 6; i++) k.air({ at: i * .032, f: 700 + (i * 577) % 900, q: 1.6, d: .045, a: .4 - i * .045 }); k.skin(.16, 1.5); },
  crack: k => { for (let i = 0; i < 4; i++) k.air({ at: i * .05 + (i > 1 ? .05 : 0), f: 1300 - i * 170, q: 2, d: .035, a: .42 }); k.hit('marimba', 57, .25); },
  boom: k => { k.skin(.62, .55); k.tone({ f: 98, f2: 73, d: .7, a: .3, w: 'bass' }); k.air({ f: 200, f2: 90, d: .5, a: .3 }); },
  exit: k => { [A, up(D), up(E)].forEach((m, i) => k.hit('pluck', m, .3, i * .1)); k.air({ f: 500, f2: 1100, d: .5, a: .12, atk: .2 }); },
  lean: k => { k.tone({ f: hz(D), d: 1.1, a: .1, w: 'horn', atk: .15 }); k.tone({ at: .12, f: hz(A), d: 1.1, a: .09, w: 'horn', atk: .15 }); k.hit('celesta', 86, .2, .35); k.hit('celesta', 81, .2, .25); },
  splash: k => { k.air({ f: 500, f2: 1500, q: .7, d: .3, a: .4, atk: .02 }); [0, 1, 2].forEach(i => k.tone({ at: .12 + i * .09, f: 420 + i * 130, f2: 800 + i * 160, d: .07, a: .1, w: 'horn' })); },
  whoosh: k => k.air({ f: 300, f2: 1150, q: .9, d: .55, a: .42, atk: .22 }),
  gust: k => { k.air({ f: 260, f2: 620, q: .8, d: 1.5, a: .5, atk: .6 }); k.air({ f: 1500, f2: 2100, q: .8, d: 1.2, a: .1, atk: .5 }); },
  pop: k => { k.tone({ f: 260, f2: 720, d: .07, a: .3, w: 'horn', atk: .004 }); k.air({ f: 1200, d: .03, a: .22 }); },
  rustle: k => { for (let i = 0; i < 4; i++) k.air({ at: i * .07 + (i % 2) * .02, f: 1700 + i * 260, q: .8, d: .1, a: .14, atk: .03 }); },
  ring: k => { k.hit('handbell', 69, .55); k.hit('handbell', 81, .14, .01); },
  chime: k => { k.hit('celesta', 81, .42); k.hit('celesta', 88, .24, .09); },
  drip: k => { k.tone({ f: 620, f2: 1180, d: .06, a: .17, w: 'horn', atk: .004 }); k.tone({ at: .1, f: 780, f2: 1300, d: .04, a: .06, w: 'horn', atk: .004 }); },
  glow: k => { k.tone({ f: hz(up(D)), d: .9, a: .07, w: 'glasspad', atk: .3 }); k.tone({ f: hz(up(A)), d: .9, a: .045, w: 'glasspad', atk: .35 }); k.hit('celesta', 86, .1, .1); },
  squeak: k => { k.tone({ f: 700, f2: 980, d: .1, a: .13, w: 'small' }); k.tone({ at: .13, f: 800, f2: 1050, d: .09, a: .1, w: 'small' }); },
  purr: k => { const g = k.y.c.createGain(), l = k.y.c.createOscillator(), h = k.y.c.createGain(); g.gain.value = .5; h.gain.value = .5; l.frequency.value = 23; l.connect(h).connect(g.gain); g.connect(k.out); l.start(k.t); l.stop(k.t + 2); k.nodes.push(g, l, h); const f = k.filter('lowpass', 480, .8, g); k.tone({ f: 82, f2: 76, d: 1.2, a: .36, w: 'throat', atk: .2, to: f }); k.air({ f: 260, d: 1.2, a: .35, atk: .2, to: g }); },
  giggle: k => [0, 1, 2, 3, 4].forEach(i => k.tone({ at: i * .1, f: 520 + (i % 2) * 90 - i * 22, f2: 610 - i * 20, d: .07, a: .16, w: 'small' })),
  hiccup: k => { k.tone({ f: 260, f2: 560, d: .08, a: .2, w: 'small' }); k.air({ f: 900, d: .04, a: .12 }); },
  knock: (k, v = 1) => {                                   // 0 solid, 1 hollow, 2 hollow with someone breathing behind
    [0, .17].forEach(a => { if (v === 0) { k.skin(.3, 1.7, a); k.air({ at: a, f: 300, d: .04, a: .3 }); } else { k.hit('marimba', 57, .5, a); k.tone({ at: a, f: 220, d: .22, a: .12, w: 'bass' }); k.air({ at: a, f: 700, d: .03, a: .22 }); } });
    if (v === 2) { k.air({ at: .55, f: 330, f2: 480, d: .6, a: .3, atk: .25 }); k.air({ at: 1.25, f: 430, f2: 230, d: .8, a: .3, atk: .25 }); }
  },
  tok: k => { k.hit('marimba', 62, .42); k.air({ f: 1100, q: 2, d: .03, a: .25 }); },
  boing: k => { k.tone({ f: 147, f2: 247, d: .4, a: .22, w: 'horn', vib: 60 }); k.tone({ f: 294, f2: 440, d: .25, a: .07, w: 'small' }); },
  sting: k => { k.tone({ f: 880, f2: 520, d: .1, a: .12, w: 'small' }); k.air({ f: 1800, d: .04, a: .16 }); },
  buzz: k => { for (let i = 0; i < 9; i++) k.tone({ at: i * .045, f: 165 + (i % 3) * 6, d: .05, a: .16, w: 'throat', atk: .008 }); },
  chirr: k => { for (let i = 0; i < 5; i++) k.tone({ at: i * .05, f: 560 + i * 24, d: .045, a: .13, w: 'small', atk: .006 }); },
  crackle: k => { for (let i = 0; i < 3; i++) k.air({ at: i * .07 + i % 2 * .04, f: 1300 + i * 350, d: .035, a: .8, atk: .002 }); },
  inhale: (k, v = 1) => v ? (k.air({ f: 260, f2: 560, q: .8, d: 1.7, a: .4, atk: .7 }), k.tone({ f: 65, f2: 82, d: 1.6, a: .1, w: 'throat', atk: .6, to: k.filter('lowpass', 300) })) : k.air({ f: 480, f2: 820, q: 1.2, d: .7, a: .22, atk: .25 }),
  exhale: k => k.air({ f: 480, f2: 230, q: .8, d: 1.6, a: .4, atk: .4 }),
  rattle: k => { for (let i = 0; i < 6; i++) k.hit('marimba', 72 + (i * 5) % 7, .2, i * .055); },
  blink: (k, v) => v ? (k.hit('celesta', 86, .16), k.tone({ f: hz(86), d: .4, a: .02, w: 'glasspad', atk: .05 })) : k.hit('celesta', 86, .12),
  say: (k, v = 1, s) => { const W = WORDS[v]; if (!W) return; if (s === 'wick') { let t = 0; for (const b of W.blinks) { k.hit('celesta', b ? 81 : 86, .15, t); t += b ? .26 : .15; } } else W.notes.forEach((n, i) => k.tone({ at: i * .21, f: sungHz(n), d: i === 2 ? .34 : .17, a: .17, w: 'small', atk: .025 })); },
  // the Grumble: large, soft and tired
  stir: k => { k.grumble(0, 1, 78, 92, .34, 330, 420); k.air({ at: .7, f: 420, f2: 250, d: .6, a: .2, atk: .15 }); },
  wake: k => { k.grumble(0, .55, 72, 104, .42, 340, 640); k.grumble(.6, 1.2, 98, 66, .46, 600, 280); k.skin(.25, .55, .55); },
  settle: k => { k.grumble(0, 1.6, 84, 58, .3, 420, 190); k.air({ at: .9, f: 360, f2: 170, q: .7, d: 1.3, a: .34, atk: .4 }); },
  caught: k => { k.air({ f: 260, f2: 620, q: .7, d: .5, a: .5, atk: .1 }); k.grumble(.1, .7, 88, 74, .34, 480, 320); [74, 69, 62].forEach((m, i) => k.hit('kalimba', m, .22, .5 + i * .12)); },
  home: k => { k.air({ f: 260, f2: 620, q: .7, d: .5, a: .4, atk: .1 }); [74, 69, 62].forEach((m, i) => k.hit('kalimba', m, .22, .3 + i * .12)); },       // the same trip, asked for, with no Grumble in it
  snore: (k, v = 1) => v ? (k.grumble(0, 1.3, 62, 76, .36, 240, 400), k.grumble(1.2, 1.7, 74, 58, .3, 380, 200), k.air({ at: 1.3, f: 380, f2: 200, q: .7, d: 1.5, a: .28, atk: .3 })) : (k.grumble(0, .3, 88, 104, .3, 420, 620), k.air({ at: .3, f: 620, f2: 380, d: .25, a: .16, atk: .05 })),
  yawn: k => { k.grumble(0, 1.9, 74, 112, .3, 260, 720); k.grumble(1.7, .9, 110, 62, .26, 640, 240); },
  bell: k => { k.great(.8); k.skin(.3, .6); },
};
for (const [a, b] of [['shut', 'close'], ['gate', 'open'], ['wind', 'gust'], ['swing', 'whoosh'], ['flap', 'whoosh'], ['bubble', 'pop'], ['plop', 'drip'], ['lever', 'clack'], ['gear', 'rattle'], ['ratchet', 'rattle'], ['lock', 'clack'], ['latch', 'clack'], ['shine', 'glow'], ['light', 'glow'], ['lit', 'glow'], ['sparkle', 'chime'], ['good', 'chime'], ['snort', 'wake'], ['gasp', 'hiccup'], ['laugh', 'giggle'], ['push', 'scrape'], ['drop', 'thud'], ['bump', 'thud'], ['break', 'crack'], ['snap', 'crack'], ['leaf', 'rustle'], ['cloth', 'rustle'], ['toll', 'bell'], ['rope', 'creak'], ['slip', 'creak'], ['wobble', 'unsure'], ['wrong', 'unsure']]) FIXED[a] = FIXED[b];
export const FX_NAMES = [...Object.keys(FIXED), ...Object.keys(PITCHED).filter(n => !FIXED[n])];
/** Sounds that carry a tune or clue: the music makes room for these. */
export const CLUE = /^(note|pipe|frog|croak|pup|pane|pod|lily|reed|shell|sigh|hum|tone|organ|bowl|glass|sing|click|tick|chime|ring|creak|drip|knock|tok|squeak|snore|inhale|say|bell|toll)(-|$)/;
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Build a sound by name. Unknown names get a short soft blip of their own. */
export function playFx(k: Kit, t: string, v: number | undefined, s: string | undefined) {
  const m = /^(.+)-(low|mid|high)$/.exec(t); if (m) { t = m[1]; v = m[2] === 'low' ? 1 : m[2] === 'mid' ? 2 : 3; if (!PITCHED[t]) return PITCHED.hum(k, v, s); }
  if (PITCHED[t] && (n3(v) || !FIXED[t])) return PITCHED[t](k, n3(v) ? v : 2, s);
  const own = Object.hasOwn(FIXED, t) ? FIXED[t] : FIXED[Object.keys(FIXED).find(n => n.length > 3 && t.startsWith(n)) ?? '']; if (own) return own(k, v, s);
  const h = hash(t), i = ['kalimba', 'marimba', 'celesta'][h % 3], n = [62, 64, 69, 74, 76][(h >>> 4) % 5]; k.hit(i, n, .3); if (h & 256) k.hit(i, n + [5, 7, 12][(h >>> 9) % 3], .18, .08);
}
