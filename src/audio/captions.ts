/**
 * Short captions for Pom's half, for playing without sound. They say what is heard and never mention colour,
 * which would hand Pom something only Wick can know. null means not worth a line.
 */
import { WORDS } from '../render/words.ts';

const N = ['', 'low', 'middle', 'high'];
const FIXED: Record<string, string | null> = {
  land: null, hop: null, step: null, blink: null, glow: null, exit: null, lean: null, poof: null, sparkle: null,
  creak: 'something creaks', click: 'click', clack: 'clack', tick: 'tick', scrape: 'stone scrapes', thud: 'a heavy thud', open: 'something slides open', close: 'something slides shut', unsure: 'an unsure wobble', solved: 'everything chimes together',
  keepsake: 'a keepsake chimes', crunch: 'crunch', boom: 'a hollow boom', crack: 'something cracks', stir: 'the Grumble stirs', wake: 'the Grumble snorts awake', settle: 'the Grumble settles back to sleep', caught: 'the Grumble huffs, and you scurry back', home: 'you both walk back to the start', yawn: 'a very large yawn',
  chime: 'a small chime', splash: 'splash', whoosh: 'something swoops past', gust: 'a gust blows', pop: 'pop', rustle: 'a soft rustle', ring: 'something rings', bell: 'the great bell rings', drip: 'drip', squeak: 'squeak', purr: 'a deep purr', giggle: 'giggling', hiccup: 'hiccup', tok: 'tok', boing: 'boing', sting: null, buzz: 'buzzing', chirr: 'a chirring hiccup', crackle: 'crackling', exhale: 'a long breath out', rattle: 'a rattle',
};
/** Pitched things: "low pipe" and so on. */
const PITCHED: Record<string, string> = { note: 'note', pipe: 'pipe', frog: 'croak', croak: 'croak', pup: 'pup hum', pane: 'glass note', pod: 'pod hum', lily: 'lily hum', shell: 'shell note', sigh: 'sigh', hum: 'hum', reed: 'reed note', squeak: 'squeak', tone: 'note', chime: 'chime', ring: 'ring', bowl: 'bowl note' };
export function captionFor(t: string, v?: number, s?: string): string | null {
  const m = /^(.+)-(low|mid|high)$/.exec(t); if (m) { v = m[2] === 'low' ? 1 : m[2] === 'mid' ? 2 : 3; t = m[1]; }
  if (t === 'voice') return v === 2 ? 'Pom shouts' : v === 1 ? 'Pom calls' : null;
  if (t === 'say') return s === 'wick' || !WORDS[v ?? 0] ? null : `Pom sings “${WORDS[v ?? 0]!.name}”`;
  if (t === 'knock') return v === 0 ? 'a solid knock' : v === 2 ? 'a hollow knock, and breathing' : 'a hollow knock';
  if (t === 'snore') return v === 0 ? 'a short snort' : 'a long deep snore';
  if (t === 'inhale') return v === 0 ? 'a thin breath in' : 'a deep breath in';
  if (t in PITCHED && (v === 1 || v === 2 || v === 3)) return `${N[v]} ${PITCHED[t]}`;
  return FIXED[t] ?? null;
}
