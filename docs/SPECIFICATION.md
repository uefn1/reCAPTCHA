# Client-only Proof of Work Bot Guard — 仕様書

- 仕様: 3.3.0
- 配布: GitHub Pages（main branch root）
- UI: iframe
- バックエンド/API: 使用しない
- 主PoW: Argon2id WASM（Webpack bundle生成後）
- 互換フォールバック: 旧SHA-256試作Worker

## 1. 目的と保証範囲
静的ホスティングだけで単純な自動化に計算コストを課す。iframeを含むページが開かれると、訪問者の操作なしにPoWを開始し、完了時に親ページへ通知する。これは人間判定・本人確認・強固なアクセス制御ではない。

利用者は自分のブラウザーを制御できる。JavaScript/Workerの差し替え、成功イベントの偽造、iframeを介さない直接アクセスを防止できない。クライアント側だけで改ざん不能な合否判定を作ることはできない。

## 2. アーキテクチャ

```text
Host page opens
  └─ iframe (GitHub Pages)
       ├─ widget.js: load時に自動開始
       ├─ fresh random salt + nonce
       ├─ WorkerでPoW
       │    ├─ Argon2id WASM: 32 MiB / 2 passes / p=1
       │    └─ 64-round SHA-256 chain
       ├─ progress / verified / failedをpostMessage
       └─ resize通知でiframe高さを動的調整（親側listenerが必要）
```

## 3. Argon2idパラメータ
- memory: 32,768 KiB
- passes: 2
- parallelism: 1
- tag length: 32 bytes
- nonce由来のpasswordとセッションsaltを使用
- WASMはビルド時にWorker bundleへ同梱し、実行時CDNを使わない

これらは初期ベンチマーク値であり、実機測定後に調整する。ビルドbundleがない場合は互換フォールバックが動作し、Argon2id実行とは表示しない。

## 4. iframe通信
- 成功: `recaptcha-demo:verified`
- 失敗: `recaptcha-demo:failed`
- 高さ: `recaptcha-demo:resize`（`height`）
- リセット: `recaptcha-demo:reset`

親ページはoriginとsourceを検証する。高さ変更には親ページ側のresize listenerが必要。成功通知は利用者が偽造できるため、UI表示以外の用途に使わない。

## 5. UI・プライバシー
- 最大幅302px、背景透明、黒枠なし
- iframe読み込み時に自動計算を開始。失敗時のみ再試行ボタンを表示
- 計算はWorkerで実行
- 実行時の外部API/CDN/解析サービス/Cookie/localStorageを使用しない
- GitHub Pagesから静的ファイルを取得する通信のみ

## 6. Build
リポジトリrootで `npm install && npm run build` を実行し、`worker-argon2.bundle.js` を生成する。生成物はGitHub Pagesで配信されるmain branch rootに含める。

## 7. セキュリティ境界
challengeと検証コードが同じブラウザー内にある。利用者はWorkerを停止・差し替え、成功イベントを偽造できる。バックエンド等の信頼できる検証者なしに合否判定を改ざん不能にすることはできない。
