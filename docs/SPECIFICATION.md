# Client-only Proof of Work Bot Guard — 仕様書

- 仕様: 3.2.0
- 配布: GitHub Pages（main branch root）
- UI: iframe
- バックエンド/API: 使用しない
- 主PoW: Argon2id WASM（Webpack bundle生成後）
- 互換フォールバック: 旧SHA-256試作Worker

## 1. 目的と保証範囲
静的ホスティングだけで動作し、単純な自動化に計算コストを課す。これはボット抑止の補助策であり、人間判定・本人確認・強固なアクセス制御ではない。

利用者は自分のブラウザーを制御できる。JavaScript/Workerの差し替え、成功イベントの偽造、iframeを介さない直接アクセスを防止できない。クライアント側だけで改ざん不能な合否判定を作ることはできない。

## 2. アーキテクチャ

```text
Host page
  └─ iframe (GitHub Pages)
       ├─ compact transparent UI
       ├─ widget.js: fresh salt + nonce
       └─ worker-argon2.bundle.js (when built)
            ├─ Argon2id WASM: 32 MiB / 2 passes / p=1
            └─ 64-round SHA-256 chain
                 └─ local UI result + postMessage
       └─ worker.js (fallback only)
            └─ prototype memory-mixing SHA-256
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
成功通知:
`{ type: "recaptcha-demo:verified", version: 2, salt, nonce, proof }`

失敗通知:
`{ type: "recaptcha-demo:failed" }`

リセット要求:
`{ type: "recaptcha-demo:reset" }`

親ページはoriginとsourceを検証する。ただし通知は利用者が偽造できるため、UI表示以外の用途に使わない。

## 5. UI・プライバシー
- 最大幅302px、背景透明、黒枠なし
- キーボード操作可能、進捗・失敗状態を表示
- 計算はWorkerで実行
- 実行時の外部API/CDN/解析サービス/Cookie/localStorageを使用しない
- GitHub Pagesから静的ファイルを取得する通信のみ

## 6. Build
リポジトリrootで `npm install && npm run build` を実行し、`worker-argon2.bundle.js` を生成する。生成物はGitHub Pagesで配信されるmain branch rootに含める。

## 7. セキュリティ境界
challengeと検証コードが同じブラウザー内にある。利用者はWorkerを停止・差し替え、成功イベントを偽造できる。バックエンド等の信頼できる検証者なしに合否判定を改ざん不能にすることはできない。
