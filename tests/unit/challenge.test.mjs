import test from "node:test";
import assert from "node:assert/strict";
import { createChallenge, checkAnswer } from "../../assets/js/challenge.js";

test("challenge has nine unique tile IDs, local images, and target tiles", () => {
  const challenge = createChallenge();
  assert.equal(challenge.tiles.length, 9);
  assert.equal(new Set(challenge.tiles.map(tile => tile.id)).size, 9);
  assert.ok(challenge.tiles.every(tile => /^images\/[a-z0-9_]+\.svg$/.test(tile.src)));
  assert.ok(challenge.tiles.some(tile => tile.target));
  assert.ok(challenge.tiles.some(tile => !tile.target));
});

test("correct selection verifies", () => {
  const challenge = createChallenge();
  const answer = challenge.tiles.filter(tile => tile.target).map(tile => tile.id);
  assert.deepEqual(checkAnswer(challenge, answer), { ok: true, reason: "verified" });
});

test("incorrect selection fails", () => {
  const challenge = createChallenge();
  const answer = challenge.tiles.filter(tile => !tile.target).slice(0, 1).map(tile => tile.id);
  assert.equal(checkAnswer(challenge, answer).ok, false);
});

test("expired challenge cannot verify", () => {
  const challenge = createChallenge();
  assert.deepEqual(checkAnswer(challenge, [], challenge.expiresAt + 1), { ok: false, reason: "expired" });
});

test("duplicate selected IDs do not change the answer", () => {
  const challenge = createChallenge();
  const answer = challenge.tiles.filter(tile => tile.target).map(tile => tile.id);
  assert.equal(checkAnswer(challenge, [...answer, ...answer]).ok, true);
});
