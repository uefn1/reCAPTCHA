# iframe埋め込み・全画面認証オーバーレイ

## 動作仕様
- 埋め込み先ページを開くと、画面全体を覆う固定オーバーレイを表示します。
- iframe内の中央パネルに認証段階、進捗率、経過時間、処理内容を表示します。
- メモリ初期化・メモリ演算・ハッシュ探索を段階別に更新します。探索処理は実測試行回数も表示します。
- 認証成功通知を受け取るとオーバーレイを閉じます。
- 3日間のCookieが読み取れた場合は計算をスキップします。
- iframe URLを単独で開いた場合は3日間のCookieを発行し、拒否画面を表示します。

## 埋め込み例
```html
<div id="bot-guard-overlay" style="position:fixed;inset:0;z-index:2147483647;background:rgba(10,15,26,.72)">
  <iframe title="Bot Guard" src="https://uefn1.github.io/reCAPTCHA/"
    style="display:block;width:100%;height:100%;min-height:100vh;border:0;background:transparent"></iframe>
</div>
<script>
addEventListener("message", event => {
  if (event.origin !== "https://uefn1.github.io") return;
  if (event.data?.type === "recaptcha-demo:verified") {
    document.getElementById("bot-guard-overlay")?.remove();
  }
});
</script>
```

## Cookieの制約
Cookieは `uefn1.github.io` のドメインに属します。第三者CookieをブロックするSafari等ではiframe内から読み取れない場合があり、その場合は計算が再実行されます。Cookieはクライアント側で操作でき、サーバー認証の代替にはなりません。
