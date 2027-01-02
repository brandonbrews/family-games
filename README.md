# Game Starter Kit — Parent Guide

Everything the boys need to start building browser games over break,
and how to publish them so they live in one place instead of being
siloed on each Chromebook.

## What's in this folder

| File | What it is |
|---|---|
| `index.html` | The arcade page — links to every game. This becomes the home page. |
| `tweak-game.html` | **Start here.** Star Collector with a no-code Tweak Panel: sliders and dropdowns for speeds, lives, points, characters, and the game name. Press **Apply & Play** to try a version instantly; settings save on that Chromebook. **Copy my settings** copies the code version so an adult or AI can make it permanent in the file. |
| `template-game.html` | The next step when they're curious about code: the same game with a SETTINGS block at the top of the script. Change only the numbers and words between quotes; leave the punctuation alone. |
| `star-catcher.html` | The game from earlier this month, included as a second example to remix. |
| `capital-quest.html` | Road-trip fact game: name state capitals, collect all 50 stamps. Pick-from-4 mode (West-only filter for Bowden) or type-the-answer mode (Asa); missed states come back sooner, stamps save on that Chromebook. |
| `kid-games/` | Games the boys design in the Game Maker, a private page you open in Claude. To publish one, add its HTML file here and an entry at the top of `games.json`. The arcade page shows it by itself, so it needs no card. |
| `GAMES.md` | **The ledger** — master list of every game: theme, learning goal, status, bugs, playtest notes, ideas, decisions. Update it in the same session whenever a game changes. |
| `IDEAS.md` | Graded game ideas (first game → stretch goals) plus designer tips for talking to an AI. |
| `SPACE-PIG-PLAN.md` | The plan for the flagship math game to build together over break. |
| `README.md` | This file. |

**The on-ramp:** Tweak Panel first (design decisions, nothing to break),
then the SETTINGS block in `template-game.html` (the same knobs, in code
form), then describing a new feature to an AI and pasting back the whole
file. Syntax is the last skill they need, not the first.

Every game is **one self-contained HTML file**: no installs, no libraries,
works offline, runs on the Chromebooks by double-clicking the file.

## Where to host: GitHub Pages (recommended)

**Why GitHub Pages wins for this:**
- Free static hosting — an HTML file in the repo becomes a real web page
  anyone can open from a link (grandparents included).
- **Version history is an undo button.** Every upload is saved, so a change
  that breaks a game can be rolled back. This matters a lot when a
  7-year-old is experimenting.
- One link for the whole arcade; each new game is just a new file + a card
  on `index.html`.
- No silo: the same link works on both Chromebooks, your phone, anywhere.

**Why not Google Drive:** Drive stores files fine, but it doesn't *serve*
HTML — clicking an `.html` file in Drive shows a preview/download, it
doesn't run the game. Drive is a good backup, a bad arcade.

**Alternatives if GitHub feels like too much:** Netlify Drop
(app.netlify.com/drop — drag the folder in, get a URL instantly; no
version history, random URL). itch.io later, if they want a real game
page with a cover image and comments.

### One-time setup (about 5 minutes, on your account)

GitHub accounts are 13+, so the repo lives under your account; the boys
design and build, you (or Asa, supervised) do the publishing step.

1. Create a repo, e.g. `game-arcade`. Public is fine and free for Pages —
   see the safety note below.
2. Upload the files in this folder (repo page → **Add file → Upload files**
   → drag them in → **Commit changes**). No git commands needed; the web
   upload is enough.
3. Repo **Settings → Pages → Source: Deploy from a branch → `main` / root**
   → Save.
4. After a minute the arcade is live at
   `https://<your-username>.github.io/game-arcade/`. Bookmark it on both
   Chromebooks.

### Publishing a new game (the repeatable loop)

1. Build/remix the game as a single `.html` file (with Muse here, or any
   model — the file is the same either way).
2. Test it by opening the file on a Chromebook.
3. Upload it to the repo (Add file → Upload files). Uploading a file with
   the same name replaces it; history keeps the old version.
4. If it isn't in `kid-games/`, add a card for it on `index.html` (copy an existing card, change the
   link/emoji/words) and upload that too.
5. Update its row in `GAMES.md` (status, any bugs or playtest notes) and
   upload that too — the ledger only works if it travels with the games.
6. Refresh the arcade link. Done — it's live for everyone.

### Taking a game off the arcade

On the family dashboard, open **Parents**, then **Arcade games**, and tap
**Hide** next to the game. **Show** brings it back. Hiding takes the game off
the arcade and the dashboard's Play page. The file stays here, so a link
straight to the game still works.

## Safety notes (public repo)

- **First names only** in games and on the arcade page. No last name,
  school, town, photos, or schedules. The template and arcade page are
  already generic ("Our Game Arcade").
- Anyone with the link can view the games and the code. That's normal for
  GitHub Pages free tier; private Pages requires a paid plan. For kids'
  games with no personal info, public is fine — but it's your call.
- If you'd rather keep it unlisted-but-not-indexed in spirit, Netlify Drop
  URLs are effectively unguessable, at the cost of version history.

## The build loop that works for kids

1. Start with the Tweak Panel in `tweak-game.html`, then pick an idea
   from `IDEAS.md` (or remix the template's SETTINGS).
2. Describe the game to the AI in plain words: what you control, what you
   collect/avoid, how you win/lose.
3. Play the result immediately. Say one change at a time.
4. When it's fun, publish it to the arcade. When it's not, throw it away —
   concepts are cheap, that's the point.
5. Either way, one line in `GAMES.md` before you close the laptop: status
   change, bug found, or what the playtest taught you.

Fast models are best for step 2–3 churn; bring the strongest model you
have access to when a game is a keeper and needs polish or a tricky fix.
At single-file browser-game scale, though, the loop speed matters more
than the model.
