import { play } from "./player.js";
import { hush, readAloud, talkBox } from "./voice.js";
import { SPARKS } from "./sparks.js";

const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

const STATUS = { draft: "", asked: "Waiting for a grown-up", published: "Published!" };
let code = localStorage.getItem("familyCode") || "";
let maker = localStorage.getItem("maker") || "";
let game = null; // the open game, as the server last described it
let shown = null; // the version now in the player
let lastWords = ""; // the last answer, so it's read aloud only once
let bug = null;
let timer = null;

// ---------- talking to the server ----------

async function api(path, body) {
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "x-family-code": code, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("I can't reach the game maker. Is the internet on?");
  }
  const data = await res.json().catch(() => ({ error: "The game maker isn't answering. Try again in a minute." }));
  if (res.ok) return data;
  const err = new Error(data.error);
  err.status = res.status;
  throw err;
}

function toast(text) {
  document.querySelector(".toast")?.remove();
  const el = make("div", "toast", text);
  el.setAttribute("role", "alert");
  document.body.append(el);
  setTimeout(() => el.remove(), 6000);
}
document.addEventListener("notice", (e) => toast(e.detail));

/** Runs an action and shows any problem as a message. Returns true if it worked. */
async function attempt(action) {
  try {
    await action();
    return true;
  } catch (err) {
    if (err.status === 401) showDoor(code ? err.message : "");
    else toast(err.message);
    return false;
  }
}

// ---------- moving between screens ----------

function show(screen) {
  for (const id of ["door", "home", "start", "shop"]) $(id).hidden = id !== screen;
}

function showDoor(message) {
  show("door");
  if (message) toast(message);
  $("code").value = "";
  $("code").focus();
}

$("door").onsubmit = (e) => {
  e.preventDefault();
  code = $("code").value.trim();
  attempt(async () => {
    await api("home");
    localStorage.setItem("familyCode", code);
    openScreen();
  });
};

document.addEventListener("click", (e) => {
  const go = e.target.closest("[data-go]");
  if (go) location.hash = go.dataset.go;
});
addEventListener("hashchange", openScreen);

function openScreen() {
  clearTimeout(timer);
  hush();
  play.stop?.();
  startTalk.stop();
  shopTalk.stop();
  game = shown = null;
  const place = location.hash.slice(1);
  if (place === "new" && maker) return show("start");
  if (place && place !== "new") {
    return attempt(async () => {
      const opened = await api(`games/${place}`);
      $("chat").replaceChildren();
      show("shop");
      showGame(opened);
    });
  }
  return attempt(showHome);
}

// ---------- home ----------

async function showHome() {
  const home = await api("home");
  if (!home.makers.includes(maker)) maker = home.makers.length === 1 ? home.makers[0] : "";
  $("site").href = home.site;
  $("makers").replaceChildren(
    ...home.makers.map((name) => {
      const b = make("button", "btn", name);
      b.setAttribute("aria-pressed", name === maker);
      b.onclick = () => {
        maker = name;
        localStorage.setItem("maker", name);
        attempt(showHome);
      };
      return b;
    }),
  );

  const cards = home.games.filter((g) => g.maker === maker).map((g) => {
    const card = make("button", "card");
    card.dataset.go = g.id;
    card.append(make("span", "big", g.emoji), make("span", "name", g.title));
    if (STATUS[g.status]) card.append(make("span", `tag ${g.status}`, STATUS[g.status]));
    return card;
  });
  if (maker) {
    const fresh = make("button", "card new");
    fresh.dataset.go = "new";
    fresh.append(make("span", "big", "✨"), make("span", "name", "Make a new game"));
    cards.unshift(fresh);
  } else {
    cards.push(make("p", "soft", "Who's building today? Press your name."));
  }
  $("shelf").replaceChildren(...cards);
  show("home");
}

// ---------- a new game ----------

const startTalk = talkBox({
  sendLabel: "Build it!",
  placeholder: "Your idea shows up here. You can type it too.",
  onSend: (prompt) =>
    attempt(async () => {
      const { id } = await api("games", { maker, prompt });
      location.hash = id;
    }),
});
$("startTalk").append(startTalk.el);
$("sparks").append(
  ...SPARKS.map(([emoji, name, prompt]) => {
    const b = make("button");
    b.append(make("b", "", `${emoji} ${name}`), make("div", "small soft", prompt));
    b.onclick = () => {
      startTalk.fill(prompt);
      scrollTo({ top: 0, behavior: "smooth" });
    };
    return b;
  }),
);

// ---------- the workshop ----------

const send = (prompt) => attempt(async () => showGame(await api(`games/${game.id}/say`, { prompt })));
const shopTalk = talkBox({ sendLabel: "Change it!", placeholder: "What should change?", onSend: send });
$("shopTalk").append(shopTalk.el);

$("undo").onclick = () => attempt(async () => showGame(await api(`games/${game.id}/undo`, {})));
$("reload").onclick = () => startGame();
$("ask").onclick = () =>
  attempt(async () => {
    showGame(await api(`games/${game.id}/ask`, {}));
    toast("Sent to a grown-up! They'll play it and put it on the games page.");
  });
$("toss").onclick = () => {
  // The first press asks, the second one does it.
  if ($("toss").dataset.sure !== "yes") {
    $("toss").dataset.sure = "yes";
    $("toss").textContent = "Really?";
    setTimeout(resetToss, 4000);
    return;
  }
  resetToss();
  attempt(async () => {
    await api(`games/${game.id}/hide`, {});
    location.hash = "";
  });
};
function resetToss() {
  $("toss").dataset.sure = "";
  $("toss").textContent = "🗑 Throw away";
}
$("fix").onclick = () => send(`My game has a bug. Please find it and fix it. The error says: ${bug}`);

function startGame() {
  bug = null;
  $("bug").hidden = true;
  play($("game"), game.html, game.id, (text) => {
    bug = text;
    $("bug").hidden = Boolean(game?.building);
  });
}

function showGame(next) {
  const before = game;
  game = next;
  $("name").textContent = `${game.emoji} ${game.title}`;
  $("status").textContent = STATUS[game.status];
  $("status").className = `tag ${game.status}`;
  $("status").hidden = game.status === "draft";
  const busy = Boolean(game.building);
  $("undo").disabled = busy || !game.canUndo;
  $("reload").disabled = !game.html;
  $("toss").hidden = busy || Boolean(game.link);
  $("ask").disabled = busy || !game.canAsk;
  shopTalk.setBusy(busy);

  if (game.html && shown !== game.version) {
    shown = game.version;
    startGame();
  }
  if (busy) $("bug").hidden = true;
  showCover();
  showChat();

  // Read a new answer aloud once, as soon as its words arrive.
  const words = game.building?.say || game.turns.at(-1)?.say || "";
  if (before && words && words !== lastWords) readAloud(words);
  lastWords = words || lastWords;

  clearTimeout(timer);
  if (busy) timer = setTimeout(poll, 1500);
}

async function poll() {
  const id = game?.id;
  if (!id) return;
  try {
    const next = await api(`games/${id}`);
    if (game?.id === id) showGame(next);
  } catch {
    if (game?.id === id) timer = setTimeout(poll, 4000);
  }
}

function showCover() {
  // While a change is being built, the last version stays playable.
  const cover = $("cover");
  cover.hidden = Boolean(game.html);
  if (game.html) return;
  if (!game.building) return cover.replaceChildren(make("div", "big", "🎮"), make("p", "", "Your game will show up here."));
  cover.replaceChildren(make("div", "robot", "🤖"), make("h2", "", "Building your game!"), make("p", "soft", progress()));
}

function progress() {
  const { chars, seconds } = game.building;
  const time = seconds < 60 ? `${seconds} seconds` : `${Math.floor(seconds / 60)} min ${seconds % 60} sec`;
  return chars < 600 ? `Thinking it through… ${time}` : `${Math.round(chars / 35)} lines of code so far… ${time}`;
}

function showChat() {
  const items = [];
  for (const turn of game.turns) items.push(make("div", "bubble kid", turn.prompt), make("div", "bubble ai", turn.say));

  if (game.building) {
    items.push(make("div", "bubble kid", game.building.prompt));
    if (game.building.say) items.push(make("div", "bubble ai", game.building.say));
    items.push(make("div", "bubble ai soft", `🔨 ${progress()}`));
  } else if (game.problem) {
    const oops = make("div", "bubble oops", `${game.problem.message} `);
    const again = make("button", "btn", "Try again");
    const { prompt } = game.problem;
    again.onclick = () => send(prompt);
    oops.append(again);
    items.push(make("div", "bubble kid", prompt), oops);
  } else {
    if (game.note) items.push(make("div", "bubble ai", `💌 From your grown-up: ${game.note}`));
    const ideas = game.turns.at(-1)?.ideas || [];
    if (ideas.length) {
      const list = make("div", "ideas");
      list.append(
        make("span", "small soft", "What next? Your idea, or one of these:"),
        ...ideas.map((idea) => {
          const b = make("button", "", idea);
          b.onclick = () => shopTalk.fill(idea);
          return b;
        }),
      );
      items.push(list);
    }
  }
  const chat = $("chat");
  chat.replaceChildren(...items);
  chat.scrollTop = chat.scrollHeight;
}

openScreen();
