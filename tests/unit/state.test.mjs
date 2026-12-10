import test from "node:test";
import assert from "node:assert/strict";
import { STATES, transition } from "../../assets/js/state.js";

test("valid lifecycle transitions", () => {
  let state = transition(STATES.INITIALIZING, STATES.IDLE);
  state = transition(state, STATES.CHALLENGE);
  state = transition(state, STATES.VERIFIED);
  state = transition(state, STATES.EXPIRED);
  assert.equal(state, STATES.EXPIRED);
});

test("invalid transitions are rejected", () => {
  assert.throws(() => transition(STATES.INITIALIZING, STATES.VERIFIED), /Invalid BotGuard transition/);
});
