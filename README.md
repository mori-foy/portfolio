# Portfolio

森川実南のポートフォリオサイトです。企画・UXリサーチ・プロトタイピングの制作事例をまとめています。

**サイトを見る → https://morifoy.com**

## デザイン

白と水色を基調に、未来の街の風景とドット表現を組み合わせています。

- **街の背景** — 街の画像をWebGL(GLSL)で描画。ディザ・光のにじみ・色ズレをかけて、ドット絵のような質感にしています。背景は画面に固定され、その上をコンテンツがスクロールします
- **降ってくるドット** — 空から一粒ずつ、色のついたドットが落ちてきます
- **見出しと線** — 見出しはほんのり発光、進捗バーや区切り線は点線にして、ドット表現とそろえています
- **写真・作品画像は加工なし** — 成果物の見え方が変わらないよう、ドット表現はかけていません

## 構成

- **01 About** — プロフィール、スキル、経歴、Q&A
- **02 Projects** — 制作事例(カードから各作品の詳細ページへ)
- **03 Contact** — メール、SNSリンク

## ファイル構成

```
index.html           トップページ(About / Projects / Contact)
tags.html            タグ別のプロジェクト一覧(カードの data-tags から自動生成)
works/               各プロジェクトの詳細ページ
  uchinoko.html        うちの子製作所
  oogirinow.html       大喜利なう。
  kakumitsu.html       カクミツ
  chuboworker.html     チューボーワーカー
  senryu.html          川柳なう。
  research-ui.html     Object-first or Task-first?(論文: Journal of the Science of Design)
  ojiblade.html        おじブレード
  tcusmart.html        TCU smart
  tekurun.html         テクルン
  wordwolf.html        ゲームで企業文化を可視化
  maze.html            ゴールを目指せ!
css/style.css        全ページ共通スタイル
css/pixel.css        ドット表現(style.css に重ねるレイヤー)
js/main.js           WebGL背景、スクロール演出、インタラクション
assets/              画像・動画素材
```

## 使用技術

HTML / CSS / JavaScript / WebGL(GLSL)。フレームワークやビルドツールは使っていません。

## ローカルでの確認

ビルドは不要です。フォルダ内で簡易サーバーを起動し、ブラウザで http://localhost:8000 を開きます。

```
python -m http.server 8000
```
