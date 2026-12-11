# Client-only Proof of Work Bot Guard

バックエンド不要でGitHub Pagesから配信する、iframe埋め込み型の自動化抑止ウィジェットです。

## 現在の実装
- コンパクトで背景透過のiframe UI
- Web Worker内で実行するメモリ混合型SHA-256 PoWプロトタイプ
- 毎回生成する暗号学的乱数saltとnonce
- 進捗表示と親ページへのpostMessage通知
- 実行時の外部API/CDN/解析サービスへの通信なし

## セキュリティ境界
現在のPoWはArgon2idではなく、独自の試作アルゴリズムです。計算コストで単純な自動化を抑止する目的に限ります。利用者は自分のブラウザーを制御できるため、ローカルの合格判定は偽装可能です。重要な認可・決済・アカウント保護には使用しないでください。

## ドキュメント
- [仕様書](docs/SPECIFICATION.md)
- [PoWアルゴリズム](docs/POW-ALGORITHM.md)
- [埋め込み方法](docs/EMBEDDING.md)
- [実装状況](docs/IMPLEMENTATION-STATUS.md)

GitHub Pagesはmainブランチのrootを公開してください。Actions workflowは不要です。
