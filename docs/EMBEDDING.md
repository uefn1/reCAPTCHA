# BotGuard 埋め込みガイド

BotGuard は GitHub Pages で配信する独立した iframe 型ウィジェットです。外部サービス・CDN・外部 API は使用しません。Google reCAPTCHA ではありません。

## 1. 最小の埋め込みコード

次のコードを表示したい場所へ配置します。API スクリプトはページ内で一度だけ読み込んでください。

```html
<div
  class="g-recaptcha"
  data-theme="light"
  data-lang="ja"
  data-size="compact"
  data-callback="onBotGuardVerified"
  data-expired-callback="onBotGuardExpired"
></div>

<script>
  function onBotGuardVerified(response) {
    console.log("BotGuard local check completed:", response);
  }
  function onBotGuardExpired() {
    console.log("BotGuard check expired");
  }
</script>
<script src="https://uefn1.github.io/reCAPTCHA/api.js" async defer></script>
```

API は自動的に iframe を生成します。手動で iframe を追加したり、高さを指定したりする必要はありません。

## 2. iframe のサイズ設計

- 幅は親コンテナが管理し、最大 302px・親幅に合わせて縮小します。
- 初期表示は compact サイズ（高さ約 62〜64px）で、外周の黒枠・影を表示しません。
- 高さは BotGuard が実測して自動変更します。
- 通常時は低いチェック UI、チャレンジ時は下方向へ伸びます。
- iframe の幅を子 iframe から変更しません。
- 親ページで iframe に固定の高さを指定しないでください。

親ページで独自レイアウトを使う場合は、コンテナの幅だけを指定できます。

```html
<div class="captcha-column">
  <div class="g-recaptcha" data-theme="auto" data-lang="ja"></div>
</div>
<style>
  .captcha-column {
    width: 100%;
    max-width: 302px;
  }
</style>
<script src="https://uefn1.github.io/reCAPTCHA/api.js" async defer></script>
```

## 3. オプション

| 属性 | 設定値 | 既定値 |
|---|---|---|
| `data-theme` | `light` / `dark` / `auto` | `auto` |
| `data-lang` | `ja` / `en` | `ja` |
| `data-size` | `normal`（標準） / `compact`（省スペース） / `compact` | `normal` |
| `data-mode` | `checkbox` / `challenge` | `checkbox` |
| `data-sitekey` | 任意の公開識別子 | なし |
| `data-tabindex` | 整数 | `0` |
| `data-callback` | 成功時関数名 | なし |
| `data-expired-callback` | 期限切れ関数名 | なし |
| `data-error-callback` | エラー関数名 | なし |

`data-sitekey` は公開識別子であり、秘密鍵ではありません。設定しなくても動作します。

## 4. JavaScript API

```js
grecaptcha.ready(() => {
  const widgetId = grecaptcha.render("captcha-box", {
    theme: "dark",
    lang: "ja",
    callback: onBotGuardVerified
  });

  // 応答 ID を取得（クライアント側の値）
  const response = grecaptcha.getResponse(widgetId);

  // ウィジェットを初期状態へ戻す
  grecaptcha.reset(widgetId);
});
```

自動描画を使用する場合は、`.g-recaptcha` 要素を配置するだけでよく、明示的な `render()` は不要です。自動描画と明示描画を同じ要素に重ねて実行しないでください。

## 5. 複数設置

同じページに複数の `.g-recaptcha` 要素を置けます。API スクリプトは一度だけ読み込みます。各 iframe は独立した widget ID と状態を持ちます。

## 6. セキュリティ上の制約

BotGuard はクライアント内でチャレンジ生成・採点を行います。成功時に返す値はブラウザー内で生成された識別子であり、署名済みトークンでもサーバー検証済み証明でもありません。開発者ツールや自動化で偽造できます。

ログイン、決済、権限付与、機密データ取得などの保護に、この応答値だけを使用しないでください。強制的なアクセス制御が必要な場合は、サイト運営者自身のサーバーで検証する必要があります。

## 7. トラブルシューティング

- **何も表示されない:** Pages の公開状態と `api.js` URL を確認してください。
- **高さが切れる:** iframe に固定の `height` を設定していないか確認してください。親サイトの CSP が iframe / script を禁止していないかも確認してください。
- **幅がはみ出す:** 親コンテナに `width:100%; max-width:302px` を設定してください。
- **callback が呼ばれない:** 関数を API 読み込み前にグローバル関数として定義し、ブラウザーのコンソールでエラーを確認してください。
- **メッセージ連携が動作しない:** iframe の `referrerpolicy` を `no-referrer` に変更しないでください。BotGuard は送信元 Origin を検証します。
