# iframe埋め込み・全画面認証オーバーレイ

## 動作仕様
- iframe URLを単独で開いた場合、3日間有効な `bg_direct_block` Cookieを発行し、直接アクセスを拒否します。
- 他サイトのiframe内ではCookieを確認し、存在すれば計算を実行せず成功通知を返します。
- Cookieがなければiframe読み込み時に自動で計算します。
- 親ページ側は画面全体を覆う固定オーバーレイを表示し、成功通知後にオーバーレイを閉じます。
- 計算失敗時はオーバーレイ内に再試行UIを表示します。

## 埋め込みコード

```html
<div id="protected-content" hidden></div>
<div id="bot-guard-overlay" style="position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.55);display:grid;place-items:center">
  <iframe id="bot-guard-frame" title="Bot Guard" src="https://uefn1.github.io/reCAPTCHA/"
    allow="cross-origin-isolated" style="width:100%;height:100%;border:0;background:transparent"></iframe>
</div>
<script>
(() => {
  const origin = "https://uefn1.github.io";
  const frame = document.getElementById("bot-guard-frame");
  const overlay = document.getElementById("bot-guard-overlay");
  const content = document.getElementById("protected-content");
  let finished = false;
  addEventListener("message", async event => {
    if (event.origin !== origin || event.source !== frame.contentWindow) return;
    const data = event.data || {};
    if (data.type === "recaptcha-demo:failed") return;
    if (data.type !== "recaptcha-demo:verified" || finished) return;
    finished = true;
    overlay.remove();
    // 認証後に必要なコンテンツを表示する場合はここで読み込む
    content.hidden = false;
  });
})();
</script>
```

## Cookieの注意点
Cookieは `SameSite=None; Secure; Path=/; Max-Age=259200` で設定します。ただしCookieは `uefn1.github.io` のドメインに属します。第三者CookieをブロックするSafari等では、他サイトに埋め込まれたiframeからCookieを読み取れない場合があります。その場合はCookieが存在していても計算が実行されます。また、Cookieはブラウザ側で削除・偽造できるため、アクセス制御のセキュリティ保証にはなりません。

## 制約
GitHub Pagesのみのクライアント実装です。直接アクセス拒否は画面上の制御であり、URL自体をサーバー側で拒否するものではありません。
