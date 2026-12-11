# Bot Guard

GitHub Pagesで配信する、iframe埋め込み型のクライアントサイドPoWウィジェットです。埋め込みページ全体を覆うオーバーレイ内で自動計算し、中央パネルに段階・進捗率・経過時間・処理状況を表示します。

## 現在の構成
- `index.html`: ウィジェット画面
- `bot-guard.css`: 全画面認証パネルのスタイル
- `bot-guard.js`: Cookie判定、計算制御、親ページ通知
- `pow-worker.js`: SHA-256ベースの互換PoW Worker
- `src/argon2id-worker.js`: Argon2id WASM Workerソース
- `webpack.config.cjs`: Argon2id Workerのビルド設定

## 動作
- iframeを開くたびに必ずWorkerでPoWを実行し、詳細な進捗を表示します。
- Cookieはトップレベルでの直接アクセス拒否にのみ使用し、合格判定や計算省略には使用しません。
- 成功時に `recaptcha-demo:verified` を親ページへpostMessageします。
- トップレベルで直接開かれた場合は3日間のCookieを設定し、拒否画面を表示します。

## Build
```sh
npm install
npm run build
```
生成物は `argon2id-worker.bundle.js` です。ビルド生成物が存在しない場合は互換Workerへフォールバックします。

## ドキュメント
- [仕様書](docs/SPECIFICATION.md)
- [埋め込み方法](docs/EMBEDDING.md)
- [PoWアルゴリズム](docs/POW.md)
- [Argon2id](docs/ARGON2ID.md)
- [ビルド状況](docs/BUILD-STATUS.md)

## 制約
CookieはGitHub Pagesのドメインに属します。第三者Cookieを拒否するブラウザでは埋め込み先から読めないことがあります。クライアント側CookieやpostMessageは偽造可能であり、サーバー認証・強固なアクセス制御の代替にはなりません。