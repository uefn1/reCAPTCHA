# PoW アルゴリズム設計

## 1. 目的
短い計算課題をブラウザーに実行させ、リクエストの大量自動化コストを上げる。判定の権威は常にバックエンドに置く。

## 2. プロトコル定数
- Protocol: `BGPOW1`
- Hash: SHA-256
- Condition: digest の先頭 difficulty bit がすべて 0
- Nonce: 0 から探索する 64-bit unsigned integer
- Challenge lifetime: 最大 120 秒
- Proof attempts: challenge ごとに 1 回

## 3. ハッシュ入力の正規化
曖昧な文字列連結を避け、次の順序のバイナリ列を使用する。

```
ASCII("BGPOW1")
|| uint16_be(length(challenge_id)) || UTF8(challenge_id)
|| uint16_be(length(salt))         || salt_bytes
|| uint64_be(nonce)
```

`digest = SHA-256(input)`

nonce は JSON では10進文字列で転送し、受信側は 0〜2^64-1 の範囲を厳密に解析する。浮動小数点数として処理しない。

## 4. Leading-zero 判定
digest を先頭バイトから走査する。
- 0x00 のバイトは 8 bit 加算。
- 最初の非ゼロバイトでは先頭 0 bit 数を加算して終了。
- 合計が difficulty 以上なら有効。

## 5. 探索
1. Worker が challenge を受け取る。
2. nonce をバッチ単位で増加させる。
3. 各 nonce で digest を計算する。
4. 条件を満たす nonce を発見したら停止し、proof をメインスレッドへ返す。
5. Worker は直ちに終了する。
6. キャンセル時は Worker を terminate する。

## 6. 難易度制御
初期値 18 bit は実装・負荷試験用の基準であり、本番固定値ではない。成功までの所要時間、端末負荷、バックエンド負荷を計測し、サーバーが値を調整する。クライアント計測は改ざん可能なので決定根拠の一部に留める。

期待試行回数は概ね 2^difficulty。難易度を1 bit上げると期待計算量は約2倍になる。実機ベンチマークなしに高い難易度を設定しない。

## 7. 検証
サーバーは challenge の保存データから入力を再構成し、nonce に対する digest を再計算する。クライアントから送られた digest は比較用に限り、信頼しない。成功時は challenge を原子的に消費する。

## 8. テストベクトル
実装時に以下を固定テストする。
- 同じ入力が同じ digest になる。
- nonce を変えると digest が変化する。
- difficulty 0 は常に成立する。
- leading-zero 判定がバイト境界（7/8/9/15/16 bit）で正しい。
- nonce の最大値と範囲外入力を正しく処理する。
- 期限切れ・再利用 challenge を拒否する。
- クライアント申告 digest とサーバー再計算値が異なる場合に拒否する。
