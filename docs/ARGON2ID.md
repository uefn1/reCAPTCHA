# Argon2id Worker

- Package: `argon2id` 1.0.1（MIT）
- Source: `src/argon2id-worker.js`
- Build output: `argon2id-worker.bundle.js`
- Parameters: 19 MiB（19,456 KiB）/ 2 passes / parallelism 1 / 32-byte output
- Post-processing: 32 rounds of SHA-256 chaining（8 roundsごとに約35 ms待機）

Build with `npm install && npm run build`. The generated bundle is loaded locally; runtime CDN access is not used.

The bundle has not yet been generated and verified in the repository. Until then, `bot-guard.js` falls back to `pow-worker.js`. This fallback is a separate prototype algorithm and is not equivalent to Argon2id.

The client controls its own computation and can forge the success message. This is computational friction, not trusted human verification.
