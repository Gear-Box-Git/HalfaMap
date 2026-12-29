/** Two copies of the game joined by a bad line, on a clock that only moves when told to. */
import assert from 'node:assert/strict';
import { roomById } from '../../src/rooms/index.ts';
import { Game } from '../../src/core/game.ts';
import { Bot, live } from '../../src/core/bot.ts';
import { Rng } from '../../src/core/rng.ts';
import { NO_INPUT, type Input, type State } from '../../src/core/types.ts';
import { localPair, SimClock } from '../../src/net/link.ts';
import { GuestSync, HostSync } from '../../src/net/sync.ts';
import { tidy } from '../../src/net/patch.ts';

export const TICK = 1000 / 60;

/** How long either of them waits to see what a press did, in seconds. */
const WAIT = .4;
/**
 * Two people on a call: one room script, each friend steered by what their own player's screen shows,
 * the puzzle as the host has it. If a jump goes wrong they walk back to the start and try again, as people do.
 */
export class Pair {
  b: Bot | null = null; script: Generator | null = null; over = false; retries = 0; error = ''; readonly log: string[] = []; idle = false; readonly S: () => Session; readonly hands: { host?: Input; guest?: Input } = {};
  constructor(S: () => Session) { this.S = S; }
  restart() { this.b = null; }
  private at = -1; private merged!: State;
  /** One picture per frame, so that looking twice is cheap. */
  private state(): State { const c = this.S().clock.now(); if (c !== this.at) { this.at = c; this.merged = this.now(); } return this.merged; }
  private now(): State {
    const { host, guest } = this.S(), h = host.game!.s, g = guest.game!.s, fog = host.game!.def.mode === 'fog';
    const pom = (host.me === 'pom') !== fog ? h : g, wick = host.me === 'wick' ? h : g;     // in fog, Wick's player walks Pom's body
    return { ...h, pom: pom.pom, wick: wick.wick };
  }
  inputs(): { host: Input; guest: Input } {
    const { host, guest } = this.S(), still = { host: { ...NO_INPUT }, guest: { ...NO_INPUT } };
    if (!this.idle && host.playing && guest.playing && host.game!.s.phase !== 'play') this.b = null;
    if (!this.idle && host.playing && guest.playing && host.game!.s.phase === 'play' && guest.game!.s.phase === 'play') {
      if (!this.b) { const g = live(host.game!, () => this.state()); this.b = new Bot(g, WAIT); this.script = host.game!.def.bot(this.b, g); this.over = false; }
      try { if (!this.over) this.over = !!this.script!.next().done; const i = this.b.take(); still.host = i[host.me]; still.guest = i[guest.me]; }
      catch (e) { this.error = (e as Error).message; this.log.push(`t=${host.game!.s.tick} ${this.error}`); this.b = null; this.retries++; host.home(); }
    }
    return { host: this.hands.host ?? still.host, guest: this.hands.guest ?? still.guest };
  }
}
export interface Session { clock: SimClock; host: HostSync; guest: GuestSync; line: ReturnType<typeof localPair>; bot: Pair; frame(n?: number): void; join(): void; worst: { friend: number; own: number } }
export function session(latencyMs: number, jitterMs: number, seed = 1): Session {
  const clock = new SimClock(), r = new Rng(seed), host = new HostSync(roomById), guest = new GuestSync(roomById);
  const S: Session = {
    clock, host, guest, bot: new Pair(() => S), worst: { friend: 0, own: 0 },
    join() { S.line = localPair({ latencyMs, jitterMs, clock, random: () => r.next() }); S.host.attach(S.line[0]); S.guest.attach(S.line[1]); },
    frame(n = 1) {
      for (let i = 0; i < n; i++) {
        const was = S.guest.game && [S.guest.game.s.pom, S.guest.game.s.wick].map(a => [a.x, a.y, a.poof]), phase = S.guest.game?.s.phase;
        const i = S.bot.inputs(); S.host.tick(i.host); S.guest.tick(i.guest); clock.advance(TICK);
        const now = S.guest.game;
        if (was && now && phase === 'play' && now.s.phase === 'play') [now.s.pom, now.s.wick].forEach((a, k) => {
          const w = was[k], d = Math.hypot(a.x - w[0], a.y - w[1]); if (a.poof > 0 || w[2] > 0) return;
          const key = a.who === S.guest.me ? 'own' : 'friend'; S.worst[key] = Math.max(S.worst[key], d);
        });
      }
    },
  } as Session;
  S.join();
  return S;
}
export const until = (S: Session, c: () => boolean, sec: number, what: string) => { for (let i = 0; !c(); i++) { assert.ok(i < sec * 60, `${what}: too long. host ${where(S.host.game)} guest ${where(S.guest.game)} ${S.bot.error}`); S.frame(); } };
export const where = (g: Game | null) => g && `${g.def.id} ${JSON.stringify(g.v)} ${g.s.phase} t=${g.s.tick} pom ${g.s.pom.x.toFixed(1)},${g.s.pom.y.toFixed(1)} wick ${g.s.wick.x.toFixed(1)},${g.s.wick.y.toFixed(1)}`;
/** Both sides agree on everything that matters at the end. */
export function same(a: Game, b: Game) {
  const pick = (g: Game) => { const s = g.s; return tidy({ phase: s.phase, solved: s.solved, keepsake: s.keepsake, pom: [s.pom.x, s.pom.y], wick: [s.wick.x, s.wick.y], ents: s.ents, vars: s.vars, echoes: s.echoes.length, left: s.leanLeft }); };
  assert.deepEqual(pick(b), pick(a));
}
