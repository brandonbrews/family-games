// Used by the draft player in the browser and by the publisher on the server.
export const THREE_URL = "https://unpkg.com/three@0.160.0/";

// Games may run their own code and load Three.js. They can't contact any other
// server, so a game can't send anything a child types to anyone.
const CSP = [
  "default-src 'none'",
  `script-src 'unsafe-inline' ${THREE_URL}`,
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "media-src data: blob:",
  "font-src data:",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

/** Adds the rule, and any setup script, ahead of everything else in the page. */
export function lockDown(html, setup = "") {
  const start = html.match(/^\s*(?:<!doctype[^>]*>)?\s*(?:<html[^>]*>)?\s*(?:<head[^>]*>)?/i)[0];
  return `${start}\n<meta http-equiv="Content-Security-Policy" content="${CSP}">${setup}${html.slice(start.length)}`;
}
