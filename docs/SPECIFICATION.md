# Proof of Work Bot Guard — 完全仕様書

- 仕様バージョン: 2.0.0
- 状態: 実装前の基準仕様
- 旧方式: 画像選択型 CAPTCHA（廃止）
- 新方式: サーバー発行 challenge + ブラウザー PoW + サーバー検証
- 配布: GitHub Pages（静的ファイル）
- 埋め込み: iframe
- 外部 CAPTCHA / CDN / 解析サービス: 使用しない

## 1. 目的と設計原則

自動化された大量アクセスを、リクエストごとの計算コストによって抑制する。人間判定を画像認識に依存せず、ブラウザーに計算課題を解かせる。

基本原則:
1. challenge は保護対象サイトのバックエンドが発行する。
2. 計算は埋め込み iframe 内の Web Worker で行い、UI スレッドをブロックしない。
3. 完了結果はバックエンドが再計算・検証する。
4. challenge は短命・一回限り・対象サイトに結び付ける。
5. 難易度は端末性能とリスクに応じて制御し、モバイル端末の過負荷を避ける。
6. JavaScript 無効・Worker 非対応・計算中断時の代替導線を用意する。
7. ブラウザー側だけで検証を完結させない。

## 2. システム構成

```mermaid
flowchart TD
  U[利用者のブラウザー] --> P[導入サイト]
  P --> I[PoW iframe / GitHub Pages]
  I -->|challenge要求| B[導入サイトの検証バックエンド]
  B -->|challenge ID・salt・difficulty・expiry| I
  I --> W[Web Worker]
  W -->|nonce探索| W
  W -->|nonce・計算結果| I
  I -->|proof提出| B
  B --> V{challenge・期限・hash・nonceを検証}
  V -->|有効| T[短命な検証済みトークン]
  V -->|無効| F[拒否・再試行]
  T --> P
```

構成要素:
- **親ページ**: iframe の配置、検証済み状態の受け取り、保護対象操作の制御。
- **iframe**: UI、challenge 取得、Worker 管理、proof 提出、状態通知。
- **Web Worker**: SHA-256 等の PoW 計算。DOM 操作は禁止。
- **導入サイトバックエンド**: challenge 発行、proof 検証、トークン発行、レート制限。
- **GitHub Pages**: iframe と静的 JS/CSS の配布のみ。

## 3. PoW の定義

### 3.1 ハッシュ条件

標準方式は SHA-256 の leading-zero-bits 条件とする。

`H = SHA-256(domain || challenge_id || salt || nonce)`

proof が有効となる条件:

`leadingZeroBits(H) >= difficulty`

- nonce: 64-bit unsigned integer（探索時は安全な表現を使用し、文字列で送信）
- difficulty: サーバーが決定する整数
- salt: 暗号学的乱数
- domain: プロトコル識別子 `BGPOW1`
- challenge_id: サーバーが生成する一意 ID

連結形式は曖昧さを避けるため、実装では長さ固定または長さ付きバイナリ符号化を使用する。文字列連結を暗黙に行わない。

### 3.2 難易度

- 初期の基準値は 18 leading-zero-bits とする。
- 実運用値はバックエンドの負荷試験に基づいて設定する。
- 難易度はサーバーのみが決定する。クライアントからの変更要求は受け付けない。
- 目標計算時間は通常端末で概ね 0.5〜2.0 秒を目安とし、端末性能・ネットワーク・リスクに応じて調整する。
- 上限・下限を設定し、極端な計算負荷を防ぐ。
- 端末性能の自己申告値を信用せず、過去の実測は補助情報としてのみ扱う。

## 4. challenge 発行 API

導入サイトのバックエンドが以下の API を提供する。実際の URL は導入サイトが決める。

### POST /pow/challenge

Request:
```json
{
  "site_id": "public-site-id",
  "purpose": "form-submit",
  "client_nonce": "base64url-random"
}
```

Response:
```json
{
  "protocol": "BGPOW1",
  "challenge_id": "opaque-random-id",
  "salt": "base64url-encoded-random",
  "difficulty": 18,
  "expires_at": 1797000000,
  "algorithm": "SHA-256-LEADING-ZEROS",
  "max_attempts": 1
}
```

要件:
- challenge_id と salt は暗号学的乱数で生成する。
- challenge は site_id、purpose、期限、難易度とサーバー側で関連付ける。
- 有効期限は原則 2 分以内。
- 発行時にレート制限を適用する。
- CORS は許可した導入 origin のみに限定する。
- challenge 応答に秘密情報を含めない。

## 5. proof 提出 API

### POST /pow/verify

Request:
```json
{
  "protocol": "BGPOW1",
  "challenge_id": "opaque-random-id",
  "nonce": "18446744073709551615",
  "hash": "hex-sha256-result"
}
```

成功 Response:
```json
{
  "verified": true,
  "verification_token": "short-lived-opaque-token",
  "expires_at": 1797000060
}
```

失敗 Response:
```json
{
  "verified": false,
  "error": "INVALID_PROOF"
}
```

検証サーバーは次を必ず確認する:
1. challenge が存在し、発行済みである。
2. challenge の有効期限内である。
3. challenge が未使用である。
4. site_id と purpose が要求先に一致する。
5. nonce の形式・範囲が正しい。
6. サーバー自身が hash を再計算し、申告 hash と一致する。
7. leading-zero-bits が難易度以上である。
8. challenge を原子的に使用済みに変更する（二重使用を防止）。
9. 検証済みトークンを短い有効期限・用途限定で発行する。

## 6. 検証済みトークン

- 既定有効期間: 60 秒。
- site_id と purpose に束縛する。
- 一回限りの利用を推奨する。
- 保護対象 API はトークンをバックエンドで検証する。
- iframe からの `verified` 通知だけで保護操作を許可してはならない。
- トークンは URL、ログ、解析情報へ出力しない。

## 7. クライアント状態遷移

```mermaid
stateDiagram-v2
  [*] --> INITIALIZING
  INITIALIZING --> REQUESTING: iframe初期化
  REQUESTING --> COMPUTING: challenge受信
  REQUESTING --> ERROR: API失敗
  COMPUTING --> SUBMITTING: proof発見
  COMPUTING --> CANCELLED: 中断
  COMPUTING --> ERROR: Worker異常
  SUBMITTING --> VERIFIED: サーバー検証成功
  SUBMITTING --> FAILED: 検証失敗
  FAILED --> REQUESTING: 再試行
  CANCELLED --> REQUESTING: 再開
  VERIFIED --> EXPIRED: token期限切れ
  ERROR --> REQUESTING: 再試行
```

状態定義:
- INITIALIZING: iframe 起動
- REQUESTING: challenge 取得
- COMPUTING: Worker で計算
- SUBMITTING: proof 送信
- VERIFIED: サーバーが検証済み
- FAILED: proof 無効
- CANCELLED: 利用者または親ページによる中断
- EXPIRED: 検証トークン期限切れ
- ERROR: 通信・実行エラー

## 8. Worker と計算制御

- Web Worker を必須の標準経路とする。
- Worker は小さなバッチ単位で nonce を探索し、進捗を親 iframe に通知する。
- メインスレッドは表示と操作のみを担当する。
- visibilitychange で非表示時は計算を一時停止または低速化する。
- ページ離脱・reset・challenge 期限切れで Worker を terminate する。
- 同時 Worker 数は既定 1。端末の熱・電力消費を優先する。
- AbortSignal 相当のキャンセル制御を実装する。
- 進捗率は推定値であり、正確な残り時間を保証しない。
- Worker が利用できない場合は計算を強制せず、エラーまたは導入サイト側の代替確認へ移行する。

## 9. iframe / 親ページ通信

親ページは iframe の `contentWindow` と許可 origin の両方を検証する。子 iframe は `event.source === parent` と親 origin を検証する。

許可メッセージ:
- 親 → iframe: `bg:init`, `bg:reset`, `bg:cancel`
- iframe → 親: `bg:ready`, `bg:progress`, `bg:verified`, `bg:failed`, `bg:error`, `bg:resize`

全メッセージに protocol version と instance_id を含める。未知の type、異なる instance_id、過大な payload は破棄する。送信先 origin に `*` を使用しない。

## 10. iframe サイズ・UI

- 初期幅: 302 CSS px、親領域に合わせて最大 100%。
- 初期高さ: 64〜72 CSS px。
- 背景・外枠・境界線は透明。
- 通常時は最小 UI のみ表示する。
- 計算中は進捗、経過時間、キャンセルを表示する。
- 完了時は検証サーバーの成功応答後にのみ成功表示する。
- 親ページは iframe からの高さ通知だけを反映し、幅は親側で決める。
- 小画面では折り返し、横スクロールを発生させない。
- prefers-reduced-motion を尊重する。

## 11. セキュリティ要件

- HTTPS 必須。
- challenge の発行・検証はサーバー側で実施。
- challenge は短命・一回限り。
- site_id と purpose によるスコープ分離。
- Origin / CORS / postMessage の厳密な検証。
- challenge 発行 API と verify API のレート制限。
- 同一 IP だけに依存しない濫用制御。
- nonce 探索を無制限に継続させない。
- DoS を避けるため、サーバーは提出された nonce を一度だけ検証し、探索そのものをサーバーで行わない。
- proof は自動化を高コスト化する仕組みであり、人間とボットを完全に識別するものではない。
- 攻撃者は高性能 GPU・分散環境を使える。PoW 単独を唯一の防御にしない。
- GitHub Pages の静的コードに秘密鍵・API secret を含めない。

## 12. プライバシー

- 標準仕様では指紋採取、広告 ID、外部解析を行わない。
- IP アドレスはバックエンドのネットワーク通信上観測され得る。保存する場合は導入サイトのプライバシーポリシーに明記する。
- 端末情報の収集は必要最小限とし、PoW の難易度決定に不要な fingerprinting は行わない。
- nonce と challenge は認証情報として扱い、必要以上にログへ保存しない。

## 13. 障害・例外処理

- challenge API timeout: 失敗状態を表示し、再試行可能にする。
- Worker unavailable: 代替経路へ案内。
- challenge expired: challenge を破棄し、新規取得。
- invalid proof: challenge を再利用せず、新規発行。
- offline: 証明を成立させず、再接続を案内。
- iframe blocked: 親ページ側に埋め込み失敗を通知できるようにする。
- バックエンド障害時の fail-open / fail-closed は導入サイトが明示的に選択する。保護操作では既定 fail-closed を推奨。

## 14. 運用・配布

- GitHub Pages は静的 iframe アセットのホスティングに限定。
- Pages workflow は作成しない。GitHub Pages のブランチ公開設定を利用する。
- バックエンドは導入サイト自身が用意する。
- バージョン付き protocol を維持し、互換性のない変更は protocol version を上げる。
- 外部 CDN、第三者 CAPTCHA、外部 analytics は追加しない。

## 15. 受け入れ基準

1. challenge が導入サイトバックエンドから発行される。
2. Worker が SHA-256 PoW を UI 非ブロッキングで計算する。
3. 計算中にキャンセル・リセットできる。
4. proof をサーバーが再計算し、正しいものだけを受理する。
5. 期限切れ・再利用・別 site_id の proof を拒否する。
6. iframe の postMessage が origin/source/instance_id を検証する。
7. iframe の初期表示がコンパクトで透明背景。
8. モバイルで横スクロール・過剰な CPU 使用を起こさない。
9. 外部サービスに通信しない（導入サイト自身の API を除く）。
10. ドキュメントと実装の protocol version が一致する。

## 16. 実装フェーズ

1. バックエンド API 契約とデータモデル
2. PoW Worker とハッシュ検証テスト
3. iframe UI と状態管理
4. postMessage / 埋め込み API
5. 導入サイト向けサーバー実装例
6. セキュリティ・負荷・モバイル試験

この仕様書を以後の実装の唯一の基準とし、旧画像 CAPTCHA のコード・アセット・API は再利用しない。
