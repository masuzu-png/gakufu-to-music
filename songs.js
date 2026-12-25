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
  {
    title: "【クラシック】トルコ行進曲（モーツァルト）冒頭",
    abc: `X:20
T:トルコ行進曲（ピアノ・ソナタ K.331 第3楽章より）
C:W. A. Mozart
M:2/4
L:1/16
Q:1/4=100
K:Am
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] B A ^G A | c2 z2 d c B c | e2 z2 f e ^d e | b a ^g a b a ^g a |
[V:2] z4 | A,2 [CE]2 [CE]2 [CE]2 | A,2 [CE]2 [CE]2 [CE]2 | A,2 [CE]2 A,2 [CE]2 |
[V:1] c'4 a2 c'2 | {ga}b2 [^fa]2 [eg]2 [^fa]2 | {ga}b2 [^fa]2 [eg]2 [^fa]2 | {ga}b2 [^fa]2 [eg]2 [^d^f]2 |
[V:2] A,2 [CE]2 [CE]2 [CE]2 | E,2 [B,E]2 [B,E]2 [B,E]2 | E,2 [B,E]2 [B,E]2 [B,E]2 | E,2 [B,E]2 B,,2 B,2 |
[V:1] e4 [ce]2 [df]2 | [eg]2 [eg]2 a g f e | [Bd]2 G2 [ce]2 [df]2 | [eg]2 [eg]2 a g f e |
[V:2] E,4 z4 | C,2 C2 E,2 E2 | G,4 z4 | C,2 C2 E,2 E2 |
[V:1] [Bd]4 [Ac]2 [Bd]2 | [ce]2 [ce]2 f e d c | [^GB]2 E2 [Ac]2 [Bd]2 | [ce]2 [ce]2 f e d c |
[V:2] G,4 z4 | A,,2 A,2 C,2 C2 | E,4 z4 | A,,2 A,2 C,2 C2 |
[V:1] [^GB]4 B A ^G A | c2 z2 d c B c | e2 z2 f e ^d e | b a ^g a b a ^g a |
[V:2] E,4 z4 | A,2 [CE]2 [CE]2 [CE]2 | A,2 [CE]2 [CE]2 [CE]2 | A,2 [CE]2 A,2 [CE]2 |
[V:1] c'4 a2 b2 | c'2 b2 a2 ^g2 | a2 e2 f2 d2 | c4 B3 A/ B/ |
[V:2] F,2 [A,^D]2 [A,^D]2 [A,^D]2 | E,2 [A,E]2 D,2 [F,B,]2 | C,2 [E,A,]2 D,2 [F,B,]2 | [E,A,]2 [E,A,]2 [E,^G,]2 [E,^G,]2 |
[V:1] A4 z4 |]
[V:2] [A,,A,]4 z4 |]
`,
  },
  {
    title: "【クラシック】エリーゼのために（ベートーヴェン）",
    abc: `X:21
T:エリーゼのために
C:L. v. Beethoven
M:3/8
L:1/16
Q:1/8=120
K:Am
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] e ^d | e ^d e B =d c | A2 z C E A | B2 z E ^G B |
[V:2] z2 | z6 | A,, E, A, z3 | E,, E, ^G, z3 |
[V:1] c2 z E e ^d | e ^d e B =d c | A2 z C E A | B2 z E c B |
[V:2] A,, E, A, z3 | z6 | A,, E, A, z3 | E,, E, ^G, z3 |
[V:1] A2 z B c d | e3 G f e | d3 F e d | c3 E d c |
[V:2] A,, E, A, z3 | C, G, C z3 | G,, G, B, z3 | A,, E, A, z3 |
[V:1] B2 z E e z | e e e' ^d e ^d | e ^d e ^d e ^d | e ^d e B =d c |
[V:2] E,, E, E z2 E | z6 | z6 | z6 |
[V:1] A2 z C E A | B2 z E ^G B | c2 z E e ^d | e ^d e B =d c |
[V:2] A,, E, A, z3 | E,, E, ^G, z3 | A,, E, A, z3 | z6 |
[V:1] A2 z C E A | B2 z E c B | A4 z2 |]
[V:2] A,, E, A, z3 | E,, E, ^G, z3 | A,, E, A,2 z2 |]
`,
  },
  {
    title: "【クラシック】メヌエット ト長調（ペツォールト）",
    abc: `X:22
T:メヌエット ト長調（BWV Anh.114）
C:Ch. Petzold
M:3/4
L:1/8
Q:1/4=100
K:G
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] d2 G A B c | d2 G2 G2 | e2 c d e f | g2 G2 G2 |
[V:2] [G,B,D]4 A,2 | B,6 | C6 | B,6 |
[V:1] c2 d c B A | B2 c B A G | F2 G A B G | {B}A6 |
[V:2] A,6 | G,6 | D2 B,2 G,2 | D2 D, C B, A, |
[V:1] d2 G A B c | d2 G2 G2 | e2 c d e f | g2 G2 G2 |
[V:2] B,4 A,2 | G,2 B,2 G,2 | C6 | B,2 C B, A, G, |
[V:1] c2 d c B A | B2 c B A G | A2 B A G F | G6 |]
[V:2] A,4 F,2 | G,4 B,2 | C2 D2 D,2 | G,4 G,,2 |]
`,
  },
  {
    title: "【クラシック】インヴェンション 第1番（バッハ）冒頭",
    abc: `X:23
T:インヴェンション 第1番 ハ長調（BWV 772）
C:J. S. Bach
M:4/4
L:1/16
Q:1/4=72
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] z C D E F D E C G2 c2 B2 c2 | d G A B c A B G d2 g2 f2 g2 |
[V:2] z8 z C, D, E, F, D, E, C, | G,2 G,,2 z4 z G, A, B, C A, B, G, |
[V:1] e a g f e g f a g f e d c e d f | e d c B A c B d c B A G ^F A G B |
[V:2] C2 B,2 C2 D2 E2 G,2 A,2 B,2 | C2 E,2 ^F,2 G,2 A,2 B,2 C4- |
[V:1] A2 D2 c3 d B A G ^F E G ^F A | G B A c B d c e d B/ c/ d g B2 A G |
[V:2] C D, E, ^F, G, E, ^F, D, G,2 B,,2 C,2 D,2 | E,2 ^F,2 G,2 E,2 B,,3 C, D,2 D,,2 |
[V:1] G2 z2 z4 z8 |]
[V:2] G,,2 z2 z4 z8 |]
`,
  },
  {
    title: "【クラシック】ソナチネ Op.36-1 第1楽章（クレメンティ）提示部",
    abc: `X:24
T:ソナチネ Op.36-1 第1楽章
C:M. Clementi
M:C|
L:1/8
Q:1/4=120
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] c2 e c G2 G2 | c2 e c G2 g2 | f e d c B c B c | d c B A G2 z2 |
[V:2] C,2 z2 z4 | C,2 z2 z4 | C,2 z2 C,2 z2 | G,,2 z2 G, F, E, D, |
[V:1] c2 e c G2 G2 | e2 g e c2 e c | d B c A B G A ^F | G A B c d e ^f g |
[V:2] C,2 z2 z4 | C2 z2 z2 ^F,2 | G,2 C,2 D,2 D,,2 | G,,2 z2 z4 |
[V:1] A2 a2 a2 a2 | B c d e ^f g a b | c2 c'2 c'2 c'2 | d g b d' c' b a g |
[V:2] ^F, D A, D ^F, D A, D | G,2 z2 z4 | A, D C D A, D C D | B,2 z2 z4 |
[V:1] ^f e g ^f a g ^f e | e d c B d c B A | G6 z2 |]
[V:2] C2 z2 C,2 z2 | D,2 z2 D,,2 z2 | G,, B,, D, G, G,,2 z2 |]
`,
  },
  {
    title: "【クラシック】アラベスク（ブルグミュラー）",
    abc: `X:25
T:アラベスク（25の練習曲 Op.100 第2番）
C:J. F. F. Burgmüller
M:2/4
L:1/16
Q:1/4=120
K:Am
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] z8 | z8 | A B c B A2 z2 | A B c d e2 z2 |
[V:2] [A,CE]4 [A,CE]4 | [A,CE]4 [A,CE]4 | [A,CE]4 [A,CE]4 | [A,CE]4 [A,CE]4 |
[V:1] d e f g a2 z2 | a b c' d' e'2 z2 | z2 e2 e2 f2 | d2 z2 d4- |
[V:2] [A,DF]4 [A,DF]4 | [A,CE]4 [A,CE]4 | [G,CE]4 [G,CE]4 | [G,B,F]4 [G,B,F]4 |
[V:1] d2 g2 d2 e2 | c4 c'2 z2 | e6 B2 | c6 A2 |
[V:2] [G,B,F]4 [G,B,F]4 | [CE]6 z2 | ^G, A, B, A, ^G,2 z2 | A, B, C D E2 z2 |
[V:1] e6 B2 | c6 A2 | a6 e2 | f6 e2 |
[V:2] ^G, A, B, A, ^G,2 z2 | A, B, C D E2 z2 | ^C D E D ^C2 z2 | D E F G A2 G2 |
[V:1] d2 c2 B2 A2 | ^G4 e4 | A B c B A2 z2 | A B c d e2 z2 |
[V:2] F2 E2 D2 ^D2 | E2 =D2 C2 B,2 | [A,CE]4 [A,CE]4 | [A,CE]4 [A,CE]4 |
[V:1] d e f g a2 z2 | a b c' d' e'2 z2 | z2 B2 B2 c2 | A4 e4- |
[V:2] [A,DF]4 [A,DF]4 | [A,CE]4 [A,CE]4 | [A,DE]4 [A,DE]4 | [A,CE]4 [A,CE]4 |
[V:1] e2 B2 B2 c2 | A B c B A2 z2 | d e f g a2 z2 | a b c' b a2 z2 |
[V:2] [A,DE]4 [A,DE]4 | [A,CE]4 [A,CE]4 | [A,DF]4 [A,DF]4 | [A,CE]4 [A,CE]4 |
[V:1] d' e' f' g' a'2 z2 | E D C B, A,2 z2 | [ca]8 |]
[V:2] [A,DF]4 [A,DF]4 | E, D, C, B,, A,,2 z2 | [A,E]8 |]
`,
  },
  {
    title: "【お正月】お正月（瀧廉太郎）",
    abc: `X:26
T:お正月
C:滝廉太郎
M:4/4
L:1/8
Q:1/4=100
K:F
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "F"F4 G2 F G | "F"A2 c2 A4 | "C"G2 G2 F2 G2 | "F"A6 z2 |
[V:2] F,4 C4 | F,4 C4 | C,4 G,4 | F,4 C4 |
[V:1] "Bb"F F D D "F"C C C2 | "F"F F G G A2 z2 | "F"A A G2 F F F F | "C"G G A A c2 z2 |
[V:2] _B,,2 F,2 F,2 C2 | F,4 C4 | F,4 C4 | C,4 G,4 |
[V:1] "F"F4 G2 F G | "F"A2 c2 A2 A2 | "C"G2 G2 A2 G2 | "F"F6 z2 |]
[V:2] F,4 C4 | F,4 C4 | C,4 G,4 | F,6 z2 |]
`,
  },
  {
    title: "【お正月】一月一日（上真行）",
    abc: `X:27
T:一月一日
C:上真行
M:4/4
L:1/8
Q:1/4=90
K:D
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "D"A4 B2 A2 | "D"F3 E D2 D2 | "A7"E2 E2 A3 G | "D"F6 z2 |
[V:2] D,4 A,4 | D,4 A,4 | A,,4 E,4 | D,4 A,4 |
[V:1] "D"A4 B2 A2 | "D"F3 E D2 D2 | "A7"E2 E2 F3 E | "D"D6 z2 |
[V:2] D,4 A,4 | D,4 A,4 | A,,4 E,4 | D,4 z4 |
[V:1] "G"d2 d2 d2 B2 | "D"d4 A2 A2 | "G"B2 B2 "A7"A3 G | "D"F6 z2 |
[V:2] G,,4 D,4 | D,4 A,4 | G,,4 A,,4 | D,4 A,4 |
[V:1] "D"A4 B2 A2 | "G"d3 B A2 G2 | "A7"F2 A2 G3 E | "D"D6 z2 |]
[V:2] D,4 A,4 | G,,4 D,4 | A,,4 E,4 | D,6 z2 |]
`,
  },
  {
    title: "【お正月】たこの歌（文部省唱歌）",
    abc: `X:28
T:たこの歌
C:文部省唱歌
M:2/4
L:1/8
Q:1/4=96
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "C"G2 EF | "C"G2 EF | "C"G2 A2 | "C"G4 | "F"A2 A2 | "C"G2 E2 | "C"E2 C2 | "G"D4 |
[V:2] C,2 G,2 | C,2 G,2 | C,2 G,2 | C,2 G,2 | F,2 C2 | C,2 G,2 | C,2 G,2 | G,,2 D,2 |
[V:1] "C"G2 EF | "C"G2 EF | "C"G2 A2 | "C"G4 | "F"A2 A2 | "C"G2 E2 | "G"D2 E2 | "C"C4 |]
[V:2] C,2 G,2 | C,2 G,2 | C,2 G,2 | C,2 G,2 | F,2 C2 | C,2 G,2 | G,,2 D,2 | C,4 |]
`,
  },
  {
    title: "【お正月】越天楽（雅楽・お試し版）",
    abc: `X:29
T:越天楽（お試し版：龍笛の譜を目安でドレミにしたもの）
C:雅楽
M:4/4
L:1/16
Q:1/4=56
K:Edor
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] E4 F4 A3 B2 A3 | F6 E2 F8 | E3 F3 F2 d3 c B2 d c | F6 E2 F8 |
[V:2] [E,B,]16 | [E,B,]16 | [E,B,]16 | [E,B,]16 |
[V:1] A8 A3 B d2 c2 | A3 B2 A3 F3 A2 B3 | d3 c3 B2 A3 B3 d c | F6 E2 F8 |
[V:2] [E,B,]16 | [E,B,]16 | [E,B,]16 | [E,B,]16 |
[V:1] F8 F3 E D4 | d3 c3 c A B8 | D4 E4 D4- D B3 | B16 |]
[V:2] [E,B,]16 | [E,B,]16 | [E,B,]16 | [E,B,]16 |]
`,
  },
  {
    title: "【ゲームでおなじみ】コロブチカ（ロシア民謡）",
    abc: `X:30
T:コロブチカ（ロシア民謡）
C:ロシア民謡
M:4/4
L:1/8
Q:1/4=120
K:Am
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "E"e2 Bc d2 cB | "Am"A2 Ac e2 dc | "E"B3 c d2 e2 | "Am"c2 A2 A4 |
[V:2] E,2 B,,2 E,2 B,,2 | A,,2 E,2 A,,2 E,2 | E,2 B,,2 E,2 B,,2 | A,,2 E,2 A,,2 E,2 |
[V:1] "Dm"z d2 f a2 gf | "C"e3 c e2 dc | "E"B2 Bc d2 e2 | "Am"c2 A2 A4 |
[V:2] D,2 A,2 D,2 A,2 | C,2 G,2 C,2 G,2 | E,2 B,,2 E,2 B,,2 | A,,2 E,2 A,,2 E,2 |
[V:1] "E"e2 Bc d2 cB | "Am"A2 Ac e2 dc | "E"B3 c d2 e2 | "Am"c2 A2 A4 |
[V:2] E,2 B,,2 E,2 B,,2 | A,,2 E,2 A,,2 E,2 | E,2 B,,2 E,2 B,,2 | A,,2 E,2 A,,2 E,2 |
[V:1] "Dm"z d2 f a2 gf | "C"e3 c e2 dc | "E"B2 Bc d2 e2 | "Am"c2 A2 A4 |]
[V:2] D,2 A,2 D,2 A,2 | C,2 G,2 C,2 G,2 | E,2 B,,2 E,2 B,,2 | A,,2 E,2 A,,4 |]
`,
  },
  {
    title: "【ゲームでおなじみ】天国と地獄（オッフェンバック）",
    abc: `X:31
T:天国と地獄（地獄のオルフェ）より ギャロップ
C:J. Offenbach
M:4/4
L:1/8
Q:1/4=120
K:D
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "D"d4 "A7"egfe | "D"a2 a2 abfg | "A7"e2 e2 egfe | "D"dd'c'b "A7"agfe |
[V:2] D,2 [F,A,]2 A,,2 [E,G,]2 | D,2 [F,A,]2 A,,2 [F,A,]2 | A,,2 [E,G,]2 E,2 [E,G,]2 | D,2 [F,A,]2 A,,2 [E,G,]2 |
[V:1] "D"d4 "A7"egfe | "D"a2 a2 abfg | "A7"e2 e2 egfe | "D"da "A7"ef "D"d2 z2 |
[V:2] D,2 [F,A,]2 A,,2 [E,G,]2 | D,2 [F,A,]2 A,,2 [F,A,]2 | A,,2 [E,G,]2 E,2 [E,G,]2 | D,2 A,,2 D,2 z2 |
[V:1] "D"d4 "A7"egfe | "D"a2 a2 abfg | "A7"e2 e2 egfe | "D"dd'c'b "A7"agfe |
[V:2] D,2 [F,A,]2 A,,2 [E,G,]2 | D,2 [F,A,]2 A,,2 [F,A,]2 | A,,2 [E,G,]2 E,2 [E,G,]2 | D,2 [F,A,]2 A,,2 [E,G,]2 |
[V:1] "D"d4 "A7"egfe | "D"a2 a2 abfg | "A7"e2 e2 egfe | "D"da "A7"ef "D"d2 z2 |]
[V:2] D,2 [F,A,]2 A,,2 [E,G,]2 | D,2 [F,A,]2 A,,2 [F,A,]2 | A,,2 [E,G,]2 E,2 [E,G,]2 | D,2 A,,2 D,2 z2 |]
`,
  },
  {
    title: "【ゲームでおなじみ】山の魔王の宮殿にて（グリーグ）",
    abc: `X:32
T:山の魔王の宮殿にて（ペール・ギュントより）
C:E. Grieg
M:4/4
L:1/8
Q:1/4=120
K:Bm
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] "Bm"B, C D E F D F2 | "C#"=F C =F2 "C"E =C E2 | "Bm"B, C D E F D F B | "D"A F D F A4 |
[V:2] B,,2 F,2 B,,2 F,2 | C,2 ^G,,2 =C,2 =G,,2 | B,,2 F,2 B,,2 F,2 | D,2 A,2 D,2 A,2 |
[V:1] "Bm"B, C D E F D F2 | "C#"=F C =F2 "C"E =C E2 | "Bm"B, C D E F D F B | "D"A F D F A4 |
[V:2] B,,2 F,2 B,,2 F,2 | C,2 ^G,,2 =C,2 =G,,2 | B,,2 F,2 B,,2 F,2 | D,2 A,2 D,2 A,2 |
[V:1] "Bm"B C d e f d f2 | "C#"=f c =f2 "C"e =c e2 | "Bm"B c d e f d f b | "D"a f d f a4 |
[V:2] B,,2 F,2 B,,2 F,2 | C,2 ^G,,2 =C,2 =G,,2 | B,,2 F,2 B,,2 F,2 | D,2 A,2 D,2 A,2 |
[V:1] "Bm"B8 |]
[V:2] [B,,F,B,]8 |]
`,
  },
  {
    title: "【お正月】春の海（宮城道雄）冒頭",
    abc: `X:33
T:春の海（冒頭）
C:宮城道雄
M:4/4
L:1/16
Q:1/4=66
K:C
%%score {1 2}
V:1 clef=treble
V:2 clef=bass
[V:1] z16 | z16 | {d}e8 g3 e/d/ B2 A2 | B14 z2 | E12 d e g a |
[V:2] E,,2 B,, D, E, A, B, A, E,6 z2 | E,,2 B,, D, E, A, B, D E6 z2 | E,,2 B,, D, E, A, B, A, E,6 z2 | E,,2 B,, D, E, A, B, D E6 z2 | E,,2 B,, D, B, D B, A, E6 z2 |
[V:1] b7 a b8- | b4 e2 (3ded B7 A | B8- B2 z2 E2 e2- | e12 g2 e d | e14 z2 |]
[V:2] E,,2 B,, D, E B, A, F, E,6 z2 | E,,2 B,, D, E, F, A, B, E6 z2 | E,,2 B,, D, E B, A, F, E,6 z2 | E,,2 B,, D, E, A, B, A, E,6 z2 | E,,2 B,, D, E, A, B, D E6 z2 |]
`,
  },
];
