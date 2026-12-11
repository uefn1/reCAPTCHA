# PoWアルゴリズム

## Argon2id経路（bundle生成後）
1. Web Cryptoで128-bit saltと新しいnonceを生成する。
2. `password = SHA-256("BGPOW-ARGON2ID-V1|" || nonce)` を導出する。
3. Argon2idを実行する（memory=32,768 KiB、passes=2、parallelism=1、tag=32 bytes）。
4. `state0 = SHA-256("BGPOW3|" || salt || nonce)`。
5. 64段のハッシュチェーンを計算する。
   `state(i+1) = SHA-256(state(i) || argonOutput || uint32_be(i))`
6. Argon2id出力と最終digestをローカルUIへ返す。

この設計は1回のメモリ負荷型計算を課す方式で、SHA-256のleading-zero探索ではない。クライアントがchallengeと検証処理を制御するため、proofは真正な人間判定ではない。

## 旧Workerフォールバック
Argon2id bundleが未生成、またはWorkerスクリプトをロードできない場合は、既存の8 MiBメモリ混合型SHA-256試作Workerを実行する。これはArgon2idと同等ではなく、暫定互換動作である。

## Build
`npm install && npm run build` でWebpackがWASMをworker bundleに埋め込み、rootに `worker-argon2.bundle.js` を生成する。公開ページの実行時は同梱bundleのみを使う。

## チューニング
32 MiB / 2 passes / parallelism 1は初期値。実機の実行時間、ピークメモリ、発熱、電池消費を測定して調整する。メモリ割当や実行失敗時はfail-closedにする。
