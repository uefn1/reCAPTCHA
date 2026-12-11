# Client-only Proof of Work Bot Guard

バックエンド不要でGitHub Pagesから配信する、iframe埋め込み型の自動化抑止ウィジェットです。

## 現在の実装
- コンパクトで背景透過のiframe UI
- Argon2id WASM Workerのビルド構成（MIT、argon2id 1.0.1）
- Argon2id設定: 32 MiB / 2 passes / parallelism 1 / 32-byte output
- Argon2id bundleが存在しない場合の旧Workerフォールバック
- セッションごとの暗号学的salt/nonce
- 進捗表示、タイムアウト、親ページへのpostMessage通知
- 実行時の外部API/CDN/解析サービスへの通信なし

## ビルド
Argon2id WASMを静的ファイルに同梱するには、リポジトリrootで次を実行します。

```sh
npm install
npm run build
```

これにより `worker-argon2.bundle.js` が生成されます。npmへの接続はビルド時だけで、公開ページの実行時には外部接続しません。GitHub Pagesはmain branch rootを公開する設定のまま利用できます。

## セキュリティ境界
クライアントだけではローカル合格判定の改ざんを防止できません。PoWは単純な自動化に計算コストを課すものです。重要な認可・決済・アカウント保護には使用しないでください。

## ドキュメント
- [仕様書](docs/SPECIFICATION.md)
- [PoWアルゴリズム](docs/POW-ALGORITHM.md)
- [Argon2id導入](docs/ARGON2ID-INTEGRATION.md)
- [埋め込み方法](docs/EMBEDDING.md)
- [実装状況](docs/IMPLEMENTATION-STATUS.md)
