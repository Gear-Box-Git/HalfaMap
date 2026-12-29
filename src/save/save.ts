/**
 * Progress on disk. Three slots and, apart from them, settings.
 *
 * Every file starts with a line holding a checksum of the rest. Before a slot is overwritten, the copy there is
 * kept as `.bak`, but only if it is sound; each single write is all-or-nothing in the store itself. So at every
 * instant at least one sound copy exists, whatever moment the power goes.
 */
import { bridge } from '../net/bridge.ts';

export type Slot = 1 | 2 | 3;
export const SLOTS: readonly Slot[] = [1, 2, 3];
export interface Save {
  v: 1; slot: Slot; name?: string; created: number; updated: number;
  next: string;                          // id of the next stop on the journey
  done: string[]; skipped: string[];
  words: number[]; keepsakes: number[];  // phrasebook 1..12, keepsakes 0..14
  swapped: boolean; finished: boolean; runs: number; seconds: number;
  leaned: boolean;                       // the one look since the last campfire has been used
}
/** What came back from a slot, and anything the player should be told. */
export interface Loaded { save: Save | null; state: 'ok' | 'empty' | 'restored' | 'lost' | 'newer'; note?: string }

export const VERSION = 1;
/** `MIGRATE[n]` turns a version n save into version n + 1. */
export const MIGRATE: Record<number, (o: any) => any> = {};

export interface Store { read(name: string): Promise<string | null>; write(name: string, text: string): Promise<boolean>; remove(name: string): Promise<void> }
const browserStore: Store = {
  async read(n) { try { return localStorage.getItem('halfamap/' + n); } catch { return null; } },
  async write(n, t) { try { localStorage.setItem('halfamap/' + n, t); return localStorage.getItem('halfamap/' + n) === t; } catch { return false; } },
  async remove(n) { try { localStorage.removeItem('halfamap/' + n); } catch { /* storage is off */ } },
};
export const defaultStore = (): Store => bridge()?.files ?? browserStore;

// ---- one file -------------------------------------------------------------------------
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
export function crc(s: string): string { let c = ~0; for (const b of new TextEncoder().encode(s)) c = TABLE[(c ^ b) & 255] ^ c >>> 8; return (~c >>> 0).toString(16).padStart(8, '0'); }
const wrap = (o: object) => { const body = JSON.stringify(o); return `halfamap ${crc(body)}\n${body}`; };
/** The object inside, or null if a single character has changed. */
export function unwrap(text: string | null): any {
  const m = text && /^halfamap ([0-9a-f]{8})\n([^]*)$/.exec(text);
  if (!m || crc(m[2]) !== m[1]) return null;
  try { const o = JSON.parse(m[2]); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; }
}

export class Saves {
  private store: Store; private line: Promise<unknown> = Promise.resolve(); private now: () => number;
  /** `updated` of what this window last read or wrote in each slot. Anything else on disk came from another window. */
  private seen = new Map<Slot, number>();
  constructor(store: Store = defaultStore(), now: () => number = Date.now) { this.store = store; this.now = now; }
  /** One thing at a time, in the order asked. */
  private turn<T>(f: () => Promise<T>): Promise<T> { const p = this.line.then(f, f); this.line = p.catch(() => {}); return p; }

  fresh(slot: Slot, first: string, name?: string): Save {
    return clean({ v: 1, slot, name, created: this.now(), updated: this.now(), next: first, done: [], skipped: [], words: [], keepsakes: [], swapped: false, finished: false, runs: 0, seconds: 0, leaned: false }, slot)!;
  }
  load(slot: Slot): Promise<Loaded> {
    return this.turn(async () => {
      const main = await this.store.read('slot' + slot), bak = await this.store.read(`slot${slot}.bak`);
      const a = open(main, slot), b = open(bak, slot);
      if (a && a !== 'newer') this.seen.set(slot, a.updated); else this.seen.delete(slot);
      if (a === 'newer' || a === null && b === 'newer') return { save: null, state: 'newer', note: 'This journey was saved by a newer version of the game. Update to continue it. Nothing has been changed.' };
      if (a) return { save: a, state: 'ok' };
      if (b && b !== 'newer') return { save: b, state: 'restored', note: 'The last save was damaged, so this is the one before it. At most a room or so is missing.' };
      if (main === null && bak === null) return { save: null, state: 'empty' };
      return { save: null, state: 'lost', note: 'Both copies of this save are damaged and could not be read.' };
    });
  }
  async list(): Promise<Loaded[]> { return Promise.all(SLOTS.map(s => this.load(s))); }
  /**
   * Resolves false if it could not be written; the earlier copy is then still there. If another window has saved the
   * same journey since, both are kept in one; if it has put a different journey here, that one is left alone.
   */
  save(s: Save): Promise<boolean> {
    const o = clean({ ...s, updated: this.now() }, s.slot);                // taken now, whatever happens to `s` while we wait
    return this.turn(async () => {
      if (!o) return false;
      const there = open(await this.store.read('slot' + s.slot), s.slot); if (there === 'newer') return false;
      const clash = there && there.updated !== this.seen.get(s.slot); if (clash && there.created !== o.created) return false;
      const all = clash ? both(o, there) : o, ok = await this.keep('slot' + s.slot, wrap(all), t => !!open(t, s.slot)); if (!ok) return false;
      this.seen.set(s.slot, o.updated);
      if (clash) {                                                         // this window knows it too now, or its next save would forget it again
        s.done = [...new Set([...s.done, ...all.done])]; s.skipped = [...new Set([...s.skipped, ...all.skipped])].filter(x => !s.done.includes(x));
        s.words = [...new Set([...s.words, ...all.words])]; s.keepsakes = [...new Set([...s.keepsakes, ...all.keepsakes])]; s.finished ||= all.finished;
      }
      return true;
    });
  }
  /** Settles when everything asked for so far has been done. The desktop shell waits for this before the window goes. */
  idle(): Promise<void> { return this.turn(async () => {}); }
  remove(slot: Slot): Promise<void> { return this.turn(async () => { for (const x of ['', '.bak', '.broken']) await this.store.remove(`slot${slot}${x}`); }); }

  /** Settings are the page's own shape: anything missing or of the wrong type comes from `defaults`. */
  settings<T extends object>(defaults: T): Promise<T> {
    return this.turn(async () => {
      const o = unwrap(await this.store.read('settings')) ?? unwrap(await this.store.read('settings.bak')) ?? {}, out: any = structuredClone(defaults);
      for (const k in defaults) if (Object.hasOwn(o, k) && typeof o[k] === typeof defaults[k] && Array.isArray(o[k]) === Array.isArray(defaults[k]) && (o[k] === null) === (defaults[k] === null)) out[k] = o[k];
      return out;
    });
  }
  saveSettings(o: object): Promise<boolean> { const t = wrap(o); return this.turn(() => this.keep('settings', t, x => !!unwrap(x))); }

  private async keep(name: string, text: string, sound: (t: string) => boolean): Promise<boolean> {
    const was = await this.store.read(name);
    if (was !== null && was !== text) {
      if (sound(was)) { if (!await this.store.write(name + '.bak', was)) return false; }
      else await this.store.write(name + '.broken', was);                  // never throw away something a person could mend
    }
    return this.store.write(name, text);
  }

  /** A slot as text to keep somewhere else or send to a friend. */
  export(s: Save): string { const b = new TextEncoder().encode(JSON.stringify(s)); const t = btoa(String.fromCharCode(...b)); return `HALFAMAP1 ${t} ${crc(t)}`; }
  /** Reads exported text into a slot without saving it. Null if it is not whole. */
  import(text: string, slot: Slot): Save | null {
    const m = /HALFAMAP1([A-Za-z0-9+/]+=*)([0-9a-f]{8})$/.exec(String(text).slice(0, 200000).replace(/\s+/g, ''));
    if (!m || crc(m[1]) !== m[2]) return null;
    try { const s = migrate(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0))))); return s === 'newer' ? null : clean(s, slot); } catch { return null; }
  }
}

// ---- shape ----------------------------------------------------------------------------
/** Two copies of one journey as one: everything either has done, carrying on from whichever got further. */
function both(mine: Save, theirs: Save): Save {
  const done = [...new Set([...mine.done, ...theirs.done])], far = (s: Save) => s.runs * 1000 + s.done.length + s.skipped.length, ahead = far(theirs) > far(mine) ? theirs : mine;
  return clean({ ...ahead, updated: mine.updated, done, skipped: [...mine.skipped, ...theirs.skipped].filter(x => !done.includes(x)), words: [...mine.words, ...theirs.words], keepsakes: [...mine.keepsakes, ...theirs.keepsakes], finished: mine.finished || theirs.finished, seconds: Math.max(mine.seconds, theirs.seconds) }, mine.slot)!;
}
function open(text: string | null, slot: Slot): Save | 'newer' | null { const o = migrate(unwrap(text)); return o === 'newer' ? o : clean(o, slot); }
export function migrate(o: any, steps = MIGRATE, to = VERSION): any {
  if (!o || typeof o !== 'object' || !Number.isInteger(o.v)) return null;
  if (o.v > to) return 'newer';
  while (o.v < to) { const f = steps[o.v]; if (!f) return null; const v = o.v + 1; o = { ...f(o), v }; }
  return o;
}
const id = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{1,40}$/.test(x);
const ids = (a: unknown) => Array.isArray(a) ? [...new Set(a.filter(id))].slice(0, 200) : [];
const ints = (a: unknown, lo: number, hi: number) => Array.isArray(a) ? [...new Set(a.filter(x => Number.isInteger(x) && x >= lo && x <= hi))].sort((a, b) => a - b) : [];
const count = (x: unknown, most = 1e15) => typeof x === 'number' && x >= 0 ? Math.min(most, x) : 0;
/** Also the way to accept a save sent by the other player. Null if it is not one. */
export function clean(o: any, slot: Slot): Save | null {
  if (!o || typeof o !== 'object' || o.v !== 1 || !id(o.next)) return null;
  const name = typeof o.name === 'string' ? [...o.name.replace(/[\p{C}<>]/gu, '')].slice(0, 24).join('').trim() : '';
  return {
    v: 1, slot, ...(name && { name }), created: count(o.created), updated: count(o.updated), next: o.next, done: ids(o.done), skipped: ids(o.skipped),
    words: ints(o.words, 1, 12), keepsakes: ints(o.keepsakes, 0, 14), swapped: o.swapped === true, finished: o.finished === true, runs: Math.floor(count(o.runs, 1e6)), seconds: count(o.seconds, 1e9), leaned: o.leaned === true,
  };
}
