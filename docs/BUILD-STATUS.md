# Implementation status

## Implemented
- Static GitHub Pages widget and compact transparent iframe UI.
- Web Worker execution, fresh cryptographic salt/nonce, progress UI, timeout and reset.
- Argon2id 1.0.1 WASM worker source and Webpack build configuration.
- Argon2id target parameters: 32 MiB, 2 passes, parallelism 1, 32-byte output.
- Automatic fallback to the legacy SHA-256 prototype when the Argon2id bundle is absent or fails to load.
- No runtime API, CDN, analytics, or third-party request.

## Build artifact status
The source integration is committed, but `worker-argon2.bundle.js` has not yet been generated or tested in this environment. Until the build is run successfully, the live page falls back to the legacy prototype worker. Run `npm install && npm run build` in the repository root to generate the self-contained bundle.

## Not yet complete
- Browser test suite and low-end mobile benchmarks.
- Cross-browser validation of the bundled WASM on iOS Safari and Android browsers.
- Strict parent-origin allowlist configurable by the embedding page.

## Security limitation
The visitor controls the browser executing both challenge and verifier. A modified client can bypass the worker or forge the success message. This adds computational friction; it is not tamper-proof verification or trusted authorization.
