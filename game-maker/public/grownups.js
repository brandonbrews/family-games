import { play } from "./player.js";

const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};
let pin = sessionStorage.getItem("parentPin") || "";

async function api(path = "", body) {
  const res = await fetch(`/api/parent${path}`, {
    method: body ? "POST" : "GET",
    headers: { "x-parent-pin": pin, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: "The game maker isn't answering." }));
  if (!res.ok) throw new Error(data.error);
  return data;
}

function toast(text) {
  document.querySelector(".toast")?.remove();
  const el = make("div", "toast", text);
  el.setAttribute("role", "alert");
  document.body.append(el);
  setTimeout(() => el.remove(), 9000);
}

/** A button that runs an action, then refreshes the page's lists. */
function action(label, className, run) {
  const b = make("button", `btn ${className}`, label);
  b.type = "button";
  b.onclick = async () => {
    b.disabled = true;
    try {
      const message = await run();
      await refresh();
      if (message) toast(message);
    } catch (err) {
      toast(err.message);
      b.disabled = false;
    }
  };
  return b;
}

$("door").onsubmit = async (e) => {
  e.preventDefault();
  pin = $("pin").value.trim();
  try {
    await refresh();
    sessionStorage.setItem("parentPin", pin);
  } catch (err) {
    toast(err.message);
  }
};

async function refresh() {
  const desk = await api();
  play.stop?.();
  $("door").hidden = true;
  $("desk").hidden = false;

  const dollars = (n) => `$${n.toFixed(2)}`;
  $("money").textContent =
    `Today: about ${dollars(desk.today.dollars)} of ${dollars(desk.settings.dailyLimit)} for ${desk.today.builds} builds. ` +
    `This month: about ${dollars(desk.month.dollars)} for ${desk.month.builds} builds.`;

  const asked = desk.games.filter((g) => g.status === "asked");
  $("asked").replaceChildren(...(asked.length ? asked.map(askedItem) : [make("p", "soft", "Nothing to approve.")]));
  $("all").replaceChildren(...(desk.games.length ? desk.games.map(gameItem) : [make("p", "soft", "No games yet.")]));
  showSettings(desk);
}

function heading(game) {
  const row = make("div", "row");
  row.append(make("b", "", `${game.emoji} ${game.title}`), make("span", "soft", `by ${game.maker}`));
  return row;
}

function field(label, value) {
  const wrap = make("label", "", label);
  const input = make("input");
  input.value = value;
  wrap.append(input);
  return [wrap, input];
}

function playButton(game, holder) {
  const b = make("button", "btn", "▶ Play it here");
  b.type = "button";
  b.onclick = async () => {
    try {
      const { html } = await api(`/${game.id}/html`);
      play(document.querySelector(`[data-stage="${holder}-${game.id}"]`), html, `parent-${game.id}`);
    } catch (err) {
      toast(err.message);
    }
  };
  return b;
}

function stage(game, holder) {
  const el = make("div");
  el.dataset.stage = `${holder}-${game.id}`;
  return el;
}

function askedItem(game) {
  const item = make("div", "item asked");
  const [titleLabel, title] = field("Name on the public page", game.title);
  const [aboutLabel, about] = field("One line about it", game.about);
  const [noteLabel, note] = field("Or send it back with a note", "");
  note.placeholder = "Try making level 1 easier first!";
  const fields = make("div", "fields");
  fields.append(titleLabel, aboutLabel);
  const buttons = make("div", "row");
  buttons.append(
    playButton(game, "asked"),
    action("Publish", "publish", async () => {
      const { link } = await api(`/${game.id}/approve`, { title: title.value, about: about.value });
      return `Published. It should be live in a minute or two at ${link}`;
    }),
  );
  const back = make("div", "row");
  back.append(action("Send back", "", () => api(`/${game.id}/decline`, { note: note.value }).then(() => "Sent back.")));
  item.append(heading(game), stage(game, "asked"), fields, buttons, noteLabel, back);
  return item;
}

function gameItem(game) {
  const item = make("div", "item");
  const buttons = make("div", "row");
  if (game.ready) buttons.append(playButton(game, "all"));
  if (game.link) {
    const link = make("a", "", "Public link");
    link.href = game.link;
    link.target = "_blank";
    link.rel = "noopener";
    buttons.append(link, action("Take down", "danger", () => api(`/${game.id}/unpublish`, {}).then(() => "Taken down.")));
  }
  if (game.hidden) buttons.append(action("Bring back", "", () => api(`/${game.id}/restore`, {}).then(() => "It's back.")));

  const log = make("details");
  const list = make("ol", "small");
  for (const turn of game.requests) {
    const li = make("li", "", turn.prompt);
    li.append(make("div", "soft", turn.say));
    list.append(li);
  }
  log.append(make("summary", "", `Everything ${game.maker} asked for (${game.requests.length})`), list);
  item.append(heading(game), stage(game, "all"), buttons, log);
  return item;
}

function makerFields({ name = "", notes = "" } = {}) {
  const box = make("div", "maker");
  const [nameLabel, nameInput] = field("First name", name);
  nameInput.maxLength = 20;
  const notesLabel = make("label", "", "Notes for the AI");
  const notesInput = make("textarea");
  notesInput.maxLength = 500;
  notesInput.value = notes;
  notesLabel.append(notesInput);
  box.append(nameLabel, notesLabel);
  return box;
}

function showSettings({ settings, models }) {
  $("model").replaceChildren(...models.map((m) => new Option(m.name, m.id, false, m.id === settings.model)));
  $("limit").value = settings.dailyLimit;
  $("zone").value = settings.timeZone;
  $("makers").replaceChildren(...settings.makers.map(makerFields));
}

$("addMaker").onclick = () => $("makers").append(makerFields());
$("settings").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("/settings", {
      model: $("model").value,
      dailyLimit: $("limit").value,
      timeZone: $("zone").value.trim(),
      makers: [...document.querySelectorAll(".maker")].map((box) => ({
        name: box.querySelector("input").value,
        notes: box.querySelector("textarea").value,
      })),
    });
    await refresh();
    toast("Saved.");
  } catch (err) {
    toast(err.message);
  }
};

if (pin) refresh().catch(() => sessionStorage.removeItem("parentPin"));
