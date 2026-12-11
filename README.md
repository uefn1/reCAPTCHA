# BotGuard

BotGuard は GitHub Pages で公開する、iframe 埋め込み型の独立した CAPTCHA 風ボット抑止 UI です。Google reCAPTCHA ではありません。

## 埋め込み

```html
<div class="g-recaptcha" data-theme="auto" data-lang="ja"></div>
<script src="https://uefn1.github.io/reCAPTCHA/api.js" async defer></script>
```

API が iframe を自動生成します。幅は親コンテナに合わせて最大 302px、既定は compact（約 64px）で、**高さはチャレンジ表示に応じて自動調整**されます。外周は透明・枠線なしです。iframe の高さを固定しないでください。

詳しくは [埋め込みガイド](docs/EMBEDDING.md) と [仕様書](docs/SPECIFICATION.md) を参照してください。

## サイズ設計

- 幅: 親ページが管理。302px を上限に、狭い領域では 100% に縮小。
- 高さ: iframe 内の実コンテンツを ResizeObserver で計測し、postMessage で親へ通知。
- チャレンジ: iframe 内の通常フローで下方向へ展開。幅の変更は行わない。

## 構成

- `api.js`: 埋め込み API、iframe 作成、Origin/source 検証、高さ調整
- `widget/`: iframe 内 UI
- `assets/js/`: チャレンジ、状態、通信
- `images/`: 同梱 SVG 素材
- `docs/`: 仕様書・導入ガイド

## テスト

Node.js 20 以降、外部パッケージ不要:

```sh
node --test tests/unit/*.test.mjs
node --check api.js
node --check assets/js/widget.js
node --check assets/js/messaging.js
```

## 公開

GitHub Pages の既存リポジトリ設定を使用します。Pages デプロイ用 GitHub Actions workflow は使用しません。

## セキュリティ上の制約

判定はブラウザー内で完結します。応答 ID は偽造可能であり、サーバー検証済みトークンではありません。重要なアクセス制御には使用できません。
