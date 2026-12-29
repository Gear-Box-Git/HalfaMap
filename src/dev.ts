/** Workshop page used by tools/shot.mjs: plays a room with its bot up to a moment, then draws that moment. */
import { ROOMS, roomById } from './rooms/index.ts';
import { Game } from './core/game.ts';
import { Bot } from './core/bot.ts';
import { View } from './render/view.ts';
import { ART, PALETTES, STILL } from './render/base.ts';
import { wickScene } from './core/scene.ts';
import '@fontsource/grandstander/latin-700.css';
import './render/all-art.ts';
import { SCENES } from './story/scenes.ts';
import { CREDITS_SCENE } from './story/credits.ts';
import { CAMPS } from './story/camp.ts';
import './story/campArt.ts';

const story = (id: string) => id === 'credits' ? CREDITS_SCENE : SCENES[id as keyof typeof SCENES], roomOrCamp = (id: string) => CAMPS.find(r => r.id === id) ?? roomById(id);

const el = document.querySelector('canvas')!;
let g: Game, b: Bot, script: Generator, view: View, over = false;
const sheet = document.createElement('canvas');
/** Tally drawing work until the returned function is called. `Mpx` is millions of pixels touched by rectangles and image copies. */
function count(sum: Record<string, number>) {
  const P = CanvasRenderingContext2D.prototype as any, old: Record<string, any> = {}, add = (k: string, v = 1) => sum[k] = (sum[k] ?? 0) + v;
  const area = (c: CanvasRenderingContext2D, w: number, h: number) => { const m = c.getTransform(); add('Mpx', Math.min(Math.abs(w * h * (m.a * m.d - m.b * m.c)), c.canvas.width * c.canvas.height) / 1e6); };
  const wrap = (k: string, f: (c: any, a: any[]) => void) => { old[k] = P[k]; P[k] = function (...a: any[]) { f(this, a); return old[k].apply(this, a); }; };
  for (const k of ['fill', 'stroke']) wrap(k, () => add('paths')); for (const k of ['createLinearGradient', 'createRadialGradient']) wrap(k, () => add('gradients'));
  wrap('clip', () => add('clips')); wrap('getImageData', () => add('reads')); for (const k of ['fillRect', 'clearRect']) wrap(k, (c, a) => area(c, a[2], a[3]));
  for (const k of ['lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'ellipse']) wrap(k, () => add('points'));
  wrap('drawImage', (c, a) => { add('images'); area(c, a.length > 5 ? a[7] : a[3] ?? a[0].width, a.length > 5 ? a[8] : a[4] ?? a[0].height); });
  const make = document.createElement; document.createElement = function (this: Document, ...a: any[]) { if (a[0] === 'canvas') add('canvases'); return (make as any).apply(this, a); } as any;
  return () => { Object.assign(P, old); document.createElement = make; };
}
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
  /** Cost of a room: first frames after entering, then `n` real frames at each moment. Counts canvas calls, so results compare across machines. */
  profile(times: number[], n: number) {
    const step = () => { if (!over && g.s.phase === 'play') over = !!script.next().done; const i = b.take(); g.step(i.pom, i.wick); }, c = el.getContext('2d')!, flush = () => c.getImageData(0, 0, 1, 1), first: number[] = [], ms: number[] = [];
    for (let i = 0; i < 40; i++) { step(); const t = performance.now(); view.draw(g, 1 / 60); flush(); first.push(performance.now() - t); }
    const sum: Record<string, number> = {}; let frames = 0;
    for (const t of times) {
      while (g.s.tick < t * 60 && g.s.phase !== 'done') { step(); if (g.s.tick % 20 === 0) view.draw(g, 1 / 3); } flush(); const stop = count(sum);
      for (let i = 0; i < n && g.s.phase !== 'done'; i++) { step(); const t = performance.now(); view.draw(g, 1 / 60); flush(); ms.push(performance.now() - t); frames++; } stop();
    }
    ms.sort((a, b) => a - b); const r = (x: number) => Math.round(x * 10) / 10, seen = new Set<unknown>(); let px = 0;
    const walk = (o: any, d: number) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 5 || o === g) return; seen.add(o); if (o instanceof HTMLCanvasElement) { if (o !== el) px += o.width * o.height; return; } if (o instanceof Map) o.forEach(v => walk(v, d + 1)); else if (Array.isArray(o) && typeof o[0] === 'number') return; else for (const k in o) if (k !== 'level') walk(o[k], d + 1); }; walk(view, 0);
    return { best: r(ms[0]), ms: r(ms[ms.length >> 1]), p95: r(ms[Math.floor(ms.length * .95)]), first: r(Math.max(...first)), MB: Math.round(px * 4 / 1048576), ...Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, r(v / frames)])) };
  },
  /** Milliseconds (and paths) spent in each part of a frame and in each kind of picture, slowest first. */
  parts(t: number, n: number) {
    const V = view as any, c = el.getContext('2d')!, flush = () => c.getImageData(0, 0, 1, 1), sum: Record<string, number> = {}, undo: (() => void)[] = [], paths: Record<string, number> = {}; let made = 0; const P = CanvasRenderingContext2D.prototype as any; for (const k of ['fill', 'stroke']) { const f = P[k]; P[k] = function (...a: any[]) { made++; return f.apply(this, a); }; undo.push(() => P[k] = f); }
    const time = (o: any, k: string, name: string) => { if (!o?.[k]) return; const f = o[k], own = Object.hasOwn(o, k); o[k] = function (...a: any[]) { flush(); const m0 = made, t0 = performance.now(), r = f.apply(this, a); flush(); paths[name] = (paths[name] ?? 0) + made - m0; sum[name] = (sum[name] ?? 0) + performance.now() - t0; return r; }; undo.push(() => own ? o[k] = f : delete o[k]); };
    while (g.s.tick < t * 60 && g.s.phase !== 'done') { if (!over && g.s.phase === 'play') over = !!script.next().done; const i = b.take(); g.step(i.pom, i.wick); if (g.s.tick % 20 === 0) view.draw(g, 1 / 3); }
    for (const k of ['echoHalf', 'lightHalf']) time(V, k, k); time(V.back, 'draw', '- backdrop'); time(V.stone, 'draw', '- rock'); time(V.heard, 'draw', '- echo rock'); for (const k in ART) time(ART[k], 'draw', '· ' + k);
    for (let i = 0; i < n; i++) view.draw(g, 1 / 60); undo.forEach(f => f());
    return Object.entries(sum).map(([k, v]) => [k, Math.round(v / n * 10) / 10] as const).sort((a, b) => b[1] - a[1]).filter(a => a[1] > .3 || paths[a[0]] > n * 12).map(a => `${a[0]} ${a[1]} (${Math.round(paths[a[0]] / n)})`).join(', ');
  },
  /** Kinds marked still that paint outside the margin that is kept for them. */
  spills() {
    const out = new Set<string>(), S = 12, c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true })!;
    for (const v of wickScene(g).items) if (STILL.has(v.k) && v.w < 60) { const M = 17; c.width = (v.w + M * 2) * S; c.height = (v.h + M * 2) * S; q.setTransform(S, 0, 0, S, (M - v.x) * S, (M - v.y) * S); q.save(); ART[v.k].draw(q, v, { t: 0, pal: PALETTES[g.def.place], calm: false, contrast: false, place: g.def.place }); q.restore(); const d = q.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % c.width / S - M, y = Math.floor((i >> 2) / c.width) / S - M; if (x < -3 || y < -3 || x > v.w + 3 || y > v.h + 3) { out.add(v.k); break; } } }
    return [...out];
  },
  sheet(cols: number, rows: number, w: number, h: number) { sheet.width = cols * (w + 8) + 8; sheet.height = rows * (h + 8) + 8; const c = sheet.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, sheet.width, sheet.height); c.imageSmoothingQuality = 'high'; },
  stamp(col: number, row: number, w: number, h: number, label: string) { const c = sheet.getContext('2d')!, x = 8 + col * (w + 8), y = 8 + row * (h + 8); c.drawImage(el, x, y, w, h); c.font = '14px sans-serif'; c.fillStyle = '#000a'; c.fillRect(x, y, c.measureText(label).width + 12, 20); c.fillStyle = '#fff'; c.fillText(label, x + 6, y + 15); },
  sheetData: () => sheet.toDataURL('image/jpeg', .9),
  length: () => { while (g.s.phase !== 'done' && g.s.tick < 60 * 900) { if (!over && g.s.phase === 'play') over = !!script.next().done; const i = b.take(); g.step(i.pom, i.wick); } return g.time; },
  game: () => g,
  /** Start every keepsake playing at once, `t` seconds in (campfires). */
  toys(t: number) { g.s.pom.x = 11; g.s.wick.x = 16; for (const e of g.s.ents) if (e.k === 'campToy') Object.assign(e, { t, by: 'pom', ux: 11, uy: 12, dir: 1 }); view.draw(g, 1 / 60); },
  story: (id: string) => story(id).length,
  storyAt(id: string, t: number, w: number, h: number, o: any) { if (el.width !== w || el.height !== h) { el.width = w; el.height = h; } story(id).draw(el.getContext('2d')!, w, h, t, o); },
  storyBench(id: string, t: number) { const c = el.getContext('2d')!, t0 = performance.now(); for (let i = 0; i < 15; i++) story(id).draw(c, el.width, el.height, t + i / 60, { calm: false, contrast: false }); c.getImageData(0, 0, 1, 1); return Math.round((performance.now() - t0) / 15 * 10) / 10; },
});
await document.fonts.load('700 20px Grandstander'); (window as any).ready = true;
