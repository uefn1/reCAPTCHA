import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [api, widget, css, html] = await Promise.all([
  readFile(new URL("../../api.js", import.meta.url), "utf8"),
  readFile(new URL("../../assets/js/widget.js", import.meta.url), "utf8"),
  readFile(new URL("../../assets/css/widget.css", import.meta.url), "utf8"),
  readFile(new URL("../../widget/index.html", import.meta.url), "utf8")
]);

test("parent API controls iframe width and validates child height", () => {
  assert.match(api, /frame\.style\.width = "302px"/);
  assert.match(api, /frame\.style\.maxWidth = "100%"/);
  assert.match(api, /message\.type === "bg:resize"/);
  assert.match(api, /height >= MIN_HEIGHT && height <= MAX_HEIGHT/);
  assert.doesNotMatch(api, /message\.width/);
});

test("child measures intrinsic content height and reports only height", () => {
  assert.match(widget, /new ResizeObserver\(notifySize\)/);
  assert.match(widget, /messenger\.send\("resize", \{ height \}\)/);
  assert.doesNotMatch(widget, /messenger\.send\("resize", \{[^}]*width/);
});

test("challenge expands in normal document flow", () => {
  assert.match(css, /\.challenge\{width:100%;margin:0;padding:0\}/);
  assert.doesNotMatch(css, /\.challenge\{position:(absolute|fixed)/);
  assert.match(html, /id="challenge"/);
});

test("iframe page uses local assets and a module entry point", () => {
  assert.match(html, /\.\.\/assets\/css\/widget\.css/);
  assert.match(html, /type="module" src="\.\.\/assets\/js\/widget\.js"/);
  assert.doesNotMatch(html, /https?:\/\//);
});
