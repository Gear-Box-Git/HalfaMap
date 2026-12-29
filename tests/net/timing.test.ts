/** "Now!" said over a call: Pom hears the beat on one computer, Wick presses on the other half a second later. Every shared beat must forgive that. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NO_INPUT, type State } from '../../src/core/types.ts';
import { session, until } from './pair.ts';

const TOLD = 30;                       // ticks from Pom hearing it to Wick pressing: a word down the line and a quick reaction
function onTheBeat(roomId: string, set: (s: State) => void, met: (v: any) => boolean) {
  for (const host of ['pom', 'wick'] as const) test(`${roomId}, host plays ${host}`, () => {
    const S = session(120, 40, 3); S.bot.idle = true;
    S.host.start({ roomId, variant: { p: 1, w: 7 }, options: {}, host }); until(S, () => S.guest.playing, 3, 'start');
    const state = structuredClone(S.host.game!.s); set(state); S.host.start({ roomId, variant: { p: 1, w: 7 }, options: {}, host }, state); S.frame(30);
    const pom = host === 'pom' ? S.host : S.guest, hand = host === 'pom' ? 'guest' : 'host'; let last = pom.game!.s.fx.at(-1)?.n ?? 0, press = 0;
    for (let i = 0; i < 60 * 9 && !met(S.host.game!.s.vars); i++) {
      for (const f of pom.game!.s.fx) if (f.n > last) { last = f.n; if (f.t === 'thud' && !press) press = TOLD + 7; }
      S.bot.hands[hand] = { ...NO_INPUT, act: press > 0 && press < 7 }; if (press) press--;
      S.frame();
    }
    assert.ok(met(S.host.game!.s.vars), 'the blink never counted');
  });
}
onTheBeat('bell-1', s => { Object.assign(s.vars, { k: [1, 1, 0], dancing: true, hum: 13 }); s.pom.x = 41; s.wick.x = 43; }, v => v.round > 0);
onTheBeat('bell-5', s => { Object.assign(s.vars, { free: 14 }); s.pom.x = 47; s.wick.x = 49.5; }, v => v.done[3] === 1);
