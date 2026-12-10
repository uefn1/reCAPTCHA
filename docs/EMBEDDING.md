# BotGuard 埋め込みガイド

## iframe

```html
<iframe
  id="botguard-frame"
  src="https://uefn1.github.io/reCAPTCHA/widget/?theme=auto&lang=ja&size=normal"
  title="BotGuard human verification"
  width="340"
  height="220"
  loading="lazy"
  referrerpolicy="strict-origin"
  sandbox="allow-scripts allow-same-origin"
></iframe>
```

クエリ設定は `theme=light|dark|auto`、`lang=ja|en`、`size=compact|normal`、`mode=checkbox|challenge` です。

## 親ページ側の通知受信

```html
<script>
const frame = document.getElementById("botguard-frame");
const widgetOrigin = "https://uefn1.github.io";

window.addEventListener("message", (event) => {
  if (event.source !== frame.contentWindow) return;
  if (event.origin !== widgetOrigin) return;
  const message = event.data;
  if (!message || typeof message.type !== "string") return;

  switch (message.type) {
    case "bg:ready":
      console.log("BotGuard ready", message.version);
      break;
    case "bg:verified":
      // UI上の確認完了通知。サーバーが検証した証明ではありません。
      console.log("Locally verified", message.timestamp);
      break;
    case "bg:failed":
    case "bg:expired":
    case "bg:error":
      console.log("BotGuard status:", message.type);
      break;
  }
});
</script>
```

## 親ページからの操作

親ページから送る場合も Origin を固定します。

```js
frame.contentWindow.postMessage(
  { type: "bg:reset" },
  "https://uefn1.github.io"
);
```

初期設定を送る例:

```js
frame.contentWindow.postMessage({
  type: "bg:init",
  theme: "dark",
  lang: "ja",
  size: "normal"
}, "https://uefn1.github.io");
```

## メッセージ一覧

| 方向 | type | 説明 |
|---|---|---|
| iframe → 親 | bg:ready | 初期化完了 |
| iframe → 親 | bg:verified | ローカル判定成功 |
| iframe → 親 | bg:failed | 判定失敗 |
| iframe → 親 | bg:expired | 有効期限切れ |
| 親 → iframe | bg:init | 表示設定 |
| 親 → iframe | bg:reset | 状態リセット |
| 親 → iframe | bg:resize | サイズ再計算 |

iframe は `document.referrer` から得た親 Origin のみへ通知し、受信時も `event.source` と Origin を確認します。Referrer が得られない場合はメッセージ送信を行いません。

## セキュリティ上の注意

`bg:verified` と `verificationId` はクライアント内で生成される通知情報です。署名済みトークンではなく、開発者ツール等で偽造できます。決済、ログイン、権限変更、機密情報の取得などをこの通知だけで許可しないでください。
