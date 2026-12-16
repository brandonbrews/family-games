# 🚀 Math Blaster — Design Plan

*Our improved version of Space Pig Math. Working title only — the boys pick
the real name and hero (Astro Axolotl? Captain Capybara? Space Pig's cousin?).
First names only in credits, as always.*

## What Space Pig Math did well (steal these)

- **Retro space shooter**: blast asteroids/aliens carrying numbers; shoot the
  one with the correct answer to the times-table problem.
- **Four modes per table**: Review (visual grid — multiplication as groups),
  Puzzle (relaxed), Free-For-All (pure arcade, no math), Challenge (waves,
  speed + accuracy, rescue friends who give powerups).
- **Big feedback**: correct streaks = over-the-top explosions. Coins buy
  lives and laser powerups.
- **Staged tables** up to 12×12, starting easy.

## What we'll fix (make it more fun)

1. **No dialogue walls.** The #1 complaint about the original: half the time
   clicking through text. Our rule: playing within 10 seconds, teach through
   the game itself.
2. **Streaks that feel amazing.** Combo counter, escalating explosions,
   screen shake, slow-motion on a 10-streak, "ON FIRE!" mode.
3. **Powerups with choices.** Rapid fire, shield, screen-clearing bomb,
   coin magnet — dropped by golden asteroids, pick them up by shooting them.
4. **Boss battles.** End of each stage: a giant asteroid that takes multiple
   correct answers to crack, splitting into smaller ones.
5. **A crew to rescue.** Each stage frees a friend who joins your ship and
   gives a permanent upgrade (extra life, faster ship, wider laser).
   Meta-progression = reason to come back tomorrow.
6. **The game learns what you don't know.** It tracks which facts you miss
   or answer slowly and serves those more often. Facts "graduate" when
   you're fast and right. (Spaced repetition in a costume.)
7. **Wrong answers teach, they don't punish.** The asteroid flashes the
   correct answer ("7×8=56!") and your streak resets — no lost life for a
   math mistake. Lives are for getting hit, not for learning.
8. **Two ways to answer.**
   - *Blaster mode*: shoot the asteroid with the right answer (arcade feel).
   - *Type Attack mode*: type the answer and hit Enter (true recall —
     better fluency, and Asa can race his own best time).

## Progression map (fluency order, not number order)

| Stage | Facts | Why here |
|---|---|---|
| 1 | ×2, ×5, ×10 | Skip-counting — instant wins |
| 2 | ×3, ×4 | Doubling tricks |
| 3 | ×6, ×9 | The 9s finger trick lives here |
| 4 | ×7, ×8 | The boss level of times tables |
| 5 | ×11, ×12 + mixed | Victory lap + everything shuffled |

Each stage: **Learn** (30-second grid visual) → **Practice** (slow, no
pressure) → **Challenge** (waves) → **Boss**. Earn 1–3 stars per stage;
90% accuracy unlocks the next. Progress saves in the browser
(`localStorage`), per player — Asa and Bowden get separate save slots.

## New territory (the "improved" part)

- **Division = multiplication backwards.** Once ×7 is mastered, 42÷7 is
  just "7 times what makes 42?" Same asteroids, reversed problems.
  Then a mixed ×/÷ mode.
- **Algebra-lite (missing number).** `? × 6 = 48`, then `x + 7 = 15`,
  then `3x = 21`. Show a balance scale that tips until both sides match.
  Stretch: two-step `2x + 3 = 11` for Asa.
- **Bowden track.** Addition/subtraction fluency (within 20, then 100)
  in the same game shell — same fun, his level. Nobody plays the
  "baby version"; everybody plays Math Blaster.
- **Later, if they want:** fractions (blast the pizza slice that shows
  1/2), place value, money, telling time.

## Build plan — five sessions, playable after every one

1. **Core loop.** Ship moves, asteroids fall with numbers, shoot the
   correct answer, score + lives. *Done when: it's fun for 2 minutes.*
2. **Progression.** Stages, fact picker, stars, save slots.
   *Done when: finishing Stage 1 unlocks Stage 2.*
3. **Juice.** Streaks, explosions, powerups, boss, sounds.
   *Done when: a 10-streak feels like a fireworks show.*
4. **Division + algebra modes.** Reversed and missing-number problems.
   *Done when: 42÷7 and ?×6=48 both work.*
5. **Polish + publish.** Playtest (including Elara-proofing a no-lose
   mode), tune difficulty, add to the arcade page, ship it.

**Roles:** Asa — systems designer (progression, algebra, difficulty).
Bowden — art & juice director (hero, colors, sounds, "is it fun yet?").
Both prompt; one change at a time; play after every change.

**Model strategy:** fast model for sessions 1–3 churn (lots of "make it
faster / bigger / louder"), strongest model for session 2's save/progression
logic and session 4, where bugs hide.
