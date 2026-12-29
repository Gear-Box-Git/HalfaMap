/** Small things around the edge of the picture: voice, note, beam, lean in, captions, hints, controls. */
import type { Game } from '../core/game.ts';
import type { Who } from '../core/types.ts';
import { canvas } from '../render/base.ts';
import { WORDS, wordIcon, drawWord } from '../render/words.ts';
import { h } from './menu.ts';

export interface HudInfo { game: Game; show: 'both' | Who; words: number[]; wheels: Partial<Record<Who, { open: boolean; at: number }>>; keys: Partial<Record<Who, [string, string][]>>; showKeys: boolean; captions: boolean; active?: Who; holding?: boolean; hints: boolean }
export function wordChip(w: number, size = 34): HTMLElement { const r = 2, [el, c] = canvas(size * r, size * r); el.style.width = el.style.height = size + 'px'; wordIcon(c, w, size * r / 2, size * r / 2, size * r * .4, '#f6efdc'); el.setAttribute('aria-hidden', 'true'); return el; }
export function wordCard(w: number, side: Who, px = 46): HTMLElement { const [el, c] = canvas(px * 3.2 * 2, px * 1.7 * 2); c.scale(px * 2, px * 2); drawWord(c, w, 1.6, .7, 1, side); el.style.width = px * 3.2 + 'px'; el.style.height = px * 1.7 + 'px'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', `${WORDS[w]?.name}, ${side === 'pom' ? 'sung' : 'blinked'}`); return el; }

class Half {
  el: HTMLElement; chips: HTMLElement[]; caps: HTMLElement; hint: HTMLElement; keys: HTMLElement; wheel: HTMLElement; private lines: { text: string; n: number; t: number }[] = []; private was: Record<string, string> = {};
  readonly who: Who; private note = 0; private noteT = 0; private voice = -1; private voiceT = 0;
  constructor(who: Who) {
    this.who = who; const mk = (s: string) => h('span', 'chip', s);
    this.chips = who === 'pom' ? ['Hum', 'Call', 'Shout', '♪'].map(mk) : ['Beam', 'Blink'].map(mk);
    this.caps = h('div', 'caps'); this.caps.setAttribute('aria-live', 'polite'); this.hint = h('div', 'hint'); this.keys = h('div', 'keys'); this.wheel = h('div', 'wheel');
    this.el = h('div', 'half ' + who, h('div', 'chips', ...this.chips), this.wheel, this.hint, h('div', 'foot', this.caps, this.keys));
  }
  set(k: string, v: string, f: () => void) { if (this.was[k] !== v) { this.was[k] = v; f(); } }
  heard(t: string, v: number | undefined) { if (t === 'note') { this.note = v ?? 0; this.noteT = 1.2; } else if (t === 'voice') { this.voice = v ?? 0; this.voiceT = .9; } }
  caption(text: string) { const o = this.lines.find(l => l.text === text); if (o) { o.t = 2.6; o.n++; } else { this.lines.push({ text, n: 1, t: 2.6 }); if (this.lines.length > 3) this.lines.shift(); } }
  frame(i: HudInfo, dt: number) {
    const s = i.game.s, a = s[this.who];
    this.noteT -= dt; this.voiceT -= dt; for (const l of this.lines) l.t -= dt; this.lines = this.lines.filter(l => l.t > 0);
    if (this.who === 'pom') {
      const lv = a.charge > 0 ? (a.charge < .28 ? 0 : a.charge < .85 ? 1 : 2) : this.voiceT > 0 ? this.voice : -1, fog = i.game.def.mode === 'fog';
      const nt = a.acting > 0 ? (a.aim < -.5 ? 3 : a.aim > .5 ? 1 : 2) : this.noteT > 0 ? this.note : 0;
      this.set('chips', [lv, nt, fog].join(), () => { this.chips.forEach((c, k) => { c.classList.toggle('on', k === lv || k === 3 && nt > 0); c.hidden = fog && (k === 1 || k === 2); }); this.chips[3].textContent = '♪ ' + (['', 'low', 'mid', 'high'][nt] || 'sing'); });
    } else { const b = s.beam.length > 0, q = a.acting > 0; this.set('chips', [b, q, a.acting > .32].join(), () => { this.chips[0].classList.toggle('on', b); this.chips[1].classList.toggle('on', q); this.chips[1].textContent = q ? (a.acting > .32 ? 'Long' : 'Short') : 'Blink'; }); }
    const cap = i.captions ? this.lines.map(l => l.text + (l.n > 1 ? ' ×' + l.n : '')).join('\n') : ''; this.set('caps', cap, () => this.caps.replaceChildren(...cap.split('\n').filter(Boolean).map(t => h('span', '', t))));
    const idle = (s.tick - s.progress) / 60, tier = !i.hints || i.game.o.solo && i.active !== this.who || s.solved ? -1 : idle > 230 ? 2 : idle > 160 ? 1 : idle > 90 ? 0 : -1, fresh = tier >= 0 && idle - (90 + tier * 70) < 25;
    this.set('hint', fresh ? tier + i.game.def.id : '', () => { this.hint.textContent = fresh ? i.game.def.hints[tier as 0 | 1 | 2][this.who] : ''; this.hint.classList.toggle('on', fresh); });
    const ks = i.showKeys ? i.keys[this.who] ?? [] : []; this.set('keys', ks.flat().join('|'), () => this.keys.replaceChildren(...ks.map(([k, d]) => h('span', '', h('kbd', '', k), ' ' + d))));
    const w = i.wheels[this.who]; this.set('wheel', w?.open ? i.words.join() + ':' + w.at : '', () => { this.wheel.classList.toggle('on', !!w?.open); this.wheel.replaceChildren(...(w?.open ? i.words.map((n, k) => { const e = h('span', k === w.at ? 'on' : '', wordChip(n, 26), k === w.at ? h('b', '', WORDS[n]!.name) : null); return e; }) : [])); });
  }
}
export class Hud {
  readonly el: HTMLElement; private pom = new Half('pom'); private wick = new Half('wick'); private lean = h('div', 'lean'); private toast = h('div', 'toast'); private toastT = 0; private was = ''; private leanWas = '';
  constructor(root: HTMLElement) { this.toast.setAttribute('role', 'status'); this.el = h('div', 'hud', this.pom.el, this.wick.el, this.lean, this.toast); root.append(this.el); }
  say(...c: (Node | string)[]) { this.toast.replaceChildren(...c); this.toast.classList.add('on'); this.toastT = 4.6; }
  heard(t: string, v: number | undefined, text: string | null) { this.pom.heard(t, v); if (text) this.pom.caption(text); }
  visible(on: boolean) { this.el.classList.toggle('off', !on); }
  frame(i: HudInfo | null, dt: number) {
    if ((this.toastT -= dt) <= 0) this.toast.classList.remove('on');
    if (!i) return;
    const fog = i.game.def.mode === 'fog', open = i.game.def.mode === 'open' || !!i.game.s.vars.joined, k = [i.show, fog, open, i.active, i.holding].join();
    if (k !== this.was) { this.was = k; this.el.className = `hud show-${i.show} ${fog ? 'fog' : ''} ${open ? 'joined' : ''} ${i.active ? 'solo act-' + i.active : ''} ${i.holding ? 'holding' : ''}`; }
    this.pom.frame(i, dt); this.wick.frame(i, dt);
    const s = i.game.s, near = Math.abs(s.pom.x - s.wick.x) < 1.6 && Math.abs(s.pom.y - s.wick.y) < 1, l = fog || open ? '' : s.lean > 0 ? 'now' + Math.ceil(s.lean) : s.leanLeft > 0 ? near ? 'near' : 'have' : 'none';
    if (l !== this.leanWas) { this.leanWas = l; this.lean.className = 'lean ' + l.replace(/\d/, ''); this.lean.textContent = l.startsWith('now') ? l.slice(3) : l === 'near' ? 'Lean in' : ''; }
  }
}
