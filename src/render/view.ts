/** Draws the two halves (or one shared picture) from their scenes. */
import type { Game } from '../core/game.ts';
import { ECHO_LIFE, FOG_CONE, RING_SPEED } from '../core/game.ts';
import type { EchoView, Fx, Who } from '../core/types.ts';
import { pomScene, wickScene, type PomScene, type Pose, type WickScene } from '../core/scene.ts';
import { ART, COL, HUE, PALETTES, canvas, clamp, disc, hash, mix, rr, smoothPath, type C2, type RC } from './base.ts';
import { Backdrop, mist } from './backdrop.ts';
import { drawPom, drawWick, outlinePom, outlineWick, wickHalo } from './friends.ts';
import { paintRock, rockPath, trace, type Loop } from './rock.ts';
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
const VIEW_W = 14;

export class View {
  readonly canvas: HTMLCanvasElement; private c: C2;
  private ink: [HTMLCanvasElement, C2] = canvas(1, 1); private mask: [HTMLCanvasElement, C2] = canvas(1, 1); private lightmap: [HTMLCanvasElement, C2] = canvas(1, 1);
  private back = new Backdrop();
  private level: object | null = null; private loops: Loop[] = []; private path!: Path2D; private tiles = new Map<string, HTMLCanvasElement>(); private tileKey = '';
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
    if (this.level === g.level) return;
    this.level = g.level; this.loops = trace(g.level); this.path = rockPath(this.loops); this.tiles.clear(); this.cams = { pom: null, wick: null, all: null }; this.motes = { pom: [], wick: [] }; this.seen = g.s.fxN;
  }
  private cam(k: 'pom' | 'wick' | 'all', tx: number, ty: number, vw: number, vh: number, g: Game, dt: number): Cam {
    const L = g.level, cx = L.w <= vw ? (L.w - vw) / 2 : clamp(tx - vw / 2, 0, L.w - vw), cy = L.h <= vh ? (L.h - vh) : clamp(ty - vh * .58, 0, L.h - vh);
    const c = this.cams[k] ??= { x: cx, y: cy }, q = 1 - Math.exp(-dt * 6);
    if (Math.abs(cx - c.x) > vw) { c.x = cx; c.y = cy; }
    c.x = mix(c.x, cx, q); c.y = mix(c.y, cy, q * .7);
    return c;
  }

  draw(g: Game, dt: number) {
    this.t += dt; this.setLevel(g);
    const { width: W, height: H } = this.canvas, c = this.c, P = pomScene(g), K = wickScene(g);
    this.collectFx(g, P, K); this.stepMotes(dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    if (g.def.mode === 'fog') { this.fogView(g, P, W, H, dt); return; }
    const open = g.def.mode === 'open' || g.s.lean > 0 || g.s.vars.joined;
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
    if (g.s.tick < 36) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.ink; c.globalAlpha = 1 - g.s.tick / 36; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  private lullOver(g: Game, W: number, H: number) {            // a big soft paw closes over the picture and opens again
    const c = this.c, k = Math.sin(clamp(g.s.phaseT / 1.6) * Math.PI); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.plumDark;
    c.beginPath(); c.rect(0, 0, W, H); c.ellipse(W / 2, H / 2, W * .75 * Math.max(0, 1 - k * 1.02) + .01, H * .85 * Math.max(0, 1 - k * 1.02) + .01, 0, 0, 7, true); c.fill();
  }

  // ---- Pom ---------------------------------------------------------------------------
  private maskEchoes(m: C2, P: PomScene, cam: Cam, vw: number, vh: number, fog: boolean) {
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, m.canvas.width, m.canvas.height);
    const s = m.canvas.width / vw; m.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
    const self = m.createRadialGradient(P.pom.x, P.pom.y - .5, .6, P.pom.x, P.pom.y - .5, fog ? 1.8 : 2.1); self.addColorStop(0, 'rgba(255,255,255,.75)'); self.addColorStop(1, 'rgba(255,255,255,0)'); m.fillStyle = self; m.fillRect(cam.x, cam.y, vw, vh);
    for (const e of P.echoes) {
      const r = Math.min(e.r, e.t * RING_SPEED), a = clamp((ECHO_LIFE - e.t) / (ECHO_LIFE - .7)); if (r < .05 || a <= 0) continue;
      const g = m.createRadialGradient(e.x, e.y, 0, e.x, e.y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.9, `rgba(255,255,255,${a * .92})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      m.fillStyle = g; m.beginPath(); if (e.aim === undefined) m.arc(e.x, e.y, r, 0, 7); else { m.moveTo(e.x, e.y); m.arc(e.x, e.y, r, e.aim - FOG_CONE, e.aim + FOG_CONE); m.closePath(); } m.fill();
    }
  }
  private echoHalf(g: Game, P: PomScene, X: number, Y: number, W: number, H: number, px: number, cam: Cam, over: boolean, fog = false) {
    this.spots.pom = { X, px, cam }; if (fog) this.spots.wick = this.spots.pom;
    const c = this.c, vw = W / px, vh = H / px, [ie, i] = this.ink, [me, m] = this.mask, w = Math.ceil(W), h = Math.ceil(H);
    if (ie.width !== w || ie.height !== h) { ie.width = w; ie.height = h; } const mw = Math.ceil(w / 3), mh = Math.ceil(h / 3); if (me.width !== mw || me.height !== mh) { me.width = mw; me.height = mh; }
    this.maskEchoes(m, P, cam, vw, vh, fog);
    c.save(); c.setTransform(1, 0, 0, 1, X, Y); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    if (!over) this.hollowDark(g, W, H, px, cam, P.pom);
    // ground glow where the echo has been
    i.setTransform(1, 0, 0, 1, 0, 0); i.globalCompositeOperation = 'source-over'; i.clearRect(0, 0, w, h);
    if (!over) { i.fillStyle = '#0c4745'; i.fillRect(0, 0, w, h); }
    i.setTransform(px, 0, 0, px, -cam.x * px, -cam.y * px); i.lineJoin = i.lineCap = 'round';
    if (!over) { i.fillStyle = COL.deep; i.fill(this.path); }
    const lw = this.o.contrast ? .11 : .075;
    if (!over || fog) { i.strokeStyle = COL.teal; i.globalAlpha = .16; i.lineWidth = lw * 4.5; i.stroke(this.path); i.globalAlpha = 1; i.lineWidth = lw; i.stroke(this.path); }
    for (const v of P.items) if (!v.always) this.lines(i, v, lw, over);
    i.setTransform(1, 0, 0, 1, 0, 0); i.globalCompositeOperation = 'destination-in'; i.drawImage(me, 0, 0, w, h); i.globalCompositeOperation = 'source-over';
    c.drawImage(ie, 0, 0);
    // rings, sounds and the friends themselves
    c.setTransform(px, 0, 0, px, X - cam.x * px, Y - cam.y * px); c.lineCap = c.lineJoin = 'round';
    for (const e of P.echoes) for (let k = 0; k < 3; k++) {
      const r = (e.t - k * .11) * RING_SPEED; if (r <= 0 || r > e.r * 1.02) continue;
      c.strokeStyle = COL.teal; c.globalAlpha = (.85 - k * .25) * (1 - r / (e.r * 1.04)) ** .7; c.lineWidth = .09 - k * .02; c.beginPath();
      if (e.aim === undefined) c.arc(e.x, e.y, r, 0, 7); else c.arc(e.x, e.y, r, e.aim - FOG_CONE, e.aim + FOG_CONE); c.stroke();
    }
    c.globalAlpha = 1;
    for (const v of P.items) { if (v.always) this.lines(c, v, lw * 1.25, over); if (v.sound) this.soundMark(c, v.sound); if (v.label) this.text(c, v.label, v.lx!, v.ly!, .62, v.hot ? COL.yellow : COL.teal); }
    if (!over) {
      if (!fog) { c.strokeStyle = COL.teal; c.lineWidth = lw * .8; c.globalAlpha = .55; outlineWick(c, P.wick); c.globalAlpha = 1; } else { wickHalo(c, P.wick.x, P.wick.y, .8); drawWick(c, P.wick, this.rc(g)); }
      drawPom(c, P.pom, this.rc(g)); this.chargeRing(c, P.pom); if (P.pom.acting > 0) this.noteWheel(c, P.pom.x, P.pom.y - 2.6, P.pom.aim);
    }
    this.drawMotes(c, 'pom');
    c.restore();
  }
  /** The quiet dark behind the echoes: a breath of teal, and far canyon walls too faint to mistake for ground. */
  private hollowDark(g: Game, W: number, H: number, px: number, cam: Cam, p: Pose) {
    const c = this.c, x = (p.x - cam.x) * px, y = (p.y - 1 - cam.y) * px, q = c.createRadialGradient(x, y, 0, x, y, H * .8);
    q.addColorStop(0, '#0a3534'); q.addColorStop(.45, '#062827'); q.addColorStop(1, COL.ink); c.fillStyle = q; c.fillRect(0, 0, W, H);
    c.strokeStyle = COL.teal; c.lineCap = 'round';
    for (let k = 0; k < 4; k++) { c.globalAlpha = .035 + k * .014; c.lineWidth = px * .05; c.beginPath(); const o = cam.x * (.1 + k * .09), s = g.def.place * 3 + k * 2.1; for (let i = 0; i <= 40; i++) { const u = i / 40 * W / px + o; c.lineTo(i / 40 * W, H * (.24 + k * .15) + (Math.sin(u * .33 + s) + Math.sin(u * .71 + s * 2) * .5) * px * .9); } c.stroke(); }
    c.fillStyle = COL.teal; for (let k = 0; k < 26; k++) { const u = (hash(k * 3.3) * 40 - cam.x * .5 + this.t * (this.o.calm ? 0 : .12) * (k % 3 + 1)) % (W / px + 2), v = hash(k * 7.1) * H / px + Math.sin(this.t * .4 + k) * .2; c.globalAlpha = .08 + hash(k) * .14; c.beginPath(); c.arc((u < 0 ? u + W / px + 2 : u) * px, v * px, px * (.02 + hash(k * 9) * .035), 0, 7); c.fill(); }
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
  private rock(g: Game, cam: Cam, vw: number, px: number) {
    const L = g.level, seed = g.def.id.length * 7 + g.def.place * 31 + L.w, tw = 512, key = px.toFixed(2) + this.o.contrast;
    if (key !== this.tileKey) { this.tiles.clear(); this.tileKey = key; }
    const step = tw / px, c = this.c;
    for (let i = Math.floor(cam.x / step); i <= Math.floor((cam.x + vw) / step); i++) {
      let im = this.tiles.get('' + i);
      if (!im) { const [el, q] = canvas(tw + 2, L.h * px); q.setTransform(px, 0, 0, px, -i * tw, 0); paintRock(q, L, this.loops, this.path, PALETTES[g.def.place], seed, i * step, (i + 1) * step); this.tiles.set('' + i, im = el); }
      c.drawImage(im, i * step, 0, im.width / px, im.height / px);
    }
  }
  private rc(g: Game): RC { return { t: this.t, pal: PALETTES[g.def.place], calm: this.o.calm, contrast: this.o.contrast, place: g.def.place }; }
  private lightHalf(g: Game, K: WickScene, X: number, Y: number, W: number, H: number, px: number, cam: Cam, dt: number, over: boolean) {
    this.spots.wick = { X, px, cam };
    const c = this.c, vw = W / px, vh = H / px, L = g.level, r = this.rc(g), pal = r.pal;
    c.save(); c.setTransform(px, 0, 0, px, X, Y); c.beginPath(); c.rect(0, 0, vw, vh); c.clip();
    const s2 = g.def.id.charCodeAt(g.def.id.length - 1);
    this.back.draw(c, g.def.place, L.w, vw, vh, px, L.w > vw ? clamp(cam.x / (L.w - vw)) : 0, r.calm ? 0 : this.t, s2);
    c.translate(-cam.x, -cam.y);
    const vis = K.items.filter(v => v.x + v.w > cam.x - 3 && v.x < cam.x + vw + 3).map(v => [ART[v.k], v] as const).filter(a => a[0]).sort((a, b) => (a[0].z ?? 0) - (b[0].z ?? 0));
    let i = 0; const paint = (to: number) => { for (; i < vis.length && (vis[i][0].z ?? 0) < to; i++) { c.save(); vis[i][0].draw(c, vis[i][1], r); c.restore(); } };
    paint(0); this.rock(g, cam, vw, px); paint(10);
    wickHalo(c, K.wick.x, K.wick.y); drawPom(c, K.pom, r); drawWick(c, K.wick, r); paint(99);
    // light: multiply a small dark picture with holes of warmth
    const [le, l] = this.lightmap, lw = Math.ceil(W / 6), lh = Math.ceil(H / 6); if (le.width !== lw || le.height !== lh) { le.width = lw; le.height = lh; }
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.fillStyle = this.o.contrast ? '#e4e4e4' : pal.ambient; l.fillRect(0, 0, lw, lh);
    l.setTransform(lw / vw, 0, 0, lw / vw, -cam.x * lw / vw, -cam.y * lw / vw); l.globalCompositeOperation = 'lighter';
    const glow = (x: number, y: number, R: number, a: number, col = '#ffdf8c') => { const q = l.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); l.globalAlpha = a; l.fillStyle = q; l.fillRect(x - R, y - R, R * 2, R * 2); l.globalAlpha = 1; };
    glow(K.wick.x, K.wick.y - 1.6, 5, .55); for (const [a, v] of vis) { const q = a.glow?.(v); if (q) glow(q.x, q.y, q.r, .5, q.c); }
    this.beam(l, K.beam, .5, '#ffdf8c');
    c.setTransform(1, 0, 0, 1, X, Y); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(le, 0, 0, W, H);
    c.globalCompositeOperation = 'screen'; c.setTransform(px, 0, 0, px, X - cam.x * px, Y - cam.y * px); this.beam(c, K.beam, .34, '#ffdf8c'); c.globalCompositeOperation = 'source-over';
    this.drawMotes(c, 'wick');
    c.setTransform(px, 0, 0, px, X, Y); if (!r.calm) { mist(c, vw, vh, vh * .93, this.t * .5, pal.mist, .2); mist(c, vw, vh, vh * .1, this.t * .3 + 5, pal.mist, .1); }
    void dt; void over; c.restore();
  }
  private beam(c: C2, b: number[], a: number, col: string) {
    let w0 = .14, run = 0;
    for (let i = 0; i + 3 < b.length; i += 2) {
      const x = b[i], y = b[i + 1], X = b[i + 2], Y = b[i + 3], d = Math.hypot(X - x, Y - y) || 1, w1 = i === 0 ? w0 + d * .085 : w0 + d * .012, nx = -(Y - y) / d, ny = (X - x) / d;
      const g = c.createLinearGradient(x, y, X, Y); g.addColorStop(0, col); g.addColorStop(1, col + (i + 4 < b.length ? 'dd' : '66'));
      c.fillStyle = g; for (const [k, q] of [[1, a], [.45, a]]) { c.globalAlpha = q; c.beginPath(); c.moveTo(x + nx * w0 * k, y + ny * w0 * k); c.lineTo(X + nx * w1 * k, Y + ny * w1 * k); c.lineTo(X - nx * w1 * k, Y - ny * w1 * k); c.lineTo(x - nx * w0 * k, y - ny * w0 * k); c.fill(); }
      w0 = Math.min(w1, .5); run += d;
    }
    c.globalAlpha = 1;
  }

  // ---- fog ---------------------------------------------------------------------------
  private fogView(g: Game, P: PomScene, W: number, H: number, dt: number) {
    const px = Math.min(H / 14, W / 20), vw = W / px, vh = H / px, cam = this.cam('all', P.pom.x + P.pom.face * 1.5, P.pom.y, vw, vh, g, dt), c = this.c;
    this.echoHalf(g, P, 0, 0, W, H, px, cam, false, true);
    c.setTransform(px, 0, 0, px, 0, 0); if (!this.o.calm) for (let i = 0; i < 4; i++) mist(c, vw, vh, vh * (.25 + i * .22), this.t * (.4 + i * .15) + i * 3, '#5f9d95', .16);
    c.translate(-cam.x, -cam.y); c.strokeStyle = COL.yellow; c.globalAlpha = .8; c.lineWidth = .1; c.lineCap = 'round'; const a = P.pom.aim, R = 1.9; c.beginPath(); c.arc(P.pom.x, P.pom.y - 1.2, R, a - .22, a + .22); c.stroke(); disc(c, P.pom.x + Math.cos(a) * (R + .3), P.pom.y - 1.2 + Math.sin(a) * (R + .3), .1, COL.yellow); c.globalAlpha = 1;
    this.words(P.pom, P.wick, 0, 0, W, H, px, cam, 'both');
    if (g.s.phase !== 'play' || g.s.tick < 36) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.ink; c.globalAlpha = g.s.phase === 'done' ? 1 : g.s.phase === 'exit' ? clamp(g.s.phaseT / .8) : 1 - g.s.tick / 36; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }

  // ---- overlays ----------------------------------------------------------------------
  private words(p: Pose, w: Pose, X: number, Y: number, W: number, H: number, px: number, cam: Cam, side: Who | 'both') {
    const c = this.c; c.save(); c.setTransform(1, 0, 0, 1, X, Y); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.setTransform(px, 0, 0, px, X - cam.x * px, Y - cam.y * px);
    for (const a of [p, w]) if (a.say) drawWord(c, a.say, a.x, a.y - (a.who === 'pom' ? 2.7 : 3.4), .9 * this.o.text, side === 'both' ? (a.who === 'pom' ? 'pom' : 'wick') : side);
    c.restore();
  }
  /** A small marker at the edge when the partner is out of view. */
  private arrows(me: Pose, other: Pose, X: number, W: number, H: number, px: number, cam: Cam, col: string) {
    const vw = W / px, dx = other.x - cam.x; if (dx > -.3 && dx < vw + .3) return;
    const c = this.c, s = dx < 0 ? -1 : 1, x = X + (s < 0 ? H * .035 : W - H * .035), y = clamp((other.y - 1 - cam.y) * px, H * .15, H * .85); void me;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = col; c.globalAlpha = .9; const q = H * .014; c.beginPath(); c.moveTo(x + s * q, y); c.lineTo(x - s * q * .8, y - q * 1.1); c.lineTo(x - s * q * .8, y + q * 1.1); c.fill(); c.globalAlpha = 1;
  }
  private text(c: C2, s: string, x: number, y: number, size: number, col: string) { c.font = `700 ${size * this.o.text}px Grandstander, sans-serif`; c.textAlign = 'center'; c.lineWidth = .14; c.strokeStyle = COL.ink; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }

  // ---- sparkles ----------------------------------------------------------------------
  private burst(w: Who, x: number, y: number, n: number, col: string, sp: number, g = 0, r = .07) { const L = this.motes[w]; for (let i = 0; i < n && L.length < 260; i++) { const a = hash(this.t * 9 + i * 1.7 + x) * 6.28, v = sp * (.3 + hash(i * 3.1 + this.t) * .9); L.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: .5 + hash(i + this.t) * .7, r: r * (.6 + hash(i * 5) * .9), c: col, g }); } }
  private collectFx(g: Game, P: PomScene, K: WickScene) {
    const each = (who: Who, l: Fx[]) => { for (const f of l) if (f.n > this.seen) {
      const col = who === 'pom' ? COL.teal : g.def.place === 3 ? '#d9a090' : COL.cream;
      if (f.t === 'land') this.burst(who, f.x, f.y, 7, col, 1.6, 2); else if (f.t === 'step') this.burst(who, f.x, f.y, 2, col, .7, 1, .045);
      else if (f.t === 'poof') this.burst(who, f.x, f.y, 20, col, 2.6, 0, .12); else if (f.t === 'keepsake' || f.t === 'solved') this.burst(who, f.x, f.y, 26, COL.yellow, 3.4, 1.5, .09);
      else if (f.t === 'note' && who === 'pom') this.burst(who, f.x, f.y, 9, COL.yellow, 2.2 + f.v! * .5, -1.5); else if (f.t === 'blink' && who === 'wick') this.burst(who, f.x, f.y, f.v ? 18 : 8, COL.yellow, 3); else if (f.t === 'crunch') this.burst(who, f.x, f.y, 14, who === 'wick' ? COL.coral : COL.teal, 2.2, 4, .1);
      else if (f.t === 'open') this.burst(who, f.x, f.y, 16, COL.yellow, 2.4, 2);
    } };
    each('pom', P.fx); each('wick', K.fx); this.seen = g.s.fxN;
  }
  private stepMotes(dt: number) { for (const w of ['pom', 'wick'] as const) this.motes[w] = this.motes[w].filter(m => { m.life += dt; m.vy += m.g * dt; m.vx *= 1 - dt * 1.6; m.vy *= 1 - dt * 1.2; m.x += m.vx * dt; m.y += m.vy * dt; return m.life < m.max; }); }
  private drawMotes(c: C2, w: Who) { for (const m of this.motes[w]) { c.globalAlpha = 1 - m.life / m.max; disc(c, m.x, m.y, m.r, m.c); } c.globalAlpha = 1; }
}
export { HUE };
