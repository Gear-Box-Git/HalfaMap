/** The game checking its own connections and saves for real. The desktop smoke test calls this if the page offers it as `window.__selftest`. */
import { roomById, ROOMS } from '../rooms/index.ts';
import { NO_INPUT, type RoomDef, type Variant } from '../core/types.ts';
import { Saves } from '../save/save.ts';
import { bridge } from './bridge.ts';
import { host, join, manualAccept, manualAnswer, manualOffer } from './connect.ts';
import { GuestSync, HostSync } from './sync.ts';
import type { Link } from './link.ts';

const nap = (ms: number) => new Promise(r => setTimeout(r, ms));
const until = async (f: () => unknown, what: string) => { for (let n = 0; !f(); n++) { if (n > 500) throw new Error(what + ' took too long'); await nap(16); } };
/** Some rooms rule out some combinations of clues. */
export function someVariant(r: RoomDef): Variant {
  for (let p = 0; p < r.variants[0]; p++) for (let w = 0; w < r.variants[1]; w++) if (!r.valid || r.valid({ p, w })) return { p, w };
  throw new Error('no way to set up ' + r.id);
}
/** Two copies in one page walk about in the first room and must agree. */
async function walk(a: Link, b: Link): Promise<{ kind: string; rtt: number }> {
  const h = new HostSync(roomById), g = new GuestSync(roomById), room = ROOMS[0]; let problem = ''; h.onProblem = g.onProblem = m => problem = m;
  h.attach(a); g.attach(b); h.start({ roomId: room.id, variant: someVariant(room), options: {}, host: 'pom' }); await until(() => g.playing && h.playing, 'starting');
  const x = h.game!.s.wick.x; for (let i = 0; i < 90; i++) { h.tick({ ...NO_INPUT }); g.tick({ ...NO_INPUT, mx: i < 40 ? 1 : 0 }); await nap(16); }
  for (let i = 0; i < 40; i++) { h.tick({ ...NO_INPUT }); g.tick({ ...NO_INPUT }); await nap(16); }
  const d = Math.abs(h.game!.s.wick.x - g.game!.s.wick.x), moved = h.game!.s.wick.x - x, r = { kind: a.kind, rtt: Math.round(b.rtt) };
  h.close(); g.close(); if (problem || d > .05 || moved < 1) throw new Error(problem || `disagree by ${d}, moved ${moved}`); return r;
}
export async function byHand(wait = 0) {
  const o = await manualOffer(), a = await manualAnswer(o.text); if (wait) await nap(wait);
  const h = await manualAccept(o, a.text); return { sizes: [o.text.length, a.text.length], ...await walk(h, await a.link) };
}
export async function byLan() {
  const h = await host({ net: false }).catch(e => { if (/not on a network/.test(e.message)) return null; throw e; }); if (!h) return 'skipped: no network here';
  try { const c = h.lanChoices[0].code; let l: Link | null = null; h.onGuest = x => l = x; const g = await join(c); await until(() => l, 'guest'); const r = await walk(l!, g); l = null; const again = await join(c); await until(() => l, 'return'); again.close(); return r; } finally { h.close(); }
}
export async function bySave() {
  const s = new Saves(), was = (await s.load(3)).state; if (was !== 'empty') return 'skipped: slot in use'; const v = { ...s.fresh(3, 'intro', 'Self test'), done: ['a'] };
  try { if (!await s.save(v) || !await s.save(v) || (await s.load(3)).save?.name !== 'Self test') throw new Error('save did not come back'); return 'ok'; } finally { await s.remove(3); }
}
export async function selftest() {
  const r: any = { ok: true };
  for (const [k, f] of Object.entries({ save: bySave, ...(bridge() && { lan: byLan }), webrtc: () => byHand() })) try { r[k] = await f(); } catch (e) { r[k] = String((e as Error).message); r.ok = false; }
  return r;
}
