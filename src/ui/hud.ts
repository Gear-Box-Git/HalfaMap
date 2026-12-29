/** Small things around the edge of the picture: voice, note, beam, lean in, captions, hints, controls. */
import type { Game } from '../core/game.ts';
import type { Who } from '../core/types.ts';
import { canvas } from '../render/base.ts';
import { WORDS, wordIcon, drawWord } from '../render/words.ts';
import type { Line } from './legend.ts';
import { h } from './menu.ts';

/** A keycap or two beside something in the picture, in page pixels. */
export interface Badge { caps: string[]; text: string; x: number; y: number }
export interface HudInfo {
  game: Game; show: 'both' | Who; words: number[]; wheels: Partial<Record<Who, { open: boolean; at: number }>>;
  keys: Partial<Record<Who, Line[]>>; badges: Partial<Record<Who, Badge | null>>; captions: boolean; hints: boolean;
  /** Keycaps that stop a shout, for whoever sings, and that lean in, for everyone who must. */
  hushCaps: string[]; leanCaps: string[];
  /** Alone: who is being steered, and what the other one still has hold of. */
  active?: Who; holding?: string;
}
export function wordChip(w: number, size = 34): HTMLElement { const r = 2, [el, c] = canvas(size * r, size * r); el.style.width = el.style.height = size + 'px'; wordIcon(c, w, size * r / 2, size * r / 2, size * r * .4, '#f6efdc'); el.setAttribute('aria-hidden', 'true'); return el; }
export function wordCard(w: number, side: Who, px = 46): HTMLElement { const [el, c] = canvas(px * 3.2 * 2, px * 1.7 * 2); c.scale(px * 2, px * 2); drawWord(c, w, 1.6, .7, 1, side); el.style.width = px * 3.2 + 'px'; el.style.height = px * 1.7 + 'px'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', `${WORDS[w]?.name}, ${side === 'pom' ? 'sung' : 'blinked'}`); return el; }
export const keycaps = (caps: string[]) => caps.map(c => { const k = h('kbd', SPECK[c] ? 'speck' : '', c); if (SPECK[c]) k.setAttribute('aria-label', SPECK[c]); return k; });
/** Keys printed with a mark too small to tell apart unless it is drawn large. */
const SPECK: Record<string, string> = { '.': 'dot', ',': 'comma', ';': 'semicolon', "'": 'quote mark', '`': 'backtick' };

const CALL = .28, SHOUT = .85, CAPTION = 3.6, STUCK = 25;      // seconds without a step forward before leaning in is offered: it is for when talking has not been enough
class Half {
  el: HTMLElement; chips: HTMLElement[]; caps: HTMLElement; hint: HTMLElement; keys: HTMLElement; wheel: HTMLElement; badge: HTMLElement; note1: HTMLElement;
  private lines: { text: string; n: number; t: number }[] = []; private was: Record<string, string> = {};
  readonly who: Who; private note = 0; private noteT = 0; private voice = -1; private voiceT = 0;
  constructor(who: Who) {
    this.who = who; const mk = (s: string) => h('span', 'chip', s);
    this.chips = who === 'pom' ? ['Hum', 'Call', 'Shout', '♪ sing'].map(mk) : ['Beam', 'Blink'].map(mk);
    this.caps = h('div', 'caps'); this.caps.setAttribute('role', 'log'); this.caps.setAttribute('aria-label', 'Sounds'); this.hint = h('div', 'hint'); this.hint.setAttribute('role', 'status');
    this.keys = h('div', 'keys'); this.wheel = h('div', 'wheel'); this.badge = h('div', 'badge'); this.note1 = h('div', 'aside');
    this.el = h('div', 'half ' + who, h('div', 'chips', ...this.chips), this.note1, this.wheel, this.hint, this.badge, h('div', 'foot', this.caps, this.keys));
  }
  set(k: string, v: string, f: () => void) { if (this.was[k] !== v) { this.was[k] = v; f(); } }
  heard(t: string, v: number | undefined) { if (t === 'note') { this.note = v ?? 0; this.noteT = 1.2; } else if (t === 'voice') { this.voice = v ?? 0; this.voiceT = .9; } }
  caption(text: string) { const o = this.lines.find(l => l.text === text); if (o) { o.t = CAPTION; o.n++; } else { this.lines.push({ text, n: 1, t: CAPTION }); if (this.lines.length > 3) this.lines.shift(); } }
  forget() { this.lines = []; this.noteT = this.voiceT = 0; }
  frame(i: HudInfo, dt: number) {
    const s = i.game.s, a = s[this.who], fog = i.game.def.mode === 'fog', charging = this.who === 'pom' && a.charge > 0 && !fog;
    this.noteT -= dt; this.voiceT -= dt; for (const l of this.lines) l.t -= dt; this.lines = this.lines.filter(l => l.t > 0);
    if (this.who === 'pom') {
      const lv = charging ? (a.charge < CALL ? 0 : a.charge < SHOUT ? 1 : 2) : this.voiceT > 0 ? this.voice : -1;
      const nt = a.acting > 0 ? (fog ? s.vars.fogNote ?? 2 : a.aim < -.5 ? 3 : a.aim > .5 ? 1 : 2) : this.noteT > 0 ? this.note : 0;
      // the next loudness fills up while the button is held, so nobody shouts by surprise
      const next = charging && lv < 2 ? Math.round((lv ? (a.charge - CALL) / (SHOUT - CALL) : a.charge / CALL) * 12) / 12 : 0;
      this.set('chips', [lv, nt, fog].join(), () => { this.chips.forEach((c, k) => { c.classList.toggle('on', k === lv || k === 3 && nt > 0); c.hidden = fog && (k === 1 || k === 2); }); this.chips[3].textContent = '♪ ' + (['', 'low', 'mid', 'high'][nt] || 'sing'); });
      this.set('fill', lv + ':' + next, () => this.chips.forEach((c, k) => c.style.setProperty('--fill', k === lv + 1 && k < 3 ? next * 100 + '%' : '0%')));
    } else { const b = s.beam.length > 0, q = a.acting > 0; this.set('chips', [b, q, a.acting > .32].join(), () => { this.chips[0].classList.toggle('on', b); this.chips[1].classList.toggle('on', q); this.chips[1].textContent = q ? (a.acting > .32 ? 'Long' : 'Short') : 'Blink'; }); }
    const aside = charging && a.charge >= CALL ? 'hush' : i.holding && i.active && i.active !== this.who ? i.holding : '';
    this.set('aside', aside, () => { this.note1.classList.toggle('on', !!aside); this.note1.replaceChildren(...(aside === 'hush' ? [...keycaps(i.hushCaps), ' never mind'] : aside ? [aside] : [])); });
    const cap = i.captions ? this.lines.map(l => l.text + (l.n > 1 ? ' ×' + l.n : '')).join('\n') : ''; this.set('caps', cap, () => this.caps.replaceChildren(...cap.split('\n').filter(Boolean).map(t => h('span', '', t))));
    const idle = (s.tick - s.progress) / 60, tier = !i.hints || i.game.o.solo && i.active && i.active !== this.who || s.solved ? -1 : idle > 230 ? 2 : idle > 160 ? 1 : idle > 90 ? 0 : -1, fresh = tier >= 0 && idle - (90 + tier * 70) < 25;
    this.set('hint', fresh ? tier + i.game.def.id + i.game.hints[tier as 0 | 1 | 2][this.who] : '', () => { if (fresh) this.hint.textContent = i.game.hints[tier as 0 | 1 | 2][this.who]; this.hint.classList.toggle('on', fresh); });
    const ks = i.keys[this.who] ?? []; this.set('keys', ks.map(k => k.caps + k.text).join('|'), () => this.keys.replaceChildren(...ks.map(k => h('span', '', ...keycaps(k.caps), ' ' + k.text))));
    const w = i.wheels[this.who]; this.set('wheel', w?.open ? i.words.join() + ':' + w.at : '', () => { this.wheel.classList.toggle('on', !!w?.open); this.wheel.replaceChildren(...(w?.open ? i.words.map((n, k) => { const e = h('span', k === w.at ? 'on' : '', wordChip(n, 26), k === w.at ? h('b', '', WORDS[n]!.name) : null); return e; }) : [])); });
    const b = i.badges[this.who] ?? null; this.set('badge', b ? b.caps + b.text : '', () => { this.badge.classList.toggle('on', !!b); if (b) this.badge.replaceChildren(...keycaps(b.caps), b.text); });
    if (b) this.badge.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) translate(-50%,-100%)`;
  }
}
export class Hud {
  readonly el: HTMLElement; private pom = new Half('pom'); private wick = new Half('wick'); private lean = h('div', 'lean'); private toast = h('div', 'toast'); private toastT = 0; private was = ''; private leanWas = '';
  constructor(root: HTMLElement) { this.toast.setAttribute('role', 'status'); this.el = h('div', 'hud', this.pom.el, this.wick.el, this.lean, this.toast); root.append(this.el); }
  say(...c: (Node | string)[]) { this.toast.replaceChildren(...c); this.toast.classList.add('on'); this.toastT = 4.6; }
  /** Keep what is being said up for longer. */
  linger(sec: number) { this.toastT = sec; }
  heard(t: string, v: number | undefined, text: string | null) { this.pom.heard(t, v); if (text) this.pom.caption(text); }
  /** A new room: nothing left over from the last one. */
  fresh() { this.pom.forget(); this.wick.forget(); }
  visible(on: boolean) { this.el.classList.toggle('off', !on); }
  frame(i: HudInfo | null, dt: number) {
    if ((this.toastT -= dt) <= 0) this.toast.classList.remove('on');
    if (!i) return;
    const s = i.game.s, fog = i.game.def.mode === 'fog', open = i.game.def.mode === 'open' || !!s.vars.joined, k = [i.show, fog, open, i.active].join();
    if (k !== this.was) { this.was = k; this.el.className = `hud show-${i.show} ${fog ? 'fog' : ''} ${open ? 'joined' : ''} ${i.active ? 'solo act-' + i.active : ''}`; }
    this.pom.frame(i, dt); this.wick.frame(i, dt);
    const near = Math.abs(s.pom.x - s.wick.x) < 1.6 && Math.abs(s.pom.y - s.wick.y) < 1 && s.tick - s.progress > STUCK * 60, l = fog || open ? '' : s.lean > 0 ? 'now' + Math.ceil(s.lean) : s.leanLeft > 0 ? near ? 'near' : 'have' : 'none', sig = l + i.leanCaps;
    if (sig !== this.leanWas) { this.leanWas = sig; this.lean.className = 'lean ' + l.replace(/\d/, ''); this.lean.replaceChildren(...(l.startsWith('now') ? [l.slice(3)] : l === 'near' ? i.leanCaps.length ? [`Lean in to see both halves: ${i.active ? 'hold' : 'both hold'} `, ...keycaps(i.leanCaps)] : ['Lean in'] : [])); }
  }
}
