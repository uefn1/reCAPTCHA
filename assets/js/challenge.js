const SETS = {
  "バス": { correct: ["images/bus_1.svg", "images/bus_2.svg"], wrong: ["images/traffic_1.svg", "images/traffic_2.svg", "images/crosswalk_1.svg", "images/empty_street.svg"] },
  "信号機": { correct: ["images/traffic_1.svg", "images/traffic_2.svg"], wrong: ["images/bus_1.svg", "images/bus_2.svg", "images/crosswalk_1.svg", "images/empty_street.svg"] },
  "横断歩道": { correct: ["images/crosswalk_1.svg"], wrong: ["images/bus_1.svg", "images/bus_2.svg", "images/traffic_1.svg", "images/traffic_2.svg", "images/empty_street.svg"] }
};
function randomInt(max) {
  if (!Number.isInteger(max) || max < 1) throw new TypeError("max must be positive");
  if (globalThis.crypto?.getRandomValues) {
    const value = new Uint32Array(1), limit = Math.floor(0x100000000 / max) * max;
    do globalThis.crypto.getRandomValues(value); while (value[0] >= limit);
    return value[0] % max;
  }
  return Math.floor(Math.random() * max);
}
export function createChallenge() {
  const targets = Object.keys(SETS), target = targets[randomInt(targets.length)], set = SETS[target];
  const count = 2 + randomInt(3), correctSlots = new Set();
  while (correctSlots.size < count) correctSlots.add(randomInt(9));
  const pick = list => list[randomInt(list.length)];
  const tiles = Array.from({ length: 9 }, (_, id) => ({
    id, src: pick(correctSlots.has(id) ? set.correct : set.wrong),
    target: correctSlots.has(id)
  }));
  return Object.freeze({ target, tiles: Object.freeze(tiles.map(Object.freeze)), createdAt: Date.now(), expiresAt: Date.now() + 120_000 });
}
export function checkAnswer(challenge, selectedIds, now = Date.now()) {
  if (!challenge || now > challenge.expiresAt) return { ok: false, reason: "expired" };
  if (!Array.isArray(selectedIds) || selectedIds.length > 9) return { ok: false, reason: "invalid" };
  const expected = challenge.tiles.filter(tile => tile.target).map(tile => tile.id);
  const selected = [...new Set(selectedIds)];
  const ok = selected.length === expected.length && expected.every(id => selected.includes(id));
  return { ok, reason: ok ? "verified" : "incorrect" };
}
