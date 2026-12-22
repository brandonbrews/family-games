import { lockDown } from "./lockdown.js";

// Runs a draft game inside a locked box: it can't see this page, the secret
// code or the internet. Two things pass through, saved scores and bug reports.

function insideTheBox(saved) {
  const data = new Map(Object.entries(saved));
  const tell = (message) => parent.postMessage(message, "*");
  const save = () => tell({ type: "save", data: Object.fromEntries(data) });
  const storage = {
    getItem: (k) => data.get(String(k)) ?? null,
    setItem: (k, v) => { data.set(String(k), String(v)); save(); },
    removeItem: (k) => { data.delete(String(k)); save(); },
    clear: () => { data.clear(); save(); },
    key: (i) => [...data.keys()][i] ?? null,
    get length() { return data.size; },
  };
  Object.defineProperty(window, "localStorage", { value: storage });
  Object.defineProperty(window, "sessionStorage", { value: storage });
  addEventListener("error", (e) => tell({ type: "bug", text: `${e.message || "A file did not load"} (line ${e.lineno || "?"})` }), true);
  addEventListener("unhandledrejection", (e) => tell({ type: "bug", text: String(e.reason) }));
}

export function play(holder, html, gameId, onBug = () => {}) {
  const key = `saves:${gameId}`;
  const saved = (localStorage.getItem(key) || "{}").replaceAll("<", "\\u003c");
  const setup = `<script>(${insideTheBox})(${saved})</` + "script>";

  const frame = document.createElement("iframe");
  frame.title = "Game";
  frame.setAttribute("sandbox", "allow-scripts allow-pointer-lock");
  frame.allow = "autoplay; fullscreen; gamepad";
  frame.srcdoc = lockDown(html, setup);
  frame.addEventListener("load", () => frame.focus());

  play.stop?.();
  const listen = (event) => {
    if (event.source !== frame.contentWindow) return;
    if (event.data?.type === "save") {
      const text = JSON.stringify(event.data.data);
      if (text.length < 200_000) localStorage.setItem(key, text);
    }
    if (event.data?.type === "bug") onBug(String(event.data.text).slice(0, 400));
  };
  addEventListener("message", listen);
  play.stop = () => {
    removeEventListener("message", listen);
    frame.remove();
    play.stop = null;
  };
  holder.replaceChildren(frame);
}
