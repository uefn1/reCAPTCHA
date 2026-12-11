# iframe 埋め込み仕様

## 1. 基本方針
導入サイトは PoW UI を iframe で表示する。iframe は GitHub Pages 上の静的アセットを読み込み、challenge 発行・proof 検証のみを導入サイト自身のバックエンドへ送る。

## 2. 埋め込み例

```html
<iframe
  src="https://uefn1.github.io/reCAPTCHA/widget/"
  title="Proof of Work verification"
  width="302"
  height="68"
  loading="lazy"
  referrerpolicy="strict-origin"
  sandbox="allow-scripts allow-same-origin"
  style="display:block;width:302px;max-width:100%;height:68px;border:0;background:transparent;overflow:hidden"
></iframe>
```

導入サイトは自身のバックエンド URL と公開 site_id を初期化メッセージで渡す。秘密鍵・API secret は iframe URL、HTML、JavaScript に含めない。

## 3. 親ページの責務
- iframe の width を親レイアウトで決定する。
- iframe の高さのみを子からの resize メッセージに応じて変更する。
- message event の origin と source を検証する。
- verified 通知を UI 表示に使用しても、保護対象操作の認可には使用しない。
- 実際の保護 API へ verification_token を送信し、サーバー側で検証する。

## 4. メッセージ契約

すべてのメッセージは次の共通フィールドを持つ。

```json
{
  "protocol": "BGPOW1",
  "instance_id": "unique-instance",
  "type": "bg:progress",
  "payload": {}
}
```

親 → iframe:
- `bg:init`: `api_base`、`site_id`、`purpose`、locale、theme を渡す。
- `bg:reset`: 新しい challenge を取得する。
- `bg:cancel`: 現在の Worker を停止する。

iframe → 親:
- `bg:ready`
- `bg:progress`: percent / elapsed_ms
- `bg:verified`: verification_token / expires_at
- `bg:failed`: error_code
- `bg:error`: error_code
- `bg:resize`: height

verification_token は親ページのメモリ上だけで保持し、URL や localStorage に保存しない。導入サイトの脅威モデルに応じて postMessage でトークンを返さず、親ページからバックエンドへ直接状態照会する構成も選択できる。

## 5. Origin 制御
- iframe は親 origin を明示的に allowlist として受け取る。referrer からの推測だけに依存しない。
- `postMessage` の targetOrigin は完全一致の origin を指定し、`*` を使用しない。
- 親は `event.origin` と `event.source === iframe.contentWindow` を両方確認する。
- 子は `event.source === window.parent` と許可親 origin を確認する。
- CORS allowlist と postMessage allowlist は別々に設定・検証する。
- sandbox 属性を変更する場合はセキュリティレビューを行う。

## 6. サイズ・外観
- 幅は初期 302px、最大 100%。親の CSS に従う。
- 高さは初期 68px。計算中・エラー表示時のみ必要な高さへ拡張する。
- iframe border は 0、背景 transparent。
- iframe 内部の root/body も透明。内部カードの枠線・影も最小化する。
- 親ページ側で iframe に outline や box-shadow を付与しない。
- 320px 未満の画面でも横スクロールを作らない。

## 7. API 接続
`api_base` は導入サイト自身の HTTPS endpoint。少なくとも `POST /pow/challenge` と `POST /pow/verify` を実装する。GitHub Pages はこの API を提供しない。

## 8. アクセシビリティと障害
計算開始・進捗・完了・失敗をスクリーンリーダーへ通知する。計算のキャンセルと再試行を提供する。Worker や Web Crypto が使えない場合、無限待機せずエラーを返す。
