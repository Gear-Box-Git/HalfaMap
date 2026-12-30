# Half a Map

A two-player co-op puzzle adventure about telling each other what you've got.

![Pom hears an outline of a mirror that has clicked into place. Wick sees the beam and the lamps it could light.](docs/pictures/mirror-1.jpg)

**Pom** has no eyes. Pom hums, calls and shouts, and the echoes draw glowing outlines of what is really there. **Wick** cannot hear. Wick sees colours, signs and lamplight, and is fooled by painted walls and clouds. The screen is split down the middle, each half shows only what that friend knows, and every puzzle needs both. The only way down the canyon is to talk.

Thirty rooms in five places, foggy passages between them, campfires, a large sleepy thing called the Grumble, and a bell. No health, no scores, no countdowns. For ages 8 and up, for two people, or one person playing both.

| | |
|---|---|
| ![Teal hills and three tall pipes](docs/pictures/rim-2.jpg) | ![The Grumble, wide awake and miserable](docs/pictures/den-5.jpg) |
| ![In the fog, on an enormous foot](docs/pictures/fog-1.jpg) | ![The bell rings and the dividing line is gone](docs/pictures/bell-6.jpg) |

## Play

Get the newest version from [Releases](../../releases/latest).

- **Windows 10 or 11:** download the `windows-x64` zip, choose *Extract All*, open the folder and start `Half a Map.exe`. The game is not signed, so Windows may ask first: choose *More info*, then *Run anyway*.
- **Linux:** unpack the `linux-x64` zip and run `./start.sh`. Some newer systems need one extra step, which `start.sh` prints.
- **Any computer with Chrome or Edge:** unpack the `web` zip and open `index.html`. It cannot host a same-network game.

### Three ways

- **Same screen.** Two on one keyboard, two controllers, or one of each.
- **Two screens.** One of you chooses *Host a game*, the other *Join a game*. On the same network the game is listed: press it once. Over the internet, press *Copy an invitation* and send it; your friend pastes it, or types the code. Talk aloud or on a call: the talking *is* the game. If it will not connect, *They cannot join* says what to try.
- **Alone.** Press Tab to change friend. The one you leave keeps holding on.

### Keys

| | Left player | Right player | Controller |
|---|---|---|---|
| Move | A D | ← → | Left stick |
| Hop (Wick: hold to glide) | W | ↑ | A |
| Pom hums, longer is louder. Wick shines | F | . | RT |
| Pom sings, Wick blinks | G | / | X |
| Use | E | Enter | B |
| Say a word you both know | hold Q | hold L | hold Y |
| Lean in: both hold, once between campfires, to see each other's half for five seconds | R | , | LB |

Everything can be changed in Settings, along with text size, captions, contrast, calmer motion, hints and more time. [All controls](docs/controls.md).

Stuck? Hints arrive by themselves, or press Escape for a hint, *Back to the start*, or *Skip this room*. The story never locks.

## What has and has not been tested

Every push runs [these checks](.github/workflows/ci.yml): scripts finish every room, prove that neither half is enough alone, and play the whole game in a real browser from title to credits in all three modes. The finished Windows and Linux downloads are unzipped and started on GitHub's Windows and Linux machines, where they save, load and connect to themselves.

**No person has played it yet, only scripts and AI reviewers.** That means nobody has yet checked with real players how long it takes, how hard it is or how it sounds. It has not been tried with real controllers, on real shared keyboards, between two real homes, or for frame rate on a real graphics card. If you play it, the [playtest guide](docs/playtest.md) says what would help most. Known problems are in the [issues](../../issues).

## For developers

```
npm install
npm run dev        # http://localhost:8123
npm test           # a spread of variants; FULL=1 npm test for all of them
npm run desktop    # the Electron build
```

[How it is made](docs/decisions.md) · [The rooms (spoilers)](docs/rooms.md) · [Making a room](docs/room-guide.md) · [Music](docs/music.md) · [Status](docs/status.md) · [Changes](CHANGELOG.md)

## Rights

© 2026 the project owner. All rights reserved; the choice of licence is [still open](../../issues/2). Lettering is Grandstander and Figtree (SIL Open Font License 1.1). Built with Electron, PeerJS and ws (MIT). Their licences come with each download.
