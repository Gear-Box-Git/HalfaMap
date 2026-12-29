// Measures the sound, since a machine cannot listen. Renders music, places, effects, loops and the bell offline in Chromium.
//   NODE_PATH=$(npm root -g) node tools/audio-check.mjs [--only music,moves,fx,pitch,mix,loops,bell,live] [--spec] [--v]
// --spec also writes shots/audio/*.wav and spectrogram pictures. Exits 1 if any check fails.
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import * as esbuild from 'esbuild'; import http from 'node:http';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const a = process.argv.slice(2), only = a.includes('--only') ? a[a.indexOf('--only') + 1].split(',') : null, on = n => !only || only.includes(n), verbose = a.includes('--v'), spec = a.includes('--spec');
const src = `import { Sound } from './src/audio/sound.ts'; import { FX_NAMES } from './src/audio/effects.ts'; import { sungHz } from './src/audio/theory.ts';
const SR = 44100, db = x => 20 * Math.log10(Math.max(1e-9, x));
/** steps: [[time, method, ...args]] */
async function render(dur, steps, vol) {
  const c = new OfflineAudioContext(2, Math.ceil(dur * SR), SR), s = new Sound(c, 3); s.setVolumes({ master: 1, music: .7, effects: .9, ambience: .7, ...vol }); let i = 0, loops = null, most = 0; steps = steps.slice().sort((a, b) => a[0] - b[0]);
  const go = t => { while (i < steps.length && steps[i][0] <= t + 1e-6) { const [, m, ...r] = steps[i++]; if (m === 'loops') loops = r[0]; else s[m](...r); } if (loops) s.loops(loops); s.pump(); most = Math.max(most, s.stats.voices); };
  go(0); for (let t = .1; t < dur - .02; t += .1) c.suspend(t).then(() => { try { go(t); } catch (e) { console.error('at', t, JSON.stringify(steps[i - 1]), e.stack); } return c.resume(); });
  const t0 = performance.now(), b = await c.startRendering(); const L = b.getChannelData(0), R = b.getChannelData(1); window.last = [L, R]; return { L, R, ms: performance.now() - t0, most };
}
function stats({ L, R, ms, most }, from = 0, to = L.length / SR) {
  let pk = 0, e = 0, bad = 0, jump = 0, n = 0; const A = Math.floor(from * SR), B = Math.min(L.length, Math.floor(to * SR)); const win = []; let w = 0, wn = 0, lp = 0, hi = 0; const k = 1 - Math.exp(-2 * Math.PI * 5000 / SR);
  for (let i = A; i < B; i++) { const l = L[i], r = R[i]; if (!Number.isFinite(l) || !Number.isFinite(r)) { bad++; continue; } const m = Math.max(Math.abs(l), Math.abs(r)); if (m > pk) pk = m; const q = (l * l + r * r) / 2; e += q; w += q; n++; lp += k * (l - lp); hi += (l - lp) ** 2; if (i > A) jump = Math.max(jump, Math.abs(l - L[i - 1])); if (++wn === 4410) { win.push(Math.sqrt(w / wn)); w = wn = 0; } }
  const s = win.slice().sort((x, y) => x - y); let gap = 0, g = 0; for (const x of win) { g = x < 3e-5 ? g + .1 : 0; gap = Math.max(gap, g); }
  return { peak: +db(pk).toFixed(1), rms: +db(Math.sqrt(e / n)).toFixed(1), loud: +db(s[Math.floor(s.length * .95)] ?? Math.sqrt(e / n)).toFixed(1), quiet: +db(s[Math.floor(s.length * .1)] ?? 0).toFixed(1), high: +(hi / Math.max(1e-12, e) * 100).toFixed(1), bad, gap: +gap.toFixed(1), jump: +jump.toFixed(3), most, x: +((B / SR) * 1000 / ms).toFixed(0) };
}
/** Energy at one frequency, windowed. */
function at(x, f, from, d) { const A = Math.floor(from * SR), N = Math.floor(d * SR); let re = 0, im = 0; for (let i = 0; i < N; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / N), p = 2 * Math.PI * f * i / SR, v = x[A + i] * w; re += v * Math.cos(p); im += v * Math.sin(p); } return Math.hypot(re, im) * 4 / N; }
/** Strongest frequency between lo and hi, searched in fine steps. */
function pitch(x, from, d, lo = 120, hi = 1400) { let best = 0, bf = 0; for (let f = lo; f < hi; f *= 1.004) { const e = at(x, f, from, d); if (e > best) { best = e; bf = f; } } const c0 = bf; for (let k = -12; k <= 12; k++) { const f = c0 * 2 ** (k * 1 / 1200), e = at(x, f, from, d); if (e > best) { best = e; bf = f; } } return bf; }
Object.assign(window, { render, stats, at, pitch, db, FX_NAMES, sungHz, Sound, SR });
window.wav = () => { const [L, R] = window.last, n = L.length, b = new DataView(new ArrayBuffer(44 + n * 4)), S = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); S(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); S(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, SR, true); b.setUint32(28, SR * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); S(36, 'data'); b.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) { b.setInt16(44 + i * 4, L[i] * 32767, true); b.setInt16(46 + i * 4, R[i] * 32767, true); } let s = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };`;
const js = (await esbuild.build({ stdin: { contents: src, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'iife', target: 'chrome120' })).outputFiles[0].text;
const srv = http.createServer((_, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>x</title>'); }).listen(0);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(); p.on('pageerror', e => { console.error('page error', e.message); fails++; }); p.on('console', m => { if (m.type() === 'error') { console.error(m.text()); fails++; } }); await p.goto(`http://localhost:${srv.address().port}/`); await p.addScriptTag({ content: js });
let fails = 0, done = 0; const ok = (c, name, info = '') => { done++; if (!c) fails++; if (!c || verbose) console.log(`${c ? '  ok ' : 'FAIL '} ${name} ${typeof info === 'string' ? info : JSON.stringify(info)}`); };
const run = (dur, steps, vol, from, to) => p.evaluate(async ([d, s, v, f, t]) => stats(await render(d, s, v), f ?? 0, t ?? d), [dur, steps, vol, from, to]);
const picture = async name => { if (!spec) return; mkdirSync('shots/audio', { recursive: true }); const f = 'shots/audio/' + name; writeFileSync(f + '.wav', Buffer.from(await p.evaluate('wav()'), 'base64')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f + '.wav', '-lavfi', 'aformat=channel_layouts=mono,aresample=8000,showspectrumpic=s=1100x420:legend=1:scale=log:drange=80', f + '.png']); };
const mood = (mode, place = 0, tension = 0, closeness = .5) => ({ mode, place, tension, closeness }), PL = ['rim', 'reed', 'mirror', 'den', 'bell'];
const base = (n, s) => { ok(s.bad === 0, n + ' finite', s); ok(s.peak < -.4, n + ' peak', s); };
let music = {};
if (on('music')) {
  console.log('music and room tone'); const LEN = 75;
  for (const [name, m] of [...PL.map((n, i) => ['room ' + n, mood('room', i)]), ['title', mood('title')], ['opening', mood('opening', 4)], ['fog', mood('fog', 1)], ...[0, .5, 1].map(c => ['camp ' + c, mood('camp', 1, 0, c)]), ['ride', mood('ride', 3)], ['bell', mood('bell', 4)], ['epilogue', mood('epilogue', 4)], ['credits', mood('credits', 4)]]) {
    const s = await run(LEN, [[0, 'setMood', m]], {}, 4); music[name] = s; console.log('  ' + name.padEnd(13), JSON.stringify(s)); base(name, s); await picture(name.replace(' ', '-'));
    const quietMode = name === 'fog'; ok(s.rms > (quietMode ? -52 : -40) && s.rms < (quietMode ? -32 : -20), name + ' level', s); ok(s.gap < 1, name + ' never dead silent', s); ok(s.high < 6, name + ' not harsh', s);
  }
  for (const [n, i] of PL.map((n, i) => [n, i])) {                                       // a waking Grumble thins the tune; it never leaps
    const s = await p.evaluate(async ([m0, m1]) => { const r = await render(50, [[0, 'setMood', m0], [25, 'setMood', m1]], {}); return [stats(r, 5, 25), stats(r, 25, 28), stats(r, 33, 50)]; }, [mood('room', i), mood('room', i, 1)]);
    ok(s[1].peak < s[0].peak + 5 && s[2].rms < s[0].rms + 4 && s[2].bad === 0, 'tension ' + n, s.map(x => [x.peak, x.rms]));
    console.log('  tension', n.padEnd(7), 'rms before/after', s[0].rms, s[2].rms);
  }
  const off = await run(12, [[0, 'setMood', mood('room', 0)], [4, 'setMood', mood('off')]], {}, 10.5); ok(off.rms < -70, 'off is silent', off);
}
if (on('moves')) {                                        // going from one place to the next: no click, no lurch, no hole
  console.log('changes of music');
  for (const [n, a, b, extra] of [['room to fire', mood('room', 0), mood('camp', 0), []], ['fire to fog', mood('camp', 1), mood('fog', 1), []], ['fog to room', mood('fog', 1), mood('room', 2), []], ['room to ride', mood('room', 3), mood('ride', 3), []], ['room to bell', mood('room', 4), mood('bell', 4), []], ['bell to epilogue', mood('bell', 4), mood('epilogue', 4), []], ['title to opening', mood('title'), mood('opening'), []], ['pausing beside a sleeper', mood('room', 3), mood('room', 3), [[1, 'loops', [{ id: 'a', k: 'breath', rate: .3, amp: 1, pan: 0, gain: 1 }, { id: 'b', k: 'click', rate: 2, amp: .8, pan: .4, gain: .8 }]], [20, 'loops', []], [21, 'loops', [{ id: 'a', k: 'breath', rate: .3, amp: 1, pan: 0, gain: 1 }]]]], ['settings', mood('room', 1), mood('room', 1), [[20, 'setVolumes', { master: .2, music: 1, effects: .9, ambience: .7 }], [21, 'setVolumes', { master: 1, music: .7, effects: .9, ambience: .7 }]]]]) {
    // a click is one sample-sized step far above the steps around it, so look at the sharpest bend in the wave in every 5 ms
    const s = await p.evaluate(async ([a, b, extra]) => { const r = await render(30, [[0, 'setMood', a], [20, 'setMood', b], ...extra], {}), bend = (f, t) => { let m = 0; for (let i = f * SR | 0; i < t * SR; i++) for (const x of [r.L, r.R]) m = Math.max(m, Math.abs(x[i + 1] - 2 * x[i] + x[i - 1])); return m; }; return { before: +bend(4, 19.9).toFixed(4), during: +bend(19.95, 24).toFixed(4), a: stats(r, 5, 19), m: stats(r, 20, 24), z: stats(r, 24, 30) }; }, [a, b, extra]);
    console.log('  ' + n.padEnd(26), `sharpest bend ${s.before} then ${s.during}   loudness ${s.a.rms}, ${s.m.rms}, ${s.z.rms}`);
    ok(s.during < Math.max(.03, s.before * 2.5), n + ' has no click', s); ok(s.m.gap < 1 && s.m.peak < Math.max(s.a.peak, s.z.peak) + 6, n + ' has no hole or lurch', s.m);
  }
}
if (on('fx')) {
  console.log('effects'); const names = await p.evaluate('FX_NAMES'), list = [];
  for (const n of names) list.push([n, undefined]); for (const n of ['note', 'pipe', 'frog', 'pup', 'pane', 'pod', 'shell', 'sigh', 'hum', 'ring', 'chime', 'click', 'creak']) for (const v of [1, 2, 3]) list.push([n, v]);
  for (const v of [0, 1, 2]) list.push(['voice', v]); for (let v = 1; v <= 12; v++) list.push(['say', v, 'pom'], ['say', v, 'wick']); for (const w of ['pom', 'wick']) list.push(['step', 0, w], ['hop', 0, w], ['land', 9, w]); list.push(['hum-low'], ['hum-mid'], ['hum-high'], ['frog-low'], ['zorp'], ['wibble', 4], ['blink', 0], ['blink', 1]); for (let v = 0; v < 15; v++) list.push(['keepsake', v]);
  const out = await p.evaluate(async list => { const o = []; for (const [t, v, s] of list) { const r = await render(t === 'bell' || t === 'toll' ? 18 : 3.2, [[0, 'setMood', { mode: 'off', place: 1, tension: 0, closeness: 0 }], [.1, 'fx', t, v, s, 0, 1]], {}); o.push([[t, v, s].filter(x => x !== undefined).join(' '), stats(r, .05, 1)]); } return o; }, list);
  const soft = /^(step|blink|say \d+ wick|glow|light|lit|shine|drip|plop)/;
  for (const [n, s] of out) { base('fx ' + n, s); ok(s.peak < -4.5, 'fx ' + n + ' leaves headroom', s); ok(s.peak > (soft.test(n) ? -44 : -30), 'fx ' + n + ' audible', s); ok(s.high < 25, 'fx ' + n + ' not harsh', s); }
  const by = out.slice().sort((x, y) => x[1].peak - y[1].peak); console.log(`  ${out.length} sounds; quietest ${by.slice(0, 6).map(x => x[0] + ' ' + x[1].peak).join(', ')}; loudest ${by.slice(-6).map(x => x[0] + ' ' + x[1].peak).join(', ')}`);
  const pile = await run(4, [[0, 'setMood', mood('ride', 3)], ...names.slice(0, 60).flatMap((n, i) => [[1 + i % 3 * .1, 'fx', n, 1, 'pom', i % 3 - 1, 1]]), [1, 'fx', 'bell', 0, undefined, 0, 1]], { music: 1, effects: 1, ambience: 1 }); base('everything at once', pile); console.log('  everything at once', JSON.stringify(pile));
  const jig = await p.evaluate(async () => { const c = [['note', 1], ['pipe', 1], ['creak'], ['click', 1], ['voice', 1], ['stir'], ['wake'], ['thud'], ['scrape'], ['zorp']], o = []; for (const [t, v] of c) o.push([t, stats(await render(1.5, [[0, 'setListener', 'wick'], [.1, 'fx', t, v, undefined, 0, 1], [.1, 'loops', [{ id: 'g', k: 'breath', rate: .3, amp: 1, pan: 0, gain: 1 }]]], {})).peak]); return o; }); for (const [n, pk] of jig) ok(pk < -90, `Wick's own screen stays silent for ${n}`, String(pk));
}
if (on('pitch')) {
  console.log('pitch of every sung thing');
  const res = await p.evaluate(async () => { const o = []; for (const t of ['note', 'pipe', 'frog', 'pup', 'pane', 'pod', 'shell', 'sigh', 'hum', 'ring', 'chime', 'squeak', 'reed', 'lily', 'bowl', 'tone']) for (const v of [1, 2, 3]) { const r = await render(1.4, [[0, 'setMood', { mode: 'off', place: 1, tension: 0, closeness: 0 }], [.1, 'fx', t, v, undefined, 0, 1]], {}); const f = pitch(r.L, .15, t === 'pup' ? .25 : .35, 180); o.push([t, v, f, 1200 * Math.log2(f / sungHz(v))]); } return o; });
  for (const [t, v, f, c] of res) ok(Math.abs(c) < 20, `${t} ${v}`, `${f.toFixed(1)} Hz, ${c.toFixed(0)} cents off`); console.log('  worst', Math.max(...res.map(r => Math.abs(r[3]))).toFixed(1), 'cents');
}
if (on('mix')) {
  console.log('clues against music (dB)');
  for (const [i, n] of PL.entries()) for (const [t, vs] of [['note', [1, 2, 3]], ['pipe', [1, 2, 3]], ['voice', [0, 1, 2]], ['creak', [undefined]], ['click', [undefined]], ['step', [undefined]]]) {
    const r = await p.evaluate(async ([m, t, vs]) => { const o = [], at0 = [16, 19, 22]; const M = await render(26, [[0, 'setMood', m]], {}); const F = await render(26, [[0, 'setMood', { ...m, mode: 'off' }], ...vs.map((v, k) => [at0[k], 'fx', t, v, 'pom', 0, .9])], {}); const B = t === 'note' || t === 'pipe' ? await render(26, [[0, 'setMood', m], ...vs.map((v, k) => [at0[k], 'fx', t, v, 'pom', 0, .9])], {}) : null;
      vs.forEach((v, k) => { const d = t === 'step' || t === 'click' ? .12 : .5, f = stats(F, at0[k], at0[k] + d), mm = stats(M, at0[k] - 6, at0[k] + 2); o.push([v, +(f.rms - mm.rms).toFixed(1), B ? +(db(at(B.L, sungHz(v), at0[k] + .1, .5)) - db(at(M.L, sungHz(v), at0[k] + .1, .5))).toFixed(1) : null]); }); return o; }, [mood('room', i), t, vs]);
    console.log(`  ${n.padEnd(7)}${t.padEnd(6)}`, r.map(x => `${x[0] ?? ''}:${x[1]}${x[2] === null ? '' : ' own pitch ' + x[2]}`).join('  '));
    for (const [v, d, own] of r) { ok(d > (t === 'step' ? -12 : t === 'creak' ? -3 : t === 'voice' && !v ? -1 : 2) && d < 24, `${n} ${t} ${v} over music`, String(d)); if (own !== null) ok(own > 6, `${n} ${t} ${v} stands out at its own pitch`, String(own)); }
  }
}
if (on('loops')) {
  console.log('continuous sounds');
  for (const [k, rate] of [['breath', .3], ['breath', .75], ['breath', 1.6], ['breath', 0], ['chime', .5], ['tick', 2], ['click', 1], ['creak', .7], ['purr', .5], ['hum', 0], ['water', .2], ['gear', 1], ['drip', .8], ['wind', .2], ['zorp', 1], ['tok', 1.25], ['ring', 2.5], ['giggle', 2], ['buzz', 1.6], ['chirr', 1.1], ['crackle', .6]]) {
    const r = await p.evaluate(async ([k, rate]) => { const L = [{ id: 'a', k, rate, amp: .8, pan: .3, gain: .9 }]; const x = await render(10, [[.2, 'loops', L], [7, 'loops', []]], {}); return [stats(x, 1, 7), stats(x, 8.6, 10)]; }, [k, rate]);
    console.log('  ' + `${k} ${rate}`.padEnd(12), JSON.stringify([r[0].peak, r[0].rms, r[0].high])); base('loop ' + k, r[0]); ok(r[0].rms > -50 && r[0].rms < -14, `loop ${k} level`, r[0]); ok(r[1].rms < (k === 'ring' ? -50 : -58), `loop ${k} goes away`, r[1]); if (k === 'breath') await picture(`loop-breath-${rate}`);
  }
}
if (on('bell')) {
  console.log('the bell');
  const r = await p.evaluate(async () => { const x = await render(19, [[0, 'setMood', { mode: 'off', place: 4, tension: 0, closeness: 1 }], [.5, 'fx', 'bell', 0, undefined, 0, 1]], {}); const s = [stats(x, .5, 2), stats(x, 8, 9), stats(x, 15, 16)], P = [73.4, 146.8, 184, 294.2, 442].map(f => [f, +db(at(x.L, f, 1, 1.5)).toFixed(1)]); return { s, P }; });
  await picture('great-bell'); console.log('  strike, +8 s, +15 s rms:', r.s.map(x => x.rms).join(', '), ' peak', r.s[0].peak, ' partials', JSON.stringify(r.P)); base('bell', r.s[0]); ok(r.s[0].peak > -10, 'bell is big', r.s[0]); ok(r.s[1].rms > -48 && r.s[2].rms > -66, 'bell rings on', r.s);
  const f = await run(40, [[0, 'setMood', mood('room', 4, 0, 1)], [6, 'setMood', mood('bell', 4, 0, 1)], [6.2, 'fx', 'ring', 0, undefined, 0, 1], ...[0, 1, 2].map(i => [12 + i, 'fx', 'note', i + 1, undefined, 0, .8])], {}); console.log('  bell scene', JSON.stringify(f)); base('bell scene', f); await picture('bell-scene');
  for (const c of ['wind', 'bell-far', 'bell', 'bell-cracked', 'bell-soft', 'velu-laugh', 'velu-call', 'grumble-sigh', 'grumble-wake', 'grumble-purr', 'fog', 'pom-hum', 'pom-call', 'pom-hop', 'wick-flicker', 'wick-startle', 'wick-blink', 'blink', 'note-low', 'note-mid', 'note-high', 'hello', 'line', 'theme', 'theme-soft', 'join', 'friend', 'footsteps', 'little-laugh', 'supper', 'cheer', 'page', 'anything']) { const s = await run(4, [[.1, 'cue', c]], {}); if (verbose) console.log('  cue', c, s.peak, s.rms); base('cue ' + c, s); ok(s.peak > -36, 'cue ' + c + ' audible', s); }
  const hush = await run(12, [[0, 'setMood', { mode: 'opening', place: 4, tension: 0, closeness: 0 }], [3, 'cue', 'bell'], [6, 'cue', 'silence']], {}, 9); console.log('  after `silence`', hush.rms); ok(hush.rms < -38, 'silence hushes bell and music', hush);
}
if (on('live')) {
  console.log('live context');
  const r = await p.evaluate(async () => { const s = new Sound(), wait = ms => new Promise(r => setTimeout(r, ms)), m = (mode, place) => ({ mode, place, tension: 0, closeness: .5 }); s.setMood(m('room', 0)); s.fx('note', 1, undefined, 0, 1); s.loops([]); s.cue('x'); s.suspend(false); const u0 = performance.now(); s.unlock(); const unlock = Math.round(performance.now() - u0); s.unlock(); await wait(300); const t0 = performance.now(); s.pump(); const pump = performance.now() - t0; const longs = [], obs = new PerformanceObserver(l => longs.push(...l.getEntries().map(e => Math.round(e.duration)))); obs.observe({ entryTypes: ['longtask'] }); await wait(300);
    for (let i = 0; i < 5; i++) { s.setMood(m('room', i)); for (let k = 0; k < 20; k++) { s.fx('step', 0, 'pom', 0, .5); if (k % 5 === 0) s.fx('note', 1 + k % 3, undefined, 0, 1); s.loops([{ id: 'a', k: 'breath', rate: .3, amp: .8, pan: 0, gain: .5 }, { id: 'b', k: 'tick', rate: 2, amp: .8, pan: 0, gain: .5 }]); await wait(50); } } const mid = s.stats; s.loops([]); s.suspend(true); await wait(400); const st = s.c.state; s.suspend(false); await wait(9000); const end = s.stats; return { unlock, pump, longs, mid, end, st, st2: s.c.state }; });
  console.log('  ', JSON.stringify(r)); ok(r.st === 'suspended' && r.st2 === 'running', 'suspends and resumes'); ok(r.end.players === 1 && r.end.airs === 1 && r.end.loops === 0 && r.end.voices === 0, 'tidies up after itself', r.end);
}
console.log(`${done - fails}/${done} checks passed`); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
