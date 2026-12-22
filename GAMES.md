# 🎮 Games Ledger

The master list for our game projects: what's built, what's next, what's broken,
and what we learned. Update it whenever a game changes status, a bug shows up,
or a playtest teaches us something. One line per game in the table; details below.

**Status key:** 💡 Idea · 📝 Planned · 🔨 Building · 🧪 Playtesting · ✅ Done · 🧊 Parked

## Games

| Game | Theme | Learning goal | Stage | Status | File |
|---|---|---|---|---|---|
| Star Collector: Tweak Panel | Space | Design choices, cause & effect | Grammar | 🧪 Playtesting | `tweak-game.html` |
| Star Collector 3D: Fighter Jet | Big 3D zone ✈️ | Fly, collect stars/keys, dodge chasers, cannon-blast enemies; Tweak Panel | Grammar | 🧪 Playtesting | `star-jet-3d.html` |
| Star Collector (template) | Space | Editing SETTINGS code | Grammar | ✅ Done | `template-game.html` |
| Star Catcher | Space | Catch falling/gold stars, dodge meteors; blue clock-stars earn Slow-Mo charges (Space/button, -20 pts, 5s) | Grammar | ✅ Done | `star-catcher.html` |
| Capital Quest | Road trip 🚗 | US state capitals | Grammar | 🧪 Playtesting | `capital-quest.html` |
| Space Swine Sums | Space 🐷 | Multiplication fluency, division, missing-number; Bowden add/sub track | Grammar→Logic | 🧪 Playtesting | `space-swine-sums.html` (3D Three.js rebuild Dec 19: 7 worlds, rescue crew member then fly to rocket and launch; plan: `SPACE-PIG-PLAN.md`) |
| Animal Trivia | Safari 🌍 | Animals by continent + dinosaurs; pick or fill-in-the-blank | Grammar | 🧪 Playtesting | `animal-trivia.html` |
| Present Dropper | Christmas 🎅 | Addition/subtraction; two presents, one equation | Grammar | 🧪 Playtesting | `present-dropper.html` |
| Game Worlds & Formats Tour | Six 3D environments + 10 format demos 🌍 | Three.js exploration plus top-down, isometric, grid puzzle, physics, drawing/music, story, point-and-click, typing, dice, kaleidoscope | Grammar→Logic | 🧪 Playtesting | `threejs-worlds.html` |
| World Capitals | Explorer/passport 🌍 | Countries & capitals by continent | Grammar | 💡 Idea | — |
| Flag Detective | Detective 🔍 | Identify countries by flag | Grammar | 💡 Idea | — |
| Landmark Treasure Hunt | Treasure map 🗺️ | Rivers, mountains, landmarks | Grammar | 💡 Idea | — |
| Latin Roots Spellbook | Wizard 🪄 | Latin/Greek roots → vocabulary | Grammar→Logic | 💡 Idea | — |
| Poetry Verse Quest | — | Complete the memorized verse | Grammar | 💡 Idea | — |
| Timeline Order | — | Put history events in order, defend why | Logic | 💡 Idea | — |

Games the boys make in the Game Maker are listed on [Games We Invented](kid-games/index.html)
and in `kid-games/games.json`, which the Game Maker updates by itself.

## Design principles (apply to every game)

- Single HTML file, no build step; runs on the Chromebooks from one link.
  Three.js games are the exception: they load Three.js from a CDN, so they
  need internet when opened.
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
| 2026-12-19 | Present Dropper | Santa and reindeer emoji faced left, so they flew backwards | ✅ Fixed same day: flipped sleigh and reindeer to face right |
| 2026-12-19 | Space Swine Sums 3D | Mission dropdown and 3D screen both used id `stage`: menu ballooned to screen size and canvas rendered inside the dropdown, so nothing showed | ✅ Fixed same day: screen renamed `gameStage`, commit `fbdff8d` |
| 2026-12-19 | Space Swine Sums monsters | Monster update accidentally deleted the animate loop, controls, and resize function, so the page hung on "Loading the 3D worlds…" (misleading library error after 9s) | ✅ Fixed same day: restored mode handler, controls, resize, animate; commit `3291f0b` |
| 2026-12-19 | Space Swine Sums rescue | After beating all 3 monsters, rescue phase hung: pig couldn't move to Pip, objective never updated | ✅ Fixed same day: set rescue phase after fillStages/buildCrewMember and blur hidden answer input; runtime errors now surface in message line; commit `a510771`, live playthrough verified movement + distance objective |

## Playtest notes

| Date | Game | Who | What we learned |
|---|---|---|---|
| 2026-12-16 | Capital Quest | Dad | Mystery mode: ? tile, click for region → initials → name hints, -3 pts each. Added tile-grid US map: asked state lights up gold, stamped states turn green |
| 2026-12-16 | Star Collector (+ Tweak Panel) | Dad | Redesign: extra star spawns every 8s (max 12 on screen); each chaser has its own speed (0.7x–1.3x) and all ramp +25%/minute survived (cap 2.5x) |
| 2026-12-19 | Present Dropper | Bowden | Played through the mockup. Asked to type answers instead of multiple choice (now a dropdown: Type it / Pick a chimney), and added a countdown: snowman throws a snowball when time runs out, 3 hits and Santa crashes |
| 2026-12-19 | Space Swine Sums | Dad | Asked to make it 3D: every stage a new world, and each rescued crew member means heading to a rocket ship. Rebuilt in Three.js with 7 worlds (Bowden's 4 stages use the first four), playable rescue phase (fly to crew, then to rocket), countdown launch, same saves/fact weights |
| 2026-12-19 | Space Swine Sums | Asa + Dad | Turn pig to face targets; replace asteroids with stationary space monsters you approach; bigger answer numbers; each monster battle is 4 questions (hearts drain), beat 3 monsters per stage (12 correct) then rescue flow. Asa liked rescuing Pip and blasting off |
| 2026-12-19 | Space Swine Sums | Dad | Boss door + difficulty ramp: 2 regular monsters unlock a locked boss door, crowned boss (8 hearts, bigger) must be beaten before rescue/rocket. World 1 super easy; later worlds: regular hearts Asa 4,4,5,5,6,6,7 / Bowden 3,3,4,4, answer orbs Asa 4,4,5,5,5,6,6 / Bowden 3,3,4,4, wrong answers get closer. Knobs in SETTINGS. Commit `d3be52f` |
| 2026-12-19 | Space Swine Sums | Dad | Exploration: bigger worlds (radius 62), monsters spread on plateaus, jumping (Space/button) + platforms/walls, key piece per regular monster (HUD 🔑) unlocks boss door, Math Rocks block wall gaps/paths and blow up with one correct answer, spawn next to rocket, crew far away for a hard rescue walk back. Commit `d306159` |
| 2026-12-19 | Space Swine Sums | Dad | Even bigger worlds (radius 84), monsters/boss/crew spread farther, extra wall + Math Rock. Rescue timer: after pickup, get crew to rocket before time runs out (Asa 90→60s by world, Bowden 120→90s, SETTINGS knobs) or lose them and the world restarts. Countdown in objective, warning beep at 15s |

## Ideas parking lot

- `game-ideas-sheet.pdf` (Dec 16, at Bowden's request): 2-page printable — page 1: 8 game categories + idea-starter mix-and-match; page 2: fill-in "Design Your Game!" sheet with draw-your-hero-and-screen box and designer checklist. Print a stack of page 2, one per idea.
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
| 2026-12-18 | Muse publishes game files directly to the repo, Dad approves each write | No more uploading files from Dad's phone |
| 2026-12-22 | Game Maker: the boys speak ideas, an AI builds, Dad approves before anything goes public | Boys can build without their own AI account; keys, costs and publishing stay with Dad |
