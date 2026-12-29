/**
 * A two-way pipe between the two copies of the game. Every transport (LAN socket, WebRTC, in-memory)
 * is wrapped by `makeLink`, which adds heartbeats, splitting of long messages, and all the suspicion:
 * nothing past this file ever sees text that was not a plain JSON object of a sane size and rate.
 */
export interface Link {
  readonly kind: 'lan' | 'net' | 'local';
  send(o: object): void;
  /** Messages that arrive before this is set are kept and handed over when it is. */
  onMessage: (o: any) => void;
  /** Called once, also if the link had already closed when this was set. */
  onClose: () => void;
  close(): void;
  /** Smoothed round trip in milliseconds, 0 until known. */
  readonly rtt: number;
  /** Why it closed: 'quiet' (nothing heard), 'gone' (other side closed), 'rude' (broke the rules), 'closed' (we closed it). */
  readonly why?: string;
  /** Bytes waiting to be sent, so that snapshots can be skipped on a slow line. */
  readonly backlog: number;
  /** Settles when it closes, for anyone who is not the one using `onClose`. */
  readonly gone: Promise<void>;
}

export interface Clock { now(): number; after(ms: number, fn: () => void): () => void }
export const realClock: Clock = { now: () => performance.now(), after(ms, fn) { const t = setTimeout(fn, ms); return () => clearTimeout(t); } };
/** Time that moves only when told to, so tests can play minutes of network in moments. */
export class SimClock implements Clock {
  private t = 0; private n = 0; private q: { at: number; n: number; fn: () => void }[] = [];
  now() { return this.t; }
  after(ms: number, fn: () => void) { const e = { at: this.t + Math.max(0, ms), n: this.n++, fn }; this.q.push(e); return () => { this.q = this.q.filter(x => x !== e); }; }
  advance(ms: number) {
    const end = this.t + ms;
    for (;;) {
      let e: (typeof this.q)[number] | undefined;
      for (const x of this.q) if (x.at <= end && (!e || x.at < e.at || (x.at === e.at && x.n < e.n))) e = x;
      if (!e) break;
      this.q.splice(this.q.indexOf(e), 1); this.t = e.at; e.fn();
    }
    this.t = end;
  }
}

/** What a transport must offer. */
export interface Raw { send(text: string): void; close(): void; backlog?(): number }
export interface Wrapped { link: Link; receive(text: unknown): void; closed(): void }

export const DEAD_MS = 4000;
const BEAT = 500, PART = 15000, MAX_WHOLE = 1 << 20;            // PART stays under the 16 kB every WebRTC stack can carry
const MSGS = 240, MSGS_BURST = 900, BYTES = 2 << 20, BYTES_BURST = 6 << 20;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Text to a plain object, or null. Drops keys that could reach a prototype. */
export function parse(text: string): any {
  try {
    const o = /__proto__|constructor|prototype|\\u/.test(text)
      ? JSON.parse(text, function (k, v) { return BAD_KEYS.has(k) ? undefined : v; }) : JSON.parse(text);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch { return null; }
}

/**
 * Frames: '{…' a message, 'P7'/'Q7' heartbeat and its echo, '+…' part of a long message, '=…' its last part.
 * Sending must be ordered and reliable, which all three transports are.
 */
export function makeLink(kind: Link['kind'], raw: Raw, clock: Clock = realClock): Wrapped {
  let open = true, rtt = 0, why: string | undefined, onMessage: ((o: any) => void) | null = null, onClose: (() => void) | null = null, told = false;
  let heard = clock.now(), beatAt = heard, n = 0, parts: string[] = [], size = 0, strikes = 0, cancel = () => {};
  let msgs = MSGS_BURST, bytes = BYTES_BURST, filled = heard;
  let settle = () => {}; const gone = new Promise<void>(r => settle = r);
  const sent = new Map<number, number>(), early: any[] = [];
  const end = (reason: string) => {
    if (!open) return;
    open = false; why = reason; cancel(); settle(); try { raw.close(); } catch { /* already gone */ }
    if (onClose && !told) { told = true; onClose(); }
  };
  const put = (t: string) => { if (open) try { raw.send(t); } catch { end('gone'); } };
  const deliver = (text: string) => {
    const o = parse(text);
    if (!o) { if (++strikes > 5) end('rude'); return; }
    if (onMessage) onMessage(o); else if (early.length < 200) early.push(o); else end('rude');
  };
  const beat = () => {
    const now = clock.now();
    if (now - beatAt > 2000) heard = Math.max(heard, now - 1500);        // we were asleep, not them: look at the post first
    beatAt = now;
    if (now - heard >= DEAD_MS - BEAT) return end('quiet');
    sent.set(++n, now); sent.delete(n - 20); put('P' + n);
    if (open) cancel = clock.after(BEAT, beat);
  };
  cancel = clock.after(0, beat);
  const link: Link = {
    kind,
    send(o) {
      if (!open) return;
      const t = JSON.stringify(o);
      if (t.length <= PART) return put(t);
      for (let i = 0; i < t.length; i += PART) put((i + PART < t.length ? '+' : '=') + t.slice(i, i + PART));
    },
    get onMessage() { return onMessage ?? (() => {}); },
    set onMessage(f) { onMessage = f; while (f && early.length && onMessage === f) f(early.shift()); },
    get onClose() { return onClose ?? (() => {}); },
    set onClose(f) { onClose = f; if (f && !open && !told) { told = true; f(); } },
    close: () => end('closed'),
    get rtt() { return rtt; }, get why() { return why; }, get backlog() { return raw.backlog?.() ?? 0; }, gone,
  };
  return {
    link, closed: () => end('gone'),
    receive(text) {
      if (!open) return;
      const now = clock.now();
      msgs = Math.min(MSGS_BURST, msgs + (now - filled) / 1000 * MSGS); bytes = Math.min(BYTES_BURST, bytes + (now - filled) / 1000 * BYTES); filled = now;
      if (typeof text !== 'string' || !text || text.length > PART * 2) return end('rude');
      if (--msgs < 0 || (bytes -= text.length) < 0) return end('rude');
      heard = now;
      const c = text[0];
      if (c === '{') return deliver(text);
      if (c === 'P') { if (/^P\d{1,9}$/.test(text)) put('Q' + text.slice(1)); return; }
      if (c === 'Q') { const at = sent.get(Number(text.slice(1))); if (at !== undefined) { sent.delete(Number(text.slice(1))); const d = now - at; rtt = rtt ? rtt + (d - rtt) * .2 : d; } return; }
      if (c === '+' || c === '=') {
        size += text.length; if (size > MAX_WHOLE) return end('rude');
        parts.push(text.slice(1));
        if (c === '=') { const whole = parts.join(''); parts = []; size = 0; deliver(whole); }
        return;
      }
      if (++strikes > 5) end('rude');
    },
  };
}

/** Two joined links in memory. `pull()` is a cable being pulled: silence, not a goodbye. */
export function localPair(o: { latencyMs?: number; jitterMs?: number; clock?: Clock; random?: () => number } = {}): [Link, Link] & { pull(): void } {
  const clock = o.clock ?? realClock, rnd = o.random ?? Math.random;
  let pulled = false;
  const side: Wrapped[] = [];
  const raw = (to: 0 | 1): Raw => {
    let last = 0;                                                        // in order, like the real ones
    const later = (fn: () => void) => { const at = last = Math.max(last, clock.now() + (o.latencyMs ?? 0) + rnd() * (o.jitterMs ?? 0)); clock.after(at - clock.now(), () => { if (!pulled) fn(); }); };
    return { send: t => later(() => side[to].receive(t)), close: () => later(() => side[to].closed()) };
  };
  side.push(makeLink('local', raw(1), clock), makeLink('local', raw(0), clock));
  return Object.assign([side[0].link, side[1].link] as [Link, Link], { pull() { pulled = true; } });
}
