import test from "node:test";
import assert from "node:assert/strict";
import { applyEdits, looksLikeGame, parseAnswer, sayingSoFar } from "../src/answer.js";
import { slugify } from "../src/publish.js";
import { lockDown } from "../public/lockdown.js";

const HEAD = "<say>Hi!</say>\n<title>Frog Hop</title>\n<emoji>🐸</emoji>\n<about>Hop.</about>\n<ideas><idea>Faster</idea><idea>Bigger</idea></ideas>\n";
const PAGE = "<!DOCTYPE html>\n<html><head><title>Not this</title></head><body>\n  <script>\n    let a = 1;\n    let b = 1;\n  </script>\n</body></html>";

test("reads a whole game, and takes the title from the answer rather than the page", () => {
  const a = parseAnswer(`${HEAD}<game>\n${PAGE}\n</game>`);
  assert.equal(a.title, "Frog Hop");
  assert.deepEqual(a.ideas, ["Faster", "Bigger"]);
  assert.equal(a.html, PAGE);
  assert.ok(looksLikeGame(a.html));
});

test("reads and applies edits, keeping $ signs as they are", () => {
  const a = parseAnswer(`${HEAD}<edit>\n<find>\n    let a = 1;\n</find>\n<replace>\n    let a = "$&";\n</replace>\n</edit>`);
  assert.equal(a.html, null);
  assert.match(applyEdits(PAGE, a.edits), /let a = "\$&";\n {4}let b = 1;/);
});

test("forgives wrong indentation but not an unclear or missing match", () => {
  assert.match(applyEdits(PAGE, [{ find: "let a = 1;\nlet b = 1;", replace: "let c;" }]), /<script>\nlet c;\n {2}<\/script>/);
  assert.equal(applyEdits(PAGE, [{ find: " = 1;", replace: "" }]), null);
  assert.equal(applyEdits(PAGE, [{ find: "let z", replace: "" }]), null);
});

test("a cut-off game counts as code that didn't arrive", () => {
  const a = parseAnswer(`${HEAD}<game>\n<!DOCTYPE html><html>`);
  assert.equal(a.hasCode, true);
  assert.equal(a.html, null);
});

test("shows the spoken part only once it is complete", () => {
  assert.equal(sayingSoFar("<say>I made"), "");
  assert.equal(sayingSoFar("<say>I made it.</say><title>"), "I made it.");
});

test("the lock-down rule comes before any script, whatever the page looks like", () => {
  for (const page of [PAGE, "<script>1</script></html>", "<html lang='en'><script>1</script></html>"]) {
    const out = lockDown(page);
    assert.ok(out.indexOf("Content-Security-Policy") < out.indexOf("<script"));
  }
});

test("makes safe file names", () => {
  assert.equal(slugify("Frog Hop: Part 2!"), "frog-hop-part-2");
  assert.equal(slugify("../../🐸"), "game");
});
