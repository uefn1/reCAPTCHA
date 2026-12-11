# BotGuard システム仕様書

- 文書種別: システム仕様書
- バージョン: 1.0.0
- 更新日: 2026-12-11
- 対象: `uefn1/reCAPTCHA`
- 公開方式: GitHub Pages（リポジトリ設定済みの公開元を使用）
- 実行方式: 静的 HTML / CSS / JavaScript + iframe
- 外部実行時サービス: 使用禁止

## 1. 目的

BotGuard は、Web サイトへ iframe で埋め込める独立した CAPTCHA 風 UI である。利用者がチェック操作と画像選択チャレンジを行い、ブラウザー内で簡易判定する。第三者 CAPTCHA、外部 API、CDN、外部フォント、解析サービス、外部画像配信は使用しない。

本システムは Google reCAPTCHA ではなく、Google のサービス・ブランド・認証基盤との互換性も主張しない。

## 2. 最重要設計方針

### 2.1 iframe の寸法モデル

**iframe の幅は埋め込み先ページが決め、iframe の高さだけを BotGuard が動的に通知する。**

- 標準幅: 302 CSS px
- 最小幅: 親コンテナの利用可能幅まで縮小可能
- 最大幅: 302 CSS px
- 初期高さ: 64 CSS px（compact）
- チャレンジ表示時: 内部コンテンツの実測高さへ拡張
- 認証完了・リセット時: 内部コンテンツの実測高さへ縮小
- 横幅を postMessage で変更しない。
- iframe 内部から親ページの DOM / CSS を操作しない。
- 親ページ側で iframe に固定の challenge 高さを指定しない。
- 親ページ側の `width:100%; max-width:302px` と iframe の `max-width:100%` により、狭い画面で横スクロールを発生させない。

この方式により、親ページのレイアウト幅と iframe 内部の表示幅が常に一致し、幅変更によるレイアウトジャンプを避ける。

### 2.2 表示方式

チャレンジは iframe 内の通常ドキュメントフローに展開する。画面外へはみ出す絶対配置・固定配置のモーダルを使わない。チャレンジ表示時は iframe の高さが増えるため、親ページの後続コンテンツは自然に下へ移動する。

### 2.3 信頼境界

GitHub Pages は静的ホスティングである。判定・正解・応答 ID はクライアント側に存在し、開発者ツールや自動化ブラウザーから解析・改変できる。したがって、本システムは簡易的な操作障壁であり、サーバー検証済み CAPTCHA ではない。認証、決済、権限付与、機密データ保護の唯一の根拠にしてはならない。

## 3. システム構成

```mermaid
flowchart TB
  subgraph HOST["埋め込み先サイト（親ページ）"]
    CONTAINER[".g-recaptcha コンテナ"]
    API["api.js / grecaptcha API"]
    FORM["フォーム・送信制御"]
    CONTAINER --> API
    API --> FORM
  end
  subgraph PAGES["GitHub Pages（同一配信元）"]
    FRAME["widget/index.html"]
    UI["チェック UI + チャレンジ UI"]
    LOGIC["widget.js"]
    CHALLENGE["challenge.js"]
    STATE["state.js"]
    FRAME --> UI --> LOGIC
    LOGIC --> CHALLENGE
    LOGIC --> STATE
  end
  API -->|"iframe src / width 302px"| FRAME
  LOGIC -->|"postMessage: ready / resize(height) / result"| API
  API -->|"postMessage: reset / init"| LOGIC
  API --> FORM
```

## 4. 配信・埋め込み仕様

### 4.1 公開 URL

- API: `https://uefn1.github.io/reCAPTCHA/api.js`
- iframe: `https://uefn1.github.io/reCAPTCHA/widget/`
- 配信元 Origin: `https://uefn1.github.io`

URL は `api.js` 内で一元管理する。リポジトリ名・公開パスを変更する場合は URL と本書・導入ガイド・デモを同時に更新する。

### 4.2 標準埋め込みコード

```html
<div
  class="g-recaptcha"
  data-theme="light"
  data-lang="ja"
  data-size="normal"
  data-callback="onBotGuardVerified"
  data-expired-callback="onBotGuardExpired"
  data-error-callback="onBotGuardError"
></div>

<script>
  function onBotGuardVerified(response) {
    // ブラウザー内での確認完了を UI に反映する。
    // response はサーバー検証済みトークンではない。
  }
  function onBotGuardExpired() {}
  function onBotGuardError() {}
</script>
<script src="https://uefn1.github.io/reCAPTCHA/api.js" async defer></script>
```

### 4.3 iframe の寸法契約

| 項目 | 規定 |
|---|---|
| 親コンテナ | 幅 302px、最大幅 100% |
| iframe | width 302px、max-width 100%、height 初期値 64px |
| iframe の幅 | 親ページが制御。子から幅変更要求を受け付けない |
| iframe の高さ | 子の `bg:resize` 通知に従って親 API が変更 |
| 高さの許容値 | 64〜1000px |
| スクロール | iframe 内スクロールバーを表示しない |
| チャレンジ | 通常フロー内に展開し、iframe 高さを拡張 |
| リサイズ検出 | 子側 `ResizeObserver` + 初期化後の実測 |
| モバイル | 親コンテナより広くならない |

### 4.4 iframe 属性

API が生成する iframe は次の属性を持つ。

- `title="BotGuard human verification"`
- `loading="lazy"`
- `referrerpolicy="strict-origin"`
- `sandbox="allow-scripts allow-same-origin"`
- `scrolling="no"`

フォーム送信、トップページ遷移、ポップアップ等の権限は付与しない。

## 5. JavaScript API

### 5.1 API

| API | 動作 |
|---|---|
| `grecaptcha.render(target, options)` | 指定コンテナに iframe を生成し widget ID を返す |
| `grecaptcha.reset(widgetId?)` | チャレンジ・結果を初期化 |
| `grecaptcha.getResponse(widgetId?)` | 現在のクライアント側応答 ID を返す |
| `grecaptcha.ready(callback)` | API 初期化後に callback を実行 |
| `grecaptcha.widgetCount` | 作成済みウィジェット数 |

### 5.2 オプション

- `sitekey`: 公開識別子。秘密情報として扱わない。
- `theme`: `light` / `dark` / `auto`
- `lang`: `ja` / `en`
- `size`: `compact`（既定） / `normal`
- `mode`: `checkbox` / `challenge`
- `tabindex`: 整数
- `callback`: 成功時 callback
- `expired-callback`: 期限切れ callback
- `error-callback`: エラー callback

自動描画と明示描画を同一コンテナへ二重に実行しない。API スクリプトはページ内で一度だけ読み込む。

## 6. postMessage プロトコル

### 6.1 方向とメッセージ

| 方向 | type | payload | 用途 |
|---|---|---|---|
| 親 → iframe | `bg:init` | theme, lang, size | 初期表示設定 |
| 親 → iframe | `bg:reset` | なし | 初期状態へ戻す |
| iframe → 親 | `bg:ready` | version | 初期化完了 |
| iframe → 親 | `bg:resize` | height | 実測高さの通知 |
| iframe → 親 | `bg:verified` | verificationId, timestamp | ローカル判定成功 |
| iframe → 親 | `bg:failed` | reason | 判定失敗 |
| iframe → 親 | `bg:expired` | なし | 有効期限切れ |
| iframe → 親 | `bg:error` | code | 初期化・実行エラー |

幅を含む resize payload は禁止する。親は iframe の `contentWindow` と送信元 Origin の両方を検証する。子は `event.source === window.parent` と `event.origin` を検証する。送信時はワイルドカード Origin を使用しない。データ型・メッセージ長・許可 type を検査する。

### 6.2 リサイズ手順

```mermaid
sequenceDiagram
  participant P as 親ページ api.js
  participant I as BotGuard iframe
  participant R as ResizeObserver
  P->>I: iframe を width 100% / height 74px で作成
  I->>I: UI 初期化
  I->>P: bg:ready
  I->>R: root を監視
  R->>I: コンテンツ高さ変化を検出
  I->>P: bg:resize {height}
  P->>P: 高さを範囲検証
  P->>P: iframe.style.height を更新
  Note over P,I: 幅は親コンテナの CSS が管理し続ける
```

## 7. UI・チャレンジ要件

- 通常時は横幅 302px 以下のチェック UI を表示する。
- チャレンジは同じ iframe 内・同じ横幅で下方向へ展開する。
- 画像選択は 3×3 グリッドとし、タイルは利用可能幅に応じて縮小する。
- 素材はリポジトリ内の SVG のみを使用する。
- 日本語・英語、light / dark / auto、compact / normal に対応する。
- 失敗・期限切れ・成功を明確に通知する。
- キーボード操作、フォーカス可視化、スクリーンリーダー用ラベルを提供する。
- `prefers-reduced-motion` を尊重する。

## 8. 状態管理

状態は `INITIALIZING`、`IDLE`、`CHALLENGE`、`FAILED`、`VERIFIED`、`EXPIRED` とする。

```mermaid
stateDiagram-v2
  [*] --> INITIALIZING
  INITIALIZING --> IDLE
  IDLE --> CHALLENGE
  CHALLENGE --> VERIFIED
  CHALLENGE --> FAILED
  CHALLENGE --> EXPIRED
  CHALLENGE --> IDLE: reset
  FAILED --> IDLE
  EXPIRED --> IDLE
  VERIFIED --> EXPIRED
  VERIFIED --> IDLE: reset
  IDLE --> [*]
```

- 不正な遷移は拒否する。
- チャレンジは 120 秒で期限切れとする。
- 連続誤答は 3 回までとし、上限到達時は新しいチャレンジを要求する。
- 成功状態は 5 分で期限切れとする。
- reset はタイマー・選択状態・応答 ID を破棄する。

## 9. 外部通信・プライバシー

- 実行時通信先は GitHub Pages の同一配信元だけとする。
- 外部 API / CDN / Web Font / analytics / tracking pixel を禁止する。
- 画像・CSS・JavaScript はリポジトリに同梱する。
- ユーザー識別子、Cookie、LocalStorage、端末指紋を収集しない。
- `sitekey` は公開値であり、秘密鍵を埋め込まない。

## 10. セキュリティ

- 全ての Pages ファイルは公開情報として扱う。
- Origin 検証は postMessage の誤受信を防ぐ措置であり、採点の真正性を保証しない。
- `verificationId` はクライアント側識別子であり、署名済み・サーバー検証済みトークンではない。
- クライアント側の成功通知だけで重要操作を許可しない。
- 外部入力を `innerHTML` で挿入しない。
- sandbox 権限は必要最小限にする。

## 11. GitHub Pages 運用

- GitHub Pages の公開元はリポジトリの Settings → Pages で設定する。
- 公開元の設定は現在のリポジトリ設定を維持する。
- GitHub Actions による Pages デプロイ workflow は使用しない。
- `.github/workflows/` に Pages 用 workflow を追加しない。
- ファイル更新後の公開反映は Pages の設定済み公開元に従う。

## 12. リポジトリ構成

```text
/
├── README.md
├── index.html
├── api.js
├── widget/
│   └── index.html
├── assets/
│   ├── css/widget.css
│   └── js/
│       ├── widget.js
│       ├── challenge.js
│       ├── state.js
│       └── messaging.js
├── images/*.svg
├── docs/
│   ├── SPECIFICATION.md
│   └── EMBEDDING.md
└── tests/unit/*.test.mjs
```

未使用の旧埋め込み実装は削除し、埋め込み経路を `api.js` 一つに統一する。

## 13. 受け入れ基準

- [ ] 標準コードを貼るだけで iframe が表示される。
- [ ] iframe の横幅が親コンテナを超えない。
- [ ] PC・スマートフォンで横スクロールが発生しない。
- [ ] 初期表示時に高さが内容に合う。
- [ ] チャレンジ開始時に高さだけが自動拡張される。
- [ ] チャレンジ終了・reset 時に高さが自動縮小される。
- [ ] iframe の幅を子側のメッセージで変更しない。
- [ ] 複数ウィジェットを同じページに配置できる。
- [ ] callback / reset / getResponse / ready が動作する。
- [ ] postMessage は Origin と iframe source を検証する。
- [ ] 外部実行時サービスへ通信しない。
- [ ] Pages workflow を追加しない。
- [ ] クライアント側判定の限界を README と導入ガイドに明記する。

## 14. 変更履歴

| バージョン | 日付 | 変更 |
|---|---|---|
| 1.0.0 | 2026-12-11 | iframe 幅を親側管理・高さを子側通知に統一。チャレンジを通常フロー化。埋め込み API と通信契約を全面改訂。 |
