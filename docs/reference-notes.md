# Reference notes

The owner supplied a private illustrated design pitch. It was opened, read in full and rendered; the opening art and all 14 mock screenshots were studied. The link stays out of this repository.

## What the pictures establish
- **Opening art.** One canyon, one bell sitting across a cream dividing line. Left: near-black teal with thin teal outlines and concentric rings leaving Pom's horn. Right: flat layered teal hills, a gold bell half and a warm triangular beam from Wick's eye.
- **Pom.** Coral egg body with a darker lower crescent, two pale arcs on the belly, dark red boots, a tapering neck that is really a horn with a pink rim and dark mouth, three thick ribbon tails from the back. No eyes.
- **Wick.** Thin bent bronze legs, cream paper-tube body with a shaded side, two folded leaf-shaped wings behind, round bronze head holding one glowing yellow lantern eye, two curled antennae, soft halo.
- **Grumble.** Fills most of a half. Plum mound, pointed ears, thin yellow closed-eye arcs; one round eye when stirred; two eyes and a zigzag coral mouth when awake. Reads as big and grumpy, not gory.

## Screens
1. *Look*: same three pipes; Pom gets identical outlines, Wick gets teal, yellow, coral plus a painted sign.
2. *Compare*: a sung note makes one pipe glow yellow with the word "low" on the left, and lean on the right.
3. *Solve it out loud*: colour order becomes a tune.
4. *Get through together*: the gate slips; Pom has only a dashed line, Wick sees it move.
5. *The Rim*: gap on the left, cloth bridge on the right.
6. *Reed Beds*: Pom may bend any reed; Wick sees which are coral and sting.
7. *Mirror Works*: "click… click…" as text on the left; a folded beam on the right.
8. *Grumble's Den*: outline with yellow breath waves; one eye open.
9. *The Bell*: one undivided picture, lanterns on ropes, yellow rings.
10. *Campfire*: undivided, friends either side of the fire, "Swap roles?".
11–13. *Hum / Call / Shout*: three voice chips in the outer corner, the active one coral. Reach grows; the Grumble goes asleep, one eye, fully awake.
14. *Deep fog*: one shared echo view, "Pom hums, Wick steers".

## Rules we took from it
Flat bold shapes, very few colours, thick outlines, large characters (about an eighth of a half's width), generous dark. Grandstander for headings, Figtree for text. Mistakes return you to the start of the room; nothing punishes. Lean in: five seconds, one per campfire. Its own stated risks: one player solving everything while the other waits, and no replay once solved.

## Where we improve on it
Soft light, paper-like brushwork, drifting fog, animated characters, hue shapes alongside colour, and pictures that react to play.

## Milestone comparisons
| Build | Compared | Result |
|---|---|---|
| Foundation | Pipe Gate, Hum, Deep fog | Layout, palette and characters match. First pass of Pom's half was too empty between echoes; added faint canyon lines and drifting dust that cannot be mistaken for ground. |
| 0.5, renderer pass | Contact sheets of every room (`node tools/look.mjs`) before and after, against screens 1, 2, 6, 7, 8, 9 and 14 | Characters, palette and layout still match. Worst gaps were ours: Pom's half looked the same everywhere and its wavy lines could pass for ground; Pom sank into the dark on Wick's half; The Rim's rock and far pillars were one value; fog was grey ovals. Now each place has its own soft teal weather and dust that lights as a call passes, stone glints and shows grain, friends carry a little fill light, and rock has a lit rim. |
| 1.0.0 | Contact sheets of every room again, and the notes above, line by line | Characters, palette, split and lettering still match. Two differences found and settled: lean in had become once per room and is once between campfires again; Pom's half now keeps a faint outline of heard rock, which the mock screens do not show (decision 17). |
