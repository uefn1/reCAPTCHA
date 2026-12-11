# iframe埋め込み

ページを開くとウィジェットが自動で計算を開始します。訪問者によるチェックボックス操作は不要です。

```html
<iframe id="captchaFrame"
  src="https://uefn1.github.io/reCAPTCHA/"
  title="Bot check" width="302" height="86"
  loading="eager" referrerpolicy="strict-origin-when-cross-origin"
  style="display:block;border:0;background:transparent;max-width:100%;"></iframe>
<script>
const frame = document.getElementById("captchaFrame");
window.addEventListener("message", event => {
  if (event.origin !== "https://uefn1.github.io") return;
  if (event.source !== frame.contentWindow) return;
  if (event.data?.type === "recaptcha-demo:resize") {
    frame.style.height = Math.max(60, Math.min(180, Number(event.data.height) || 86)) + "px";
  }
  if (event.data?.type === "recaptcha-demo:verified") {
    // 表示上の完了通知。アクセス制御・認可には使用しない。
  }
});
</script>
```

## 動作
- iframe内のwidget.jsが読み込まれると自動でPoWを開始。
- 進捗・完了に応じて高さをpostMessageで通知し、親ページ側の例コードがiframe高さを調整。
- 計算失敗時は再試行ボタンを表示。
- 親ページからのリセット要求は `{ type: "recaptcha-demo:reset" }`。

## 信頼境界
postMessageはUI通知です。訪問者は自分のブラウザーから同じ通知を偽造できるため、親ページはこれをアクセス制御や重要操作の認可に使ってはいけません。バックエンドのない構成では認証を保証できません。
