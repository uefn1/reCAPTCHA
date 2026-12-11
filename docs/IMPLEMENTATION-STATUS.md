# Implementation status

## Phase 1 implemented
- Static GitHub Pages widget at repository root.
- Compact transparent iframe UI.
- Web Worker-based memory-mixing SHA-256 proof-of-work prototype.
- Fresh cryptographic salt and nonce per attempt.
- Progress feedback and parent postMessage notification.
- No runtime API, CDN, analytics, or third-party service.

## Not yet implemented
- Argon2id WebAssembly. The current worker is a prototype and must not be represented as Argon2id.
- Automated browser test suite and low-end device benchmarks.
- Strict origin allowlist configurable by the embedding page.

## Security limitation
The visitor controls the browser executing both the challenge and verifier. A modified client can bypass the worker or forge the success message. This project adds computational friction to basic automation; it does not provide tamper-proof verification or trusted authorization. That requires a trusted verifier, which conflicts with a strictly backend-free design.
