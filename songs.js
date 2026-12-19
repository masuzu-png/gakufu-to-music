// サンプル曲（すべて著作権の切れた曲です。作曲者が亡くなって 70 年以上たった曲や、作者不明の民謡など）。
// コード名（"C" など）をつけた曲は、ウクレレ表示でそのコードを使います。
// ABC 記譜法で書いています: https://abcnotation.com/
// V:1 が右手、V:2 が左手です。
const SONGS = [
  {
    title: "きらきら星",
    abc: `X:1
T:きらきら星
M:4/4
L:1/4
Q:1/4=90
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] C C G G | A A G2 | F F E E | D D C2 |
[V:2] C,2 E,2 | F,2 E,2 | D,2 C,2 | G,,2 C,2 |
[V:1] G G F F | E E D2 | G G F F | E E D2 |
[V:2] E,2 D,2 | C,2 G,,2 | E,2 D,2 | C,2 G,,2 |
[V:1] C C G G | A A G2 | F F E E | D D C2 |]
[V:2] C,2 E,2 | F,2 E,2 | D,2 C,2 | G,,2 C,2 |]
`,
  },
  {
    title: "よろこびの歌（ベートーヴェン）",
    abc: `X:2
T:よろこびの歌
C:L. v. Beethoven
M:4/4
L:1/4
Q:1/4=100
K:C
E E F G | G F E D | C C D E | E3/2 D/ D2 |
E E F G | G F E D | C C D E | D3/2 C/ C2 |]
`,
  },
  {
    title: "ドレミの練習（右手だけ）",
    abc: `X:3
T:ドレミの練習
M:4/4
L:1/4
Q:1/4=80
K:C
C D E F | G A B c | c B A G | F E D C |]
`,
  },
  {
    title: "メリーさんのひつじ（アメリカ民謡）",
    abc: `X:11
T:メリーさんのひつじ
C:アメリカ民謡
M:4/4
L:1/4
Q:1/4=100
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "C"E D C D | E E E2 | "G"D D D2 | "C"E G G2 |
[V:2] C,2 G,,2 | C,2 C,2 | G,,2 G,,2 | C,2 C,2 |
[V:1] "C"E D C D | E E E E | "G"D D E D | "C"C4 |]
[V:2] C,2 G,,2 | C,2 C,2 | G,,2 G,,2 | C,4 |]
`,
  },
  {
    title: "かえるの合唱（ドイツ民謡）",
    abc: `X:12
T:かえるの合唱
C:ドイツ民謡
M:4/4
L:1/4
Q:1/4=100
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "C"C D E F | E D C2 | E F G A | G F E2 |
[V:2] C,2 G,,2 | C,2 C,2 | C,2 E,2 | C,2 C,2 |
[V:1] "C"C z C z | C z C z | C/C/D/D/ E/E/F/F/ | "G"E D "C"C2 |]
[V:2] C,2 G,,2 | C,2 G,,2 | C,2 C,2 | G,,2 C,2 |]
`,
  },
  {
    title: "ちょうちょう（ドイツ民謡）",
    abc: `X:13
T:ちょうちょう
C:ドイツ民謡
M:4/4
L:1/4
Q:1/4=100
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "C"G E E2 | "G"F D D2 | "C"C D E F | G G G2 |
[V:2] C,2 E,2 | G,,2 B,,2 | C,2 E,2 | C,2 E,2 |
[V:1] "C"G E E2 | "G"F D D2 | "C"C E G G | E E E2 |
[V:2] C,2 E,2 | G,,2 B,,2 | C,2 E,2 | C,2 C,2 |
[V:1] "G"D D D D | D E F2 | "C"E E E E | E F G2 |
[V:2] G,,2 B,,2 | G,,2 B,,2 | C,2 E,2 | C,2 E,2 |
[V:1] "C"G E E2 | "G"F D D2 | "C"C E G G | C4 |]
[V:2] C,2 E,2 | G,,2 B,,2 | C,2 E,2 | C,4 |]
`,
  },
  {
    title: "ロンドン橋（イギリス民謡）",
    abc: `X:14
T:ロンドン橋
C:イギリス民謡
M:4/4
L:1/4
Q:1/4=100
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "C"G3/2 A/ G F | E F G2 | "G"D E F2 | "C"E F G2 |
[V:2] C,2 G,,2 | C,2 E,2 | G,,2 B,,2 | C,2 E,2 |
[V:1] "C"G3/2 A/ G F | E F G2 | "G"D2 G2 | "C"E2 C2 |]
[V:2] C,2 G,,2 | C,2 E,2 | G,,2 G,,2 | C,4 |]
`,
  },
  {
    title: "聖者の行進（アメリカ民謡）",
    abc: `X:15
T:聖者の行進
C:アメリカ民謡
M:4/4
L:1/4
Q:1/4=120
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "C"z C E F | G4 | z C E F | G4 |
[V:2] C,2 G,,2 | C,2 G,,2 | C,2 G,,2 | C,2 G,,2 |
[V:1] "C"z C E F | G2 E2 | C2 E2 | "G7"D4 |
[V:2] C,2 G,,2 | C,2 G,,2 | C,2 E,2 | G,,2 D,2 |
[V:1] "C"z E E D | "C7"C3 E | "F"G2 G2 | F4 |
[V:2] C,2 G,,2 | C,2 B,,2 | F,,2 C,2 | F,,2 A,,2 |
[V:1] "C"z E F G | E2 C2 | "G7"D2 D2 | "C"C4 |]
[V:2] C,2 G,,2 | C,2 E,2 | G,,2 D,2 | C,4 |]
`,
  },
  {
    title: "ジングルベル（ピアポント）",
    abc: `X:16
T:ジングルベル
C:J. ピアポント
M:4/4
L:1/4
Q:1/4=120
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "C"E E E2 | E E E2 | E G C3/2 D/ | E4 |
[V:2] C,2 G,,2 | C,2 G,,2 | C,2 G,,2 | C,2 E,2 |
[V:1] "F"F F F3/2 F/ | "C"F E E E/E/ | "D7"E D D E | "G7"D2 G2 |
[V:2] F,,2 C,2 | C,2 G,,2 | D,2 A,,2 | G,,2 D,2 |
[V:1] "C"E E E2 | E E E2 | E G C3/2 D/ | E4 |
[V:2] C,2 G,,2 | C,2 G,,2 | C,2 G,,2 | C,2 E,2 |
[V:1] "F"F F F F | "C"F E E E/E/ | "G7"G G F D | "C"C4 |]
[V:2] F,,2 C,2 | C,2 G,,2 | G,,2 D,2 | C,4 |]
`,
  },
  {
    title: "きよしこの夜（グルーバー）",
    abc: `X:17
T:きよしこの夜
C:F. グルーバー
M:6/8
L:1/8
Q:3/8=50
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "C"G3/2 A/ G E3 | G3/2 A/ G E3 | "G7"d2 d B3 | "C"c2 c G3 |
[V:2] C,6 | C,6 | G,,6 | C,6 |
[V:1] "F"A2 A c3/2 B/ A | "C"G3/2 A/ G E3 | "F"A2 A c3/2 B/ A | "C"G3/2 A/ G E3 |
[V:2] F,,6 | C,6 | F,,6 | C,6 |
[V:1] "G7"d2 d f3/2 d/ B | "C"c6 | e6 | c3/2 G/ E "G7"G3/2 F/ D | "C"C6 |]
[V:2] G,,6 | C,6 | C,6 | C,3 G,,3 | C,6 |]
`,
  },
  {
    title: "アメイジング・グレイス（賛美歌）",
    abc: `X:18
T:アメイジング・グレイス
C:賛美歌
M:3/4
L:1/4
Q:1/4=80
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] z2 G | "C"c2 e/c/ | e2 d | "F"c2 A | "C"G2 G |
[V:2] z3 | C,3 | C,3 | F,,3 | C,3 |
[V:1] "C"c2 e/c/ | e2 d/e/ | "G"g3- | g2 e |
[V:2] C,3 | C,3 | G,,3 | G,,3 |
[V:1] "C"g2 e/c/ | e2 d | "F"c2 A | "C"G2 G |
[V:2] C,3 | C,3 | F,,3 | C,3 |
[V:1] "C"c2 e/c/ | "G"e2 d | "C"c3 |]
[V:2] C,3 | G,,3 | C,3 |]
`,
  },
  {
    title: "ハッピーバースデー（ヒル姉妹）ウクレレ向き",
    abc: `X:19
T:ハッピーバースデー
C:M. ヒル
M:3/4
L:1/8
Q:1/4=100
K:G
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] D3/2D/ | "G"E2 D2 G2 | "D7"F4 D3/2D/ | E2 D2 A2 | "G"G4 D3/2D/ |
[V:2] z2 | G,,6 | D,,6 | D,,6 | G,,6 |
[V:1] "G"d2 B2 G2 | "C"F2 E2 c3/2c/ | "G"B2 G2 "D7"A2 | "G"G4 |]
[V:2] G,,6 | C,,6 | G,,4 D,,2 | G,,4 |]
`,
  },
];
