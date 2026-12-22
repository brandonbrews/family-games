const between = (text, tag) => {
  const start = text.indexOf(`<${tag}>`);
  if (start < 0) return "";
  const from = start + tag.length + 2;
  const end = text.indexOf(`</${tag}>`, from);
  return end < 0 ? "" : text.slice(from, end).trim();
};

/** What the child can already be told while the code is still being written. */
export function sayingSoFar(text) {
  const start = text.indexOf("<say>");
  if (start < 0) return "";
  const end = text.indexOf("</say>");
  return end < 0 ? "" : text.slice(start + 5, end).trim();
}

export function parseAnswer(text) {
  const codeStart = Math.min(...["<game>", "<edit>"].map((t) => text.indexOf(t)).map((i) => (i < 0 ? text.length : i)));
  const head = text.slice(0, codeStart);
  const code = text.slice(codeStart);

  const answer = {
    say: between(head, "say"),
    title: between(head, "title").slice(0, 60),
    emoji: between(head, "emoji").slice(0, 16),
    about: between(head, "about").slice(0, 200),
    ideas: [...head.matchAll(/<idea>([\s\S]*?)<\/idea>/g)].map((m) => m[1].trim()).filter(Boolean).slice(0, 3),
    html: null,
    edits: [],
    hasCode: code.length > 0,
  };

  if (code.startsWith("<game>")) {
    const end = code.lastIndexOf("</game>");
    if (end > 0) answer.html = code.slice(6, end).trim().replace(/^```\w*\n|\n```$/g, "");
  } else {
    const edit = /<edit>\s*<find>\n?([\s\S]*?)\n?<\/find>\s*<replace>\n?([\s\S]*?)\n?<\/replace>\s*<\/edit>/g;
    answer.edits = [...code.matchAll(edit)].map((m) => ({ find: m[1], replace: m[2] }));
  }
  return answer;
}

/** Applies the edits in order. Returns null if any of them doesn't fit in exactly one place. */
export function applyEdits(html, edits) {
  for (const { find, replace } of edits) {
    const range = locate(html, find);
    if (!range) return null;
    html = html.slice(0, range[0]) + replace + html.slice(range[1]);
  }
  return html;
}

function locate(html, find) {
  if (!find.trim()) return null;
  const at = html.indexOf(find);
  if (at >= 0) return html.indexOf(find, at + 1) < 0 ? [at, at + find.length] : null;

  // The usual slip is indentation, so compare line by line without it.
  const lines = html.split("\n");
  const wanted = find.split("\n").map((l) => l.trim());
  const hits = [];
  for (let i = 0; i + wanted.length <= lines.length; i++) {
    if (wanted.every((w, j) => lines[i + j].trim() === w)) hits.push(i);
  }
  if (hits.length !== 1) return null;
  const start = lines.slice(0, hits[0]).reduce((n, l) => n + l.length + 1, 0);
  const length = lines.slice(hits[0], hits[0] + wanted.length).join("\n").length;
  return [start, start + length];
}

export const looksLikeGame = (html) => /<script[\s>]/i.test(html) && /<\/html>\s*$/i.test(html);
