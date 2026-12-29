/** Workshop page used by tools/shot.mjs: plays a room with its bot up to a moment, then draws that moment. */
import { ROOMS, roomById } from './rooms/index.ts';
import { Game } from './core/game.ts';
import { Bot } from './core/bot.ts';
import { View } from './render/view.ts';
import '@fontsource/grandstander/latin-700.css';
import './render/all-art.ts';

const el = document.querySelector('canvas')!;
let g: Game, b: Bot, script: Generator, view: View, over = false;
Object.assign(window, {
  rooms: () => ROOMS.map(r => r.id),
  start(id: string, v?: { p: number; w: number }, o: any = {}, w = 1280, h = 720) {
    el.width = w; el.height = h; const def = roomById(id); g = new Game(def, v ?? Game.pick(def, 3), o); b = new Bot(g); script = def.bot(b, g); view = new View(el); over = false; Object.assign(view.o, o.view ?? {}); return g.v;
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
});
await document.fonts.load('700 20px Grandstander'); (window as any).ready = true;
