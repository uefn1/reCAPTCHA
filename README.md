# BotGuard

BotGuard は GitHub Pages で配信する、iframe 埋め込み型の軽量な CAPTCHA 風ボット抑止ウィジェットです。

> **重要:** 判定はブラウザー内で完結します。成功通知は改ざん可能であり、サーバー認証・認可の代替にはなりません。

## 埋め込み

```html
<iframe
  src="https://uefn1.github.io/reCAPTCHA/widget/?theme=auto&lang=ja&size=normal"
  title="BotGuard human verification"
  width="320"
  height="180"
  loading="lazy"
  referrerpolicy="strict-origin"
  sandbox="allow-scripts allow-same-origin"
></iframe>
```

親ページは iframe の `contentWindow` と `https://uefn1.github.io` の Origin を検証して `bg:verified` を受け取ってください。詳細は [docs/EMBEDDING.md](docs/EMBEDDING.md) を参照してください。

## 設定

- `theme=light|dark|auto`
- `lang=ja|en`
- `size=compact|normal`
- `mode=checkbox|challenge`

## 開発・テスト

Node.js 20 以降で実行します。外部パッケージは不要です。

```sh
node --test tests/unit/*.test.mjs
node --check assets/js/widget.js
```

## プライバシーと制約

実行時に外部 API、CDN、解析、追跡サービスへ接続しません。チャレンジと採点処理は公開された JavaScript 内にあるため、回避・改変され得ます。重要な操作の保護には、サイト運営者自身のサーバー側検証が必要です。
