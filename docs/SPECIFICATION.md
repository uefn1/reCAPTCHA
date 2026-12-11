# Client-only Proof of Work Bot Guard — 仕様書

- 仕様: 3.1.0
- 配布: GitHub Pages（main branch root）
- UI: iframe
- バックエンド/API: 使用しない
- 現行PoW: Worker内の独自メモリ混合型SHA-256試作
- 将来候補: ローカル同梱Argon2id WASM（未実装）

## 1. 目的と保証範囲
静的ホスティングだけで動作し、単純な自動化に計算コストを課す。これはボット抑止の補助策であり、人間判定・本人確認・強固なアクセス制御ではない。

利用者は自分のブラウザーを制御できる。JavaScript/Workerの差し替え、成功イベントの偽造、iframeを介さない直接アクセスを防止できない。クライアント側だけで改ざん不能な合否判定を作ることはできない。

## 2. 現行アーキテクチャ

```text
Host page
  └─ iframe (GitHub Pages)
       ├─ HTML/CSS compact transparent UI
       ├─ widget.js: random salt + nonce / UI state
       └─ worker.js
            ├─ 8 MiB working set initialization
            ├─ two data-dependent memory-mixing passes
            └─ SHA-256 proof search (16 leading zero bits)
                 └─ local success notification via postMessage
```

## 3. チャレンジ処理
1. Web Cryptoで128-bit saltを生成する。
2. nonceを新規生成する。
3. Workerへsalt/nonceを渡す。
4. WorkerでSHA-256を使ったメモリ混合型PoWを実行する。
5. digestの先頭16 bitが0となるcounterを探索する。
6. 完了時にローカルUIを更新し、親ページへ `recaptcha-demo:verified` を送信する。
7. エラー時は成功扱いせず、失敗通知を送る。

現行アルゴリズムは独自試作であり、Argon2idではない。暗号学的強度をArgon2id相当と説明してはならない。

## 4. iframe通信
成功通知の形式:
`{ type: "recaptcha-demo:verified", version: 1, salt, nonce, counter, digest }`

失敗通知:
`{ type: "recaptcha-demo:failed" }`

リセット要求:
`{ type: "recaptcha-demo:reset" }`

親ページはoriginとsourceを検証すること。ただし通知自体は利用者が偽造できるため、UI表示以外の用途に使わない。

## 5. UI要件
- 最大幅302px、背景透明、黒枠なし
- キーボード操作可能、focus-visibleを表示
- 計算はWorkerで実行し、メインスレッドを塞がない
- 進捗表示とエラー表示
- 親ページがiframeサイズを管理する
- 計算中の高さは約130pxを目安とする

## 6. 通信・プライバシー
実行時の外部API、CDN、解析サービス、Cookie、localStorage、フィンガープリント収集を使用しない。GitHub Pagesから静的ファイルを取得する通信のみ発生する。

## 7. 次段階
- ライセンスと保守状況を確認したArgon2id WASMをローカル同梱して現行試作を置換する。
- Workerキャンセル、タイムアウト、メモリ上限を追加する。
- iOS/Android/desktopで実測し、負荷を調整する。
- ブラウザー自動テストを追加する。

## 8. 受け入れ基準
- GitHub Pages rootで表示できる。
- iframeで埋め込める。
- 実行時に外部サービスへ接続しない。
- 計算がWorker内で行われる。
- salt/nonceを毎回新規生成する。
- クライアント判定を信頼できる認可として扱わない。
