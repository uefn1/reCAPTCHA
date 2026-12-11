# Argon2id WASM integration

## Selected implementation

- Package: `argon2id` 1.0.1
- Upstream: https://github.com/openpgpjs/argon2id
- License: MIT (retain upstream notice)
- API: `loadWasm()` returns a synchronous Argon2id function after WASM initialization.
- WASM is bundled into the worker at build time; no runtime CDN or remote module load is used.

## Parameters

- Argon2id
- Memory: 32,768 KiB (32 MiB)
- Passes: 2
- Parallelism: 1
- Output: 32 bytes
- Follow-up: 64 rounds of SHA-256 domain-separated chaining

These are initial device-benchmark parameters, not a security guarantee. Argon2id is used as a per-session computational cost, not as proof of humanity.

## Build

Run in the repository root:

```sh
npm install
npm run build
```

This produces `worker-argon2.bundle.js` in the repository root. The static page can then load the locally bundled worker. The build requires Node.js and network access to the npm registry at build time; the published page makes no runtime third-party requests.

## Important

The existing `worker.js` remains as a compatibility fallback until the Argon2id bundle has been generated and verified. A missing bundle must never be described as Argon2id execution. The user controls the browser, so even Argon2id output and parent messages can be forged client-side.
