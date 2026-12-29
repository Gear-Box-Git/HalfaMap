/** Settings, and everything about which button does what. */
import { bridge } from '../net/bridge.ts';
import { ACTIONS, DEFAULTS, keyName, padName, type Action, type Controls } from './input.ts';
import { h, type Item, type Menus, type Page } from './menu.ts';
import type { Settings } from './settings.ts';

const LABEL: Record<Action | 'swap', string> = { left: 'Left', right: 'Right', up: 'Up, hop, climb, high note', down: 'Down, low note, hush', jump: 'Hop, glide', sense: 'Hum louder, or shine', act: 'Sing or blink', use: 'Use', say: 'Say a word', lean: 'Lean in', swap: 'Switch friend (alone)' };
/** A lone dot is easy to miss in a list. */
const spoken = (k: string) => ({ '.': 'Dot  .', ',': 'Comma  ,', '/': 'Slash  /' })[k] ?? k;
/** Keys that belong to the computer: held with a letter they close tabs, open menus or switch windows. */
const TAKEN = /^(Tab|Control|Alt|Meta|OS|ContextMenu|CapsLock|F\d+)/;

export function settingsPages(set: Settings, keep: () => void, menu: Menus, ctl: Controls) {
  const back: Item = { label: 'Back', primary: true, on: () => menu.back() };
  const pct = (k: 'master' | 'music' | 'effects' | 'ambience', label: string): Item => ({ label, value: () => Math.round(set[k] * 100) + '%', step: d => { set[k] = Math.max(0, Math.min(1, Math.round((set[k] + d * .1) * 10) / 10)); keep(); } });
  const tog = (k: 'captions' | 'contrast' | 'calm' | 'relaxed' | 'hints', label: string, note?: string): Item => ({ label, note, value: () => set[k] ? 'On' : 'Off', step: () => { set[k] = !set[k]; keep(); } });
  const pick = <K extends 'detail' | 'showKeys' | 'text'>(k: K, label: string, opts: [Settings[K], string][], note?: string): Item => ({ label, note, value: () => opts.find(o => o[0] === set[k])?.[1] ?? '', step: d => { const i = opts.findIndex(o => o[0] === set[k]); set[k] = opts[(i + d + opts.length) % opts.length][0]; keep(); } });
  const fullscreen = () => { const b = bridge(); if (b) void b.fullscreen(); else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); else void document.documentElement.requestFullscreen().catch(() => {}); };

  const settings = (): Page => ({ title: 'Settings', cls: 'set', two: true, top: true, items: [
    pct('master', 'Volume'), pct('music', 'Music'), pct('effects', 'Voices and effects'), pct('ambience', 'Surroundings'),
    tog('captions', 'Sound captions', 'So the game can be played without sound'), pick('text', 'Text size', [[1, 'Normal'], [1.2, 'Large'], [1.45, 'Largest']]),
    tog('contrast', 'Strong contrast'), tog('calm', 'Less motion and flashing'), tog('relaxed', 'Relaxed timing', 'Twice as long for anything timed. Starts in the next room.'), tog('hints', 'Hints when stuck'),
    pick('showKeys', 'Show the controls', [['start', 'Until learned'], ['always', 'Always'], ['never', 'Never']]), pick('detail', 'Picture detail', [['auto', 'Automatic'], ['full', 'Full'], ['light', 'Lighter']]),
    { label: 'Change the controls', on: () => menu.push(controls) }, ...(bridge() || document.fullscreenEnabled ? [{ label: 'Full screen on or off', on: fullscreen }] : []), back] });

  const controls = (): Page => ({ title: 'Change the controls', top: true, items: [
    ...([0, 1] as const).map((n): Item => ({ label: n ? 'Keyboard, right side' : 'Keyboard, left side', on: () => menu.push(() => keys(n)) })),
    { label: 'Controllers', on: () => menu.push(pads) }, { label: 'Check the keyboard', note: 'Some keyboards cannot feel many keys at once', on: () => menu.push(check) },
    { label: 'Go back to the usual controls', on: () => menu.push(() => ({ title: 'Go back to the usual controls?', items: [{ label: 'Keep mine', primary: true, on: () => menu.back() }, { label: 'Use the usual ones', on: () => { set.bind = structuredClone(DEFAULTS); keep(); menu.pop(); } }] })) }, back] });

  let said = '';
  const listen = (what: string, f: (c: { key?: string; pad?: number }) => void) => {
    said = ''; menu.push(() => ({ title: what, body: ['Press the new key or button. Escape or Menu keeps the old one.'], items: [], back: () => {} }));
    setTimeout(() => ctl.capture = c => { f(c); menu.pop(); }, 150);
  };
  const keys = (n: 0 | 1): Page => ({ title: n ? 'Keyboard, right side' : 'Keyboard, left side', two: true, top: true, body: [said].filter(Boolean), items: [...ACTIONS.map((a): Item => ({ label: LABEL[a], value: () => spoken(keyName(set.bind.keys[n][a])), on: () => listen(LABEL[a], c => {
    if (!c.key) return; if (TAKEN.test(c.key)) { said = 'That key belongs to the computer. Try another.'; return; }
    for (const k of set.bind.keys) for (const x of ACTIONS) if (k[x] === c.key) { k[x] = set.bind.keys[n][a]; if (k !== set.bind.keys[n] || x !== a) said = `It was in use, so “${LABEL[x]}”${k === set.bind.keys[n] ? '' : ' on the other side'} is now ${keyName(k[x])}.`; }
    set.bind.keys[n][a] = c.key; keep();
  }) })), back] });
  const pads = (): Page => { const id = ctl.pads()[0]?.id; return { title: 'Controllers', two: true, top: true, body: [ctl.pads().length ? 'Left stick moves, right stick aims.' : 'Left stick moves, right stick aims. No controller found yet: press a button on it to wake it.'], items: [...(['jump', 'sense', 'act', 'use', 'say', 'lean', 'swap'] as const).map((a): Item => ({ label: LABEL[a], value: () => padName(set.bind.pad[a], id), on: () => listen(LABEL[a], c => {
    if (c.pad === undefined) return; const P = set.bind.pad; for (const x in P) if (P[x as 'jump'] === c.pad) P[x as 'jump'] = P[a]; P[a] = c.pad; keep();
  }) })), back] }; };
  /** Hold a handful of keys and see which ones arrive. */
  const check = (): Page => {
    const el = h('div', 'check', 'Nothing yet'), stop = () => { clearInterval(id); ctl.watching = false; ctl.release(); };
    let was = ''; ctl.release(); ctl.watching = true;
    const id = setInterval(() => { if (!el.isConnected) return stop(); const now = ctl.downNames(); if (now.join() !== was) { was = now.join(); el.replaceChildren(...(now.length ? now.map(k => h('kbd', '', k)) : ['Nothing yet'])); } }, 50);
    return { title: 'Check the keyboard', body: ['Both of you, hold down the keys you would use together. Every one should show here. If one goes missing, choose different keys, or give one player a controller.', el, 'Escape goes back.'], items: [{ label: 'Back', on: () => { stop(); menu.pop(); } }], back: () => { stop(); menu.pop(); } };
  };
  return { settings, controls };
}
