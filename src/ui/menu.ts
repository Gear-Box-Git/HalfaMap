/** Menus: plain HTML, so they scale, read aloud and work by mouse, keyboard or controller. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: (Node | string | null | undefined | false)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e;
}
export interface Item {
  label: string; note?: string; on?: () => void | Promise<void>; primary?: boolean; disabled?: boolean; danger?: boolean;
  /** Shown at the end of the row. With `step`, left and right change it. */
  value?: () => string; step?: (d: 1 | -1) => void;
}
export interface Page { title?: string; body?: (Node | string)[]; items: Item[]; back?: () => void; cls?: string; wide?: boolean; /** Start at the first thing rather than the main button. */ top?: boolean; /** Items side by side where there is room. */ two?: boolean }
const KEYPAD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

const steps = new WeakMap<Element, (d: 1 | -1) => void>();

export class Menus {
  private root: HTMLElement; private page: Page | null = null; private stack: { p: () => Page; at: number }[] = []; onSound: (k: 'move' | 'ok' | 'back') => void = () => {};
  constructor(root: HTMLElement) { this.root = root; }
  get open() { return this.stack.length > 0; }
  show(p: () => Page) { this.stack = [{ p, at: -1 }]; this.render(); }
  push(p: () => Page) { this.mark(); this.stack.push({ p, at: -1 }); this.render(); }
  /** One step back, or whatever this page says back means. */
  back() { const p = this.page; if (!p) return; this.onSound('back'); if (p.back) p.back(); else if (this.stack.length > 1) this.pop(); }
  pop() { this.stack.pop(); this.render(); }
  close() { this.stack = []; this.render(); }
  /** Remember where we were, so coming back lands there. */
  private mark() { const s = this.stack.at(-1); if (s) s.at = this.items().indexOf(document.activeElement as HTMLElement); }
  render(keep = false) {
    if (keep) this.mark(); const top = this.stack.at(-1), at = top?.at ?? -1, page = this.page = top?.p() ?? null;
    this.root.replaceChildren(); this.root.classList.toggle('open', !!page); if (!page) { (document.activeElement as HTMLElement)?.blur?.(); return; }
    const box = h('section', `page ${page.cls ?? ''} ${page.wide ? 'wide' : ''} ${page.two ? 'two' : ''}`); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.tabIndex = -1; if (page.title) { box.append(h('h2', '', page.title)); box.setAttribute('aria-label', page.title); }
    for (const b of page.body ?? []) box.append(typeof b === 'string' ? h('p', '', b) : b);
    const list = h('div', 'items');
    for (const it of page.items) {
      const b = h('button', `item ${it.primary ? 'primary' : ''} ${it.danger ? 'danger' : ''} ${it.step ? 'row' : ''}`); b.type = 'button'; b.disabled = !!it.disabled;
      const tx = h('span', 'label', it.label); if (it.note) tx.append(h('small', '', it.note)); b.append(tx);
      if (it.step) {
        const v = h('span', 'value', it.value?.() ?? ''); v.setAttribute('aria-live', 'polite'); const go = (d: 1 | -1) => { it.step!(d); v.textContent = it.value?.() ?? ''; this.onSound('move'); }; steps.set(b, go);
        const l = h('i', 'arrow', '‹'), r = h('i', 'arrow', '›'); l.ariaHidden = r.ariaHidden = 'true'; l.onclick = e => { e.stopPropagation(); go(-1); }; r.onclick = e => { e.stopPropagation(); go(1); }; b.append(h('span', 'pick', l, v, r)); b.onclick = () => go(1);
      } else { if (it.value) b.append(h('span', 'value', it.value())); b.onclick = () => { this.onSound('ok'); Promise.resolve(it.on?.()).catch(e => console.error(e)); }; }
      list.append(b);
    }
    box.append(list); this.root.append(box);
    const all = this.items(); (all[Math.min(at, all.length - 1)] ?? (page.top ? all[0] : undefined) ?? all.find(e => e.classList.contains('primary')) ?? all[0] ?? box).focus({ preventScroll: at < 0 });
  }
  private items(): HTMLElement[] { return [...this.root.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea')]; }
  nav(m: 'left' | 'right' | 'up' | 'down' | 'ok' | 'back') {
    if (!this.open) return; if (m === 'back') { const k = this.root.querySelector('.keypad'); if (k) { k.remove(); this.root.querySelector('input')?.focus(); return; } return this.back(); }
    const all = this.items(), cur = document.activeElement as HTMLElement, i = all.indexOf(cur);
    if (i < 0) { all[0]?.focus(); return; }
    if (m === 'ok') { if (cur instanceof HTMLInputElement) this.keypad(cur); else cur.click(); return; }      // "ok" only comes from a controller
    const step = steps.get(cur); if (step && (m === 'left' || m === 'right')) { step(m === 'left' ? -1 : 1); return; }
    const go = (e?: HTMLElement | null) => { if (e) { e.focus(); e.scrollIntoView({ block: 'nearest' }); this.onSound('move'); } };
    // rows that change with left and right cannot be left sideways, so there up and down visit everything in order
    if ((m === 'up' || m === 'down') && cur.classList.contains('item') && this.root.querySelector('.two .row')) return go(all[(i + (m === 'down' ? 1 : -1) + all.length) % all.length]);
    // otherwise the nearest thing in that direction; below a full-width button that is the left one, where reading starts
    const a = cur.getBoundingClientRect(), cx = a.x + a.width / 2, cy = a.y + a.height / 2; let best: HTMLElement | null = null, bd = 1e9;
    for (const e of all) { if (e === cur) continue; const r = e.getBoundingClientRect(), dx = r.x + r.width / 2 - cx, dy = r.y + r.height / 2 - cy, along = m === 'left' ? -dx : m === 'right' ? dx : m === 'up' ? -dy : dy, off = Math.abs(m === 'left' || m === 'right' ? dy : dx); if (along < 4 || (m === 'left' || m === 'right') && off > (a.height + r.height) / 2) continue; const side = m === 'up' || m === 'down' ? r.left < a.right && r.right > a.left ? r.left * .001 : off : off, d = along + side * 2; if (d < bd) { bd = d; best = e; } }
    if (!best && (m === 'up' || m === 'down')) best = m === 'down' ? all[0] : all.at(-1)!;
    go(best);
  }
  /** Letters to pick from, so a code can be typed with a controller. */
  private keypad(i: HTMLInputElement) {
    if (this.root.querySelector('.keypad')) return;
    const key = (t: string, name: string, f: () => void) => { const b = h('button', 'tile', t); b.type = 'button'; b.setAttribute('aria-label', name); b.onclick = f; return b; };
    const pad = h('div', 'keypad', ...[...KEYPAD].map(c => key(c, c, () => { i.value += c; })), key('⌫', 'Rub out', () => { i.value = i.value.replace(/.-?$/, ''); }), key('✓', 'Done', () => { pad.remove(); (this.items().find(e => e.classList.contains('primary')) ?? i).focus(); }));
    i.after(pad); pad.querySelector('button')!.focus();
  }
}
