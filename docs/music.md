# Music and sound

Everything is worked out in code (`src/audio/`): no recordings, no libraries, no borrowed tunes. Nobody has listened to it yet as part of this work. It was built and tuned by measurement (see the end), so it still needs ears.

## One key, three notes
The whole game is centred on **D**. Pom's three sung notes are **D4, A4 and E5** (294, 440, 659 Hz): wide apart, and present in all five places' modes. Pipes, frogs, pups, panes, pods and hums use exactly the same pitches with their own timbres. No room chord contains C♯ or G♯, the two notes that would rub a semitone under a sung D or A, so singing fits at any moment. A test proves it.

## Two tunes that are one tune
| | Notes (in D) | Idea |
|---|---|---|
| **Pom** | D A E′ – · D′ B A – | Three rising sung notes, held, then a fall that stops on A: a question. Round, breathy horn. |
| **Wick** | · · · a a d′ · · · a a f♯′ | Short, short, long. Blinks that land exactly where Pom is holding, and climb while Pom falls. Bright struck tone. |

Both are stored as scale degrees in `theory.ts`, so each place colours them with its own mode (the den's B is B♭; the reeds' last blink is F♮). They share two bars of harmony: home, a lift to the fourth chord (B minor in the Mirror Works), home.

- **In every place** each is stated on its own once every few minutes, softly, in that place's instruments. As `closeness` rises, one begins to answer the other, and later they overlap.
- **At campfires** they are first separate, then lean on each other a bar late, then play together, but the last blink is left out.
- **When the bell rings** the united theme (`UNITED`) plays whole. Bar seven holds the first C♯ in the game's harmony, and it leads Pom's fall home to D at last. The epilogue plays it on thumb piano; the credits visit all five places between two statements.

## Places
| | Mode | Pace | Players | Air |
|---|---|---|---|---|
| Rim | D mixolydian | 84, four | plucked strings, soft drum | wind, cloth flapping |
| Reed Beds | D dorian | 92, three | wooden bars, low reeds | slow water, small bubbles |
| Mirror Works | D lydian | 96, five | music box, glass, no bass | deep machinery, glass |
| Den | D aeolian | 58, four | thumb piano, low reed | warm close air, far drips |
| Bell | D major | 76, four | hand bells, strings, horn | wind leaning on the bell |

`composeBar` in `score.ts` writes one bar at a time from a seed. A place moves through eight eight-bar sections (tune, motif, bed, rest) for about three minutes, then shuffles into a new set. Fog is a slow muffled pulse and almost nothing else. Tension removes tune and figure and adds a low murmur over a few seconds; it never jumps.

## Rules that protect the puzzles
- Room tone never imitates a clue: no ticking in the Mirror Works, no breathing in the den, no swelling gusts in the reeds (Wick sees those), no bell stroke before the friends ring it.
- `setListener('wick')` plays music, softened room tone without details, and a short list of soft muffled thumps for things Wick's half already shows. Notes, pipes, creaks, clicks, voices, Grumble noises and all loops are silent.
- Pom's hum, call and shout always slide in pitch, so they are never mistaken for a sung note. Clue sounds make the music step back for a second.

## For room and story authors
- `fx(name, v)`: `v` = 1, 2, 3 (or `-low`, `-mid`, `-high` on the name) gives the pitch for note, pipe, frog, pup, pane, pod, lily, shell, sigh, hum, ring, chime, squeak, reed, bowl. `knock` 0 solid, 1 hollow, 2 hollow with breathing. `snore` and `inhale` 0 short or thin, 1 deep. `click` 1 is the deeper "settled" click. `ring` is a hand bell, except in `bell` mode where it is the great bell; `bell` is always the great bell.
- Unknown names get a soft two-note blip of their own; `FX_NAMES` in `effects.ts` lists the known ones.
- Loops with a smooth voice: breath, snore, sniff, purr, hum, buzz, water, stream, current, wind, gust, gear, whirr, rumble, hiss. One cycle is in and out. With `rate: 0` the loudness follows `amp` exactly, for rooms that shape the breath themselves. Any other name replays its one-shot at `rate`.
- `cue(name)` knows every name in the story scenes. `silence` damps bells and hushes music until the next `setMood`.

## Checking
```
node --test tests/audio.test.ts
NODE_PATH=$(npm root -g) node tools/audio-check.mjs [--only music,fx,pitch,mix,loops,bell,live] [--spec]
```
The tool renders through an offline context in Chromium and checks peaks, levels, broken numbers, gaps, high-frequency share, pitch, clue level over music, tidying up, and that Wick's screen stays silent for Pom's clues. `--spec` writes WAVs and spectrograms to `shots/audio/` (not committed). It cannot tell whether anything is beautiful, tiring or funny.
