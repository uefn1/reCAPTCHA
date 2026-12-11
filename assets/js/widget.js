import { createChallenge, checkAnswer } from "./challenge.js";
import { STATES, transition } from "./state.js";
import { createMessenger } from "./messaging.js";

const root = document.querySelector("#botguard");
const $ = selector => root.querySelector(selector);
const params = new URLSearchParams(location.search);
const allowed = (value, values, fallback) => values.includes(value) ? value : fallback;
const settings = {
  theme: allowed(params.get("theme"), ["light","dark","auto"], "auto"),
  lang: allowed(params.get("lang"), ["ja","en"], "ja"),
  size: allowed(params.get("size"), ["compact","normal"], "normal")
};
const messages = {
  ja: {
    checkbox:"私はロボットではありません", title:"画像を選択してください",
    instruction:target=>`「${target}」が写っている画像をすべて選択してください。`,
    verify:"確認", refresh:"新しい問題", success:"確認が完了しました。",
    failed:"選択が正しくありません。もう一度お試しください。",
    expired:"時間切れです。新しい問題を開始してください。",
    attempts:"試行回数の上限に達しました。新しい問題を開始してください。",
    idle:"確認が必要です。"
  },
  en: {
    checkbox:"I'm not a robot", title:"Select matching images",
    instruction:target=>`Select all images containing: ${target}.`,
    verify:"Verify", refresh:"New challenge", success:"Verification complete.",
    failed:"That selection was not correct. Please try again.",
    expired:"Challenge expired. Start a new one.",
    attempts:"Attempt limit reached. Start a new challenge.",
    idle:"Verification required."
  }
};

const messenger = createMessenger();
let state = STATES.INITIALIZING;
let challenge = null;
let selected = new Set();
let attempts = 0;
let verifiedTimer = null;
let expiryTimer = null;
let lastHeight = 0;
const t = () => messages[settings.lang];

function setState(next) { state = transition(state, next); }
function status(message) { $("#status").textContent = message; }

function notifySize() {
  requestAnimationFrame(() => {
    const height = Math.ceil(Math.max(
      root.getBoundingClientRect().height,
      root.scrollHeight,
      document.documentElement.scrollHeight,
      document.body.scrollHeight
    ));
    if (height > 0 && height !== lastHeight) {
      lastHeight = height;
      messenger.send("resize", { height });
    }
  });
}

if ("ResizeObserver" in window) {
  const observer = new ResizeObserver(notifySize);
  observer.observe(root);
}
window.addEventListener("load", notifySize, { once: true });

function clearTimers() {
  clearTimeout(verifiedTimer);
  clearTimeout(expiryTimer);
  verifiedTimer = null;
  expiryTimer = null;
}

function reset() {
  clearTimers();
  challenge = null;
  selected.clear();
  attempts = 0;
  $("#challenge").hidden = true;
  $("#start").disabled = false;
  $("#start .checkbox").classList.remove("checked", "loading");
  if (state !== STATES.IDLE) setState(STATES.IDLE);
  status(t().idle);
  notifySize();
}

function buildTiles() {
  const tiles = $("#tiles");
  tiles.replaceChildren();
  selected.clear();
  for (const tile of challenge.tiles) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tile";
    button.setAttribute("aria-label", `画像 ${tile.id + 1}`);
    button.setAttribute("aria-pressed", "false");
    const image = document.createElement("img");
    image.src = "../" + tile.src;
    image.alt = "";
    image.draggable = false;
    button.append(image);
    button.addEventListener("click", () => {
      if (state !== STATES.CHALLENGE) return;
      if (selected.has(tile.id)) selected.delete(tile.id);
      else selected.add(tile.id);
      button.setAttribute("aria-pressed", String(selected.has(tile.id)));
    });
    tiles.append(button);
  }
}

function begin() {
  if (state === STATES.VERIFIED) return;
  if (![STATES.IDLE, STATES.FAILED, STATES.EXPIRED].includes(state)) return;
  if (state !== STATES.IDLE) setState(STATES.IDLE);
  setState(STATES.CHALLENGE);
  challenge = createChallenge();
  attempts = 0;
  $("#challenge-title").textContent = t().title;
  $("#instruction").textContent = t().instruction(challenge.target);
  $("#feedback").textContent = "";
  buildTiles();
  $("#challenge").hidden = false;
  $("#start").disabled = true;
  status(t().title);
  notifySize();
  expiryTimer = setTimeout(expire, Math.max(0, challenge.expiresAt - Date.now()));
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
  notifySize();
}

function verify() {
  if (state !== STATES.CHALLENGE || !challenge) return;
  const result = checkAnswer(challenge, [...selected]);
  if (result.ok) {
    clearTimeout(expiryTimer);
    expiryTimer = null;
    setState(STATES.VERIFIED);
    $("#challenge").hidden = true;
    $("#start .checkbox").classList.add("checked");
    status(t().success);
    const verificationId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    messenger.send("verified", { verificationId, timestamp: Date.now() });
    notifySize();
    verifiedTimer = setTimeout(expire, 5 * 60 * 1000);
    return;
  }
  if (result.reason === "expired") return expire();
  attempts += 1;
  if (attempts >= 3) {
    setState(STATES.FAILED);
    $("#feedback").textContent = t().attempts;
    $("#start").disabled = false;
    messenger.send("failed", { reason: "attempt_limit" });
    status(t().attempts);
  } else {
    $("#feedback").textContent = t().failed;
    messenger.send("failed", { reason: "incorrect" });
  }
  notifySize();
}

function applySettings(next) {
  if (["light","dark","auto"].includes(next.theme)) settings.theme = next.theme;
  if (["ja","en"].includes(next.lang)) settings.lang = next.lang;
  if (["compact","normal"].includes(next.size)) settings.size = next.size;
  root.dataset.theme = settings.theme;
  root.dataset.size = settings.size;
  document.documentElement.lang = settings.lang;
  $("#description").textContent = t().checkbox;
  $("#verify").textContent = t().verify;
  $("#refresh").setAttribute("aria-label", t().refresh);
  $("#challenge-title").textContent = t().title;
  if (challenge && state === STATES.CHALLENGE) {
    $("#instruction").textContent = t().instruction(challenge.target);
  }
  notifySize();
}

$("#start").addEventListener("click", begin);
$("#verify").addEventListener("click", verify);
$("#refresh").addEventListener("click", () => {
  if (state === STATES.CHALLENGE) {
    clearTimeout(expiryTimer);
    setState(STATES.IDLE);
    begin();
  } else if (state === STATES.FAILED || state === STATES.EXPIRED) {
    begin();
  }
});

messenger.listen(message => {
  if (message.type === "bg:init") applySettings(message);
  if (message.type === "bg:reset") reset();
});

applySettings(settings);
setState(STATES.IDLE);
status(t().idle);
messenger.send("ready", { version: "1.0.0" });
notifySize();
if (params.get("mode") === "challenge") begin();
