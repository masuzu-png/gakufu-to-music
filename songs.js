// サンプル曲（どちらも著作権の切れた曲です）。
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
];
