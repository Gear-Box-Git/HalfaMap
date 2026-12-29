import type { Ent, RoomDef } from '../../core/types.ts';
import { DT, FOG_CONE, RING_SPEED } from '../../core/game.ts';
import { Rng } from '../../core/rng.ts';
import { GAP, breath, ground, humAt, touched, turn } from './common.ts';

/**
 * Glass over nothing. A pane only bears weight while it rings, and half of them are liars. Two little reflections cross
 * ahead once, showing the way; then Wick's player remembers which pane, and Pom's player sings it solid in time.
 */
const Y = 11, ROWS = [Y - 1.5, Y, Y + 1.5], PW = 1.9, STEP = 2.8, HOP = .72;
/** Each crossing: first pane, how many, which rows, and the bank before and after. */
const SEGS = [{ x: 9.9, n: 3, rows: [0, 1], from: 9, to: 18.3 }, { x: 27.9, n: 4, rows: [0, 1, 2], from: 27, to: 39.1 }, { x: 48.9, n: 5, rows: [0, 1, 2], from: 48, to: 62.9 }];
const facts = (n: number) => {
  const r = new Rng(n * 43 + 3); return SEGS.map(s => { for (;;) { const p: number[] = []; let at = 1; for (let i = 0; i < s.n; i++) { const c = s.rows.filter(k => Math.abs(k - at) < 2); at = r.pick(c); p.push(at); } if (new Set(p).size > 1 && !p.some((k, i) => i > 1 && k === p[i - 1] && k === p[i - 2])) return p; } });
};
const room: RoomDef = {
  id: 'fog-3', place: 2, name: 'The Path Shown Once', mode: 'fog', size: [74, 16], variants: [1, 8], minutes: 5,
  build(b, v) {
    const f = facts(v.w); ground(b, [[0, Y], [9, GAP], [18.3, Y], [27, GAP], [39.1, Y], [48, GAP], [62.9, Y]]); b.spawn(3, Y, 2.1, Y).exit(70, Y);
    SEGS.forEach((s, k) => {
      b.add('glassBell', s.from - 3.2, Y - 2.3, 1, 2.3, { id: 'gb' + k, play: -1 }); b.add('twins', 0, 0, 0, 0, { id: 'tw' + k, on: 0 });
      for (let i = 0; i < s.n; i++) for (const r of s.rows) b.add('hushPane', s.x + i * STEP, ROWS[r], PW, .38, { id: `p${k}${i}${r}`, true: f[k][i] === r, seg: k, i, r, solid: 0, ring: 0, full: 1, crack: 0, show: 0 });
    });
    b.vars = { ...breath(b, 1.7), path: f, seen: [false, false, false], hit: '', hitT: 0 };
  },
  update(g) {
    const s = g.s, V = s.vars, p = s.pom, P = g.all('hushPane');
    SEGS.forEach((q, k) => {
      const e = g.ent('gb' + k), t = g.ent('tw' + k), n = q.n + 1; if (!V.seen[k] && p.x > q.from - 5 && p.x < q.from) { V.seen[k] = true; e.play = -.5; }
      if (e.play < 0 && e.play > -1) e.play = Math.min(0, e.play + DT); else if (e.play === -1 && touched(g, e.x + .5, e.y + .7, .15)) { e.play = 0; g.fx('ring', e.x + .5, e.y, 'both', 0); }
      if (p.x > q.from + .5 && p.x < q.to) e.play = -1;                                     // no copying: they only cross while you watch from the bank
      t.on = 0; if (e.play < 0) return; const was = Math.floor(e.play / HOP); e.play += DT / Math.min(1.5, g.ease); const u = e.play / HOP, i = Math.floor(u), w = u - i; if (u > n + .6) { e.play = -1; return; }
      const at = (j: number): [number, number] => j < 0 ? [q.from - .6, Y] : j >= q.n ? [q.to + 1.2, Y] : [q.x + j * STEP + PW / 2 + .3, ROWS[V.path[k][j]]], a = at(Math.min(i, n) - 1), b = at(Math.min(i, n)), m = Math.min(1, w * 1.7);
      t.on = e.play + .01; t.x = a[0] + (b[0] - a[0]) * m; t.y = a[1] + (b[1] - a[1]) * m - Math.sin(m * Math.PI) * 1.1;
      if (i !== was && i > 0 && i <= q.n) { const c = g.ent(`p${k}${i - 1}${V.path[k][i - 1]}`); c.show = .55; g.fx('chime', c.x + 1, c.y, 'both', 2 + (2 - c.r) * 2); }
    });
    // one hum, one pane: the nearest one ahead to where the horn points. A little slack close by, or a level hum skips the very next pane
    const e = s.echoes[s.echoes.length - 1]; if (e?.aim !== undefined && e.t < DT * 1.5) { let best = 9; V.hit = ''; for (const c of P) { if (c.ring > 0 && c.ring > c.full * .5 || c.x < p.x) continue; const dx = c.x + PW / 2 - e.x, dy = c.y + .2 - e.y, d = Math.hypot(dx, dy), off = Math.abs(turn(Math.atan2(dy, dx) - e.aim)); if (d < 7 && off < FOG_CONE + (d < 3 ? .35 : .1) && off + d * .16 < best) { best = off + d * .16; V.hit = c.id; V.hitT = d / RING_SPEED; } } }
    if (V.hit && (V.hitT -= DT) <= 0) {
      const c = g.ent(V.hit); V.hit = '';
      if (c.true) { c.ring = c.full = 6 * g.ease; g.fx('chime', c.x + 1, c.y, 'both', 2 + (2 - c.r) * 2); g.progress(); }
      else { c.crack = 1; g.fx('crunch', c.x + 1, c.y); g.fx('giggle', c.x + 1, c.y); for (const o of P) if (o.ring > .3) o.ring = .3; }     // a liar: everything goes quiet
    }
    for (const c of P) { c.ring = Math.max(0, c.ring - DT); c.crack = Math.max(0, c.crack - DT); c.show = Math.max(0, c.show - DT); c.solid = c.ring > 0 ? 2 : 0; if (c.ring > 0 && g.standing(p, c) && !c.stood) { c.stood = true; g.progress(); } }
  },
  answer: v => JSON.stringify(facts(v.w)),
  hints: [
    { pom: 'Watch the two little reflections cross. Hum at the glass bell to see them again.', wick: 'Remember which panes they use. Say it out loud together: up, middle, down.' },
    { pom: 'Point your horn at a pane and hum. A true one rings and holds you for a while.', wick: 'Tell Pom which pane is next. Hop on while it rings, and do not wait long.' },
    { pom: 'Keep a puff of breath for the next pane. Ring one, hop, ring one, hop.', wick: 'If a pane goes "tink", it was a liar. Go back and look at the reflections once more.' },
  ],
  *bot(b, g) {
    const V = g.s.vars, s = () => g.s.pom;
    for (const [k, q] of SEGS.entries()) for (let n = 0; s().x < q.to; n++) {
      if (n > 12) throw new Error('panes ' + b.where()); if (s().x < q.from - 5) yield* b.walk('pom', q.from - 3.4); yield* b.until(() => V.seen[k] && g.ent('gb' + k).play === -1, 15, 'reflections');
      yield* b.walk('pom', q.from - .45, { eps: .08 }); yield* b.until(() => V.breath > 2.8, 20); let ok = true;
      for (let i = 0; i < q.n && ok; i++) {
        const c = g.ent(`p${k}${i}${V.path[k][i]}`) as Ent; for (let h = 0; c.ring < 1.5 && h < 3; h++) { yield* humAt(b, g, c.x + PW / 2, c.y + .2); yield* b.wait(.6); }
        if (s().poof > 0) { ok = false; break; } yield* b.leap('pom', c.x + PW / 2 + .1); ok = g.standing(s(), c); if (ok) yield* b.walk('pom', c.x + PW - .55, { eps: .15, hop: false });
      }
      if (ok) yield* b.leap('pom', q.to + 1); yield* b.until(() => s().poof <= 0 && s().ground, 8);
    }
    yield* b.leave();
  },
};
export default room;
