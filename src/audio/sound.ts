/**
 * The mixer and conductor. music + effects + ambience → limiter → soft ceiling → volume.
 * Works on a live AudioContext or, for measuring, an OfflineAudioContext whose owner calls `pump`.
 */
import { Air, toneFor } from './ambience.ts';
import { CLUE, Kit, playFx } from './effects.ts';
import { Loops, type LoopIn } from './loops.ts';
import { composeBar, type MusicMode } from './score.ts';
import { spaceSend, Synth, type Space } from './synth.ts';

export interface Mood { mode: MusicMode; place: number; tension: number; closeness: number }
export type Listener = 'both' | 'pom' | 'wick';
interface Player { out: GainNode; mode: MusicMode; place: number; bar: number; next: number; seed: number; dead: number }
interface Room { s: Space; in: GainNode; out: GainNode; conv: ConvolverNode; dead: number }

const AHEAD = 1.4, MAX_VOICES = 22;
/** What Wick may feel through the ground on a separate screen: only things Wick's half also shows. */
const FELT = new Set(['hop', 'land', 'step', 'poof', 'solved', 'keepsake', 'exit', 'lean', 'say', 'blink', 'unsure', 'caught']);
const FADE: Partial<Record<MusicMode, number>> = { bell: 1, off: 1.5, fog: 4 };

export class Sound {
  private c: BaseAudioContext | null = null; private offline = false; private y!: Synth;
  private vol = { master: .8, music: .7, effects: .9, ambience: .7 }; private listener: Listener = 'both'; private mood: Mood = { mode: 'off', place: 0, tension: 0, closeness: 0 };
  private master!: GainNode; private top!: AudioNode; private bus!: { music: GainNode; duck: GainNode; effects: GainNode; ambience: GainNode; wet: GainNode; airTone: BiquadFilterNode; felt: BiquadFilterNode };
  private players: Player[] = []; private airs: Air[] = []; private rooms: Room[] = []; private loop!: Loops; private murmur!: GainNode; private airName = ''; private voices = new Set<Kit>(); private recent = new Map<string, number>(); private duckTill = 0; private seed = 1; private held = false; private timer = 0; private pause = 0;

  /** Pass a context only for offline rendering; a game leaves it out and calls `unlock` on the first press. */
  constructor(ctx?: BaseAudioContext, seed = 1) { this.seed = seed; if (ctx) { this.offline = true; this.build(ctx); } }

  unlock() {
    if (this.offline) return;
    if (!this.c) { try { this.seed = 1 + (Date.now() % 9973); this.build(new AudioContext({ latencyHint: 'interactive' })); this.timer = window.setInterval(() => this.pump(), 60); } catch { return; } }
    if (!this.held && this.c!.state !== 'running') void (this.c as AudioContext).resume().catch(() => {});
  }
  suspend(on: boolean) {
    this.held = on; const c = this.c; if (!c || this.offline) return; clearTimeout(this.pause);
    if (on) { this.master.gain.setTargetAtTime(0, c.currentTime, .04); this.pause = window.setTimeout(() => { if (this.held) void (c as AudioContext).suspend(); }, 220); }
    else { void (c as AudioContext).resume().catch(() => {}); this.master.gain.cancelScheduledValues(c.currentTime); this.master.gain.setTargetAtTime(this.vol.master, c.currentTime, .08); }
  }
  setVolumes(v: { master: number; music: number; effects: number; ambience: number }) {
    const q = (n: number) => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0; this.vol = { master: q(v.master), music: q(v.music), effects: q(v.effects), ambience: q(v.ambience) }; if (!this.c) return;
    const t = this.c.currentTime; if (!this.held) this.master.gain.setTargetAtTime(this.vol.master, t, .04); for (const k of ['music', 'effects', 'ambience'] as const) this.bus[k].gain.setTargetAtTime(this.vol[k], t, .04);
  }
  setListener(l: Listener) { if (l === this.listener) return; this.listener = l; if (this.c) this.applyListener(); }
  setMood(m: Mood) {
    const was = this.mood; this.mood = { ...m }; if (!this.c) return; const now = this.c.currentTime;
    if (m.mode !== was.mode || (m.place !== was.place && m.mode !== 'camp' && m.mode !== 'credits' && m.mode !== 'title' && m.mode !== 'epilogue')) this.restage(now);
    if (m.tension !== was.tension || m.mode !== was.mode) this.setTension(now);
  }
  fx(t: string, v: number | undefined, s: string | undefined, pan: number, gain: number) {
    const c = this.c; if (!c || (!this.offline && c.state !== 'running') || !(gain > .01)) return;
    const wick = this.listener === 'wick'; if (wick && !FELT.has(t) || this.listener === 'pom' && t === 'blink') return;
    if (wick && t === 'say' && s !== 'wick') return;       // Pom's sung word: Wick has the speech bubble
    if (t === 'bell' || t === 'toll' || t === 'ring' && this.mood.mode === 'bell') t = 'bell';
    const now = c.currentTime, key = `${t}:${v}:${s}`; if (now - (this.recent.get(key) ?? -1) < .045) return; this.recent.set(key, now);
    const clue = CLUE.test(t); if (this.voices.size >= MAX_VOICES && !clue && t !== 'wake') return; if (this.voices.size >= MAX_VOICES * 1.6) return;
    const out = c.createGain(), p = c.createStereoPanner(), wet = c.createGain(), G = Math.min(1, gain); out.gain.value = G; p.pan.value = Math.max(-1, Math.min(1, pan || 0)); out.connect(p); p.connect(wick ? this.bus.felt : this.bus.effects);
    wet.gain.value = wick ? 0 : t === 'bell' ? .3 : t === 'step' ? .15 : t === 'voice' ? 1 : .35 + (1 - G) * .45; p.connect(wet).connect(this.bus.wet);
    const k = new Kit(this.y, out, now + .004); playFx(k, t, v, s); this.voices.add(k);
    const done = () => { this.voices.delete(k); for (const n of [...k.nodes, out, p, wet]) n.disconnect(); }; if (k.last) k.last.onended = done; else done();
    if (clue && !wick) this.duck(now, t === 'bell' ? .3 : .5, t === 'bell' ? 2.4 : 1);
  }
  loops(l: LoopIn[]) { if (!this.c || !this.offline && this.c.state !== 'running') return; this.loop.update(this.listener === 'wick' ? [] : l, this.c.currentTime); }
  /** Story beats. `bell` is the great bell itself; others are small musical gestures. */
  cue(name: string) {
    const c = this.c; if (!c || (!this.offline && c.state !== 'running')) return; const n = name.toLowerCase(), t0 = c.currentTime + .01, g = c.createGain(), w = c.createGain(); g.connect(this.bus.music); w.gain.value = .6; g.connect(w).connect(this.bus.wet);
    const say = (i: 'horn' | 'celesta' | 'pluck' | 'handbell' | 'kalimba' | 'pad', ...notes: [number, number, number, number][]) => { for (const [t, m, d, v] of notes) this.y.play(g, i, t0 + t, d, m, v, i === 'horn' ? -.2 : i === 'celesta' ? .2 : 0); }; let len = 6;
    const has = (...k: string[]) => k.some(x => n.includes(x)), k = new Kit(this.y, g, t0);
    if (has('stop', 'silent', 'silence', 'crack') || /bell.*(fall|fail|quiet)/.test(n)) { k.great(.34, .94); g.gain.setValueAtTime(1, t0 + 1.3); g.gain.setTargetAtTime(0, t0 + 1.3, .12); }   // a stroke, caught by a hand
    else if (has('bell', 'toll', 'ring')) { k.great(.8); k.skin(.3, .6); len = 18; this.duck(c.currentTime, .3, 2.4); }
    else if (has('pom')) say('horn', [0, 62, .5, .6], [.55, 69, .5, .6], [1.1, 76, 1.4, .6]);
    else if (has('wick', 'lantern', 'light', 'blink')) say('celesta', [0, 81, .3, .6], [.25, 81, .3, .6], [.5, 86, 1, .65]);
    else if (has('grumble', 'wake', 'stir')) k.grumble(0, 1.5, 72, 92, .34, 320, 460);
    else if (has('sleep', 'rest', 'dark', 'sad', 'alone', 'part', 'lost')) { say('horn', [0, 74, .7, .45], [.8, 70, .7, .42], [1.6, 69, 2, .4]); say('pad', [0, 50, 3, .4], [0, 57, 3, .35]); }
    else if (has('meet', 'together', 'friend', 'join', 'end', 'warm', 'hug', 'lean', 'understand')) { say('horn', [0, 62, .5, .5], [.5, 69, .5, .5], [1, 74, 2, .5]); say('celesta', [1.25, 81, .3, .5], [1.5, 81, .3, .5], [1.75, 86, 1.4, .55]); say('pad', [0, 50, 3, .5], [0, 57, 3, .45], [0, 66, 3, .35]); }
    else if (has('page', 'turn', 'next', 'swap', 'map', 'tear', 'paper')) { k.air({ f: 900, f2: 1700, q: .7, d: .3, a: .2, atk: .08 }); say('kalimba', [.12, 69, .5, .4], [.26, 74, .5, .4]); }
    else { let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const S = [62, 64, 69, 74, 76, 81]; say('kalimba', [0, S[h % 6], .5, .5], [.18, S[(h >> 3) % 6], .5, .45], [.36, S[(h >> 6) % 6], .8, .45]); }
    this.old.push({ at: t0 + len, n: [g, w, ...k.nodes] });
  }
  private old: { at: number; n: AudioNode[] }[] = [];

  /** Schedule whatever starts in the next moment. Runs from a small timer live, by hand offline. */
  pump() {
    const c = this.c; if (!c || (!this.offline && c.state !== 'running')) return; const now = c.currentTime, until = now + AHEAD, M = this.mood;
    for (const p of this.players) {
      if (now > p.dead) { p.out.disconnect(); continue; } if (p.dead < Infinity) continue;
      if (p.next < now - .05) p.next = now + .1;           // the tab slept; pick the tune up again rather than rushing
      while (p.next < until) {
        const B = composeBar(p.mode, p.place, p.bar++, M.closeness, p.seed), beat = 60 / B.bpm, T = M.tension;
        for (const e of B.ev) {
          const thin = e.l === 'bed' ? 1 - T * .35 : e.l === 'perc' ? 1 - T * 1.4 : 1 - T * 1.2; if (thin <= .05) continue;
          this.y.play(p.out, e.i, Math.max(now, p.next + e.t * beat), e.d * beat, e.m, e.v * thin, e.pan);
        }
        p.next += B.bpb * beat;
      }
    }
    this.players = this.players.filter(p => now <= p.dead);
    this.airs = this.airs.filter(a => { if (now > a.dead) { a.end(); return false; } if (a.dead === Infinity) a.pump(now, until, this.listener !== 'wick'); return true; });
    this.rooms = this.rooms.filter(r => { if (now <= r.dead) return true; r.in.disconnect(); r.conv.disconnect(); r.out.disconnect(); return false; });
    this.old = this.old.filter(o => { if (now <= o.at) return true; for (const n of o.n) n.disconnect(); return false; });
    this.loop.pump(now);
  }
  /** For tests and the settings screen. */
  get stats() { return { voices: this.voices.size, loops: this.loop?.size ?? 0, players: this.players.length, airs: this.airs.length }; }

  private build(c: BaseAudioContext) {
    this.c = c; this.y = new Synth(c); const G = (v: number, to?: AudioNode) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    // Volume sits after the limiter so that turning down never changes the balance.
    this.master = G(this.held ? 0 : this.vol.master, c.destination); const ceil = c.createWaveShaper(), lim = c.createDynamicsCompressor(), post = G(.62, ceil), pre = G(1, lim);
    ceil.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1); const a = Math.abs(x); return Math.sign(x) * (a < .6 ? a : .6 + .34 * Math.tanh((a - .6) / .34)); }); ceil.connect(this.master);
    lim.threshold.value = -11; lim.knee.value = 8; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .22; lim.connect(post);
    const top = c.createBiquadFilter(); top.type = 'highshelf'; top.frequency.value = 5500; top.gain.value = -5; top.connect(pre); this.top = top;          // nothing harsh
    const V = this.vol, music = G(V.music, top), duck = G(1, music), effects = G(V.effects, top), ambience = G(V.ambience, top), wet = G(1); music.connect(G(.32, wet));
    const airTone = c.createBiquadFilter(); airTone.type = 'lowpass'; airTone.frequency.value = 9000; airTone.connect(ambience); const felt = c.createBiquadFilter(); felt.type = 'lowpass'; felt.frequency.value = 520; const fg = G(.55, effects); felt.connect(fg);
    this.bus = { music, duck, effects, ambience, wet, airTone, felt }; this.loop = new Loops(this.y, effects, wet);
    // The murmur under a waking Grumble: a low fifth that sways, and dark air
    this.murmur = G(0, ambience); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(this.murmur);
    for (const [f, a] of [[73.4, .1], [74.1, .08], [110.3, .05]]) { const o = c.createOscillator(); o.setPeriodicWave(this.y.wave('throat')); o.frequency.value = f; o.connect(G(a, lp)); o.start(); }
    const n = c.createBufferSource(); n.buffer = this.y.pink(); n.loop = true; n.connect(G(.32, lp)); n.start();
    this.applyListener(); this.restage(c.currentTime); this.setTension(c.currentTime);
  }
  private applyListener() { const w = this.listener === 'wick', t = this.c!.currentTime; this.bus.airTone.frequency.setTargetAtTime(w ? 420 : 9000, t, .2); this.setTension(t); if (w) this.loop.update([], t); }
  private setTension(t: number) { const M = this.mood, on = M.mode === 'room' || M.mode === 'fog' || M.mode === 'opening'; this.murmur.gain.setTargetAtTime(on && this.listener !== 'wick' ? Math.max(0, Math.min(1, M.tension)) * .34 : 0, t, 1.1); }
  private duck(now: number, to: number, hold: number) {
    const g = this.bus.duck.gain; if (now + hold < this.duckTill) return; this.duckTill = now + hold; g.cancelScheduledValues(now); g.setTargetAtTime(to, now, .05); g.setTargetAtTime(1, now + hold, .55);
  }
  private restage(now: number) {
    const M = this.mood, c = this.c!, d = FADE[M.mode] ?? 2.6;
    for (const p of this.players) if (p.dead === Infinity) { p.out.gain.cancelScheduledValues(now); p.out.gain.setTargetAtTime(0, now, d / 4); p.dead = now + d * 1.7; }
    if (M.mode !== 'off') { const out = c.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(1, now, d / 4); out.connect(this.bus.duck); this.players.push({ out, mode: M.mode, place: M.place, bar: 0, next: now + (this.players.length ? d * .55 : .15), seed: this.seed + M.place * 7, dead: Infinity }); }
    const name = toneFor(M.mode, M.place); if (name !== this.airName) { for (const a of this.airs) if (a.dead === Infinity) a.fade(now, 4); if (name) this.airs.push(new Air(this.y, name, this.bus.airTone, now, this.seed * 3 + M.place)); this.airName = name; }
    const s: Space = M.mode === 'fog' ? 'fog' : M.mode === 'bell' || M.mode === 'epilogue' || M.mode === 'credits' ? 4 : M.mode === 'title' ? 0 : M.mode === 'ride' ? 3 : Math.max(0, Math.min(4, M.place | 0)) as Space, cur = this.rooms.find(r => r.dead === Infinity);
    if (cur?.s !== s) {
      if (cur) { cur.in.gain.cancelScheduledValues(now); cur.in.gain.setTargetAtTime(0, now, .5); cur.dead = now + 6; } const conv = c.createConvolver(), i = c.createGain(), o = c.createGain(); conv.normalize = false; conv.buffer = this.y.impulse(s); o.gain.value = spaceSend(s); i.gain.value = cur ? 0 : 1; if (cur) i.gain.setTargetAtTime(1, now, .35);
      this.bus.wet.connect(i).connect(conv).connect(o).connect(this.top); this.rooms.push({ s, in: i, out: o, conv, dead: Infinity });
    }
    if (M.mode === 'bell' || M.place === 4) this.y.bell();  // cast it before it is needed
  }
}
