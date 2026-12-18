# Ember & Tide

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/keyi898/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/keyi898/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original open-hand card duel for the desktop browser. The Hollow Keeper
plays with his whole hand face-up and telegraphs his next strike — your job
is to read him, counter his suit, and burn him down before your own embers
cool. Pure static files: open `game/index.html` in any desktop browser,
no build step, no network, no libraries.

## The four suits

Every suit is told apart by colour **and** shape, and each beats the next:

- ▲ **Ember** (orange flame) burns ✿ **Thorn** (green leaf-spike)
- ✿ **Thorn** cracks ★ **Gilt** (gold star)
- ★ **Gilt** dams ● **Tide** (blue wave-drop)
- ● **Tide** douses ▲ **Ember**

Cards are worth 2–9 and cost 1–3 energy (◆ pips on the card).

## How to play

1. **Read.** Before each clash the Keeper raises one card as his **INTENT**
   with a stance: *Striking* (+2 strike), *Guarding* (soaks 4 of your
   damage), *Charging* (soft now, +5 strike next round — plan for it!), or
   *Draining* (strikes and heals himself). His whole hand stays face-up.
2. **Combine.** Play 1–3 cards within the round's energy (4, growing to 6).
   Combos stack: **Pair** +4, **Triad** +9, **Link** +2, **Run of Three**
   +6, **Flush** +3/+6, **Rainbow** +4. Unspent energy becomes shield, so
   holding back is a real defensive choice. The preview panel shows the exact
   outcome before you commit.
3. **Counter.** Include a card whose suit beats his intent suit (tagged
   COUNTERS in your hand) for +3 power and to halve his strike. Play only
   suits he beats and you are *exposed*: his strike grows by 3.
4. **Blessings.** Your majority suit blesses you: Ember +2 damage, Tide
   heals 4, Thorn weakens his next strike by 3, Gilt draws an extra card.
5. **Adapt.** Lean on one suit twice in a row and he learns to resist it
   (−4 power). Below 20 life he enrages (+3 strike). Once per round you may
   burn selected cards and redraw.

You have 50 life, he has 110. Reduce him to 0 to win; if you fall first, the
Keeper keeps you. Score rewards damage, combos, counters and a fast finish.

## Controls

- **Mouse:** click cards to select/deselect, click **⚔ CLASH** to play,
  **BURN & REDRAW** to mulligan selected cards.
- **Keyboard:** `1`–`6` pick cards, `←`/`→` move focus, `Space` toggles the
  focused card, `Enter` clashes (and starts/restarts), `D` burns & redraws,
  `M` mutes the synthesised sound.

Add `?seed=12345` to the URL for a reproducible duel, or `?demo=table`
(`win` / `loss`) to watch the autopilot play real rounds through the same
rules.

## Source layout

- `game/js/suits-and-deck.js` — suits, counter cycle, deck, seeded shuffle
- `game/js/duel-rules.js` — pure clash rules: combos, counter, blessings
- `game/js/keeper-ai.js` — the Keeper's readable intent and stance choices
- `game/js/render-table.js` — hands, life bars, intent banner, preview
- `game/js/effects.js` — damage numbers, sparks, confetti, motes
- `game/js/sound.js` — WebAudio-synthesised sounds, no audio files
- `game/js/game-flow.js` — rounds, input, clash sequence, screens, demo
- `game/css/` — `table.css`, `cards.css`, `screens.css`

MIT licensed. All names, art (inline SVG shapes), rules and sounds are
original to this entry.
