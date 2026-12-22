import { DurableObject } from "cloudflare:workers";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, buildRequest } from "./prompt.js";
import { applyEdits, looksLikeGame, parseAnswer, sayingSoFar } from "./answer.js";
import { MODELS, costOf, guessCost } from "./cost.js";
import { publishGame, unpublishGame } from "./publish.js";

const SECRETS = ["ANTHROPIC_API_KEY", "FAMILY_CODE", "PARENT_PIN", "GITHUB_TOKEN"];
const MAX_PROMPT = 3000;
const MAX_HTML = 500_000;
const MAX_BUILD_MS = 12 * 60_000;
const MAX_WRONG_TRIES = 10;
const LOCK_MS = 15 * 60_000;

const DEFAULT_SETTINGS = {
  model: "claude-opus-5-6",
  dailyLimit: 5,
  timeZone: "America/New_York",
  makers: [
    { name: "Asa", notes: "The older brother. Reads and types well. Likes typing answers and harder sets of questions." },
    { name: "Bowden", notes: "The younger brother. Use short, easy words on screen. Picks from choices by default." },
  ],
};

/** An error whose message is meant for the person using the page. */
class Oops extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export class Studio extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.building = new Map(); // game id -> { say, chars, startedAt }
    this.publishing = new Set();
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY, maker TEXT, title TEXT, emoji TEXT, about TEXT,
        version INTEGER,            -- the turn whose code is the current game
        prompt TEXT,                -- the request being built, or the one that failed
        problem TEXT,               -- why the last build failed, for the child
        status TEXT DEFAULT 'draft', -- draft, asked, published
        asked_version INTEGER, note TEXT,
        slug TEXT, live_version INTEGER,
        hidden INTEGER DEFAULT 0, updated INTEGER
      );
      CREATE TABLE IF NOT EXISTS turns (
        id INTEGER PRIMARY KEY AUTOINCREMENT, game TEXT, parent INTEGER,
        prompt TEXT, say TEXT, ideas TEXT, html TEXT, created INTEGER
      );
      CREATE INDEX IF NOT EXISTS turns_by_game ON turns (game, id);
      CREATE TABLE IF NOT EXISTS spending (day TEXT PRIMARY KEY, dollars REAL, builds INTEGER);
      CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, json TEXT);
      CREATE TABLE IF NOT EXISTS wrong_tries (door TEXT, at INTEGER);
    `);
  }

  // ---------- requests ----------

  async fetch(request) {
    try {
      return Response.json(await this.route(request), { headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      if (err instanceof Oops) return Response.json({ error: err.message }, { status: err.status });
      console.error(err);
      return Response.json({ error: "Something broke in the game maker. Try again in a minute." }, { status: 500 });
    }
  }

  async route(request) {
    const [, , area, id, action] = new URL(request.url).pathname.split("/");
    const method = request.method;

    const missing = SECRETS.filter((name) => !this.env[name]);
    if (missing.length) throw new Oops(`Setup isn't finished. Still missing in Cloudflare: ${missing.join(", ")}.`, 503);

    if (area === "parent") {
      await this.unlock("PARENT_PIN", request.headers.get("x-parent-pin"));
      const body = method === "GET" ? {} : await readBody(request);
      if (method === "GET" && !id) return this.parentView();
      if (method === "POST" && id === "settings") return this.saveSettings(body);
      const game = this.game(id);
      if (method === "GET" && action === "html") return { html: this.html(game.asked_version || game.version) };
      if (method === "POST" && action === "approve") return this.approve(game, body);
      if (method === "POST" && action === "decline") return this.decline(game, body);
      if (method === "POST" && action === "unpublish") return this.unpublish(game);
      if (method === "POST" && action === "restore") return this.update(game.id, { hidden: 0 });
      throw new Oops("Not found", 404);
    }

    await this.unlock("FAMILY_CODE", request.headers.get("x-family-code"));
    const body = method === "GET" ? {} : await readBody(request);
    if (area === "home") return this.home();
    if (area !== "games") throw new Oops("Not found", 404);
    if (method === "POST" && !id) return this.newGame(body);

    const game = this.game(id);
    if (method === "GET" && !action) return this.view(game);
    if (method === "POST" && action === "say") return this.say(game, body.prompt);
    if (method === "POST" && action === "undo") return this.undo(game);
    if (method === "POST" && action === "ask") return this.ask(game);
    if (method === "POST" && action === "hide") return this.hide(game);
    throw new Oops("Not found", 404);
  }

  async unlock(door, attempt) {
    const since = Date.now() - LOCK_MS;
    this.sql.exec("DELETE FROM wrong_tries WHERE at < ?", since);
    const wrong = this.one("SELECT COUNT(*) AS n FROM wrong_tries WHERE door = ?", door).n;
    if (wrong >= MAX_WRONG_TRIES) throw new Oops("Too many wrong tries. Wait 15 minutes.", 429);
    if (await sameText(attempt || "", this.env[door])) return;
    if (attempt) this.sql.exec("INSERT INTO wrong_tries VALUES (?, ?)", door, Date.now());
    throw new Oops(door === "PARENT_PIN" ? "That isn't the grown-up PIN." : "That isn't the secret code.", 401);
  }

  // ---------- the boys' side ----------

  home() {
    const games = this.all("SELECT * FROM games WHERE hidden = 0 ORDER BY updated DESC").map((g) => this.card(g));
    return { makers: this.settings().makers.map((m) => m.name), games, site: `${this.env.PAGES_URL}/kid-games/` };
  }

  newGame({ maker, prompt }) {
    if (!this.settings().makers.some((m) => m.name === maker)) throw new Oops("Pick who is building first.");
    const text = cleanPrompt(prompt);
    this.checkCanBuild();
    const id = crypto.randomUUID();
    this.sql.exec(
      "INSERT INTO games (id, maker, title, emoji, about, updated) VALUES (?, ?, 'New game', '🎮', '', ?)",
      id, maker, Date.now(),
    );
    this.startBuild(this.game(id), text);
    return { id };
  }

  say(game, prompt) {
    const text = cleanPrompt(prompt);
    if (this.building.has(game.id)) throw new Oops("Still building your last idea. Hang on!", 409);
    this.checkCanBuild();
    this.startBuild(game, text);
    return this.view(this.game(game.id));
  }

  undo(game) {
    if (this.building.has(game.id)) throw new Oops("Still building. Hang on!", 409);
    const parent = this.one("SELECT parent FROM turns WHERE id = ?", game.version)?.parent;
    if (!parent) throw new Oops("This is the first version, so there is nothing to go back to.");
    this.update(game.id, { version: parent, problem: null, prompt: null });
    return this.view(this.game(game.id));
  }

  ask(game) {
    if (!game.version) throw new Oops("Build the game first.");
    if (this.building.has(game.id)) throw new Oops("Still building. Hang on!", 409);
    if (game.live_version === game.version) throw new Oops("This version is already published.");
    this.update(game.id, { status: "asked", asked_version: game.version, note: null });
    return this.view(this.game(game.id));
  }

  hide(game) {
    if (this.building.has(game.id)) throw new Oops("Still building. Hang on!", 409);
    if (game.slug) throw new Oops("This game is published. Ask a grown-up to take it down first.");
    this.update(game.id, { hidden: 1, status: "draft", asked_version: null });
    return {};
  }

  view(game) {
    const live = this.building.get(game.id);
    // The server restarted in the middle of a build.
    if (!live && game.prompt && !game.problem) {
      game.problem = "The building got interrupted.";
      this.update(game.id, { problem: game.problem });
    }
    const turns = this.all("SELECT id, prompt, say, ideas FROM turns WHERE game = ? ORDER BY id", game.id);
    const current = game.version && this.one("SELECT parent FROM turns WHERE id = ?", game.version);
    return {
      ...this.card(game),
      about: game.about,
      note: game.note,
      version: game.version,
      canUndo: Boolean(current?.parent),
      canAsk: Boolean(game.version) && game.version !== game.live_version && game.version !== game.asked_version,
      turns: turns.map((t) => ({ ...t, ideas: JSON.parse(t.ideas) })),
      html: game.version ? this.html(game.version) : null,
      building: live ? { prompt: game.prompt, say: live.say, chars: live.chars, seconds: Math.round((Date.now() - live.startedAt) / 1000) } : null,
      problem: live ? null : game.problem && { message: game.problem, prompt: game.prompt },
    };
  }

  card(game) {
    return {
      id: game.id,
      maker: game.maker,
      title: game.title,
      emoji: game.emoji,
      status: game.status,
      ready: Boolean(game.version),
      link: game.slug ? `${this.env.PAGES_URL}/kid-games/${game.slug}.html` : null,
    };
  }

  // ---------- building ----------

  checkCanBuild() {
    if (this.building.size >= 3) throw new Oops("Three games are being built right now. Try again soon!", 429);
    if (this.spentToday().dollars >= this.settings().dailyLimit) {
      throw new Oops("That's all the building for today! You can still play your games. More tomorrow, or ask a grown-up.", 429);
    }
  }

  startBuild(game, prompt) {
    this.update(game.id, { prompt, problem: null });
    this.building.set(game.id, { say: "", chars: 0, startedAt: Date.now() });
    this.ctx.waitUntil(
      this.build(game, prompt)
        .catch((err) => {
          if (!(err instanceof Oops)) console.error(err);
          this.update(game.id, { problem: childMessage(err) });
        })
        .finally(() => this.building.delete(game.id)),
    );
  }

  async build(game, prompt) {
    const settings = this.settings();
    const html = game.version ? this.html(game.version) : null;
    const request = {
      maker: game.maker,
      notes: settings.makers.find((m) => m.name === game.maker)?.notes,
      html,
      prompt,
      history: this.all(
        "SELECT prompt, say FROM turns WHERE game = ? AND id <= ? ORDER BY id DESC LIMIT 12", game.id, game.version || 0,
      ).reverse(),
    };

    let answer = parseAnswer(await this.askClaude(game.id, settings.model, request));
    let next = newCode(answer, html);
    if (answer.hasCode && !next) {
      answer = parseAnswer(await this.askClaude(game.id, settings.model, { ...request, wholeFile: true }));
      next = newCode(answer, html);
    }
    // An answer without code is fine: the child may have just asked a question.
    if (!answer.say || (answer.hasCode && !next)) throw new Oops("The code came out scrambled.");

    this.sql.exec(
      "INSERT INTO turns (game, parent, prompt, say, ideas, html, created) VALUES (?, ?, ?, ?, ?, ?, ?)",
      game.id, game.version, prompt, answer.say, JSON.stringify(answer.ideas), next, Date.now(),
    );
    const done = { prompt: null, problem: null };
    if (next) {
      done.version = this.one("SELECT last_insert_rowid() AS id").id;
      done.title = answer.title || game.title;
      done.emoji = answer.emoji || game.emoji;
      done.about = answer.about || game.about;
    }
    this.update(game.id, done);
  }

  async askClaude(id, model, request) {
    const live = this.building.get(id);
    live.chars = 0;
    const content = buildRequest(request);
    const client = new Anthropic({ apiKey: this.env.ANTHROPIC_API_KEY, baseURL: this.env.ANTHROPIC_BASE_URL });
    const stream = client.beta.messages.stream(
      {
        model,
        max_tokens: 64000,
        output_config: { effort: "medium" },
        // If a safety check wrongly stops a harmless game, another Claude model takes over.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content }],
      },
      { signal: AbortSignal.timeout(MAX_BUILD_MS) },
    );

    let text = "";
    let started = false;
    let cost = null;
    try {
      for await (const event of stream) {
        started = true;
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          text += event.delta.text;
          live.chars = text.length;
          live.say ||= sayingSoFar(text);
        }
      }
      const message = await stream.finalMessage();
      cost = costOf(message.model, message.usage);
      if (message.stop_reason === "refusal") throw new Oops("I can't build that one. Try a different idea!");
      if (message.stop_reason === "max_tokens") throw new Oops("That idea was too big to build in one go. Ask for a smaller piece first.");
      return text;
    } finally {
      // A request that never started costs nothing. One that broke off part way does.
      if (cost === null && started) {
        cost = guessCost(model, SYSTEM_PROMPT.length + content.length, text.length);
      }
      this.recordSpending(cost || 0);
    }
  }

  // ---------- the grown-up side ----------

  parentView() {
    const games = this.all("SELECT * FROM games ORDER BY updated DESC").map((g) => ({
      ...this.card(g),
      about: g.about,
      hidden: Boolean(g.hidden),
      requests: this.all("SELECT prompt, say, created FROM turns WHERE game = ? ORDER BY id", g.id),
    }));
    return {
      games,
      settings: this.settings(),
      models: Object.entries(MODELS).map(([id, m]) => ({ id, name: m.name })),
      today: this.spentToday(),
      month: this.one(
        "SELECT COALESCE(SUM(dollars), 0) AS dollars, COALESCE(SUM(builds), 0) AS builds FROM spending WHERE day LIKE ?",
        this.today().slice(0, 7) + "%",
      ),
    };
  }

  async approve(game, { title, about }) {
    if (game.status !== "asked") throw new Oops("Nobody has asked to publish this game.");
    if (this.publishing.has(game.id)) throw new Oops("Already publishing it.", 409);
    this.publishing.add(game.id);
    try {
      const version = game.asked_version;
      const named = {
        ...game,
        title: String(title || game.title).trim().slice(0, 60),
        about: String(about ?? game.about).trim().slice(0, 200),
      };
      const slug = await publishGame(this.env, named, this.html(version)).catch((err) => {
        console.error(err);
        throw new Oops(`Publishing didn't work. ${err.message}. Check that GITHUB_TOKEN is current and can write to the repository.`, 502);
      });
      this.update(game.id, {
        slug, title: named.title, about: named.about, live_version: version, status: "published", asked_version: null, note: null,
      });
      return { link: this.card(this.game(game.id)).link };
    } finally {
      this.publishing.delete(game.id);
    }
  }

  decline(game, { note }) {
    this.update(game.id, {
      status: game.slug ? "published" : "draft",
      asked_version: null,
      note: String(note || "").trim().slice(0, 300) || "Not yet! Ask a grown-up what to change.",
    });
    return {};
  }

  async unpublish(game) {
    if (!game.slug) throw new Oops("This game isn't published.");
    await unpublishGame(this.env, game).catch((err) => {
      console.error(err);
      throw new Oops(`Taking it down didn't work. ${err.message}.`, 502);
    });
    this.update(game.id, { slug: null, live_version: null, status: "draft", asked_version: null });
    return {};
  }

  settings() {
    const row = this.one("SELECT json FROM settings WHERE id = 1");
    return { ...DEFAULT_SETTINGS, ...(row ? JSON.parse(row.json) : {}) };
  }

  saveSettings({ model, dailyLimit, timeZone, makers }) {
    if (!MODELS[model]) throw new Oops("Pick a model from the list.");
    const limit = Number(dailyLimit);
    if (!(limit >= 0 && limit <= 100)) throw new Oops("The daily limit must be between 0 and 100 dollars.");
    try {
      new Intl.DateTimeFormat("en-US", { timeZone });
    } catch {
      throw new Oops("That time zone isn't one I know.");
    }
    const list = (Array.isArray(makers) ? makers : [])
      .map((m) => ({ name: String(m.name || "").trim().slice(0, 20), notes: String(m.notes || "").trim().slice(0, 500) }))
      .filter((m) => m.name);
    if (!list.length) throw new Oops("Add at least one game maker.");
    const json = JSON.stringify({ model, dailyLimit: limit, timeZone, makers: list });
    this.sql.exec("INSERT INTO settings (id, json) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET json = excluded.json", json);
    return this.settings();
  }

  // ---------- storage helpers ----------

  all(query, ...values) {
    return this.sql.exec(query, ...values).toArray();
  }

  one(query, ...values) {
    return this.all(query, ...values)[0];
  }

  game(id) {
    const game = id && this.one("SELECT * FROM games WHERE id = ?", id);
    if (!game) throw new Oops("I can't find that game.", 404);
    return game;
  }

  html(version) {
    return this.one("SELECT html FROM turns WHERE id = ?", version).html;
  }

  update(id, fields) {
    const names = Object.keys(fields);
    this.sql.exec(
      `UPDATE games SET ${names.map((n) => `${n} = ?`).join(", ")}, updated = ? WHERE id = ?`,
      ...Object.values(fields), Date.now(), id,
    );
    return {};
  }

  today() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: this.settings().timeZone }).format(new Date());
  }

  spentToday() {
    return this.one("SELECT dollars, builds FROM spending WHERE day = ?", this.today()) || { dollars: 0, builds: 0 };
  }

  recordSpending(dollars) {
    this.sql.exec(
      `INSERT INTO spending VALUES (?, ?, 1)
       ON CONFLICT (day) DO UPDATE SET dollars = dollars + excluded.dollars, builds = builds + 1`,
      this.today(), dollars,
    );
  }
}

function newCode(answer, current) {
  let html = answer.html;
  if (!html && answer.edits.length && current) html = applyEdits(current, answer.edits);
  return html && html.length <= MAX_HTML && looksLikeGame(html) ? html : null;
}

function childMessage(err) {
  if (err instanceof Oops) return err.message;
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
    return "The game maker's AI key isn't working. Tell a grown-up.";
  }
  if (err instanceof Anthropic.RateLimitError) return "The builder is very busy. Wait a minute.";
  if (err instanceof Anthropic.BadRequestError) return "The builder couldn't take that request. A grown-up may need to check the AI account.";
  return "The builder lost its connection.";
}

function cleanPrompt(prompt) {
  const text = String(prompt || "").trim();
  if (!text) throw new Oops("Say or type your idea first.");
  if (text.length > MAX_PROMPT) throw new Oops("That's a lot! Try one idea at a time.");
  return text;
}

async function readBody(request) {
  try {
    return (await request.json()) || {};
  } catch {
    return {};
  }
}

async function sameText(a, b) {
  const digest = (s) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  return crypto.subtle.timingSafeEqual(x, y);
}
