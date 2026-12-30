# Decisions

| # | Decision | Why |
|---|---|---|
| 1 | TypeScript, Canvas 2D, no game engine or runtime framework | Every picture is drawn from code, so the look is ours. The same build runs in a browser and on the desktop, and real screenshots and full playthroughs can be automated. |
| 2 | Electron for the Windows and Linux downloads | Ships the exact browser engine we test with, and its main process can host LAN games. |
| 3 | A deterministic 60 Hz simulation whose state is plain JSON | Proofs, replays, network snapshots and saves all use one thing. |
| 4 | Each half is drawn only from `pomScene` or `wickScene`, never from game state | Clue leaks become a data problem that tests can catch: a half must be identical across variants that differ only in the other half's secret. |
| 5 | A variant is a pair (Pom's secret, Wick's secret) | "Unsolvable from one half" becomes checkable: fixing either secret must leave more than one answer. |
| 6 | Every room ships with a script that plays it using ordinary inputs | Proves each variant can be finished, and doubles as the full-playthrough driver in every mode. |
| 7 | Rock never varies between variants (except in fog, which both players share) | Both halves draw the rock, so it must not carry a clue. |
| 8 | Pom always gets a short faint reveal around the feet, and Wick's outline | Being unable to see your own footing was frustrating rather than tense. Neither gives away a clue. |
| 9 | Singing is never loud | Puzzles ask for a lot of singing; only calls, shouts, crunches and crashes disturb sleepers. |
| 10 | "Back to the start" in the pause menu moves both friends and keeps the puzzle | Guarantees nobody can be trapped, without a full restart. |
| 11 | Solo mode latches held buttons when you switch, and stretches timing windows | One person can do every two-person job. |
| 12 | Online play: the host simulates and sends snapshots; the guest predicts its own friend | No cross-machine determinism needed, and rejoining is just another snapshot. |
| 13 | Join codes: direct address for the same network; a free public signalling service plus WebRTC for the internet, with copy-and-paste codes as the serverless fallback | No accounts and no paid server. |
| 14 | All sound and music are synthesised in the game | Original by construction, tiny, and can react to play. |
| 15 | Timing windows are half as long again online (`Options.online`, set by the host's side) | A beat heard on one computer, said over a call and answered on the other takes about .65 s. `tests/net/timing.test.ts` plays exactly that. |
| 16 | Online, a guest may skip a scene but only *ask* to swap or skip a room | Either costs the host their place in the puzzle, and the guest may be a stranger. |
| 17 | Pom's half keeps a faint outline of rock that calls have already reached (`src/render/heard.ts`), except in fog | The dark half was empty between calls and never felt like half of a *map*. Rock carries no clue (7) and Pom heard it already; pipes, gates, creatures and sounds are not kept, so calling still matters. |
| 18 | Leaning in is offered after 25 seconds without a step forward, not at once | It was the brightest thing on the very first screen, and invited both players to spend their one look before they had talked. |
| 19 | One look (lean in) for each stretch between campfires, kept in the save; a room replayed from the room list always has one | The owner's design. It makes a look worth agreeing on. |
| 20 | Same-network games are found by the joining side calling out over UDP and hosts answering, and the answer carries the key | No code to type at home, and the joining computer's firewall need not allow anything. Anyone on that network can then take the empty place, which on a shared network is a nuisance rather than a danger; hosts can switch it off, which also changes the code. |
