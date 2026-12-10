const SYMBOLS = ["▲", "●", "■", "◆", "★", "⬟"];

function randomInt(max) {
  if (!Number.isInteger(max) || max < 1) throw new TypeError("max must be positive");
  if (globalThis.crypto?.getRandomValues) {
    const value = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    do globalThis.crypto.getRandomValues(value); while (value[0] >= limit);
    return value[0] % max;
  }
  return Math.floor(Math.random() * max);
}

export function createChallenge() {
  const target = SYMBOLS[randomInt(SYMBOLS.length)];
  const tiles = Array.from({ length: 9 }, (_, index) => ({
    id: index,
    symbol: SYMBOLS[randomInt(SYMBOLS.length)],
  }));
  if (!tiles.some(tile => tile.symbol === target)) {
    tiles[randomInt(tiles.length)].symbol = target;
  }
  // Ensure a meaningful selection task with at least one distractor.
  if (tiles.every(tile => tile.symbol === target)) {
    tiles[0].symbol = SYMBOLS[(SYMBOLS.indexOf(target) + 1) % SYMBOLS.length];
  }
  return Object.freeze({
    target,
    tiles: Object.freeze(tiles.map(tile => Object.freeze(tile))),
    createdAt: Date.now(),
    expiresAt: Date.now() + 120_000,
  });
}

export function checkAnswer(challenge, selectedIds, now = Date.now()) {
  if (!challenge || now > challenge.expiresAt) return { ok: false, reason: "expired" };
  if (!Array.isArray(selectedIds) || selectedIds.length > 9) return { ok: false, reason: "invalid" };
  const expected = challenge.tiles.filter(tile => tile.symbol === challenge.target).map(tile => tile.id);
  const selected = [...new Set(selectedIds)];
  const ok = selected.length === expected.length && expected.every(id => selected.includes(id));
  return { ok, reason: ok ? "verified" : "incorrect" };
}
