/** Draws the two halves (or one shared picture) from their scenes. */
import type { Game } from '../core/game.ts';
import { ECHO_LIFE, FOG_CONE, RING_SPEED } from '../core/game.ts';
import type { EchoView, Fx, Level, Who } from '../core/types.ts';
import { pomScene, wickScene, type PomScene, type Pose, type WickScene } from '../core/scene.ts';
import { ART, COL, HUE, STILL, PALETTES, canvas, clamp, disc, dropSprites, halo, hash, mix, rr, smoothPath, sprite, type C2, type RC } from './base.ts';
import { Backdrop, mist } from './backdrop.ts';
import { drawPom, drawWick, headAt, outlinePom, outlineWick, wickHalo } from './friends.ts';
import { hushBack, hushDust, type HushLook } from './hush.ts';
import { paintEcho, paintRock, rockPath, trace, type Loop } from './rock.ts';
import { Heard } from './heard.ts';
import { Tiles } from './tiles.ts';
import { drawWord } from './words.ts';

export interface ViewOptions {
  calm: boolean; contrast: boolean; text: number;
  /** 'both' for one screen, or just this player's half on their own screen. */
  show: 'both' | Who;
  /** Solo: which half is being played. */
  active?: Who;
}
interface Cam { x: number; y: number }
interface Mote { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string; g: number }
const VIEW_W = 14, FOG_TINT = ['#5f9d95', '#8aa97c', '#6f9db4', '#a5868c'];

export class View {
  readonly canvas: HTMLCanvasElement; private c: C2;
  private ink: [HTMLCanvasElement, C2] = canvas(1, 1); private mask: [HTMLCanvasElement, C2] = canvas(1, 1); private lightmap: [HTMLCanvasElement, C2] = canvas(1, 1);
  private fogbank: [HTMLCanvasElement, C2] = canvas(1, 1); private back = new Backdrop();
  private level: Level | null = null; private loops: Loop[] = []; private path!: Path2D; private seed = 0; private place = 0; private glints: number[] = []; private turn = 0;
  private stone = new Tiles((c, a, b, d, e) => paintRock(c, this.level!, this.loops, this.path, PALETTES[this.place], this.seed, a, d, b, e), (a, b, d, e) => this.bare(a, b, d, e));
  private heard = new Tiles((c, a, b, d, e) => paintEcho(c, this.level!, this.path, a, d, b, e, this.lineWidth()), (a, b, d, e) => this.bare(a, b, d, e));
  /** The rock that Pom's calls have found so far. */
  private heardBefore = new Heard();
  /** Entering a room: rock is painted a little each frame behind the dark, which then lifts. */
  private readying = 0; private lifted = -9;
  private cams: Record<'pom' | 'wick' | 'all', Cam | null> = { pom: null, wick: null, all: null };
  private motes: Record<Who, Mote[]> = { pom: [], wick: [] }; private seen = 0;
  /** 0 split … 1 joined, eased. */
  private join = 0;
  /** Where each half was last drawn, for mouse aiming. */
  private spots: Partial<Record<Who, { X: number; px: number; cam: Cam }>> = {};
  /** A world point on a player's half, as a fraction of the canvas. */
  screen(who: Who, x: number, y: number): { x: number; y: number } | null { const s = this.spots[who]; return s ? { x: (s.X + (x - s.cam.x) * s.px) / this.canvas.width, y: (y - s.cam.y) * s.px / this.canvas.height } : null; }
  t = 0; o: ViewOptions = { calm: false, contrast: false, text: 1, show: 'both' };
  constructor(el: HTMLCanvasElement) { this.canvas = el; this.c = el.getContext('2d', { alpha: false })!; }

  private setLevel(g: Game) {
    if (this.level === g.level) return; const L = g.level;
    this.level = L; this.place = g.def.place; this.seed = g.def.id.length * 7 + g.def.place * 31 + L.w; this.loops = trace(L); this.path = rockPath(this.loops); this.stone.clear(); this.heard.clear(); this.heardBefore.clear(); dropSprites();
    this.cams = { pom: null, wick: null, all: null }; this.motes = { pom: [], wick: [] }; this.seen = g.s.fxN; this.readying = g.s.tick < 36 ? 1 : 0; this.lifted = -9;
    this.glints = []; for (const l of this.loops) for (let i = 0; i < l.length; i += 2) { const x = l[i], y = l[i + 1], X = l[(i + 2) % l.length], Y = l[(i + 3) % l.length]; if (Math.min(x, X) < -1 || Math.max(x, X) > L.w + 1 || Math.min(y, Y) < -1 || Math.max(y, Y) > L.h + 1) continue; const n = Math.round(Math.hypot(X - x, Y - y) / .5); for (let k = 0; k < n; k++) { const f = (k + hash(x * 3 + y * 7 + k)) / n; this.glints.push(x + (X - x) * f, y + (Y - y) * f); } }
  }
  private lineWidth() { return this.o.contrast ? .11 : .075; }
  /** No rock in or near this window. */
  private bare(x0: number, y0: number, x1: number, y1: number) { const L = this.level!; for (let j = Math.floor(y0 * 2) - 2; j <= y1 * 2 + 2; j++) for (let i = Math.floor(x0 * 2) - 2; i <= x1 * 2 + 2; i++) if (i < 0 || j < 0 || i >= L.cw || j >= L.ch || L.cells[j * L.cw + i]) return false; return true; }
  private shared(g: Game) { return g.def.mode === 'open' || g.s.lean > 0 || !!g.s.vars.joined; }
  /** The windows about to be shown, and which pictures each needs. */
  private windows(g: Game, P: PomScene, K: WickScene, W: number, H: number): { k: 'pom' | 'wick' | 'all'; x: number; y: number; w: number; h: number; px: number; echo: boolean; light: boolean }[] {
    if (g.def.mode === 'fog') { const px = Math.min(H / 14, W / 20); return [{ k: 'all', x: P.pom.x + P.pom.face * 1.5, y: P.pom.y, w: W / px, h: H / px, px, echo: true, light: false }]; }
    const open = this.shared(g), both = this.o.show === 'both', px = both ? W / 2 / VIEW_W : Math.min(H / 15, W / VIEW_W), h = H / px, out: ReturnType<View['windows']> = [];
    if (both && open) return [{ k: 'all', x: (P.pom.x + P.wick.x) / 2, y: (P.pom.y + P.wick.y) / 2, w: W / px, h, px, echo: false, light: true }];
    const w = both ? VIEW_W : W / px;
    if (this.o.show !== 'wick') out.push({ k: 'pom', x: P.pom.x + P.pom.face * 1.2, y: P.pom.y, w, h, px, echo: !open, light: open });
    if (this.o.show !== 'pom') out.push({ k: 'wick', x: K.wick.x + K.wick.face * 1.2, y: K.wick.y, w, h, px, echo: false, light: true });
    return out;
  }
  private paintAhead(g: Game, v: ReturnType<View['windows']>[number], rim: number): boolean {
    const L = g.level, cam = this.cams[v.k] ?? this.aim(v.x, v.y, v.w, v.h, L), key = String(this.o.contrast);
    return v.light && this.stone.ahead(cam.x, cam.y, v.w, v.h, v.px, '', rim) || v.echo && this.heard.ahead(cam.x, cam.y, v.w, v.h, v.px, key, rim);
  }
  /** Work for a few milliseconds on what the room will need. True while there is more. */
  private ready(g: Game, P: PomScene, K: WickScene, W: number, H: number): boolean {
    const t0 = performance.now(), all = this.windows(g, P, K, W, H);
    do { let more = false; for (const v of all) if (v.light && this.back.prepare(g.def.place, g.level.w, v.w, v.h, v.px, this.roomNo(g)) || this.paintAhead(g, v, 1)) { more = true; break; } if (!more) return false; } while (performance.now() - t0 < 7);
    return true;
  }
  private roomNo(g: Game) { return g.def.id.charCodeAt(g.def.id.length - 1); }
  private aim(tx: number, ty: number, vw: number, vh: number, L: Level): Cam { return { x: L.w <= vw ? (L.w - vw) / 2 : clamp(tx - vw / 2, 0, L.w - vw), y: L.h <= vh ? L.h - vh : clamp(ty - vh * .58, 0, L.h - vh) }; }
  private cam(k: 'pom' | 'wick' | 'all', tx: number, ty: number, vw: number, vh: number, g: Game, dt: number): Cam {
    const L = g.level, { x: cx, y: cy } = this.aim(tx, ty, vw, vh, L);
    const c = this.cams[k] ??= { x: cx, y: cy }, q = 1 - Math.exp(-dt * 6);
    if (Math.abs(cx - c.x) > vw) { c.x = cx; c.y = cy; }
    c.x = mix(c.x, cx, q); c.y = mix(c.y, cy, q * .7);
    if (L.h > vh) c.y = clamp(clamp(c.y, ty - vh * .84, ty - vh * .24), 0, L.h - vh);      // a long fall never outruns the picture
    const px = this.canvas.width / vw * (this.o.show === 'both' && vw === VIEW_W ? .5 : 1); return { x: Math.round(c.x * px) / px, y: Math.round(c.y * px) / px };      // whole pixels: rock stays crisp and copies fast
  }

  draw(g: Game, dt: number) {
    this.t += dt; this.setLevel(g);
    const { width: W, height: H } = this.canvas, c = this.c, P = pomScene(g), K = wickScene(g);
    this.collectFx(g, P, K); this.stepMotes(dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    if (this.readying) {
      if (this.readying++ < 90 && this.ready(g, P, K, W, H)) { c.fillStyle = COL.ink; c.fillRect(0, 0, W, H); return; }
      this.readying = 0; this.lifted = this.t; if (this.shared(g)) this.join = 1;
    } else { const w = this.windows(g, P, K, W, H); this.paintAhead(g, w[this.turn++ % w.length], 2.5); }
    if (g.def.mode === 'fog') { this.fogView(g, P, W, H, dt); return; }
    const open = this.shared(g);
    this.join = clamp(this.join + (open ? dt : -dt) * 1.6);
    if (this.o.show === 'both') {
      const half = W / 2, px = half / VIEW_W, vh = H / px;
      if (this.join > 0) {                                   // both senses at once: Wick's picture with Pom's lines over it
        const vw = W / px, mx = (P.pom.x + P.wick.x) / 2, cam = this.cam('all', mx, (P.pom.y + P.wick.y) / 2, vw, vh, g, dt);
        this.lightHalf(g, K, 0, 0, W, H, px, cam, dt, true); this.echoHalf(g, P, 0, 0, W, H, px, cam, true);
        this.words(P.pom, P.wick, 0, 0, W, H, px, cam, 'both');
      }
      if (this.join < 1) {
        const off = this.join * half * 1.02;
        const cp = this.cam('pom', P.pom.x + P.pom.face * 1.2, P.pom.y, VIEW_W, vh, g, dt), cw = this.cam('wick', K.wick.x + K.wick.face * 1.2, K.wick.y, VIEW_W, vh, g, dt);
        this.echoHalf(g, P, -off, 0, half, H, px, cp, false); this.words(P.pom, P.wick, -off, 0, half, H, px, cp, 'pom');
        this.lightHalf(g, K, half + off, 0, half, H, px, cw, dt, false); this.words(K.pom, K.wick, half + off, 0, half, H, px, cw, 'wick');
        this.arrows(P.pom, P.wick, -off, half, H, px, cp, COL.teal); this.arrows(K.wick, K.pom, half + off, half, H, px, cw, COL.coral);
        c.setTransform(1, 0, 0, 1, 0, 0);
        if (this.o.active) { c.fillStyle = 'rgba(4,27,28,.42)'; c.fillRect(this.o.active === 'pom' ? half + off : -off, 0, half, H); }
        c.fillStyle = COL.cream; const lw = Math.max(3, H * .006); c.globalAlpha = 1 - this.join; for (const s of this.join ? [-1, 1] : [0]) c.fillRect(half + s * off - lw / 2, 0, lw, H); c.globalAlpha = 1;
      }
    } else {
      const px = Math.min(H / 15, W / VIEW_W), vw = W / px, vh = H / px, me = this.o.show === 'pom' ? P.pom : K.wick, cam = this.cam(this.o.show, me.x + me.face * 1.2, me.y, vw, vh, g, dt);
      if (this.o.show === 'wick' || open) this.lightHalf(g, K, 0, 0, W, H, px, cam, dt, open);
      if (this.o.show === 'pom' || open) this.echoHalf(g, P, 0, 0, W, H, px, cam, open);
      this.words(P.pom, P.wick, 0, 0, W, H, px, cam, open ? 'both' : this.o.show);
      if (!open) this.arrows(me, this.o.show === 'pom' ? P.wick : K.pom, 0, W, H, px, cam, this.o.show === 'pom' ? COL.teal : COL.coral);
    }
    if (g.s.phase === 'caught') this.lullOver(g, W, H);
    if (g.s.phase === 'exit' || g.s.phase === 'done') { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.ink; c.globalAlpha = g.s.phase === 'done' ? 1 : clamp(g.s.phaseT / .8); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    this.lift(g, W, H);
  }
  /** The dark that lifts when a room begins. */
  private lift(g: Game, W: number, H: number) { const a = Math.max(1 - g.s.tick / 36, 1 - (this.t - this.lifted) / .45); if (a <= 0) return; const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.ink; c.globalAlpha = clamp(a); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  private lullOver(g: Game, W: number, H: number) {            // a big soft paw closes over the picture and opens again
    const c = this.c, k = Math.sin(clamp(g.s.phaseT / 1.6) * Math.PI); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.plumDark;
    c.beginPath(); c.rect(0, 0, W, H); c.ellipse(W / 2, H / 2, W * .75 * Math.max(0, 1 - k * 1.02) + .01, H * .85 * Math.max(0, 1 - k * 1.02) + .01, 0, 0, 7, true); c.fill();
  }

  // ---- Pom ---------------------------------------------------------------------------
  /** Where the echoes reach, as a soft white picture, and the box that holds it: [x, y, w, h] in room units. */
  private maskEchoes(m: C2, P: PomScene, cam: Cam, vw: number, vh: number, fog: boolean): [number, number, number, number] {
    m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.clearRect(0, 0, m.canvas.width, m.canvas.height);
    const s = m.canvas.width / vw, R = fog ? 1.8 : 2.1, sx = P.pom.x, sy = P.pom.y - .5; m.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
    let x0 = sx - R, y0 = sy - R, x1 = sx + R, y1 = sy + R; const self = m.createRadialGradient(sx, sy, .6, sx, sy, R); self.addColorStop(0, 'rgba(255,255,255,.75)'); self.addColorStop(1, 'rgba(255,255,255,0)'); m.fillStyle = self; m.fillRect(x0, y0, R * 2, R * 2);
    for (const e of P.echoes) {
      const r = Math.min(e.r, e.t * RING_SPEED), a = clamp((ECHO_LIFE - e.t) / (ECHO_LIFE - .7)) ** .8; if (r < .05 || a <= 0) continue;
      // brightest where the call has just been, then settling evenly
      const near = mix(.72, .92, clamp(e.t * 1.6)), g = m.createRadialGradient(e.x, e.y, 0, e.x, e.y, r); g.addColorStop(0, `rgba(255,255,255,${a * near})`); g.addColorStop(.62, `rgba(255,255,255,${a * near})`); g.addColorStop(.86, `rgba(255,255,255,${a})`); g.addColorStop(.95, `rgba(255,255,255,${a * .5})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      m.fillStyle = g; m.beginPath(); if (e.aim === undefined) m.arc(e.x, e.y, r, 0, 7); else { m.moveTo(e.x, e.y); m.arc(e.x, e.y, r, e.aim - FOG_CONE, e.aim + FOG_CONE); m.closePath(); } m.fill();
      x0 = Math.min(x0, e.x - r); y0 = Math.min(y0, e.y - r); x1 = Math.max(x1, e.x + r); y1 = Math.max(y1, e.y + r);
    }
    x0 = Math.max(x0, cam.x); y0 = Math.max(y0, cam.y); return [x0, y0, Math.max(0, Math.min(x1, cam.x + vw) - x0), Math.max(0, Math.min(y1, cam.y + vh) - y0)];
  }
  /** Is any of this in the window? */
  private hears(v: EchoView, x: number, y: number, w: number, h: number): boolean {
    for (const l of v.lines ?? []) { let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (let i = 0; i < l.p.length; i += 2) { const X = l.p[i], Y = l.p[i + 1]; if (X < a) a = X; if (X > d) d = X; if (Y < b) b = Y; if (Y > e) e = Y; } if (d > x - .8 && a < x + w + .8 && e > y - .8 && b < y + h + .8) return true; }
    return false;
  }
  private echoHalf(g: Game, P: PomScene, X: number, Y: number, W: number, H: number, px: number, cam: Cam, over: boolean, fog = false) {
    this.spots.pom = { X, px, cam }; if (fog) this.spots.wick = this.spots.pom;
    const c = this.c, vw = W / px, vh = H / px, [ie, i] = this.ink, [me, m] = this.mask, w = Math.ceil(W), h = Math.ceil(H), lw = this.lineWidth(), look: HushLook = { place: g.def.place, t: this.t, calm: this.o.calm, contrast: this.o.contrast, fog };
    if (ie.width !== w || ie.height !== h) { ie.width = w; ie.height = h; } const mw = Math.ceil(w / 3), mh = Math.ceil(h / 3); if (me.width !== mw || me.height !== mh) { me.width = mw; me.height = mh; }
    c.save(); c.setTransform(px, 0, 0, px, X, Y); c.beginPath(); c.rect(0, 0, vw, vh); c.clip();
    if (!over) hushBack(c, vw, vh, cam.x, P.pom.x - cam.x, P.pom.y - 1 - cam.y, look);
    if (!fog) { this.heardBefore.listen(P.echoes, g.level, this.path); if (!over) { c.setTransform(px, 0, 0, px, X - cam.x * px, Y - cam.y * px); this.heardBefore.draw(c, this.o.contrast ? .42 : .26); } }
    const [bx, by, bw, bh] = this.maskEchoes(m, P, cam, vw, vh, fog), quiet = over ? P.items.filter(v => !v.always && this.hears(v, bx, by, bw, bh)) : P.items;
    // the room as the echoes find it, drawn only where one has been
    const ax = Math.floor((bx - cam.x) * px), ay = Math.floor((by - cam.y) * px), aw = Math.min(w - ax, Math.ceil(bw * px) + 2), ah = Math.min(h - ay, Math.ceil(bh * px) + 2);
    if (aw > 0 && ah > 0 && (!over || quiet.length)) {
      i.save(); i.setTransform(1, 0, 0, 1, 0, 0); i.beginPath(); i.rect(ax, ay, aw, ah); i.clip(); if (over) i.clearRect(ax, ay, aw, ah); else { i.fillStyle = '#0c4745'; i.fillRect(ax, ay, aw, ah); }
      i.setTransform(px, 0, 0, px, -cam.x * px, -cam.y * px); i.lineJoin = i.lineCap = 'round'; i.imageSmoothingQuality = 'low';
      if (!over) this.heard.draw(i, bx, by, bw, bh, px, String(this.o.contrast));
      for (const v of quiet) if (!v.always && this.hears(v, bx, by, bw, bh)) this.lines(i, v, lw, over);
      i.setTransform(1, 0, 0, 1, 0, 0); i.globalAlpha = 1; i.globalCompositeOperation = 'destination-in'; i.drawImage(me, 0, 0, w, h); i.restore();
      c.setTransform(1, 0, 0, 1, X, Y); c.drawImage(ie, ax, ay, aw, ah, ax, ay, aw, ah);
    }
    c.setTransform(px, 0, 0, px, X, Y); if (!over) hushDust(c, vw, vh, cam.x, cam.y, P.echoes, look);
    // rings, sounds and the friends themselves
    c.setTransform(px, 0, 0, px, X - cam.x * px, Y - cam.y * px); c.lineCap = c.lineJoin = 'round';
    if (!over) this.shimmer(c, P, cam, vw, vh);
    for (const e of P.echoes) for (let k = 0; k < 4; k++) {
      const wake = k === 3, r = (e.t - (wake ? 0 : k * .11)) * RING_SPEED - (wake ? .5 : 0); if (r <= 0 || r > e.r * 1.02) continue;
      const fade = (1 - r / (e.r * 1.04)) ** .7; c.strokeStyle = k ? COL.teal : '#b9fff2'; c.globalAlpha = wake ? .16 * fade : (.9 - k * .28) * fade; c.lineWidth = wake ? 1 : .1 - k * .025; c.lineCap = wake ? 'butt' : 'round'; c.beginPath();
      if (e.aim === undefined) c.arc(e.x, e.y, r, 0, 7); else c.arc(e.x, e.y, r, e.aim - FOG_CONE, e.aim + FOG_CONE); c.stroke();
    }
    c.globalAlpha = 1;
    for (const v of P.items) {
      if (v.always && this.hears(v, cam.x, cam.y, vw, vh)) this.lines(c, v, lw * 1.25, over);
      if (v.sound && v.sound.x > cam.x - 4 && v.sound.x < cam.x + vw + 4 && v.sound.y > cam.y - 4 && v.sound.y < cam.y + vh + 4) this.soundMark(c, v.sound);
      if (v.label && v.lx! > cam.x - 4 && v.lx! < cam.x + vw + 4 && v.ly! > cam.y - 2 && v.ly! < cam.y + vh + 2) this.text(c, v.label, v.lx!, v.ly!, .62, v.hot ? COL.yellow : COL.teal);
    }
    if (!over) {
      if (!fog) { c.strokeStyle = COL.teal; c.lineWidth = lw * .8; c.globalAlpha = .55; outlineWick(c, P.wick); c.globalAlpha = 1; } else { wickHalo(c, P.wick.x, P.wick.y, 1.7); wickHalo(c, P.wick.x, P.wick.y, .8); drawWick(c, P.wick, this.rc(g)); }
      drawPom(c, P.pom, this.rc(g)); this.chargeRing(c, P.pom); if (P.pom.acting > 0) this.noteWheel(c, P.pom.x, P.pom.y - 2.6, P.pom.aim);
    }
    this.drawMotes(c, 'pom');
    c.restore();
  }
  /** Stone answering: glints run along the rock just behind the front of a call, never further than the call itself. */
  private shimmer(c: C2, P: PomScene, cam: Cam, vw: number, vh: number) {
    if (this.o.calm) return; const q = this.glints;
    for (const e of P.echoes) { if (e.t > e.r / RING_SPEED + .8) continue; for (let i = 0; i < q.length; i += 2) {
      const x = q[i], y = q[i + 1]; if (x < cam.x || x > cam.x + vw || y < cam.y || y > cam.y + vh) continue; const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy), past = e.t - d / RING_SPEED; if (past < 0 || past > .8 || d > e.r * .95) continue;
      if (e.aim !== undefined) { const a = Math.atan2(dy, dx) - e.aim; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > FOG_CONE) continue; }
      const k = (1 - past / .8) ** 2 * (.25 + .75 * hash(i * 1.7)); c.globalAlpha = k * .9; halo(c, x, y, .1 + .24 * hash(i * 2.3), '#d8fff6', 'rgba(127,224,207,0)');
    } }
    c.globalAlpha = 1;
  }
  private lines(c: C2, v: EchoView, lw: number, over: boolean) {
    for (const l of v.lines ?? []) {
      c.beginPath(); if (l.smooth) smoothPath(c, l.p, l.close); else { c.moveTo(l.p[0], l.p[1]); for (let i = 2; i < l.p.length; i += 2) c.lineTo(l.p[i], l.p[i + 1]); if (l.close) c.closePath(); }
      c.setLineDash(l.dash ? [.26, .24] : []); c.strokeStyle = v.hot ? COL.yellow : COL.teal; const w = l.w ?? lw * 1.15;
      if (!over) { c.globalAlpha = .15; c.lineWidth = w * 4; c.stroke(); } c.globalAlpha = 1; c.lineWidth = w; c.stroke();
    }
    c.setLineDash([]);
  }
  /** Ongoing sounds Pom hears without calling: breath waves, chimes, clicks. */
  private soundMark(c: C2, s: NonNullable<EchoView['sound']>) {
    const ph = this.t * s.rate; c.strokeStyle = COL.yellow; c.lineWidth = .08;
    if (s.k === 'breath') for (let k = 0; k < 3; k++) { const a = Math.sin(ph * Math.PI * 2 - k * .5), l = 1.5 + s.amp; c.globalAlpha = clamp(.18 + (a + 1) * .3) * s.amp * 1.2; c.beginPath(); for (let i = 0; i <= 16; i++) c.lineTo(s.x - l + i * l / 8, s.y + k * .55 - .5 + Math.sin(i * 1.1 + ph * 5) * .16 * s.amp * (1 + a * .5)); c.stroke(); }
    else for (let k = 0; k < 2; k++) { const f = (ph + k * .5) % 1; c.globalAlpha = (1 - f) * .75 * s.amp; c.beginPath(); c.arc(s.x, s.y, .15 + f * (.7 + s.amp), 0, 7); c.stroke(); }
    c.globalAlpha = 1;
  }
  private chargeRing(c: C2, p: Pose) {
    if (p.charge <= 0) return; const k = p.charge < .28 ? 0 : p.charge < .85 ? 1 : 2, r = .95 + Math.min(p.charge, 1) * .5;
    c.strokeStyle = [COL.teal, COL.yellow, COL.coral][k]; c.lineWidth = .12; c.globalAlpha = .9; for (let i = 0; i <= k; i++) { c.beginPath(); c.arc(p.x + p.face * .5, p.y - 1.4, r + i * .24, -.9 - Math.PI * (p.face < 0 ? 1 : 0) + (p.face < 0 ? 1.0 : 0), .5 - Math.PI * (p.face < 0 ? 1 : 0) + (p.face < 0 ? .4 : 0)); c.stroke(); } c.globalAlpha = 1;
  }
  private noteWheel(c: C2, x: number, y: number, aim: number) {
    [['high', -1], ['mid', 0], ['low', 1]].forEach(([n, a]) => { const on = a === aim, yy = y + (a as number) * .55; rr(c, x - .75, yy - .25, 1.5, .5, .25); c.fillStyle = on ? COL.coral : '#0f4f4c'; c.fill(); this.text(c, n as string, x, yy + .14, .38, on ? '#2b1210' : COL.cream); });
  }

  // ---- Wick --------------------------------------------------------------------------
  private rc(g: Game): RC { return { t: this.t, pal: PALETTES[g.def.place], calm: this.o.calm, contrast: this.o.contrast, place: g.def.place }; }
  private lightHalf(g: Game, K: WickScene, X: number, Y: number, W: number, H: number, px: number, cam: Cam, dt: number, over: boolean) {
    this.spots.wick = { X, px, cam };
    const c = this.c, vw = W / px, vh = H / px, L = g.level, r: RC = { ...this.rc(g), from: cam.x, to: cam.x + vw }, pal = r.pal;
    c.save(); c.setTransform(px, 0, 0, px, X, Y); c.beginPath(); c.rect(0, 0, vw, vh); c.clip();
    const s2 = this.roomNo(g);
    this.back.draw(c, g.def.place, L.w, vw, vh, px, L.w > vw ? clamp(cam.x / (L.w - vw)) : 0, r.calm ? 0 : this.t, s2);
    c.translate(-cam.x, -cam.y);
    const vis = K.items.filter(v => v.x + v.w > cam.x - 3 && v.x < cam.x + vw + 3 && v.y + v.h > cam.y - 8 && v.y < cam.y + vh + 8).map(v => [ART[v.k], v] as const).filter(a => a[0]).sort((a, b) => (a[0].z ?? 0) - (b[0].z ?? 0));
    let i = 0; const paint = (to: number) => { for (; i < vis.length && (vis[i][0].z ?? 0) < to; i++) { const [a, v] = vis[i]; c.save(); if (STILL.has(v.k)) sprite(c, JSON.stringify(v) + r.place + r.calm + r.contrast, v.x - 3, v.y - 3, v.w + 6, v.h + 6, q => a.draw(q, v, r), true); else a.draw(c, v, r); c.restore(); } };
    paint(0); this.stone.draw(c, cam.x, cam.y, vw, vh, px, ''); paint(10);
    const [hx, hy] = headAt(K.wick, 1.72); wickHalo(c, hx, hy + 1.72); drawPom(c, K.pom, r); drawWick(c, K.wick, r); paint(99);
    // light: multiply a small dark picture with holes of warmth
    const [le, l] = this.lightmap, lw = Math.ceil(W / 6), lh = Math.ceil(H / 6); if (le.width !== lw || le.height !== lh) { le.width = lw; le.height = lh; }
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.fillStyle = this.o.contrast ? '#e4e4e4' : pal.ambient; l.fillRect(0, 0, lw, lh);
    l.setTransform(lw / vw, 0, 0, lw / vw, -cam.x * lw / vw, -cam.y * lw / vw); l.globalCompositeOperation = 'lighter';
    const glow = (x: number, y: number, R: number, a: number, col = '#ffdf8c') => { l.globalAlpha = a; halo(l, x, y, R, col); l.globalAlpha = 1; };
    glow(hx, hy + .12, 5.4, .6); glow(K.pom.x + K.pom.face * .1, K.pom.y - .8, 2.3, .34, '#ffd9cc');   // a friend never sinks into the dark
    for (const [a, v] of vis) { const q = a.glow?.(v); if (q) glow(q.x, q.y, q.r, .5, q.c); }
    const beam = K.beam.length ? [hx + K.wick.face * .14, hy, ...K.beam.slice(2)] : K.beam;      // out of the lantern itself, standing or seated
    this.beam(l, beam, .5, '#ffdf8c');
    c.setTransform(1, 0, 0, 1, X, Y); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(le, 0, 0, W, H);
    c.globalCompositeOperation = 'screen'; c.setTransform(px, 0, 0, px, X - cam.x * px, Y - cam.y * px); this.beam(c, beam, .34, '#ffdf8c'); c.globalCompositeOperation = 'source-over';
    this.drawMotes(c, 'wick');
    c.setTransform(px, 0, 0, px, X, Y); if (!r.calm) { mist(c, vw, vh, vh * .95, this.t * .5, pal.mist, .17); mist(c, vw, vh, vh * .1, this.t * .3 + 5, pal.mist, .1); }
    void dt; void over; c.restore();
  }
  private beam(c: C2, b: number[], a: number, col: string) {
    let w0 = .14, run = 0;
    for (let i = 0; i + 3 < b.length; i += 2) {
      const x = b[i], y = b[i + 1], X = b[i + 2], Y = b[i + 3], d = Math.hypot(X - x, Y - y) || 1, w1 = i === 0 ? w0 + d * .085 : w0 + d * .012, nx = -(Y - y) / d, ny = (X - x) / d;
      const g = c.createLinearGradient(x, y, X, Y); g.addColorStop(0, col); g.addColorStop(1, col + (i + 4 < b.length ? 'dd' : '66'));
      c.fillStyle = g; for (const [k, q] of [[1.35, a * .35], [1, a * .8], [.45, a]]) { c.globalAlpha = q; c.beginPath(); c.moveTo(x + nx * w0 * k, y + ny * w0 * k); c.lineTo(X + nx * w1 * k, Y + ny * w1 * k); c.lineTo(X - nx * w1 * k, Y - ny * w1 * k); c.lineTo(x - nx * w0 * k, y - ny * w0 * k); c.fill(); }
      w0 = Math.min(w1, .5); run += d;
    }
    c.globalAlpha = 1;
  }

  // ---- fog ---------------------------------------------------------------------------
  private fogView(g: Game, P: PomScene, W: number, H: number, dt: number) {
    const px = Math.min(H / 14, W / 20), vw = W / px, vh = H / px, ahead = P.items.find(v => v.watch !== undefined)?.watch, x0 = P.pom.x + P.pom.face * 1.5;
    const tx = ahead === undefined ? x0 : Math.min(Math.max(x0, ahead + 4 - vw / 2), P.pom.x + vw / 2 - 3), cam = this.cam('all', tx, P.pom.y, vw, vh, g, dt), c = this.c;       // lean ahead just far enough to keep both in sight
    this.echoHalf(g, P, 0, 0, W, H, px, cam, false, true);
    c.setTransform(px, 0, 0, px, 0, 0); if (!this.o.calm) {                                            // fog is all softness: heaped up small, then copied once
      const [fe, f] = this.fogbank, fw = Math.ceil(W / 5), fh = Math.ceil(H / 5); if (fe.width !== fw || fe.height !== fh) { fe.width = fw; fe.height = fh; } f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fw, fh); f.setTransform(fw / vw, 0, 0, fh / vh, 0, 0);
      for (let i = 0; i < 4; i++) mist(f, vw, vh, vh * (.2 + i * .25), this.t * (.4 + i * .15) + i * 3, FOG_TINT[g.def.place] ?? FOG_TINT[0], .24 + i * .05, 1.7);
      c.drawImage(fe, 0, 0, vw, vh);
    }
    c.translate(-cam.x, -cam.y); c.strokeStyle = COL.yellow; c.globalAlpha = .8; c.lineWidth = .1; c.lineCap = 'round'; const a = P.pom.aim, R = 1.9; c.beginPath(); c.arc(P.pom.x, P.pom.y - 1.2, R, a - .22, a + .22); c.stroke(); disc(c, P.pom.x + Math.cos(a) * (R + .3), P.pom.y - 1.2 + Math.sin(a) * (R + .3), .1, COL.yellow); c.globalAlpha = 1;
    this.words(P.pom, P.wick, 0, 0, W, H, px, cam, 'both');
    if (g.s.phase === 'exit' || g.s.phase === 'done') { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.ink; c.globalAlpha = g.s.phase === 'done' ? 1 : clamp(g.s.phaseT / .8); c.fillRect(0, 0, W, H); c.globalAlpha = 1; } this.lift(g, W, H);
  }

  // ---- overlays ----------------------------------------------------------------------
  private words(p: Pose, w: Pose, X: number, Y: number, W: number, H: number, px: number, cam: Cam, side: Who | 'both') {
    const c = this.c; c.save(); c.setTransform(1, 0, 0, 1, X, Y); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.setTransform(px, 0, 0, px, X - cam.x * px, Y - cam.y * px);
    const s = .9 * this.o.text, P = headAt(p, 2.7), K = headAt(w, 3.4), left = P[0] <= K[0] ? -1 : 1, gap = p.say && w.say && Math.abs(P[1] - K[1]) < 1.5 * s ? Math.max(0, 3.05 * s - Math.abs(P[0] - K[0])) / 2 : 0;      // two speaking side by side make room
    for (const [a, q, d] of [[p, P, left * gap], [w, K, -left * gap]] as const) if (a.say) drawWord(c, a.say, q[0] + d, q[1], s, side === 'both' ? a.who : side, clamp(-d / s, -1, 1));
    c.restore();
  }
  /** A small marker at the edge when the partner is out of view. */
  private arrows(me: Pose, other: Pose, X: number, W: number, H: number, px: number, cam: Cam, col: string) {
    const vw = W / px, dx = other.x - cam.x; if (dx > -.3 && dx < vw + .3) return;
    const c = this.c, s = dx < 0 ? -1 : 1, x = X + (s < 0 ? H * .035 : W - H * .035), y = clamp((other.y - 1 - cam.y) * px, H * .15, H * .85); void me;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = col; c.globalAlpha = .9; const q = H * .014; c.beginPath(); c.moveTo(x + s * q, y); c.lineTo(x - s * q * .8, y - q * 1.1); c.lineTo(x - s * q * .8, y + q * 1.1); c.fill(); c.globalAlpha = 1;
  }
  private text(c: C2, s: string, x: number, y: number, size: number, col: string) { c.font = `700 ${size * this.o.text}px Grandstander, sans-serif`; c.textAlign = 'center'; c.lineWidth = Math.min(.14, size * .2); c.strokeStyle = COL.ink; c.lineJoin = 'round'; if (col[1] > '4') c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }

  // ---- sparkles ----------------------------------------------------------------------
  private burst(w: Who, x: number, y: number, n: number, col: string, sp: number, g = 0, r = .07) { const L = this.motes[w]; for (let i = 0; i < n && L.length < 260; i++) { const a = hash(this.t * 9 + i * 1.7 + x) * 6.28, v = sp * (.3 + hash(i * 3.1 + this.t) * .9); L.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: .5 + hash(i + this.t) * .7, r: r * (.6 + hash(i * 5) * .9), c: col, g }); } }
  private collectFx(g: Game, P: PomScene, K: WickScene) {
    const each = (who: Who, l: Fx[]) => { for (const f of l) if (f.n > this.seen) {
      const col = who === 'pom' ? COL.teal : g.def.place === 3 ? '#d9a090' : COL.cream;
      if (f.t === 'land') this.burst(who, f.x, f.y, 7, col, 1.6, 2); else if (f.t === 'step') this.burst(who, f.x, f.y, 2, col, .7, 1, .045);
      else if (f.t === 'poof') this.burst(who, f.x, f.y, 20, col, 2.6, 0, .12); else if (f.t === 'keepsake' || f.t === 'solved') this.burst(who, f.x, f.y, 26, COL.yellow, 3.4, 1.5, .09);
      else if (f.t === 'note' && who === 'pom') this.burst(who, f.x, f.y, 9, COL.yellow, 2.2 + f.v! * .5, -1.5); else if (f.t === 'blink' && who === 'wick') { const [x, y] = headAt(K.wick, 1.72); this.burst(who, x, y, f.v ? 18 : 8, COL.yellow, 3); } else if (f.t === 'crunch') this.burst(who, f.x, f.y, 14, who === 'wick' ? COL.coral : COL.teal, 2.2, 4, .1);
      else if (f.t === 'open') this.burst(who, f.x, f.y, 16, COL.yellow, 2.4, 2);
    } };
    each('pom', P.fx); each('wick', K.fx); this.seen = g.s.fxN;
  }
  private stepMotes(dt: number) { for (const w of ['pom', 'wick'] as const) this.motes[w] = this.motes[w].filter(m => { m.life += dt; m.vy += m.g * dt; m.vx *= 1 - dt * 1.6; m.vy *= 1 - dt * 1.2; m.x += m.vx * dt; m.y += m.vy * dt; return m.life < m.max; }); }
  private drawMotes(c: C2, w: Who) { for (const m of this.motes[w]) { c.globalAlpha = 1 - m.life / m.max; disc(c, m.x, m.y, m.r, m.c); } c.globalAlpha = 1; }
}
export { HUE };
