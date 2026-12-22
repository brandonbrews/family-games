const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const LANG = "en-US";
let onDevice = false;

// Newer versions of Chrome can turn speech into text on the computer itself,
// so a child's voice never leaves it. Use that when it's there, and fetch it for next time.
async function preferOnDevice() {
  try {
    const wanted = { langs: [LANG], processLocally: true };
    const state = await Recognition.available(wanted);
    if (state === "available") onDevice = true;
    else if (state !== "unavailable") onDevice = await Recognition.install(wanted);
  } catch { /* this browser only has the online kind */ }
}
if (Recognition?.available) preferOnDevice();

/** A microphone button, a box with the words, and a send button. */
export function talkBox({ sendLabel, placeholder, onSend }) {
  const el = document.createElement("form");
  el.className = "talk";
  el.innerHTML = `
    <button type="button" class="mic">🎤 Press and talk</button>
    <textarea maxlength="3000"></textarea>
    <button class="btn go"></button>`;
  const [mic, box, send] = el.children;
  box.placeholder = placeholder;
  box.setAttribute("aria-label", placeholder);
  send.textContent = sendLabel;

  let session = null;
  let busy = false; // a build is running
  let sending = false; // the request is on its way
  const refresh = () => {
    send.disabled = busy || sending || !box.value.trim();
    mic.disabled = busy || sending;
    mic.classList.toggle("on", Boolean(session));
    mic.textContent = session ? "👂 Listening… press when done" : box.value.trim() ? "🎤 Say more" : "🎤 Press and talk";
  };

  function listen() {
    hush();
    const before = box.value.trim();
    const rec = new Recognition();
    rec.lang = LANG;
    rec.continuous = true;
    rec.interimResults = true;
    if (onDevice) rec.processLocally = true;
    rec.onresult = (e) => {
      const heard = [...e.results].map((r) => r[0].transcript.trim()).join(" ");
      box.value = [before, heard].filter(Boolean).join(" ").slice(0, 3000);
      box.scrollTop = box.scrollHeight;
      refresh();
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed") say("The microphone is blocked. Ask a grown-up to allow it, or type your idea.");
      else if (e.error === "service-not-allowed" && onDevice) { onDevice = false; say("Press the microphone one more time."); }
      else if (e.error === "network") say("I can't hear you without the internet. You can type instead.");
      else if (e.error === "no-speech") say("I didn't hear anything. Try again!");
    };
    rec.onend = () => { session = null; refresh(); };
    session = rec;
    rec.start();
    refresh();
  }
  const say = (text) => el.dispatchEvent(new CustomEvent("notice", { detail: text, bubbles: true }));

  mic.hidden = !Recognition;
  mic.onclick = () => (session ? session.stop() : listen());
  box.oninput = refresh;
  box.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!send.disabled) el.requestSubmit(); }
  };
  el.onsubmit = async (e) => {
    e.preventDefault();
    const text = box.value.trim();
    if (!text || busy || sending) return;
    session?.abort();
    sending = true;
    refresh();
    if (await onSend(text)) box.value = "";
    sending = false;
    refresh();
  };
  refresh();

  return {
    el,
    fill(text) { session?.abort(); box.value = text; box.focus(); refresh(); },
    setBusy(value) { busy = value; if (busy) session?.abort(); refresh(); },
    stop() { session?.abort(); },
  };
}

// ---------- reading answers aloud ----------

export const hush = () => window.speechSynthesis?.cancel();

export function readAloud(text) {
  if (!window.speechSynthesis) return;
  hush();
  const words = new SpeechSynthesisUtterance(text);
  words.lang = LANG;
  speechSynthesis.speak(words);
}
