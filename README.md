# BotGuard

BotGuard は GitHub Pages で配信する、iframe 埋め込み型の軽量な CAPTCHA 風ボット抑止ウィジェットです。

> **重要:** 判定はブラウザー内で完結します。成功通知は改ざん可能であり、サーバー認証・認可の代替にはなりません。

## 埋め込み

最短のコードは次の 2 行です。

```html
<div data-botguard></div>
<script src="https://uefn1.github.io/reCAPTCHA/assets/js/embed.js" defer></script>
```

表示設定、イベント通知、JavaScript API、直接 iframe を使う方法は [埋め込みガイド](docs/EMBEDDING.md) を参照してください。

## 設定

- テーマ: `light` / `dark` / `auto`
- 言語: `ja` / `en`
- サイズ: `compact` / `normal`
- 起動モード: `checkbox` / `challenge`

## 開発・テスト

Node.js 20 以降で実行します。外部パッケージは不要です。

```sh
node --test tests/unit/*.test.mjs
node --check assets/js/widget.js
node --check assets/js/embed.js
```

## プライバシーと制約

実行時に外部 API、CDN、解析、追跡サービスへ接続しません。チャレンジと採点処理は公開された JavaScript 内にあるため、回避・改変され得ます。重要な操作の保護には、サイト運営者自身のサーバー側検証が必要です。
