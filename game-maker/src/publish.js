import { lockDown } from "../public/lockdown.js";

const FOLDER = "kid-games";

export const slugify = (title) =>
  title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "game";

class GitHub {
  constructor(env) {
    this.base = `${env.GITHUB_API || "https://api.github.com"}/repos/${env.GITHUB_REPO}`;
    this.token = env.GITHUB_TOKEN;
    this.branch = env.GITHUB_BRANCH;
  }

  async call(path, method = "GET", body) {
    const res = await fetch(this.base + path, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "family-game-maker",
      },
      body: body && JSON.stringify(body),
    });
    if (!res.ok) {
      const err = new Error(`GitHub answered ${res.status} to ${method} ${path.split("?")[0]}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  /** One commit that updates the list of games and adds or removes game files. */
  async commit(message, change) {
    for (let attempt = 1; ; attempt++) {
      const head = (await this.call(`/git/ref/heads/${this.branch}`)).object.sha;
      const { files, games } = change(await this.readList(head));
      const base = (await this.call(`/git/commits/${head}`)).tree.sha;
      const tree = await this.call("/git/trees", "POST", {
        base_tree: base,
        tree: [
          ...files,
          { path: `${FOLDER}/games.json`, mode: "100644", type: "blob", content: JSON.stringify(games, null, 2) + "\n" },
        ],
      });
      const commit = await this.call("/git/commits", "POST", { message, tree: tree.sha, parents: [head] });
      try {
        await this.call(`/git/refs/heads/${this.branch}`, "PATCH", { sha: commit.sha });
        return;
      } catch (err) {
        // Someone else changed the site in between. Start again from their version.
        if (err.status !== 422 || attempt === 3) throw err;
      }
    }
  }

  async readList(ref) {
    try {
      const file = await this.call(`/contents/${FOLDER}/games.json?ref=${ref}`);
      const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, "")), (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (err) {
      if (err.status === 404) return [];
      throw err;
    }
  }
}

/** Puts a game on the public page and returns the name of its file, without .html. */
export async function publishGame(env, game, html) {
  let slug = game.slug;
  await new GitHub(env).commit(`${game.slug ? "Update" : "Publish"} ${game.title} by ${game.maker}`, (games) => {
    if (!game.slug) {
      slug = slugify(game.title);
      for (let n = 2; games.some((g) => g.slug === slug) || slug === "index"; n++) slug = `${slugify(game.title)}-${n}`;
    }
    const entry = {
      slug,
      title: game.title,
      emoji: game.emoji,
      by: game.maker,
      about: game.about,
      date: new Date().toISOString().slice(0, 10),
    };
    return {
      games: [entry, ...games.filter((g) => g.slug !== slug)],
      files: [{ path: `${FOLDER}/${slug}.html`, mode: "100644", type: "blob", content: lockDown(html) }],
    };
  });
  return slug;
}

export async function unpublishGame(env, game) {
  await new GitHub(env).commit(`Take down ${game.title}`, (games) => ({
    games: games.filter((g) => g.slug !== game.slug),
    // Deleting a file that is already gone is an error, so only delete a listed game.
    files: games.some((g) => g.slug === game.slug)
      ? [{ path: `${FOLDER}/${game.slug}.html`, mode: "100644", type: "blob", sha: null }]
      : [],
  }));
}
