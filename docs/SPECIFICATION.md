# Bot Guard 仕様書

- 配布: GitHub Pages（main branch root）
- 埋め込み: iframe
- 計算: Web Worker（Argon2id WASM優先、互換PoWへフォールバック）
- 外部バックエンド/API: 使用しない

## 1. 基本動作
1. 埋め込み元ページを開くと、ページ全体を覆う固定オーバーレイを表示する。
2. iframe中央に認証パネルを表示し、自動でPoWを開始する。
3. 計算段階、進捗率、経過時間、処理詳細をリアルタイム表示する。
4. 成功時は親ページへ `recaptcha-demo:verified` を通知し、親ページがオーバーレイを閉じる。
5. 失敗時は失敗通知と再試行UIを表示する。

## 2. Cookie
- Cookie名: `bg_direct_block`
- 有効期間: 259,200秒（3日）
- 属性: `Path=/; SameSite=None; Secure`
- Cookieを合格判定・計算省略に使用しない。iframeではCookieの有無に関係なく毎回PoWを実行する。
- トップレベルで直接開かれた場合はCookieを設定し、アクセス拒否画面を表示する。Cookieは直接アクセスの拒否用途に限定する。
- 第三者Cookie制限下では直接アクセス記録Cookieが保存されない場合があるが、iframeの計算・合格判定には影響しない。

## 3. Worker構成
- `src/argon2id-worker.js`: Argon2id 64 MiB / 3 passes / parallelism 1 / 32-byte outputと128段SHA-256 chain。
- `pow-worker.js`: 互換用のSHA-256ベース試作Worker。32 MiBのメモリ初期化・3パスのメモリ演算・探索の進捗を通知。
- `argon2id-worker.bundle.js`: webpackで生成する配信用バンドル。

## 4. メッセージ
- `recaptcha-demo:verified`: 認証処理完了
- `recaptcha-demo:failed`: 計算失敗
- `recaptcha-demo:reset`: 再計算要求

親ページは `event.origin` と `event.source` を検証すること。

## 5. セキュリティと制約
この仕組みはクライアント側の計算負荷による自動化抑止であり、人間判定ではない。Cookieは直接アクセス拒否の補助記録にすぎず、利用者が削除・偽造できる。成功通知も偽造できる。GitHub Pagesだけでは直接URLアクセスをサーバー側で拒否できない。第三者CookieをブロックするブラウザではCookieスキップが機能しない場合がある。