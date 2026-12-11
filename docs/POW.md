# PoWアルゴリズム

## Argon2id Worker
`src/argon2id-worker.js` は32 MiB / 2 passes / parallelism 1 / 32-byte outputのArgon2idを実行し、その後64段のSHA-256 chainを計算します。Webpackで `argon2id-worker.bundle.js` にビルドします。

## 互換Worker
`pow-worker.js` は16 MiBのメモリ領域を初期化・混合した後、SHA-256のleading-zero条件を探索します。処理段階と探索回数をUIへ通知します。Argon2idと同等のアルゴリズムではありません。

## 制約
どちらもクライアント側で実行されるため、利用者がWorkerを差し替えたり成功通知を偽造したりできます。人間判定やサーバー検証の代替ではありません。