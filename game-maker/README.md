# Game Maker

The boys press a microphone, say a game idea, and play it a few minutes later.
They keep talking to change it. When they press **Publish it!**, you play it on
the grown-ups page and approve it, and it appears on
[Games We Invented](https://brandonbrews.github.io/family-games/kid-games/).

## How it fits together

- **The Game Maker** runs on Cloudflare, because GitHub Pages can't keep an AI
  key secret. It needs a family code to open, and its address isn't written
  anywhere in this public repository.
- **Claude** writes the games, through your own API account. The boys never have
  an account or see a key.
- **Published games** are plain HTML files in `kid-games/`, like every other
  game here. Friends only ever see those.

## Setup (about 20 minutes, once)

1. **Get an AI key.** At [platform.claude.com](https://platform.claude.com) add
   a small amount of credit, leave auto-reload off, and create an API key. This
   is billed separately from a Claude subscription.
2. **Get a publishing key.** In GitHub, open Settings → Developer settings →
   Fine-grained tokens and create one for **only** the `family-games`
   repository, with **Contents: Read and write**. Note when it expires.
3. **Put it on Cloudflare.** In Workers & Pages, create a Worker by importing
   this repository, named `game-maker`. Set the root directory to `game-maker`
   and the deploy command to `npx wrangler deploy`. Under build watch paths,
   include only `game-maker/*`. Otherwise each published game restarts the
   Game Maker and interrupts any build that is running.
4. **Add four secrets** to the Worker, under Settings → Variables and Secrets,
   each with the type Secret:

   | Name | What to enter |
   |---|---|
   | `ANTHROPIC_API_KEY` | the key from step 1 |
   | `GITHUB_TOKEN` | the key from step 2 |
   | `FAMILY_CODE` | a code the boys can type. Make it hard to guess. |
   | `PARENT_PIN` | a longer code only you know |

5. **Open it** at the Worker's address on each Chromebook, enter the family code
   once and allow the microphone. Your page is the same address plus
   `/grownups.html`. Set your time zone there.

## What you control on the grown-ups page

- Approve a game, send it back with a note, or take it down later.
- Read everything each boy asked for and what the AI answered.
- Choose the AI model and the most to spend in a day ($5 to start). A build
  already running when the limit is reached will finish, so a day can end
  slightly over. The dollar figures are estimates; the real bill is at
  platform.claude.com.
- Edit the names and the notes that tell the AI how to pitch each boy's games.

## Safety

- Nothing goes public without your PIN.
- Games run in a locked box. They can't contact any website except the one that
  hosts Three.js, and drafts can't see the family code.
- The AI is told to keep games suitable for children and to leave out last
  names, schools, addresses and the like. It can still get things wrong, which
  is why you play each game before it goes out.
- Anthropic receives the boys' first names, your notes about them, their typed
  or spoken words as text, and the game code. It doesn't receive their voices.
- Chrome turns speech into text on the Chromebook if that computer supports it.
  Otherwise Chrome sends the audio to Google to do it.

## Working on the code

```
npm install
npm test
npm run dev     # needs the four secrets in a .dev.vars file
```

`src/prompt.js` holds the AI's instructions, which is the place to change how
games come out. `src/studio.js` does the building and storage, `src/publish.js`
commits approved games, and `public/` is what you see.
