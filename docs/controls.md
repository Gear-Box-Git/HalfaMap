# Controls and screens

| | Keyboard, left | Keyboard, right | Controller |
|---|---|---|---|
| Move | A D | ← → | Left stick, D-pad |
| Hop (Wick: hold to glide), climb | W or Space (climb: W) | ↑ or M (climb: ↑) | A (climb: stick up) |
| Hum, call, shout / shine | F, held longer for louder | . | RT or LT |
| Swallow a shout | S while holding | ↓ while holding | Stick down while holding |
| Sing / blink | G, with W or S for high or low | /, with ↑ or ↓ | X, with the stick |
| Aim the beam | W S while shining, or the mouse | ↑ ↓ while shining, or the mouse | Right stick |
| Use | E | Enter | B |
| Say a word | hold Q, choose with left and right | hold L | hold Y |
| Lean in | R | , | LB |
| Switch friend (alone) | Tab | | View |
| Pause | Escape | | Menu |

- **Sharing one keyboard.** Many keyboards drop some chords of three or more ordinary keys. No default uses Ctrl, Alt or Shift, because those turn a partner's letters into shortcuts and repeated Shift opens a system dialog. Settings → Change the controls → *Check the keyboard* shows which keys arrive when both players hold theirs. This has not been tried on real keyboards; a controller for one player avoids it entirely.
- **Labels** are the letters printed on the keyboard where the browser can tell us, and A/B/X/Y, PlayStation or Nintendo names by controller id.
- **Learning.** The corner shows at most three controls a player has not yet used a few times. A small key appears beside something that can be used or climbed, only if that friend's own half shows the thing (`src/ui/prompts.ts`).
- **Alone.** The friend you leave keeps holding "use" and the beam. Pom's voice is let go. `tests/solo.test.ts` finishes every split room with 0.9 s lost at each switch.
- **A controller that disappears** pauses a shared-screen game until it, another controller or the keyboard takes over. Losing window focus pauses too, except online.

`npm run build && npm run test:ui` presses real keys through all of this in Chromium with pretend controllers. It needs Playwright, installed globally or in the project.
