# iframe 埋め込み仕様（バックエンド不要）

## 埋め込み例

```html
<iframe
  src="https://uefn1.github.io/reCAPTCHA/widget/"
  title="Proof of Work"
  width="302"
  height="68"
  loading="lazy"
  referrerpolicy="strict-origin"
  sandbox="allow-scripts allow-same-origin"
  style="display:block;width:302px;max-width:100%;height:68px;border:0;background:transparent;overflow:hidden"
></iframe>
```

## 動作
- iframe内でsalt・nonceを生成する。
- ローカル同梱WASMとWeb WorkerでPoWを実行する。
- バックエンドAPIへの通信は行わない。
- 完了状態をpostMessageで親ページに通知する。

## 親ページ
親ページはoriginとiframe.contentWindowを検証する。iframeの高さ通知のみ反映し、幅は親側で制御する。メッセージはUI表示やフォーム上の補助的なUXに使用する。

**親ページが受け取る成功通知は認証証明ではない。** 同じ利用者が親ページのJavaScriptやiframe通信を改変できるため、保護対象サーバーの認可に使用しない。

## 外観
幅302px以下、初期高さ68px、背景透明、border 0。計算中のみ高さを拡張する。モバイルでは親領域に合わせて縮小する。
