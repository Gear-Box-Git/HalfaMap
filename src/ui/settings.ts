/** What a player may change, and what it is to begin with. */
import type { Who } from '../core/types.ts';
import { DEFAULTS, type Bindings } from './input.ts';

const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, bold = typeof matchMedia === 'function' && matchMedia('(prefers-contrast: more)').matches;
export const SETTINGS = {
  master: .8, music: .7, effects: .9, ambience: .7, captions: true, text: 1, contrast: bold, calm: still, relaxed: false, hints: true,
  detail: 'auto' as 'auto' | 'full' | 'light', showKeys: 'start' as 'start' | 'always' | 'never', bind: structuredClone(DEFAULTS) as Bindings, first: 'pom' as Who, slot: 1 as number, lastCode: '', nearby: true,
};
export type Settings = typeof SETTINGS;
