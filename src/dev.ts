/** Workshop page used by tools/shot.mjs: plays a room with its bot up to a moment, then draws that moment. */
import { ROOMS, roomById } from './rooms/index.ts';
import { Game } from './core/game.ts';
import { Bot } from './core/bot.ts';
import { View } from './render/view.ts';
import '@fontsource/grandstander/latin-700.css';
import './render/all-art.ts';
import { SCENES } from './story/scenes.ts';
import { CREDITS_SCENE } from './story/credits.ts';
import { CAMPS } from './story/camp.ts';
import './story/campArt.ts';

const story = (id: string) => id === 'credits' ? CREDITS_SCENE : SCENES[id as keyof typeof SCENES], roomOrCamp = (id: string) => CAMPS.find(r => r.id === id) ?? roomById(id);

const el = document.querySelector('canvas')!;
let g: Game, b: Bot, script: Generator, view: View, over = false;
Object.assign(window, {
  rooms: () => ROOMS.map(r => r.id),
  start(id: string, v?: { p: number; w: number }, o: any = {}, w = 1280, h = 720) {
    el.width = w; el.height = h; const def = roomOrCamp(id); g = new Game(def, v ?? Game.pick(def, 3), o); Object.assign(g.s.vars, o.vars ?? {}); b = new Bot(g); script = def.bot(b, g); view = new View(el); over = false; Object.assign(view.o, o.view ?? {}); return g.v;
  },
  /** Advance to `sec`, drawing the last half second so eased things settle. */
  to(sec: number) {
    const end = Math.round(sec * 60);
    while (g.s.tick < end && g.s.phase !== 'done') { if (!over && g.s.phase === 'play') over = !!script.next().done; const i = b.take(); g.step(i.pom, i.wick); if (end - g.s.tick < 40 && g.s.tick % 2 === 0) view.draw(g, 1 / 30); }
    view.draw(g, 1 / 60); return { t: g.time, phase: g.s.phase, pom: [g.s.pom.x, g.s.pom.y], wick: [g.s.wick.x, g.s.wick.y] };
  },
  bench(n: number) { const t = performance.now(); for (let i = 0; i < n; i++) view.draw(g, 1 / 60); el.getContext('2d')!.getImageData(0, 0, 1, 1); return (performance.now() - t) / n; },
  length: () => { while (g.s.phase !== 'done' && g.s.tick < 60 * 900) { if (!over && g.s.phase === 'play') over = !!script.next().done; const i = b.take(); g.step(i.pom, i.wick); } return g.time; },
  game: () => g,
  /** Start every keepsake playing at once, `t` seconds in (campfires). */
  toys(t: number) { g.s.pom.x = 11; g.s.wick.x = 16; for (const e of g.s.ents) if (e.k === 'campToy') Object.assign(e, { t, by: 'pom', ux: 11, uy: 12, dir: 1 }); view.draw(g, 1 / 60); },
  story: (id: string) => story(id).length,
  storyAt(id: string, t: number, w: number, h: number, o: any) { if (el.width !== w || el.height !== h) { el.width = w; el.height = h; } story(id).draw(el.getContext('2d')!, w, h, t, o); },
  storyBench(id: string, t: number) { const c = el.getContext('2d')!, t0 = performance.now(); for (let i = 0; i < 15; i++) story(id).draw(c, el.width, el.height, t + i / 60, { calm: false, contrast: false }); c.getImageData(0, 0, 1, 1); return Math.round((performance.now() - t0) / 15 * 10) / 10; },
});
await document.fonts.load('700 20px Grandstander'); (window as any).ready = true;
