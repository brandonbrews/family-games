# 🎮 Games Ledger

The master list for our game projects: what's built, what's next, what's broken,
and what we learned. Update it whenever a game changes status, a bug shows up,
or a playtest teaches us something. One line per game in the table; details below.

**Status key:** 💡 Idea · 📝 Planned · 🔨 Building · 🧪 Playtesting · ✅ Done · 🧊 Parked

## Games

| Game | Theme | Learning goal | Stage | Status | File |
|---|---|---|---|---|---|
| Star Collector: Tweak Panel | Space | Design choices, cause & effect | Grammar | 🧪 Playtesting | `tweak-game.html` |
| Star Collector (template) | Space | Editing SETTINGS code | Grammar | ✅ Done | `template-game.html` |
| Star Catcher | Space | Remix example | Grammar | ✅ Done | `star-catcher.html` |
| Capital Quest | Road trip 🚗 | US state capitals | Grammar | 🧪 Playtesting | `capital-quest.html` |
| Space Swine Sums | Space 🐷 | Multiplication fluency, division, missing-number; Bowden add/sub track | Grammar→Logic | 🧪 Playtesting | `space-swine-sums.html` (plan: `SPACE-PIG-PLAN.md`) |
| World Capitals | Explorer/passport 🌍 | Countries & capitals by continent | Grammar | 💡 Idea | — |
| Flag Detective | Detective 🔍 | Identify countries by flag | Grammar | 💡 Idea | — |
| Landmark Treasure Hunt | Treasure map 🗺️ | Rivers, mountains, landmarks | Grammar | 💡 Idea | — |
| Latin Roots Spellbook | Wizard 🪄 | Latin/Greek roots → vocabulary | Grammar→Logic | 💡 Idea | — |
| Poetry Verse Quest | — | Complete the memorized verse | Grammar | 💡 Idea | — |
| Timeline Order | — | Put history events in order, defend why | Logic | 💡 Idea | — |

## Design principles (apply to every game)

- Single HTML file, no build step; runs on the Chromebooks from one link.
- Easiest start first: tweak panel → SETTINGS block → describe features to an AI.
  Syntax is the last skill, not the first.
- Fact games share one engine: **collect** (stamps/items), **adapt** (missed
  facts return sooner, mastered ones fade), **stamp** (permanent progress saved
  on the device). New game = new theme + new fact list.
- Two difficulties in one shell where possible: Bowden picks from choices,
  Asa types answers / harder set.
- Wrong answers teach: show the right answer, promise a rematch soon.
- Rotate themes — not everything is space.
- Public repo: first names only, no school/town/photos.

## Bugs & fixes

| Date | Game | Bug | Status |
|---|---|---|---|
| 2026-12-16 | Tweak Panel | Page couldn't scroll to panel; Apply before Start froze game; Copy ignored unapplied sliders; typing title triggered game keys | ✅ Fixed same day |

## Playtest notes

| Date | Game | Who | What we learned |
|---|---|---|---|
| 2026-12-16 | Capital Quest | Dad | Mystery mode: ? tile, click for region → initials → name hints, -3 pts each. Added tile-grid US map: asked state lights up gold, stamped states turn green |
| 2026-12-16 | Star Collector (+ Tweak Panel) | Dad | Redesign: extra star spawns every 8s (max 12 on screen); each chaser has its own speed (0.7x–1.3x) and all ramp +25%/minute survived (cap 2.5x) |

## Ideas parking lot

- Boys build their own fact game by swapping the data list in Capital Quest
  (they pick theme + facts; structure already works).
- Narration prompts after reading, tied to the history-cycle reading spine.
- Copywork sentence of the day in the learning dashboard.
- Poetry memorization: one short poem a month, recited at dinner.

## Decisions log

| Date | Decision | Why |
|---|---|---|
| 2026-12-15 | Host on GitHub Pages under Dad's account | Free, one link both Chromebooks, history = undo |
| 2026-12-15 | Educational games that are actually fun; Space Pig clone is flagship | Boys build over winter break; scaffold, don't pre-build |
| 2026-12-16 | Tweak Panel is step 1, before any code | Boys' syntax ability TBD; easiest possible start |
| 2026-12-16 | Well-Trained Mind / trivium stages guide content choices | Bowden grammar stage, Asa grammar→logic hinge |
| 2026-12-16 | This ledger lives in the repo as `GAMES.md` | Travels with the code; kids and AI can both update it |
| 2026-12-16 | Repo live: `brandonbrews/family-games`, https://brandonbrews.github.io/family-games/ | Verified live Dec 16; bookmark on both Chromebooks |
