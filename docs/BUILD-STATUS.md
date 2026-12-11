# ビルド・実装状況

## 実装済み
- GitHub Pages用の静的iframeウィジェット
- 全画面オーバーレイ向けの中央認証パネル
- 段階・進捗率・経過時間・処理内容の表示
- Workerでの計算と進捗通知
- PoW負荷を増強（Argon2id: 64 MiB / 3 passes / SHA-256 128段、互換Worker: 32 MiB / 3パス）
- 計算タイムアウトを180秒に延長
- 3日間Cookieの確認と直接アクセス時の拒否画面
- 親ページへの成功・失敗postMessage

## ビルド状態
Argon2id WorkerのソースとWebpack設定は存在しますが、`argon2id-worker.bundle.js` の生成・ブラウザ検証は未確認です。生成物がない場合は `pow-worker.js` にフォールバックします。

## 未確認
- iOS Safari / Android Chromeでの実機動作
- 第三者Cookie制限環境でのCookieスキップ
- 低性能端末での実行時間・メモリ・発熱
- Argon2id WASM bundleのビルドと動作

## セキュリティ境界
利用者はブラウザ内のコードを制御できるため、Cookie・Worker・成功通知を偽造できます。信頼できるアクセス制御にはサーバー側検証が必要です。