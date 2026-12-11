# iframe埋め込み

```html
<iframe id="captchaFrame"
  src="https://uefn1.github.io/reCAPTCHA/"
  title="Bot check" width="302" height="70"
  loading="lazy" referrerpolicy="strict-origin-when-cross-origin"
  style="display:block;border:0;background:transparent;max-width:100%;"></iframe>
```

## 親ページでの通知受信

```js
const frame = document.getElementById("captchaFrame");
window.addEventListener("message", event => {
  if (event.origin !== "https://uefn1.github.io") return;
  if (event.source !== frame.contentWindow) return;
  if (event.data?.type === "recaptcha-demo:verified") {
    // 表示上の完了通知としてのみ扱う。認可判定には使用しない。
  }
});
```

リセット:

```js
frame.contentWindow.postMessage(
  { type: "recaptcha-demo:reset" },
  "https://uefn1.github.io"
);
```

進捗UIはチャレンジ開始後に縦方向へ展開します。全体を表示する場合はiframeの高さを約130pxにしてください。iframeの外枠は透明・borderなしです。

## 信頼境界
postMessageはUI通知です。訪問者は自分のブラウザーから同じ通知を偽造できるため、親ページはこれをアクセス制御や重要操作の認可に使ってはいけません。
