/** Sounds for the drawn story, by cue name. Unknown names fall back on keywords, then on a small gesture of their own. */
import { playFx, type Kit } from './effects.ts';
import type { Synth } from './synth.ts';
import { UNITED, degree } from './theory.ts';

export interface Cued { len: number; music: boolean; far?: boolean; duck: number }
type Line = [at: number, midi: number, dur: number, vel: number][];
export function playCue(k: Kit, y: Synth, n: string): Cued {
  const say = (i: Parameters<Synth['play']>[1], l: Line) => { for (const [t, m, d, v] of l) y.play(k.out, i, k.t + t, d, m, v, i === 'horn' ? -.2 : i === 'celesta' ? .2 : 0); };
  const fx = (t: string, v?: number, s?: string): Cued => { playFx(k, t, v, s); return { len: 2, music: false, duck: .8 }; }, tune = (len: number): Cued => ({ len, music: true, duck: len * .6 }), has = (...w: string[]) => w.some(x => n.includes(x));
  const bell = (a: number, far = false): Cued => { k.great(a); if (!far) k.skin(a * .35, .6); return { len: 17, music: false, far, duck: far ? .5 : 2 }; };
  // the great bell, told in the story
  if (has('bell', 'toll')) {
    if (has('crack', 'stop', 'break')) { k.great(.5, .943); k.tone({ f: 155, f2: 151, d: .8, a: .1, w: 'throat', to: k.filter('lowpass', 700) }); k.air({ f: 900, q: 2, d: .08, a: .3 }); const g = k.out as GainNode; g.gain.setValueAtTime(1, k.t + 1.1); g.gain.setTargetAtTime(0, k.t + 1.1, .4); return { len: 17, music: false, duck: 1.5 }; }
    return has('far') ? bell(.3, true) : has('soft') ? bell(.24) : bell(.55);
  }
  if (n.startsWith('note-')) return fx(n);
  if (n === 'blink' || n === 'wick-blink') { say('celesta', [[0, 86, .4, .55]]); return { len: 3, music: false, duck: .4 }; }
  if (n === 'wick-flicker') { say('celesta', [[0, 81, .1, .3], [.13, 81, .1, .2], [.38, 81, .2, .35]]); return { len: 3, music: false, duck: .4 }; }
  if (n === 'wick-startle') { k.air({ f: 900, f2: 1700, d: .18, a: .2 }); k.hit('celesta', 88, .3); k.hit('celesta', 83, .25, .08); return { len: 3, music: false, duck: .4 }; }
  if (n === 'pom-hum') return fx('voice', 0); if (n === 'pom-call') return { ...fx('voice', 1), far: true }; if (n === 'pom-hop') return fx('hop', 0, 'pom');
  if (n === 'velu-laugh' || n === 'cheer') { [0, .13, .3, .5].forEach((a, j) => [0, 1, 2, 3].forEach(i => k.tone({ at: a + i * .11, f: 330 + j * 70 + (i % 2) * 60, f2: 400 + j * 70 - i * 10, d: .09, a: .06, w: 'small' }))); if (n === 'cheer') { [62, 69, 74, 78].forEach((m, i) => k.hit('pluck', m, .3, .1 + i * .08)); k.tone({ f: 294, f2: 440, d: .8, a: .09, w: 'horn', atk: .1 }); } return { len: 3, music: false, duck: .8 }; }
  if (n === 'velu-call') { [[0, 220, 330], [.7, 247, 294], [1.5, 196, 294]].forEach(([at, f, f2]) => k.tone({ at, f, f2, f3: f, d: .8, a: .13, w: 'horn', atk: .1 })); return { len: 4, music: false, far: true, duck: 1 }; }
  if (n === 'little-laugh') return fx('giggle'); if (n === 'footsteps') { for (let i = 0; i < 6; i++) { k.air({ at: i * .3, f: 330, q: .9, d: .07, a: .2 }); if (i % 2) k.hit('marimba', 81, .03, i * .3 + .12); } return { len: 3, music: false, duck: .5 }; }
  if (n === 'wind') return fx('gust'); if (n === 'fog') { k.air({ f: 200, f2: 320, q: .6, d: 3, a: .5, atk: 1.4 }); return { len: 5, music: false, duck: 1 }; }
  if (has('grumble', 'snore', 'yawn')) return fx(has('sigh', 'sleep', 'settle') ? 'settle' : has('purr', 'happy') ? 'purr' : has('wake') ? 'wake' : has('snore') ? 'snore' : has('yawn') ? 'yawn' : 'stir');
  // little tunes
  if (n === 'hello') { say('horn', [[0, 62, 1.6, .4], [0, 69, 1.6, .36]]); say('celesta', [[.2, 81, .3, .4], [.45, 86, 1, .45]]); return tune(4); }
  if (n === 'line') { k.air({ f: 500, f2: 1300, q: .7, d: 1.4, a: .16, atk: .5 }); say('kalimba', [[0, 81, .4, .4], [.35, 76, .4, .4], [.7, 74, .4, .4], [1.05, 69, .4, .4], [1.4, 62, 1, .5]]); return tune(4); }
  if (n === 'supper') { say('pluck', [[0, 62, .5, .5], [.3, 66, .5, .45], [.6, 69, .5, .45], [.9, 74, 1, .5]]); k.hit('marimba', 74, .2, 1.25); k.hit('marimba', 76, .16, 1.4); return tune(4); }
  if (n.includes('theme')) {                               // the first two bars of the tune, then its last two: a promise
    const b = .75, v = n.includes('soft') ? .4 : .56; [0, 1, 6, 7].forEach((bar, i) => { const U = UNITED[bar], at = i * 4 * b, D = (d: number) => degree('ionian', d); say('pad', U.chord.map(d => [at, D(d - 7), 4 * b, v * .7])); say('horn', U.pom.map(([t, d, l]) => [at + t * b, D(d), l * b, v])); say('celesta', U.wick.map(([t, d, l]) => [at + t * b, D(d), l * b, v * .85])); }); return tune(15);
  }
  if (has('join', 'friend', 'together', 'meet', 'warm', 'hug', 'lean', 'understand', 'end')) { say('horn', [[0, 62, .5, .5], [.5, 69, .5, .5], [1, 74, 2, .5]]); say('celesta', [[1.25, 81, .3, .5], [1.5, 81, .3, .5], [1.75, 86, 1.4, .55]]); say('pad', [[0, 50, 3, .5], [0, 57, 3, .45], [0, 66, 3, .35]]); return tune(6); }
  if (has('sleep', 'dark', 'sad', 'alone', 'lost', 'part')) { say('horn', [[0, 74, .7, .45], [.8, 70, .7, .42], [1.6, 69, 2, .4]]); say('pad', [[0, 50, 3, .4], [0, 57, 3, .35]]); return tune(6); }
  if (has('page', 'turn', 'next', 'swap', 'map', 'paper')) { k.air({ f: 900, f2: 1700, q: .7, d: .3, a: .2, atk: .08 }); say('kalimba', [[.12, 69, .5, .4], [.26, 74, .5, .4]]); return tune(3); }
  if (has('pom')) { say('horn', [[0, 62, .5, .55], [.55, 69, .5, .55], [1.1, 76, 1.4, .55]]); return tune(5); }
  if (has('wick', 'lantern', 'light')) { say('celesta', [[0, 81, .3, .6], [.25, 81, .3, .6], [.5, 86, 1, .65]]); return tune(4); }
  let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const S = [62, 64, 69, 74, 76, 81]; say('kalimba', [[0, S[h % 6], .5, .5], [.18, S[(h >>> 3) % 6], .5, .45], [.36, S[(h >>> 6) % 6], .8, .45]]); return tune(3);
}
