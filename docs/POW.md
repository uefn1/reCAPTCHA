# PoWアルゴリズム

## Argon2id Worker
`src/argon2id-worker.js` は64 MiB / 3 passes / parallelism 1 / 32-byte outputのArgon2idを実行し、その後128段のSHA-256 chainを計算します。Webpackで `argon2id-worker.bundle.js` にビルドします。

## 互換Worker
`pow-worker.js` は32 MiBのメモリ領域を初期化し、3パスのメモリ混合を行った後、SHA-256のleading-zero条件（16 bit）を探索します。処理段階と探索回数をUIへ通知します。Argon2idと同等のアルゴリズムではありません。

## 負荷と制約
従来設定より計算量・メモリ使用量が増えています。端末性能やブラウザのメモリ制限によっては処理時間が延びたり、Workerが停止したりする可能性があります。どちらもクライアント側で実行されるため、利用者がWorkerを差し替えたり成功通知を偽造したりできます。人間判定やサーバー検証の代替ではありません。