/** Menus: plain HTML, so they scale, read aloud and work by mouse, keyboard or controller. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: (Node | string | null | undefined | false)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e;
}
export interface Item {
  label: string; note?: string; on?: () => void; primary?: boolean; disabled?: boolean; danger?: boolean;
  /** A row that changes with left and right. */
  value?: () => string; step?: (d: 1 | -1) => void;
  el?: HTMLElement;
}
export interface Page { title?: string; body?: (Node | string)[]; items: Item[]; back?: () => void; cls?: string; wide?: boolean }

export class Menus {
  private root: HTMLElement; private stack: (() => Page)[] = []; onSound: (k: 'move' | 'ok' | 'back') => void = () => {};
  constructor(root: HTMLElement) { this.root = root; }
  get open() { return this.stack.length > 0; }
  show(p: () => Page) { this.stack = [p]; this.render(); }
  push(p: () => Page) { this.stack.push(p); this.render(); }
  /** One step back, or whatever this page says back means. */
  back() { const p = this.stack.at(-1)?.(); if (!p) return; this.onSound('back'); if (p.back) p.back(); else if (this.stack.length > 1) { this.stack.pop(); this.render(); } }
  pop() { this.stack.pop(); this.render(); }
  close() { this.stack = []; this.render(); }
  render(keep = false) {
    const at = keep ? this.items().indexOf(document.activeElement as HTMLElement) : -1, page = this.stack.at(-1)?.();
    this.root.replaceChildren(); this.root.classList.toggle('open', !!page); if (!page) { (document.activeElement as HTMLElement)?.blur?.(); return; }
    const box = h('section', `page ${page.cls ?? ''} ${page.wide ? 'wide' : ''}`); box.setAttribute('role', 'dialog'); if (page.title) { box.append(h('h2', '', page.title)); box.setAttribute('aria-label', page.title); }
    for (const b of page.body ?? []) box.append(typeof b === 'string' ? h('p', '', b) : b);
    const list = h('div', 'items');
    for (const it of page.items) {
      if (it.el) { list.append(it.el); continue; }
      const b = h('button', `item ${it.primary ? 'primary' : ''} ${it.danger ? 'danger' : ''} ${it.step ? 'row' : ''}`); b.type = 'button'; b.disabled = !!it.disabled;
      const tx = h('span', 'label', it.label); if (it.note) tx.append(h('small', '', it.note)); b.append(tx);
      if (it.step) {
        const v = h('span', 'value', it.value?.() ?? ''), go = (d: 1 | -1) => { it.step!(d); v.textContent = it.value?.() ?? ''; this.onSound('move'); }; (b as any).step = go;
        const l = h('i', 'arrow', '‹'), r = h('i', 'arrow', '›'); l.onclick = e => { e.stopPropagation(); go(-1); }; r.onclick = e => { e.stopPropagation(); go(1); }; b.append(h('span', 'pick', l, v, r)); b.onclick = () => go(1);
      } else b.onclick = () => { this.onSound('ok'); it.on?.(); };
      list.append(b);
    }
    box.append(list); this.root.append(box);
    const all = this.items(); (all[at] ?? all.find(e => e.classList.contains('primary')) ?? all[0])?.focus({ preventScroll: at < 0 });
  }
  private items(): HTMLElement[] { return [...this.root.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea')]; }
  nav(m: 'left' | 'right' | 'up' | 'down' | 'ok' | 'back') {
    if (!this.open) return; if (m === 'back') return this.back();
    const all = this.items(), cur = document.activeElement as HTMLElement, i = all.indexOf(cur); if (m === 'ok') { cur?.click(); return; }
    if (i < 0) { all[0]?.focus(); return; }
    if ((m === 'left' || m === 'right') && (cur as any).step) { (cur as any).step(m === 'left' ? -1 : 1); return; }
    // nearest thing in that direction
    const a = cur.getBoundingClientRect(), cx = a.x + a.width / 2, cy = a.y + a.height / 2; let best: HTMLElement | null = null, bd = 1e9;
    for (const e of all) { if (e === cur) continue; const r = e.getBoundingClientRect(), dx = r.x + r.width / 2 - cx, dy = r.y + r.height / 2 - cy, along = m === 'left' ? -dx : m === 'right' ? dx : m === 'up' ? -dy : dy, off = Math.abs(m === 'left' || m === 'right' ? dy : dx); if (along < 4) continue; const d = along + off * 2; if (d < bd) { bd = d; best = e; } }
    if (!best && (m === 'up' || m === 'down')) best = m === 'down' ? all[0] : all.at(-1)!;
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); this.onSound('move'); }
  }
}
