# BotGuard 埋め込みガイド

BotGuard は GitHub Pages で配信する iframe 型の CAPTCHA 風ウィジェットです。Google reCAPTCHA に近い `g-recaptcha` のマークアップと `grecaptcha` API を提供します。外部サービス・CDN・API は使用しません。

## 標準的な埋め込み方

HTML にウィジェット要素を配置し、API スクリプトを読み込みます。

```html
<div
  class="g-recaptcha"
  data-sitekey="YOUR_PUBLIC_SITE_KEY"
  data-callback="onCaptchaVerified"
  data-expired-callback="onCaptchaExpired"
  data-theme="light"
></div>

<script
  src="https://uefn1.github.io/reCAPTCHA/api.js"
  async
  defer
></script>

<script>
  function onCaptchaVerified(response) {
    console.log("BotGuard verified:", response);
  }

  function onCaptchaExpired() {
    console.log("BotGuard verification expired");
  }
</script>
```

`data-sitekey` は埋め込み設定を識別するための公開文字列です。外部サービスに登録したり、秘密鍵を配置したりする必要はありません。現在の静的版ではサーバー署名済みトークンを発行しません。

## ウィジェットの表示

通常時はコンパクトなチェックボックス型 UI を表示します。チェックすると青いヘッダーと 3×3 の画像選択パネルが開きます。画像はすべてリポジトリ内の SVG で、外部 CDN や画像 API は使用しません。

## オプション

| 属性 | 値 | 既定値 |
|---|---|---|
| `data-sitekey` | 任意の公開識別文字列 | なし |
| `data-theme` | `light` / `dark` / `auto` | `auto` |
| `data-size` | `normal` / `compact` | `normal` |
| `data-lang` | `ja` / `en` | `ja` |
| `data-mode` | `checkbox` / `challenge` | `checkbox` |
| `data-tabindex` | 整数 | `0` |
| `data-callback` | 成功時に呼び出す関数名 | なし |
| `data-expired-callback` | 期限切れ時の関数名 | なし |
| `data-error-callback` | エラー時の関数名 | なし |

複数の `.g-recaptcha` 要素を同じページに配置できます。API スクリプトは 1 回だけ読み込んでください。

## JavaScript API

`grecaptcha` の基本 API を利用できます。

```js
// 明示的な描画
const widgetId = grecaptcha.render("captcha-box", {
  sitekey: "YOUR_PUBLIC_SITE_KEY",
  theme: "dark",
  callback: onCaptchaVerified
});

// 現在の応答値を取得
const response = grecaptcha.getResponse(widgetId);

// ウィジェットをリセット
grecaptcha.reset(widgetId);

// API 初期化後に実行
grecaptcha.ready(() => {
  console.log("BotGuard API ready");
});
```

自動描画を使う場合は `grecaptcha.render()` を呼ぶ必要はありません。

## セキュリティ上の制約

これは埋め込み API と表示体験を reCAPTCHA 風にした独立実装であり、Google reCAPTCHA ではありません。判定はブラウザー内で完結し、`getResponse()` が返す値もクライアント側で生成されます。偽造可能なため、ログイン・決済・権限付与などをこの値だけで許可しないでください。強い検証にはサイト運営者側のサーバー処理が必要です。
