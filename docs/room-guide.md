# Making a room

Read `src/core/types.ts`, `src/core/game.ts`, `src/core/bot.ts` and the example `src/rooms/rim/pipes.ts` first.

## The test of a good room
1. **Two halves, one answer.** Pom's facts and Wick's facts are separate secrets (`variants: [p, w]`). Neither player can work it out without the other *saying something*. The useful thing to say should be short and natural: "left one's low", "not the coral one", "now!".
2. **Both busy.** No player idles over 15 seconds. Later rooms give each a hands-on job at the same moment.
3. **One idea, then a twist.** Introduce it safely where failure costs nothing, use it, then bend it (combine, reverse, remember, move). Use the whole width of the room. Aim for the minutes listed in `rooms.md` for a new pair, who read, talk and get things wrong; a script finishes far faster.
4. **Wrong is funny, not punished.** Wrong answers get a curious reaction (a wobble, a hiccup, a shuffling creature) and lose at most a few seconds. No dead ends, ever.
5. **Peeking doesn't ruin it.** Echoes fade; some facts need remembering; jobs overlap.
6. **It looks like somewhere.** Each room has a silhouette and one memorable image of its own.

## Hard rules (tests enforce most)
- Coordinates are units (Pom is 1 wide), y down, rooms are usually 16 high and 30–70 wide. A half shows 14 × 15.75 units, so keep action between y 2 and 14 with the floor around 9–12.
- Pom: 0.86 × 1.15, hops 1.7 up, clears a 2.6 gap. Fits under 1.5-high tunnels. Pushes `push` things. Wick: 0.7 × 2.1, hops 1.9, glides far (about 1.5 down per 5 across), climbs `climbRock` faces and `climb` entities. Leave 2.4 headroom for Wick.
- **Rock must be identical in every variant.** Anything that varies is an entity.
- `update` runs before movement. Move things with `g.move`/`g.slide` so riders are carried. State goes in entity fields or `g.s.vars`, JSON-safe only. Never use `Math.random`, `Date` or module-level mutable state.
- Every kind of thing has a `Kind` (`echo` for Pom, `light` for Wick) and an `Art` picture. **`echo` never exposes colour, paint, writing, cloth or light. `light` never exposes pitch, sound, hollowness or hidden movement.** Put your place's kinds in `src/rooms/<place>/kinds.ts` and pictures in `src/rooms/<place>/art.ts`. Colours always come with `hueMark` shapes.
- Things Pom hears without calling use `sound: {k, rate, amp}`; labels like "low" are how a player without audio reads pitch, so any audible clue must also be visible in Pom's half.
- Give people a sense job: Wick's paint needs shining on (`needBeam: true`, check `lit`), Pom needs to hum, sing or listen.
- Multiply every time window by `g.ease`. Solo mode is ×3 and holds the other friend's buttons down.
- Call `g.progress()` on each real step (it resets hints) and `g.solve()` when done. The exit opens unless `g.s.vars.locked`.
- `answer(v)` states the solution as text. `hints` come in three layers for each player: a nudge, a pointer, nearly the answer (never naming the variant's answer). Short, plain, age 8. A room with parts can add `later` hints and set `g.s.vars.part` to 1, 2, …
- `bot` finishes the room from the start position **whatever state the puzzle is in** (someone may have been mashing buttons). Prefer sequences plus `b.latch` over `b.both`, because latching also works solo.
- Pits are fine: a fall returns you to your last safe footing.
- `g.fx(type, x, y, to, value)` plays sounds and sparkles. Existing types: hop land step poof note voice pipe creak click scrape thud open unsure solved keepsake crunch boom stir wake settle blink say exit chime splash whoosh pop rustle ring drip glow squeak purr giggle clack hum-low hum-mid hum-high. If you need another, use a plain word and list it in your report.
- Never copy puzzles, characters or images from an existing game, book or film.

## Checking your work
```
npx tsc --noEmit
ROOM=reed-3 node --test 'tests/rooms/*.test.ts'          # FULL=1 for every variant
NODE_PATH=$(npm root -g) node tools/shot.mjs reed-3 --at 2,10,25      # writes shots/, then look at them
```
Look at real pictures at several moments, in both halves, and fix what looks wrong: floating things, clipped things, unreadable clues, empty stretches, clutter. The pictures are the product.
