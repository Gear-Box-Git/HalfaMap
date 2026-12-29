/** Keyboard, mouse and controllers into two sets of controls. */
import { NO_INPUT, type Input, type Who } from '../core/types.ts';

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'sense', 'act', 'use', 'say', 'lean'] as const;
export type Action = typeof ACTIONS[number];
export type Keys = Record<Action, string>;
export interface Bindings { keys: [Keys, Keys]; pad: Record<'jump' | 'sense' | 'act' | 'use' | 'say' | 'lean' | 'swap', number> }
/**
 * Two people on one keyboard: no Ctrl, Alt or Shift (they turn letters into shortcuts, and five taps of Shift opens a
 * system dialog), and each side's actions sit in one patch of keys so two hands fit. Cheap keyboards still lose some
 * three- and four-key chords; "Check the keyboard" in the controls menu shows which ones arrive.
 */
export const DEFAULTS: Bindings = {
  keys: [
    { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', jump: 'Space', sense: 'KeyF', act: 'KeyG', use: 'KeyE', say: 'KeyQ', lean: 'KeyR' },
    { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jump: 'KeyM', sense: 'Period', act: 'Slash', use: 'Enter', say: 'KeyL', lean: 'Comma' },
  ],
  pad: { jump: 0, sense: 7, act: 2, use: 1, say: 3, lean: 4, swap: 8 },
};
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right'];
const SONY = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3'], NINTENDO = ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+'];
/** What is printed on that button of that controller. */
export function padName(b: number, id = ''): string {
  const l = /054c|sony|playstation|dualshock|dualsense/i.test(id) ? SONY : /057e|nintendo|joy-?con/i.test(id) ? NINTENDO : PAD_NAMES;
  return l[b] ?? PAD_NAMES[b] ?? 'Button ' + (b + 1);
}
const KEY_NAMES: Record<string, string> = { Backquote: '`', Space: 'Space', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Period: '.', Slash: '/', Comma: ',', Enter: 'Enter', ShiftRight: 'Right Shift', ShiftLeft: 'Left Shift', ControlRight: 'Right Ctrl', ControlLeft: 'Left Ctrl', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Tab: 'Tab', Backspace: 'Backspace' };
/** Keys are bound by place, not letter, so ask the browser what is printed there (AZERTY, QWERTZ and so on). */
let printed: { get(code: string): string | undefined } | null = null;
void (navigator as any).keyboard?.getLayoutMap?.().then((m: typeof printed) => { printed = m; }, () => { /* keep the English names */ });
export const keyName = (c: string) => (/^(Key|Digit|Semicolon|Quote|Bracket|Backslash|Minus|Equal|Period|Slash|Comma|Backquote|Intl)/.test(c) ? printed?.get(c)?.toUpperCase() : '') || KEY_NAMES[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');

export type Device = 'keys1' | 'keys2' | 'keys' | 'pad0' | 'pad1' | 'pad2' | 'pad3';
export const deviceName = (d: Device) => d === 'keys1' ? 'Keyboard, left side' : d === 'keys2' ? 'Keyboard, right side' : d === 'keys' ? 'Keyboard' : 'Controller ' + (Number(d[3]) + 1);
/** Could both of these be the same hands? */
export const clash = (a: Device, b: Device) => a === b || a.startsWith('keys') && b.startsWith('keys') && (a === 'keys' || b === 'keys');
const padOf = (d: Device) => Number(d[3]);
const DEAD = .22;

export class Controls {
  bind: Bindings = structuredClone(DEFAULTS);
  /** Player 1 and player 2. */
  devices: [Device, Device] = ['keys1', 'keys2'];
  private down = new Set<string>(); private pressed = new Set<string>();
  private mouse: { x: number; y: number; t: number; l: boolean } = { x: 0, y: 0, t: -1e9, l: false };
  /** While set, the next key or button goes here instead of the game. */
  capture: ((c: { key?: string; pad?: number }) => void) | null = null;
  /** The keyboard check is showing: keys are only watched, not obeyed. */
  watching = false;
  /** What was touched last, for labels when any device will do. */
  lastUsed: Device = 'keys';
  private padWas: boolean[][] = []; private held: number[] = []; private quiet = new Map<number, Set<number>>(); private known = new Set<number>();
  /** Controllers came or went. */
  onPads: (came: Device[], went: Device[]) => void = () => {};
  onMenu: (m: 'pause' | 'left' | 'right' | 'up' | 'down' | 'ok' | 'back' | 'swap') => void = () => {};
  /** Someone touched something: sound may start. */
  onTouch: () => void = () => {};
  /** Set by the app: is a room being steered right now? */
  playing = () => false;

  constructor(el: HTMLElement) {
    addEventListener('keydown', e => {
      const mine = this.bind.keys.some(k => ACTIONS.some(a => k[a] === e.code));
      if (e.repeat && this.playing()) { e.preventDefault(); return; }
      this.onTouch(); this.lastUsed = 'keys';
      if (this.capture) { e.preventDefault(); const f = this.capture; this.capture = null; f(e.code === 'Escape' ? {} : { key: e.code }); return; }
      if (this.watching && e.code !== 'Escape') { e.preventDefault(); this.down.add(e.code); return; }
      const field = (e.target as HTMLElement)?.matches?.('textarea') ? 2 : (e.target as HTMLElement)?.matches?.('input') ? 1 : 0;
      if (field && e.code !== 'Escape' && (field === 2 || e.code !== 'ArrowUp' && e.code !== 'ArrowDown')) return;
      if (e.metaKey || (e.ctrlKey || e.altKey) && !(this.playing() && mine && !e.shiftKey)) return;      // someone's little finger on Ctrl must not save the page
      if (!e.repeat) { this.down.add(e.code); this.pressed.add(e.code); }
      if (e.code === 'Escape') { e.preventDefault(); this.onMenu('pause'); }
      else if (this.playing()) { if (e.code === 'Tab') this.onMenu('swap'); if (!/^F\d+$/.test(e.code)) e.preventDefault(); }
      else {
        const m = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const)[e.code as 'ArrowUp'];
        if (m) { e.preventDefault(); this.onMenu(m); } else if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault();      // a held key presses a button once
      }
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); this.pressed.clear(); this.mouse.l = false; });
    addEventListener('pointerdown', () => this.onTouch());
    el.addEventListener('pointermove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.t = performance.now(); });
    el.addEventListener('pointerdown', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.t = performance.now(); this.mouse.l = e.button === 0; });
    addEventListener('pointerup', () => this.mouse.l = false);
  }
  pads(): Gamepad[] { return [...navigator.getGamepads?.() ?? []].filter((p): p is Gamepad => !!p && p.connected); }
  /** Sensible devices for however many controllers are plugged in. */
  auto(): [Device, Device] { const p = this.pads(); return p.length > 1 ? [`pad${p[0].index}` as Device, `pad${p[1].index}` as Device] : p.length ? ['keys', `pad${p[0].index}` as Device] : ['keys1', 'keys2']; }
  choices(): Device[] { return ['keys', 'keys1', 'keys2', ...this.pads().map(p => `pad${p.index}` as Device)]; }

  /** Call once per frame: menu presses and hot-plugging. */
  poll() {
    const here = new Set(this.pads().map(p => p.index)), came = [...here].filter(i => !this.known.has(i)), went = [...this.known].filter(i => !here.has(i));
    if (came.length || went.length) { this.known = here; for (const i of went) { delete this.padWas[i]; this.quiet.delete(i); } this.onPads(came.map(i => `pad${i}` as Device), went.map(i => `pad${i}` as Device)); }
    for (const p of this.pads()) {
      const was = this.padWas[p.index] ?? [], now = p.buttons.map(b => b.pressed), ax = p.axes; now[20] = ax[1] < -.6; now[21] = ax[1] > .6; now[22] = ax[0] < -.6; now[23] = ax[0] > .6;
      this.padWas[p.index] = now;
      const q = this.quiet.get(p.index); if (q) { for (const b of q) if (!now[b]) q.delete(b); if (!q.size) this.quiet.delete(p.index); }
      // a direction held down in a menu repeats, as an arrow key does
      const dir = [12, 13, 14, 15, 20, 21, 22, 23].find(i => now[i]), t = performance.now(); if (dir === undefined || !was[dir]) this.held[p.index] = t + 420; const again = dir !== undefined && t > this.held[p.index] && !this.playing(); if (again) this.held[p.index] = t + 130;
      const hit = (i: number) => now[i] && (!was[i] || again && i === dir);
      if (now.some((b, i) => b && !was[i])) { this.onTouch(); this.lastUsed = `pad${p.index}` as Device; }
      if (this.capture) { const i = now.findIndex((b, k) => b && !was[k] && k < 17); if (i >= 0) { const f = this.capture; this.capture = null; f(i === 9 ? {} : { pad: i }); } continue; }
      if (hit(9)) this.onMenu('pause');
      if (this.playing()) { if (hit(this.bind.pad.swap)) this.onMenu('swap'); continue; }
      if (hit(0)) this.onMenu('ok'); if (hit(1)) this.onMenu('back'); if (hit(12) || hit(20)) this.onMenu('up'); if (hit(13) || hit(21)) this.onMenu('down'); if (hit(14) || hit(22)) this.onMenu('left'); if (hit(15) || hit(23)) this.onMenu('right');
    }
  }
  /** One device's controls now. `origin` is where the mouse aims from, in page pixels, or null when the mouse is not used. */
  read(d: Device, origin: { x: number; y: number } | null): Input & { sayHeld: boolean } {
    const i = { ...NO_INPUT, sayHeld: false };
    if (d.startsWith('pad')) {
      const p = navigator.getGamepads()[padOf(d)], q = this.quiet.get(padOf(d)); if (!p?.connected) return i;
      const b = (n: number) => !q?.has(n) && (p.buttons[n]?.pressed || (p.buttons[n]?.value ?? 0) > .35), B = this.bind.pad, z = (v: number) => Math.abs(v) < DEAD ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - DEAD) / (.95 - DEAD));
      i.mx = z(p.axes[0]) || (b(15) ? 1 : 0) - (b(14) ? 1 : 0); i.my = z(p.axes[1]) || (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
      const ax = p.axes[2] ?? 0, ay = p.axes[3] ?? 0; if (Math.hypot(ax, ay) > .4) { i.ax = ax; i.ay = ay; }
      i.jump = b(B.jump); i.sense = b(B.sense) || B.sense === 7 && b(6); i.act = b(B.act); i.use = b(B.use); i.lean = b(B.lean); i.sayHeld = b(B.say);
      return i;
    }
    for (const k of d === 'keys' ? this.bind.keys : [this.bind.keys[d === 'keys1' ? 0 : 1]]) {
      const h = (a: Action) => this.down.has(k[a]) || this.pressed.has(k[a]);      // quick taps between ticks still count
      i.mx += (h('right') ? 1 : 0) - (h('left') ? 1 : 0); i.my += (h('down') ? 1 : 0) - (h('up') ? 1 : 0);
      i.jump ||= h('jump') || h('up'); i.sense ||= h('sense'); i.act ||= h('act'); i.use ||= h('use'); i.lean ||= h('lean'); i.sayHeld ||= h('say');
    }
    i.mx = Math.max(-1, Math.min(1, i.mx)); i.my = Math.max(-1, Math.min(1, i.my));
    if (origin) {
      if (this.mouse.l) i.sense = true;
      if (performance.now() - this.mouse.t < 2500 || this.mouse.l) { const dx = this.mouse.x - origin.x, dy = this.mouse.y - origin.y, l = Math.hypot(dx, dy); if (l > 12 && i.my === 0) { i.ax = dx / l; i.ay = dy / l; } }
    }
    return i;
  }
  /** After each simulation tick. */
  tickDone() { this.pressed.clear(); }
  /** Forget everything held. Whatever is still down must be let go and pressed again. */
  release() {
    this.down.clear(); this.pressed.clear(); this.mouse.l = false;
    for (const p of this.pads()) this.quiet.set(p.index, new Set(p.buttons.flatMap((b, i) => b.pressed || b.value > .35 ? [i] : [])));
  }
  /** Names of the keys down now, for the keyboard check. */
  downNames() { return [...this.down].map(keyName); }
  /** The keycaps for an action on a device. Up doubles as hop, and is nearer than the hop key. */
  caps(d: Device, a: Action | 'move' | 'tilt' | 'swap'): string[] {
    if (d.startsWith('pad')) return [a === 'move' ? 'Left stick' : a === 'tilt' ? 'Right stick' : a === 'left' || a === 'right' || a === 'up' || a === 'down' ? 'Stick ' + a : padName(this.bind.pad[a], navigator.getGamepads()[padOf(d)]?.id)];
    const k = this.bind.keys[d === 'keys2' ? 1 : 0], n = (...x: Action[]) => x.map(x => keyName(k[x]));
    return a === 'move' ? n('left', 'right') : a === 'tilt' ? n('up', 'down') : a === 'swap' ? ['Tab'] : a === 'jump' ? n('up') : n(a);
  }
}

const GRACE = 8;
/** One player's last touch on their controls: the word wheel, and a steadier hand for singing. */
export class SayWheel {
  open = false; at = 0; private was = false; private mx = 0; private my = 0; private since = 0;
  apply(i: Input & { sayHeld: boolean }, words: number[], sings = false): Input {
    const { sayHeld, ...r } = i;
    // Fingers rarely lift off "sing" and "up" on the same instant. The note chosen lingers a moment, so high stays high.
    if (sings && r.act) { if (Math.abs(r.my) > .4) { this.my = r.my; this.since = 0; } else if (this.my && this.since++ < GRACE) r.my = this.my; else this.my = 0; } else this.my = 0;
    if (!words.length) return r;
    if (sayHeld) {
      this.open = true; const d = Math.abs(r.mx) > .5 ? Math.sign(r.mx) : 0; if (d && d !== this.mx) this.at = (this.at + d + words.length) % words.length; this.mx = d;
      this.was = true; return { ...NO_INPUT };
    }
    this.open = false; if (this.was) { this.was = false; return { ...r, say: words[Math.min(this.at, words.length - 1)] }; }
    return r;
  }
}
/** One person, two friends. Whatever the other friend was holding, they keep holding. */
export class SoloHands {
  active: Who = 'pom'; private kept: Partial<Input> = {};
  /** Pom's voice is let go rather than kept, or it would swell to a shout while nobody listened. */
  swap(now: Input) { this.kept = { sense: this.active === 'wick' && now.sense, use: now.use }; this.active = this.active === 'pom' ? 'wick' : 'pom'; }
  /** What the friend not being steered still has hold of, in words. */
  get holding() { return [this.kept.sense && 'still shining', this.kept.use && 'still holding on'].filter(Boolean).join(', '); }
  drop() { this.kept = {}; }
  split(i: Input, fog: boolean, face: number): Record<Who, Input> {
    // Alone in fog, one hand walks and the horn follows the mouse or right stick; without either, up and down tip it.
    if (fog) return { pom: { ...NO_INPUT, sense: i.sense, act: i.act, ax: i.ax || face * .97, ay: i.ay || (i.ax ? 0 : Math.abs(i.my) > .5 ? i.my * .9 : .12), my: i.act ? i.my : 0, say: i.say }, wick: { ...i, sense: false, act: false, say: 0 } };
    const other: Input = { ...NO_INPUT, ...this.kept, ...(i.lean && { lean: true }) };
    return this.active === 'pom' ? { pom: i, wick: other } : { pom: other, wick: i };
  }
}
