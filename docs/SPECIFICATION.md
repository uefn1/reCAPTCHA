# BotGuard 仕様書（iframe 埋め込み型・静的ボット対策）

- 文書種別: システム仕様書
- バージョン: 0.3.0
- 作成日: 2026-12-10
- 対象リポジトリ: `uefn1/reCAPTCHA`
- 公開先: GitHub Pages
- 仮称: **BotGuard**
- 実行方式: 静的 HTML / CSS / JavaScript、iframe 埋め込み
- 外部サービス: 使用しない

## 1. 目的と基本方針

本システムは、Google reCAPTCHA の利用体験を参考にした独自のボット抑止ウィジェットを開発し、GitHub Pages から公開する。利用者は提供される iframe を自分の Web ページへ貼り付けるだけでウィジェットを表示できる。

本システムは GitHub Pages 上の静的ファイルだけで動作し、第三者 CAPTCHA、外部 API、外部データベース、外部解析・追跡サービスを利用しない。チャレンジの生成・採点・状態管理はブラウザー内で行う。

**セキュリティ上の重要な制約:** GitHub Pages は静的ホスティングであり、秘密鍵を隠したり、サーバー側でトークンを検証したりできない。ブラウザー内だけで完結する仕組みは、開発者ツールや自動化ブラウザーから解析・改変できるため、強固なボット排除やサーバーリソースへのアクセス制御を保証しない。本システムの単独利用は、フォーム送信前の摩擦付与・簡易ボット抑止・ユーザー操作確認を目的とする。重要な処理を確実に保護するには、利用者自身が管理するバックエンドでの検証が別途必要となる。第三者サービスの利用は必須としない。

## 2. スコープ

### 2.1 対象
- iframe で他サイトに埋め込める独自 CAPTCHA 風ウィジェット。
- GitHub Pages による静的ファイル公開。
- JavaScript によるチャレンジ生成・回答判定。
- iframe と親ページ間の安全なメッセージ連携。
- 表示テーマ、言語、サイズ、コールバック等の設定。
- ローカルで完結するデモ・テスト。

### 2.2 対象外
- Google reCAPTCHA の API・トークンとの互換性。
- Google の画面・ロゴ・ブランドの複製。
- 第三者 CAPTCHA サービスや外部 API への通信。
- GitHub Pages 単独でのサーバー側アクセス制御。
- クライアント内の判定を絶対に回避できないものとして扱うこと。

## 3. システム構成

### 3.1 全体構成図

```mermaid
flowchart TB
  subgraph Host["埋め込み先 Web サイト"]
    Parent["親ページ"]
    Form["フォーム / 操作ボタン"]
  end
  subgraph Pages["GitHub Pages（BotGuard 静的配信）"]
    Frame["iframe: widget.html"]
    UI["独自チャレンジ UI"]
    Engine["チャレンジ生成・採点 JS"]
    State["ブラウザー内状態管理"]
    Frame --> UI --> Engine
    Engine <--> State
  end
  Parent -->|iframe を表示| Frame
  UI -->|postMessage: 状態通知| Parent
  Parent -->|postMessage: 設定| Frame
  Parent --> Form
  Form -->|UI 上の送信制御| Parent
```

### 3.2 配信・実行フロー

```mermaid
sequenceDiagram
  participant U as 利用者
  participant H as 埋め込み先ページ
  participant I as BotGuard iframe
  participant J as GitHub Pages の JS
  U->>H: ページを開く
  H->>I: iframe を読み込む
  I->>J: 静的 JS/CSS を読み込む
  J-->>I: ウィジェットを初期化
  I-->>H: ready を postMessage
  U->>I: チャレンジを操作
  I->>J: 回答をローカル判定
  J-->>I: 成功 / 失敗
  I-->>H: verified / failed を postMessage
  H->>H: フォーム UI を制御
```

### 3.3 デプロイ構成図

```mermaid
flowchart LR
  Dev[開発者] --> Repo[GitHub リポジトリ]
  Repo --> Actions[GitHub Actions]
  Actions --> Pages[GitHub Pages]
  Pages --> Browser[利用者ブラウザー]
  Browser --> Iframe[BotGuard iframe]
  Iframe --> Local[ブラウザー内で完結]
```

外部サービスへの実行時通信は行わない。GitHub Actions はリポジトリの静的成果物を検査・公開するためにのみ使用する。

## 4. iframe 埋め込み仕様

### 4.1 基本埋め込みコード

利用者は次の形式で自分の HTML に iframe を配置する。

```html
<iframe
  src="https://uefn1.github.io/reCAPTCHA/widget/"
  title="BotGuard human verification"
  width="320"
  height="100"
  loading="lazy"
  referrerpolicy="strict-origin"
  sandbox="allow-scripts allow-same-origin"
></iframe>
```

公開 URL は GitHub Pages の設定に合わせて確定する。sandbox の権限は必要最小限とし、フォーム送信やトップページ遷移など不要な権限を付与しない。

### 4.2 設定方法

初期版では iframe URL のクエリパラメーターで表示設定を指定できる。例:

```text
/widget/?theme=light&lang=ja&size=normal
```

| パラメーター | 値 | 説明 |
|---|---|---|
| theme | light / dark / auto | 表示テーマ |
| lang | ja / en | 表示言語 |
| size | compact / normal | ウィジェットサイズ |
| mode | checkbox / challenge | 初期表示方式 |

設定値は表示上の指定に限る。クエリパラメーターに秘密情報や信頼判定値を含めない。

### 4.3 親ページとの通信

- iframe と親ページの連携には `window.postMessage` を使用する。
- 親ページ側は受信イベントの `event.source` が対象 iframe の `contentWindow` であることを確認する。
- iframe 側は `event.origin` を検証する。許可 Origin は親ページ側の明示設定または初期化ハンドシェイクで扱う。
- 送信側は可能な限り `targetOrigin` に具体的な Origin を指定し、`*` を常用しない。
- メッセージは固定スキーマ・型・サイズを検査し、任意コードや HTML として解釈しない。
- Origin 検証はメッセージの送信元確認であり、CAPTCHA 判定の真正性を保証するものではない。

### 4.4 メッセージ仕様

親ページから iframe へのメッセージ:

| type | payload | 用途 |
|---|---|---|
| bg:init | theme, lang, size | 初期表示設定 |
| bg:reset | なし | チャレンジ再設定 |
| bg:resize | なし | サイズ再計算要求 |

iframe から親ページへのメッセージ:

| type | payload | 用途 |
|---|---|---|
| bg:ready | version | 初期化完了 |
| bg:verified | verificationId, timestamp | ローカル判定成功通知 |
| bg:failed | reason | 判定失敗通知 |
| bg:expired | なし | 有効期限切れ |
| bg:error | code | 初期化・実行エラー |

`verificationId` はブラウザー内の状態識別子であり、サーバーが信頼できる署名済み証明書・認証トークンではない。

## 5. ウィジェット機能要件

### FR-001: 初期化
- iframe 内で独立した UI と状態を持つ。
- JavaScript が無効・未対応の場合は代替説明を表示する。
- 初期化完了時に `bg:ready` を送信する。
- 初期化エラーを親ページへ通知する。

### FR-002: チャレンジ表示
- 独自デザインのチェックボックス風 UI を表示できる。
- 操作に応じて追加チャレンジ画面を表示できる。
- 初期チャレンジ方式はローカルで採点できる選択式・操作式タスクとする。
- 問題・選択肢は実行時に JavaScript で生成し、固定問題だけに依存しない。
- Google reCAPTCHA の画面やブランドを模倣しない。

### FR-003: 回答判定
- 回答の正誤を iframe 内で判定する。
- 回答回数とチャレンジ有効時間に上限を設ける。
- 失敗時は再試行または新しい問題を表示する。
- 成功・失敗・期限切れを明確な状態として管理する。
- 採点ロジックや正解情報はクライアント側に存在するため、解析・改変され得ることを前提とする。

### FR-004: 状態管理
状態は次のいずれかとする。

```text
INITIALIZING
    |
    v
    IDLE
    |
    v
 CHALLENGE
   |    |
   |    +----> FAILED ----> CHALLENGE
   |
   +---------> VERIFIED
                  |
                  +----> EXPIRED
```

- 状態遷移を一元管理し、不正な遷移を拒否する。
- 再設定時は以前のチャレンジ状態を破棄する。
- ページ再読み込みや iframe 再生成で状態が初期化されることを仕様とする。
- クライアント側ストレージを使う場合は最小限とし、認証情報・秘密情報を保存しない。

### FR-005: 親ページ通知
- 成功時に `bg:verified` を一度だけ通知する。
- 失敗時に `bg:failed` を通知する。
- 成功状態は一定時間後に期限切れとし、`bg:expired` を通知する。
- 親ページからの不正なメッセージを無視またはエラーとして扱う。

### FR-006: 外部通信禁止
- ウィジェット実行時に第三者 API、解析サービス、CDN、外部フォント等へ通信しない。
- 必要な JS/CSS/画像/フォントはリポジトリ内に同梱する。
- ネットワーク通信テストで GitHub Pages の配信元以外へのリクエストがないことを確認する。
- ブラウザー自体が行う通常の DNS/TLS/ブラウザー機能通信は本システムの外部サービス連携に含めない。

### FR-007: アクセシビリティ
- キーボードだけで操作できる。
- フォーカス位置を視認できる。
- スクリーンリーダー向けラベルと状態通知を提供する。
- 色・画像認識だけに依存しない代替操作を用意する。
- 動きの抑制設定を尊重する。

## 6. 開発者向け連携仕様

### 6.1 成功通知を受け取る例

```html
<iframe
  id="botguard-frame"
  src="https://uefn1.github.io/reCAPTCHA/widget/"
  title="BotGuard"
  width="320"
  height="100"
  sandbox="allow-scripts allow-same-origin"
></iframe>

<script>
  const frame = document.getElementById("botguard-frame");

  window.addEventListener("message", (event) => {
    if (event.source !== frame.contentWindow) return;
    if (event.origin !== "https://uefn1.github.io") return;

    const message = event.data;
    if (!message || typeof message.type !== "string") return;

    if (message.type === "bg:verified") {
      // UI 上の確認完了を表示する。
      // これはサーバー側で検証された証明ではない。
    }
  });
</script>
```

### 6.2 信頼境界

親ページが `bg:verified` を受信してボタンを有効化することはできる。ただし、攻撃者は親ページの JavaScript、iframe の通信、ローカル判定を改変できる。したがって、このイベントだけで決済・アカウント変更・機密データ取得・重要なフォーム保存等を許可してはならない。

本仕様の範囲内ではサーバー検証 API を提供しない。利用者が自分のバックエンドを持つ場合は、そのバックエンド側で独自の不正対策を追加できるが、それは BotGuard の外部サービス連携ではなく、利用者のシステム側の責務とする。

## 7. セキュリティ要件と限界

- GitHub Pages 上の全ファイルは公開情報として扱う。
- クライアントに秘密鍵・共通秘密・管理トークンを埋め込まない。
- チャレンジの正解や採点処理は解析可能であり、難読化をセキュリティ境界とみなさない。
- User-Agent、画面サイズ、マウス操作等だけで人間かどうかを断定しない。
- iframe の Origin 検証と sandbox は攻撃面を減らすための措置であり、ボットを完全に排除するものではない。
- CAPTCHA 成功通知をサーバー側の認証・認可の代替にしない。
- XSS 対策として DOM へ外部入力を HTML として直接挿入しない。
- CSP 等のブラウザーセキュリティヘッダーは Pages の配信方式で設定可能な範囲を確認する。

## 8. 非機能要件

| 分類 | 要件 |
|---|---|
| 性能 | 軽量な JS/CSS とし、初期表示・操作応答を計測する |
| 互換性 | 主要なモバイル・デスクトップブラウザーで iframe 動作を試験する |
| 応答性 | compact / normal の表示サイズに対応する |
| 可用性 | 静的配信のため、Pages の公開状態に依存する |
| 保守性 | UI、チャレンジ、状態管理、postMessage を分離する |
| プライバシー | 利用者追跡・外部解析・不要な端末情報収集を行わない |
| アクセシビリティ | キーボード、スクリーンリーダー、代替チャレンジに対応する |

## 9. リポジトリ構成案

```text
/
├── README.md
├── index.html
├── widget/
│   └── index.html
├── assets/
│   ├── css/
│   │   └── widget.css
│   ├── js/
│   │   ├── widget.js
│   │   ├── challenge.js
│   │   ├── state.js
│   │   └── messaging.js
│   └── images/
├── docs/
│   ├── SPECIFICATION.md
│   └── EMBEDDING.md
├── tests/
│   ├── unit/
│   └── e2e/
└── .github/
    └── workflows/
        └── pages.yml
```

実装時には既存ファイルを確認し、必要なものだけを追加する。外部 CDN・パッケージ配信 URL を実行時依存にしない。

## 10. GitHub Pages / CI 要件

- GitHub Actions で静的ファイルの構文検査・単体テスト・ビルド検査を実施する。
- 成功した場合に GitHub Pages へデプロイする。
- 外部サービスの API キーや Secret を要求しない。
- 依存関係を導入する場合はビルド時に取得し、成果物へ同梱する。実行時 CDN 依存は禁止する。
- E2E テストで iframe の初期化、チャレンジ、成功・失敗・リセット、postMessage を検証する。
- ネットワーク監視テストで GitHub Pages 以外への実行時通信がないことを検証する。

## 11. テスト・受け入れ基準

- [ ] iframe の URL を指定するだけで別サイトに埋め込める。
- [ ] スマートフォン・PC の主要ブラウザーで表示できる。
- [ ] チャレンジ成功・失敗・期限切れ・再試行が動作する。
- [ ] 親ページとの postMessage が送信元・Origin を確認して処理される。
- [ ] 外部 API / CDN / 解析サービスへの実行時通信がない。
- [ ] GitHub Pages から自動デプロイできる。
- [ ] リポジトリに秘密情報が存在しない。
- [ ] クライアント側判定だけでは強制的なサーバー保護にならないことを README に明記する。
- [ ] キーボード操作とスクリーンリーダーで基本操作ができる。

## 12. 実装フェーズ

1. iframe 用の独立ウィジェットページを作成する。
2. 独自デザインとレスポンシブ UI を実装する。
3. チャレンジ生成・ローカル採点・試行回数制御を実装する。
4. 状態管理と postMessage 通信を実装する。
5. 埋め込みサンプルと開発者向け説明を作成する。
6. 外部通信ゼロ、アクセシビリティ、ブラウザー互換性をテストする。
7. GitHub Actions で Pages に自動公開する。

## 13. 未確定事項

- ウィジェットの最終デザイン・名称。
- 初期チャレンジの具体的な種類と難易度。
- 成功状態の有効時間。
- iframe の最小・標準サイズ。
- 許可する親ページ Origin の設定方式。
- 対応ブラウザーの最低バージョン。
- GitHub Pages の公開 URL とカスタムドメインの有無。

## 14. 仕様変更管理

要件変更時は本書のバージョン、変更日、理由を記録する。クライアント側のボット抑止とサーバー側の強制アクセス制御を混同しないことを、設計・実装・ドキュメントの全段階で維持する。
