# The Beekeeper's Gambit

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/aangerk/card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/aangerk/card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card duel for one hive. The Wasp Queen has come for your winter
honey, and she is not hiding anything: her whole hand is face-up and her
planned plays are marked before you commit a single card. Hold the Meadow,
the Orchard and the Bramble with bees, blossoms and briars, spend nectar
that grows every round, and pollinate — two cards of one suit in a round
trigger its gift. Reduce the Queen to zero before she empties your hive.

See the bounty: https://make.fun/bounty/best-card-game-20261218-0000

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open
http://localhost:8080). No network request, no build step, no image or sound
files: every card is painted in CSS and every buzz is synthesised with
WebAudio.

- **Mouse:** click a card in your hand, then click a glowing garden row to
  play it there. Tricks resolve on the row you choose. End turn when your
  nectar is spent — your whole board strikes, then she plays her plan.
- **Keyboard:** `1`–`8` select a card, `Q`/`W`/`E` choose its row, `Enter`
  ends the turn, `H` help, `M` mute, `R` a fresh duel.
- **Suits:** ✿ Bloom heals, ≋ Wing draws, ⬡ Honey grants nectar, ✳ Thorn
  stings — on your second card of that suit each round.
- **Keywords:** Guard (attacked first), Swift (strikes on play), Thorns
  (reflects), Venom (destroys what it wounds), Bloomheart (heals on reach).
- **Three queens:** Gentle ♥20, Standard ♥24, Fierce ♥28 with extra nectar.
  An empty deck stings its owner harder each round, so no duel drifts.

## Hand in

`node main.ts` (Node 22) copies `game/` and `screenshots/` to `/output`
(or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with `buildDossier`
from the vendored `vendor/makefun-game.ts`, byte-for-byte as the gate
rebuilds it. Screenshots are real renders of the game itself, staged from
seeded states via `?shot=title|table|win|loss`.

MIT licensed. All names, cards, art and sounds are original to this entry.
