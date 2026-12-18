# 楽譜 to ミュージック（gakufu-to-music）

楽譜を音にして、ピアノの鍵盤で弾く場所を光らせる練習用 Web アプリです。
スマホのブラウザで使うことを想定しています。

## できること（今の段階）

- サンプル曲（きらきら星、よろこびの歌など）の楽譜を表示する
- ピアノの音で再生する
- 次に弾く音が鍵盤の上から落ちてくる（棒の下の端が鍵盤に届いたら弾く。棒の長さが音の長さ）
- 鳴っている音の鍵盤と楽譜の音符を光らせる
- 再生の速さを 25%〜150% に変える（ゆっくり練習用）
- 鍵盤は曲の音域に合わせて、画面の幅にちょうど収まる幅に自動で調整（縦横の向きを変えても自動で合わせ直す。再生中に鍵盤が左右に動くことはない）
- 鍵盤の幅は手動でも変えられる（「↔」で自動の幅に戻す）
- 鍵盤のすぐ上のボタンで、再生・停止と鍵盤の幅の調整ができる（横画面でも隠れない）
- ABC 記譜法で書いた楽譜を貼り付けて使う
- MusicXML ファイル（.musicxml / .xml / .mxl）を開いて使う

## 楽譜の写真から使うには

1. 楽譜読み取りアプリで写真を読み取り、MusicXML で書き出します。
   - パソコン：[Audiveris](https://github.com/Audiveris/audiveris)（無料）
   - スマホ：PlayScore 2、Sheet Music Scanner など（書き出しは有料機能のことが多いです）
2. このアプリの「📂 MusicXML ファイルを開く」でそのファイルを選びます。

ファイルの変換はブラウザの中だけで行い、外部には送りません。

## これから作るもの

- アプリの中で楽譜の写真を直接読み取る
- 右手と左手で光る色を分ける、片手だけ再生する、などの練習機能

## 使い方

1. このリポジトリの Settings → Pages で、Branch を `main`、フォルダを `/ (root)` にして保存します。
2. 数分後に表示される URL（`https://<ユーザー名>.github.io/gakufu-to-music/`）をスマホのブラウザで開きます。
3. 曲を選んで ▶ 再生 を押します。

## ファイル構成

| ファイル | 内容 |
|---|---|
| `index.html` | 画面の骨組み |
| `style.css` | 見た目 |
| `app.js` | 再生と鍵盤を光らせる処理 |
| `songs.js` | サンプル曲（ABC 記譜法） |
| `falling-notes.js` | 落ちてくるノーツの表示 |
| `musicxml.js` | MusicXML（.mxl の展開を含む）を ABC に変換する処理 |
| `vendor/abcjs-basic-min.js` | 楽譜の表示と再生に使うライブラリ [abcjs](https://github.com/paulrosen/abcjs)（MIT ライセンス） |
| `vendor/xml2abc.js` | MusicXML を ABC に変換するライブラリ [xml2abc-js](https://wim.vree.org/js/xml2abc-js_index.html)（Willem Vree 作、LGPL-3.0） |
| `vendor/jquery.min.js` | xml2abc が使うライブラリ [jQuery](https://jquery.com/)（MIT ライセンス） |

ピアノの音源は、再生するときにインターネットから読み込みます。
