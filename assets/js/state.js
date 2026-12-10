export const STATES = Object.freeze({
  INITIALIZING: "INITIALIZING",
  IDLE: "IDLE",
  CHALLENGE: "CHALLENGE",
  FAILED: "FAILED",
  VERIFIED: "VERIFIED",
  EXPIRED: "EXPIRED",
});

const ALLOWED = {
  INITIALIZING: ["IDLE"],
  IDLE: ["CHALLENGE"],
  CHALLENGE: ["FAILED", "VERIFIED", "IDLE", "EXPIRED"],
  FAILED: ["CHALLENGE", "IDLE"],
  VERIFIED: ["EXPIRED", "IDLE"],
  EXPIRED: ["IDLE", "CHALLENGE"],
};

export function transition(current, next) {
  if (!ALLOWED[current]?.includes(next)) {
    throw new Error(`Invalid BotGuard transition: ${current} -> ${next}`);
  }
  return next;
}
