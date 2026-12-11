import loadArgon2idWasm from "argon2id";

const encoder = new TextEncoder();
const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
async function sha256(bytes) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}
function concat(...parts) {
  const size = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out;
}
self.onmessage = async event => {
  if (event.data?.type !== "solve") return;
  const { salt, nonce } = event.data;
  try {
    self.postMessage({ type: "progress", phase: "wasm-init", percent: 5 });
    const argon2id = await loadArgon2idWasm();
    const saltBytes = Uint8Array.from(salt.match(/.{2}/g), x => parseInt(x, 16));
    const password = await sha256(encoder.encode("BGPOW-ARGON2ID-V1|" + nonce));
    self.postMessage({ type: "progress", phase: "argon2id", percent: 15 });
    const argonOutput = argon2id({
      password,
      salt: saltBytes,
      parallelism: 1,
      passes: 3,
      memorySize: 65536,
      tagLength: 32
    });
    if (!(argonOutput instanceof Uint8Array) || argonOutput.length !== 32) {
      throw new Error("Invalid Argon2id output");
    }
    let state = await sha256(encoder.encode("BGPOW3|" + salt + "|" + nonce));
    for (let i = 0; i < 128; i++) {
      const index = new Uint8Array(4);
      new DataView(index.buffer).setUint32(0, i, false);
      state = await sha256(concat(state, argonOutput, index));
      if ((i & 15) === 15) {
        self.postMessage({ type: "progress", phase: "hash-chain", percent: 20 + Math.round((i + 1) / 128 * 75) });
        await new Promise(resolve => setTimeout(resolve, 35));
      }
    }
    self.postMessage({ type: "done", proof: { algorithm: "Argon2id", memoryKiB: 65536, passes: 3, parallelism: 1, output: hex(argonOutput), digest: hex(state) } });
  } catch (error) {
    self.postMessage({ type: "error", message: error?.message || "Argon2id failed" });
  }
};