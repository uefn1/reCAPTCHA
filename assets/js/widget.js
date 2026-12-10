import { createChallenge, checkAnswer } from "./challenge.js";
import { STATES, transition } from "./state.js";
import { createMessenger } from "./messaging.js";

const root = document.querySelector("#botguard");
const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const allowed = (value, values, fallback) => values.includes(value) ? value : fallback;
const settings = {
  theme: allowed(params.get("theme"), ["light", "dark", "auto"], "auto"),
  lang: allowed(params.get("lang"), ["ja", "en"], "ja"),
  size: allowed(params.get("size"), ["compact", "normal"], "normal"),
};
const text = {
  ja: {
    checkbox: "私はロボットではありません",
    title: "指示に合う図形をすべて選択してください",
    instruction: target => `「${target}」をすべて選択してください。`,
    verify: "確認", refresh: "新しい問題", success: "確認が完了しました。",
    failed: "選択が正しくありません。もう一度お試しください。",
    expired: "時間切れです。新しい問題を開始してください。",
    attempts: "試行回数の上限に達しました。新しい問題を開始してください。",
    start: "チェックして確認", idle: "確認が必要です。",
  },
  en: {
    checkbox: "I'm not a robot",
    title: "Select every matching shape",
    instruction: target => `Select every “${target}”.`,
    verify: "Verify", refresh: "New challenge", success: "Verification complete.",
    failed: "That selection was not correct. Please try again.",
    expired: "Challenge expired. Start a new one.",
    attempts: "Attempt limit reached. Start a new challenge.",
    start: "Verify", idle: "Verification required.",
  },
};
const messenger = createMessenger();
let state = STATES.INITIALIZING;
let challenge = null;
let selected = new Set();
let attempts = 0;
let verifiedTimer = null;
let expiryTimer = null;
const t = () => text[settings.lang];

function setState(next) { state = transition(state, next); }
function status(message) { $("#status").textContent = message; }
function notifyHeight(height) { messenger.send("resize", { height }); }
function clearTimers() {
  clearTimeout(verifiedTimer);
  clearTimeout(expiryTimer);
  verifiedTimer = expiryTimer = null;
}
function reset() {
  clearTimers();
  challenge = null;
  selected.clear();
  attempts = 0;
  $("#challenge").hidden = true;
  $("#start").disabled = false;
  $("#start .checkbox").classList.remove("checked");
  if (state !== STATES.IDLE) setState(STATES.IDLE);
  status(t().idle);
  notifyHeight(104);
}
function begin() {
  if (state === STATES.VERIFIED) return;
  if (state !== STATES.IDLE && state !== STATES.FAILED && state !== STATES.EXPIRED) return;
  if (state !== STATES.IDLE) setState(STATES.IDLE);
  setState(STATES.CHALLENGE);
  challenge = createChallenge();
  selected = new Set();
  attempts = 0;
  $("#challenge-title").textContent = t().title;
  $("#instruction").textContent = t().instruction(challenge.target);
  $("#feedback").textContent = "";
  const tiles = $("#tiles");
  tiles.replaceChildren();
  for (const tile of challenge.tiles) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tile";
    button.textContent = tile.symbol;
    button.setAttribute("aria-label", `Option ${tile.id + 1}, ${tile.symbol}`);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      if (state !== STATES.CHALLENGE) return;
      if (selected.has(tile.id)) selected.delete(tile.id);
      else selected.add(tile.id);
      button.setAttribute("aria-pressed", String(selected.has(tile.id)));
    });
    tiles.append(button);
  }
  $("#challenge").hidden = false;
  $("#start").disabled = true;
  notifyHeight(460);
  expiryTimer = setTimeout(() => expire(), Math.max(0, challenge.expiresAt - Date.now()));
}
function expire() {
  if (state !== STATES.CHALLENGE && state !== STATES.VERIFIED) return;
  clearTimers();
  setState(STATES.EXPIRED);
  $("#feedback").textContent = t().expired;
  $("#start").disabled = false;
  $("#start .checkbox").classList.remove("checked");
  messenger.send("expired");
  status(t().expired);
}
function verify() {
  if (state !== STATES.CHALLENGE || !challenge) return;
  const result = checkAnswer(challenge, [...selected]);
  if (result.ok) {
    clearTimeout(expiryTimer);
    setState(STATES.VERIFIED);
    $("#challenge").hidden = true;
    notifyHeight(104);
    $("#start .checkbox").classList.add("checked");
    status(t().success);
    const verificationId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    messenger.send("verified", { verificationId, timestamp: Date.now() });
    verifiedTimer = setTimeout(expire, 5 * 60 * 1000);
    return;
  }
  attempts += 1;
  if (result.reason === "expired") return expire();
  if (attempts >= 3) {
    setState(STATES.FAILED);
    $("#feedback").textContent = t().attempts;
    $("#start").disabled = false;
    messenger.send("failed", { reason: "attempt_limit" });
    status(t().attempts);
  } else {
    $("#feedback").textContent = t().failed;
    messenger.send("failed", { reason: "incorrect" });
    // Keep the same challenge so the attempt counter cannot be reset by retries.
  }
}
function applySettings(next) {
  if (["light", "dark", "auto"].includes(next.theme)) settings.theme = next.theme;
  if (["ja", "en"].includes(next.lang)) settings.lang = next.lang;
  if (["compact", "normal"].includes(next.size)) settings.size = next.size;
  root.dataset.theme = settings.theme;
  root.dataset.size = settings.size;
  document.documentElement.lang = settings.lang;
  $("#description").textContent = t().checkbox;
  $("#verify").textContent = t().verify;
  $("#refresh").textContent = t().refresh;
  $("#challenge-title").textContent = t().title;
  if (challenge && state === STATES.CHALLENGE) $("#instruction").textContent = t().instruction(challenge.target);
}
$("#start").addEventListener("click", begin);
$("#verify").addEventListener("click", verify);
$("#refresh").addEventListener("click", () => {
  if (state === STATES.CHALLENGE) { setState(STATES.IDLE); begin(); }
  else if (state === STATES.FAILED || state === STATES.EXPIRED) begin();
});
messenger.listen(message => {
  if (message.type === "bg:init") applySettings(message);
  if (message.type === "bg:reset") reset();
  if (message.type === "bg:resize") root.style.maxWidth = "100%";
});
applySettings(settings);
setState(STATES.IDLE);
status(t().idle);
messenger.send("ready", { version: "0.3.0" });
if (params.get("mode") === "challenge") begin();
