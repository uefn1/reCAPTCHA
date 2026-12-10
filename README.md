# BotGuard

BotGuard は GitHub Pages で配信する、iframe 埋め込み型の CAPTCHA 風ボット抑止ウィジェットです。

## 埋め込み

reCAPTCHA に近い形式で設置できます。

```html
<div
  class="g-recaptcha"
  data-sitekey="YOUR_PUBLIC_SITE_KEY"
  data-callback="onCaptchaVerified"
></div>
<script src="https://uefn1.github.io/reCAPTCHA/api.js" async defer></script>
```

詳細は [埋め込みガイド](docs/EMBEDDING.md) を参照してください。

## UI

チェックボックス形式のウィジェットと、青いヘッダー・3×3画像選択式のチャレンジ画面を備えています。画像素材はリポジトリ内の SVG を使用し、外部画像サービスには接続しません。

## API

`grecaptcha.render()`、`grecaptcha.reset()`、`grecaptcha.getResponse()`、`grecaptcha.ready()` の基本 API に対応します。

## 開発・テスト

Node.js 20 以降で実行します。外部パッケージは不要です。

```sh
node --test tests/unit/*.test.mjs
node --check assets/js/widget.js
node --check api.js
```

## 制約

Google reCAPTCHA ではなく、独立した CAPTCHA 風実装です。判定はブラウザー内で完結し、応答値は偽造可能です。重要な操作の保護にはサーバー側検証が必要です。
