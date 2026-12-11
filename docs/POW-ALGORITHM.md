# PoW アルゴリズム設計（クライアント完結版）

## 概要
Argon2idを中心としたメモリ負荷型計算と多段ハッシュチェーンを組み合わせる。計算はWeb Worker内のローカル同梱WASMで行う。challengeはクライアント生成であり、署名者・サーバー検証者は存在しない。

## 入力
- protocol: `BGPOW3`
- salt: `crypto.getRandomValues()`で生成した16 bytes以上
- session nonce: 16 bytes以上
- memory: 初期32 MiB
- iterations: 初期2
- parallelism: 1
- output: 32 bytes

## 手順
1. 起動ごとにsaltとsession nonceを生成。
2. WorkerでArgon2idを実行。
3. `state0 = SHA-256(protocol || salt || nonce)`。
4. 各段階で `state(i+1) = SHA-256(state(i) || argonOutput || uint32_be(i))` を計算。
5. 最終digestと計算メタデータをローカル照合。
6. 条件成立時にUIを完了状態へ遷移。

## 制限
- memory上限を超える設定は禁止。
- 実行時間上限を設ける。
- Workerは同時1個を標準とする。
- cancel時はWorkerをterminateする。
- 端末性能に応じて設定を段階化するが、端末fingerprintingは行わない。

## セキュリティ上の限界
ローカル生成challengeにはサーバー署名がなく、ローカル照合も改変可能。WASMや難読化で解析コストは増やせても、攻撃者が検証関数を置き換えることは防げない。PoWは人間判定ではなく計算コストの付与である。
