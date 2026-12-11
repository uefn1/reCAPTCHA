# iframe埋め込み・認証後ロード

## 基本方針

保護したいHTML・画像・CSS・JavaScriptを最初のHTMLから参照しないでください。最初にBot Guardのiframeだけを生成し、計算完了通知を受け取った後で、保護コンテンツを取得・挿入します。

## 推奨コード

次の例では、認証計算が終わるまで `protected-content.html` を取得しません。メッセージ監視をiframe読み込み前に登録し、通知の取りこぼしを防ぎます。

```html
<div id="bot-guard"></div>
<p id="guard-status">確認中です…</p>
<main id="protected-content" hidden></main>
<script>
(async () => {
  const origin = "https://uefn1.github.io";
  const mount = document.getElementById("bot-guard");
  const status = document.getElementById("guard-status");
  const content = document.getElementById("protected-content");
  const frame = document.createElement("iframe");
  frame.title = "Bot Guard";
  frame.width = "302";
  frame.height = "86";
  frame.loading = "eager";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.style.cssText = "display:block;border:0;background:transparent;max-width:100%";

  let settled = false;
  const onMessage = async event => {
    if (event.origin !== origin || event.source !== frame.contentWindow) return;
    const data = event.data || {};
    if (data.type === "recaptcha-demo:resize") {
      frame.style.height = Math.max(60, Math.min(180, Number(data.height) || 86)) + "px";
      return;
    }
    if (data.type === "recaptcha-demo:failed") {
      status.textContent = "確認に失敗しました。再試行してください。";
      return;
    }
    if (data.type !== "recaptcha-demo:verified" || settled) return;
    settled = true;
    window.removeEventListener("message", onMessage);
    status.textContent = "確認完了。コンテンツを読み込んでいます…";
    try {
      // 成功通知を受け取るまで保護コンテンツへのリクエストは行わない
      const response = await fetch("/protected-content.html", {
        credentials: "same-origin", cache: "no-store"
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      content.innerHTML = await response.text();
      content.hidden = false;
      status.remove();
    } catch (error) {
      status.textContent = "コンテンツを読み込めませんでした。";
    }
  };
  window.addEventListener("message", onMessage);
  frame.src = origin + "/";
  mount.appendChild(frame);
})();
</script>
```

`/protected-content.html` は実際のサイトのURLに置き換えてください。相対URLの場合はサイトの配置パスに合わせてください。

## サンプル
`examples/gated-page.html` は、iframeの計算完了後にだけ `protected-content.html` を取得する実例です。

## 動作
- iframe内のwidget.jsが読み込まれると自動でPoWを開始。
- 親ページは成功通知を受け取るまで保護コンテンツをfetchしない。
- 高さ通知を受け取ってiframeの高さを調整。
- 計算失敗時はiframe内に再試行ボタンを表示。

## セキュリティ上の制約
これは通常のページ表示でコンテンツ取得を遅らせるクライアント側ゲートです。コンテンツURLが公開されていれば直接アクセスでき、成功イベントも偽造できます。機密データや重要操作の保護には使えません。実際のアクセス制御にはサーバー側での検証と認可が必要です。
