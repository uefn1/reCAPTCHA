# BotGuard 埋め込みガイド

BotGuard は GitHub Pages から配信する iframe ウィジェットです。埋め込み用スクリプトも同じリポジトリでホストするため、外部 API・CDN・サービスは不要です。

## 最短の埋め込み

HTML にコンテナを置き、最後にスクリプトを 1 つ読み込むだけです。

```html
<div data-botguard></div>
<script
  src="https://uefn1.github.io/reCAPTCHA/assets/js/embed.js"
  defer
></script>
```

複数設置する場合も、コンテナを増やすだけです。スクリプトはページ内で 1 回だけ読み込んでください。

## 表示オプション

コンテナの `data-*` 属性で指定できます。

```html
<div
  data-botguard
  data-theme="auto"
  data-lang="ja"
  data-size="normal"
  data-mode="checkbox"
></div>
<script src="https://uefn1.github.io/reCAPTCHA/assets/js/embed.js" defer></script>
```

| 属性 | 使用可能な値 | 既定値 |
|---|---|---|
| `data-theme` | `light`, `dark`, `auto` | `auto` |
| `data-lang` | `ja`, `en` | `ja` |
| `data-size` | `compact`, `normal` | `normal` |
| `data-mode` | `checkbox`, `challenge` | `checkbox` |

## 結果イベント

コンテナ要素でイベントを受け取れます。

```html
<div id="verification" data-botguard></div>
<script src="https://uefn1.github.io/reCAPTCHA/assets/js/embed.js" defer></script>
<script>
  const widget = document.querySelector("#verification");

  widget.addEventListener("botguard:verified", (event) => {
    console.log("確認完了", event.detail);
  });

  widget.addEventListener("botguard:failed", (event) => {
    console.log("確認失敗", event.detail);
  });

  widget.addEventListener("botguard:expired", () => {
    console.log("確認期限切れ");
  });
</script>
```

利用可能なイベントは `botguard:ready`、`botguard:verified`、`botguard:failed`、`botguard:expired`、`botguard:error` です。チャレンジ表示時には iframe の高さを自動調整します。

## JavaScript API

埋め込み後、コンテナに追加される API からリセットや設定変更ができます。

```js
const widget = document.querySelector("[data-botguard]");

widget.botguard.reset();

widget.botguard.setOptions({
  theme: "dark",
  lang: "ja",
  size: "compact"
});
```

## iframe を直接使う場合

スクリプトを使わず iframe を直接配置することもできます。

```html
<iframe
  src="https://uefn1.github.io/reCAPTCHA/widget/?theme=auto&lang=ja&size=normal"
  title="BotGuard human verification"
  width="340"
  height="104"
  loading="lazy"
  referrerpolicy="strict-origin"
  sandbox="allow-scripts allow-same-origin"
></iframe>
```

直接 iframe を使う場合は、親ページで `event.source` と `event.origin` を検証し、`bg:resize` を処理して高さを調整してください。

## セキュリティ上の注意

BotGuard の判定はブラウザー内で完結します。`botguard:verified` / `bg:verified` は UI 上の確認完了通知であり、署名付き証明やサーバー検証結果ではありません。利用者が改ざんできるため、ログイン・決済・権限付与などの保護をこの通知だけに依存しないでください。
