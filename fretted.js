// 弦楽器（ウクレレ・ギター）の表示。
// 楽器を構えたときの向き（左がヘッド）で、指板 1 つにまとめて表示する。弦の並びは TAB 譜と同じ（上が 1弦）。
// ウクレレはハイG（4弦から ソ・ド・ミ・ラ = G4 C4 E4 A4）、ギターは標準の調弦（6弦から E2 A2 D3 G3 B3 E4）。
// ・メロディ：弾く弦の上を「フレット番号」の棒が右から流れてきて、指板で押さえる場所が濃い青で光る
// ・コード：押さえ方のフレット番号が、青い棒で弦の上を流れてくる（開放弦は流さない。メロディと重なるところはメロディだけ）。指板には今のコードをコードごとの色で出す
// コード名は楽譜に書かれたもの（C、Am など）を使い、書かれていなければ音から推定する。

const UKE_STRINGS = [
  { name: "G", label: "ソ", midi: 67 }, // 4弦（ハイG）
  { name: "C", label: "ド", midi: 60 }, // 3弦
  { name: "E", label: "ミ", midi: 64 }, // 2弦
  { name: "A", label: "ラ", midi: 69 }, // 1弦
];
const FRET_FALL_MS = 3000; // 流れてくる棒が右の端から指板に届くまでの時間

// ギター（標準の調弦：6弦から ミ・ラ・レ・ソ・シ・ミ = E2 A2 D3 G3 B3 E4）
const GUITAR_STRINGS = [
  { name: "E", label: "ミ", midi: 40 }, // 6弦
  { name: "A", label: "ラ", midi: 45 }, // 5弦
  { name: "D", label: "レ", midi: 50 }, // 4弦
  { name: "G", label: "ソ", midi: 55 }, // 3弦
  { name: "B", label: "シ", midi: 59 }, // 2弦
  { name: "E", label: "ミ", midi: 64 }, // 1弦
];

// ギターのよく使う押さえ方（6弦→1弦のフレット。-1 は弾かない弦 ×）。ここにないものは自動で探す
const GUITAR_SHAPES = {
  C: [-1, 3, 2, 0, 1, 0], C7: [-1, 3, 2, 3, 1, 0], Cmaj7: [-1, 3, 2, 0, 0, 0], Cm: [-1, 3, 5, 5, 4, 3], Cadd9: [-1, 3, 2, 0, 3, 0],
  D: [-1, -1, 0, 2, 3, 2], Dm: [-1, -1, 0, 2, 3, 1], D7: [-1, -1, 0, 2, 1, 2], Dm7: [-1, -1, 0, 2, 1, 1], Dsus4: [-1, -1, 0, 2, 3, 3],
  E: [0, 2, 2, 1, 0, 0], Em: [0, 2, 2, 0, 0, 0], E7: [0, 2, 0, 1, 0, 0], Em7: [0, 2, 0, 0, 0, 0], Esus4: [0, 2, 2, 2, 0, 0],
  F: [1, 3, 3, 2, 1, 1], Fm: [1, 3, 3, 1, 1, 1], F7: [1, 3, 1, 2, 1, 1], Fmaj7: [-1, -1, 3, 2, 1, 0],
  "F#m": [2, 4, 4, 2, 2, 2], "F#7": [2, 4, 2, 3, 2, 2],
  G: [3, 2, 0, 0, 0, 3], G7: [3, 2, 0, 0, 0, 1], Gm: [3, 5, 5, 3, 3, 3], Gmaj7: [3, 2, 0, 0, 0, 2],
  A: [-1, 0, 2, 2, 2, 0], Am: [-1, 0, 2, 2, 1, 0], A7: [-1, 0, 2, 0, 2, 0], Am7: [-1, 0, 2, 0, 1, 0], Amaj7: [-1, 0, 2, 1, 2, 0], Asus4: [-1, 0, 2, 2, 3, 0],
  Bb: [-1, 1, 3, 3, 3, 1], B7: [-1, 2, 1, 2, 0, 2], Bm: [-1, 2, 4, 4, 3, 2], Bm7: [-1, 2, 0, 2, 0, 2],
  // セーハ（人差し指で全部の弦を押さえる）の形
  B: [-1, 2, 4, 4, 4, 2], Bbm: [-1, 1, 3, 3, 2, 1], Bb7: [-1, 1, 3, 1, 3, 1],
  "C#": [-1, 4, 6, 6, 6, 4], "C#m": [-1, 4, 6, 6, 5, 4], "C#7": [-1, 4, 6, 4, 6, 4], "C#m7": [-1, 4, 6, 4, 5, 4],
  Eb: [-1, 6, 8, 8, 8, 6], Ebm: [-1, 6, 8, 8, 7, 6], Eb7: [-1, 6, 8, 6, 8, 6],
  "F#": [2, 4, 4, 3, 2, 2], "F#m7": [2, 4, 2, 2, 2, 2], Fm7: [1, 3, 1, 1, 1, 1],
  Ab: [4, 6, 6, 5, 4, 4], Abm: [4, 6, 6, 4, 4, 4], Ab7: [4, 6, 4, 5, 4, 4], "G#m": [4, 6, 6, 4, 4, 4], "G#m7": [4, 6, 4, 4, 4, 4],
  Gm7: [3, 5, 3, 3, 3, 3], Cm7: [-1, 3, 5, 3, 4, 3], Dmaj7: [-1, -1, 0, 2, 2, 2],   Bbmaj7: [-1, 1, 3, 2, 3, 1], Ebmaj7: [-1, 6, 8, 7, 8, 6], Abmaj7: [4, 6, 5, 5, 4, 4],
  Csus4: [-1, 3, 3, 0, 1, 1], Gsus4: [3, 3, 0, 0, 1, 3], E9: [0, 2, 0, 1, 0, 2],
};


// ---------- コード ----------

const PITCH_CLASS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ROOT_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

// コードの種類 → ルートからの音程（半音）。ウクレレは 4 本なので、5 音以上のときは 5 度を省いてよい
const CHORD_INTERVALS = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  "6": [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  "7sus4": [0, 5, 7, 10],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  aug: [0, 4, 8],
  add9: [0, 2, 4, 7],
  "9": [0, 2, 4, 7, 10],
};

// よく使う押さえ方（4弦 G・3弦 C・2弦 E・1弦 A のフレット）。ここにないものは自動で探す
const UKE_SHAPES = {
  C: [0, 0, 0, 3], Cm: [0, 3, 3, 3], C7: [0, 0, 0, 1], Cm7: [3, 3, 3, 3], Cmaj7: [0, 0, 0, 2],
  "C#": [1, 1, 1, 4], "C#m": [1, 1, 0, 4], "C#7": [1, 1, 1, 2], "C#m7": [1, 1, 0, 2],
  D: [2, 2, 2, 0], Dm: [2, 2, 1, 0], D7: [2, 2, 2, 3], Dm7: [2, 2, 1, 3],
  Eb: [0, 3, 3, 1], Ebm: [3, 3, 2, 1], Eb7: [3, 3, 3, 4],
  E: [4, 4, 4, 2], Em: [0, 4, 3, 2], E7: [1, 2, 0, 2], Em7: [0, 2, 0, 2],
  F: [2, 0, 1, 0], Fm: [1, 0, 1, 3], F7: [2, 3, 1, 3], Fm7: [1, 3, 1, 3], Fmaj7: [2, 4, 1, 3],
  "F#": [3, 1, 2, 1], "F#m": [2, 1, 2, 0], "F#7": [3, 4, 2, 4], "F#m7": [2, 4, 2, 4],
  G: [0, 2, 3, 2], Gm: [0, 2, 3, 1], G7: [0, 2, 1, 2], Gm7: [0, 2, 1, 1], Gmaj7: [0, 2, 2, 2],
  Ab: [5, 3, 4, 3], Abm: [4, 3, 4, 2], Ab7: [1, 3, 2, 3],
  A: [2, 1, 0, 0], Am: [2, 0, 0, 0], A7: [0, 1, 0, 0], Am7: [0, 0, 0, 0], Amaj7: [1, 1, 0, 0],
  Bb: [3, 2, 1, 1], Bbm: [3, 1, 1, 1], Bb7: [1, 2, 1, 1], Bbm7: [1, 1, 1, 1], Bbmaj7: [3, 2, 1, 0],
  B: [4, 3, 2, 2], Bm: [4, 2, 2, 2], B7: [2, 3, 2, 2], Bm7: [2, 2, 2, 2],
  Cadd9: [0, 2, 0, 3], Csus4: [0, 0, 1, 3], Dsus4: [0, 2, 3, 0], Gsus4: [0, 2, 3, 3], Asus4: [2, 2, 0, 0],
};

// 弦楽器ごとの設定。shift はメロディの高さの調整（ギターは楽譜より 1 オクターブ低く弾く楽器なので -12）
const FRETTED = {
  ukulele: { id: "ukulele", strings: UKE_STRINGS, shapes: UKE_SHAPES, findShape: findUkuleleShape, lowest: 60, highest: 84, frets: 15, shift: 0, melodyStringCost: [5, 0, 0, 0] }, // frets：使えるフレット数（設定で 12・15・18。highest は 1弦の最後のフレット） // メロディは 4弦（ソ）をなるべく使わない
  guitar: { id: "guitar", strings: GUITAR_STRINGS, shapes: GUITAR_SHAPES, findShape: findGuitarShape, lowest: 40, highest: 76, frets: 12, shift: -12 },
};

/** "F#m7"、"Bbmaj7"、"C/G" などを { root: 0〜11, quality } に分ける。読めなければ null */
function parseChordName(name) {
  const m = String(name).trim().match(/^([A-G])([#♯b♭]?)([^/]*)/);
  if (!m) return null;
  let root = PITCH_CLASS[m[1]];
  if (m[2] === "#" || m[2] === "♯") root++;
  if (m[2] === "b" || m[2] === "♭") root--;
  root = (root + 12) % 12;
  const q = m[3].replace(/\s/g, "");
  const QUALITY = [
    [/^(maj7|M7|Δ7?|△7?|ma7)$/, "maj7"],
    [/^(m7-5|m7b5|ø7?)$/, "m7b5"],
    [/^(dim7|°7|o7)$/, "dim7"],
    [/^(dim|°|o)$/, "dim"],
    [/^(aug|\+|\+5|#5)$/, "aug"],
    [/^(m7|min7|-7)$/, "m7"],
    [/^(m6|min6|-6)$/, "m6"],
    [/^(m|min|-)$/, "m"],
    [/^7sus4?$/, "7sus4"],
    [/^sus4?$/, "sus4"],
    [/^sus2$/, "sus2"],
    [/^(add9|add2)$/, "add9"],
    [/^9$/, "9"],
    [/^7$/, "7"],
    [/^6$/, "6"],
    [/^(M|maj)?$/, ""],
  ];
  for (const [re, quality] of QUALITY) if (re.test(q)) return { root, quality };
  // 知らない書き方は、短調（m で始まる）か長調の三和音として扱う
  return { root, quality: /^m(?!aj)/.test(q) ? "m" : "" };
}

function chordDisplayName({ root, quality }) {
  return ROOT_NAMES[root] + quality;
}

const shapeCache = new Map();

/** コードの押さえ方（弦ごとのフレット。-1 は弾かない弦）を、楽器 inst（FRETTED のどれか）で返す */
function chordShape(chord, inst) {
  const key = chordDisplayName(chord);
  if (inst.shapes[key]) return inst.shapes[key];
  const cacheKey = inst.id + ":" + key;
  if (!shapeCache.has(cacheKey)) shapeCache.set(cacheKey, inst.findShape(chord));
  return shapeCache.get(cacheKey);
}

// ウクレレの押さえ方を探す：0〜5 フレットの組み合わせから、コードの音をすべて含み（5 度は省いてよい）、押さえやすいもの
function findUkuleleShape({ root, quality }) {
  const intervals = CHORD_INTERVALS[quality] || CHORD_INTERVALS[""];
  const tones = new Set(intervals.map((i) => (root + i) % 12));
  const needed = new Set(tones);
  if (intervals.length >= 4) needed.delete((root + 7) % 12); // 4 音以上なら 5 度は省いてよい
  let best = null;
  let bestScore = Infinity;
  for (let a = 0; a <= 5; a++)
    for (let b = 0; b <= 5; b++)
      for (let c = 0; c <= 5; c++)
        for (let d = 0; d <= 5; d++) {
          const frets = [a, b, c, d];
          const pcs = frets.map((f, i) => (UKE_STRINGS[i].midi + f) % 12);
          if (pcs.some((pc) => !tones.has(pc))) continue;
          if ([...needed].some((pc) => !pcs.includes(pc))) continue;
          const pressed = frets.filter((f) => f > 0);
          const span = pressed.length ? Math.max(...pressed) - Math.min(...pressed) : 0;
          if (span > 3) continue;
          const score = span * 2 + frets.reduce((x, y) => x + y, 0) * 0.4 + pressed.length * 0.3;
          if (score < bestScore) {
            bestScore = score;
            best = frets;
          }
        }
  return best || [0, 0, 0, 0];
}

// ギターの押さえ方を探す：低い弦から最大 2 本まで弾かない弦（×）にしてよい。一番低い音はルート（根音）にする
function findGuitarShape({ root, quality }) {
  const intervals = CHORD_INTERVALS[quality] || CHORD_INTERVALS[""];
  const tones = new Set(intervals.map((i) => (root + i) % 12));
  const needed = new Set(tones);
  if (intervals.length >= 5) needed.delete((root + 7) % 12);
  let best = null;
  let bestScore = Infinity;
  for (let muted = 0; muted <= 2; muted++) {
    const n = 6 - muted;
    // 押さえる位置の範囲（base〜base+3）を 0〜9 フレットの間で動かして探す
    for (let base = 1; base <= 9; base++) {
      const opts = [0, base, base + 1, base + 2, base + 3];
      const total = Math.pow(5, n);
      for (let k = 0; k < total; k++) {
        const frets = [];
        let x = k;
        for (let i = 0; i < n; i++) { frets.push(opts[x % 5]); x = Math.floor(x / 5); }
        const pitches = frets.map((f, i) => GUITAR_STRINGS[muted + i].midi + f);
        if (pitches[0] % 12 !== root) continue;
        const pcs = pitches.map((p) => p % 12);
        if (pcs.some((pc) => !tones.has(pc))) continue;
        if ([...needed].some((pc) => !pcs.includes(pc))) continue;
        const pressed = frets.filter((f) => f > 0);
        const minP = pressed.length ? Math.min(...pressed) : 0;
        // 一番低いフレットを人差し指でまとめて押さえる（セーハ）とみなし、残りの指は 3 本まで
        const others = pressed.filter((f) => f > minP).length;
        if (others > 3) continue;
        const opens = frets.filter((f) => f === 0).length;
        const maxP = pressed.length ? Math.max(...pressed) : 0;
        // 押さえる位置が低いほど、指の広がりが狭いほど、開放弦が高い位置の押さえ方と混ざらないほど良い
        const score = muted * 0.8 + minP * 1.2 + (maxP - minP) * 0.8 + pressed.length * 0.3 + (minP >= 3 ? opens * 1.5 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = [...Array(muted).fill(-1), ...frets];
        }
      }
    }
  }
  return best || [-1, -1, -1, -1, -1, -1];
}

// ---------- 楽譜から、メロディとコードを取り出す ----------

/** 楽譜に書かれたコード名を、時刻（ミリ秒）付きで返す。timing は visualObj.setTiming() の結果 */
function chordSymbolsFromScore(visualObj, timing) {
  const list = [];
  for (const ev of timing) {
    if (ev.type !== "event") continue;
    for (const ch of ev.startCharArray || []) {
      const el = visualObj.getElementFromChar(ch);
      const sym = el && el.chord && el.chord.find((c) => !c.position || c.position === "default");
      const parsed = sym && parseChordName(sym.name);
      if (parsed) {
        if (!list.length || list[list.length - 1].start !== ev.milliseconds) list.push({ start: ev.milliseconds, chord: parsed });
        break;
      }
    }
  }
  return list;
}

/** コード名が書かれていない楽譜のために、半小節ごとに鳴っている音からコードを推定する */
function estimateChords(notes, msPerMeasure, endMs) {
  const seg = msPerMeasure / 2;
  const CANDIDATES = [];
  for (let root = 0; root < 12; root++)
    for (const quality of ["", "m", "7"]) CANDIDATES.push({ root, quality });
  const list = [];
  for (let t = 0; t < endMs - 1; t += seg) {
    const weight = new Array(12).fill(0);
    let bass = null;
    let bassPitch = Infinity;
    for (const n of notes) {
      const overlap = Math.min(n.end, t + seg) - Math.max(n.start, t);
      if (overlap <= 0) continue;
      weight[n.pitch % 12] += overlap;
      if (n.pitch < bassPitch) {
        bassPitch = n.pitch;
        bass = n.pitch % 12;
      }
    }
    const total = weight.reduce((a, b) => a + b, 0);
    if (!total) continue;
    let best = null;
    let bestScore = -Infinity;
    for (const c of CANDIDATES) {
      const tones = CHORD_INTERVALS[c.quality].map((i) => (c.root + i) % 12);
      let score = 0;
      for (let pc = 0; pc < 12; pc++) score += tones.includes(pc) ? weight[pc] : -0.6 * weight[pc];
      if (bass === c.root) score += 0.3 * total;
      if (c.quality === "7") score -= 0.15 * total; // 迷ったら 7th より三和音
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    const last = list[list.length - 1];
    if (!last || chordDisplayName(last.chord) !== chordDisplayName(best)) list.push({ start: t, chord: best });
  }
  return list;
}

/** メロディ（いちばん上のパート）の音を、楽器 inst で弾ける高さ・弦・フレットにする */
function frettedMelody(trackNotes, inst) {
  // 同じ時刻に複数の音があれば、一番高い音をメロディとする
  const byStart = new Map();
  for (const n of trackNotes) {
    const prev = byStart.get(n.start);
    if (!prev || n.pitch > prev.pitch) byStart.set(n.start, n);
  }
  return [...byStart.values()]
    .sort((a, b) => a.start - b.start)
    .map((n) => {
      let p = n.pitch + inst.shift;
      while (p < inst.lowest) p += 12; // 低すぎる音はオクターブ上げる
      while (p > inst.highest) p -= 12; // 高すぎる音はオクターブ下げる
      // 一番低いフレットで弾ける弦を選ぶ。ただし避けたい弦（ウクレレの 4弦）は、その分フレットが高いものとして比べる
      let best = null;
      inst.strings.forEach((s, i) => {
        const fret = p - s.midi;
        const cost = fret + ((inst.melodyStringCost && inst.melodyStringCost[i]) || 0);
        if (fret >= 0 && fret <= inst.frets && (!best || cost < best.cost)) best = { string: i, fret, cost };
      });
      return { ...n, pitch: p, string: best.string, fret: best.fret };
    });
}

// ---------- ソロ・アレンジ（メロディ＋節目の和音） ----------
// ウクレレ 1 本でメロディと伴奏を弾くための並べ方を、自動で作る。
// ・メロディ：曲全体を見て、手の移動が少なく、1弦・2弦を使い、同じ弦の上を横にスライドする流れを選ぶ（高い音は 5〜12 フレットへ）
// ・小節の頭とコードが変わるところ：メロディの音をいちばん上にした和音を、メロディの近くで押さえてジャラーンと弾く
// ・それ以外：メロディだけを単音で弾く
// ・セーハ（3 本以上を 1 本の指で押さえる形）はなるべく選ばない

const SOLO_SPAN = 3; // 和音で指を広げてよい幅（フレット数）
// メロディを弾く弦の好み（小さいほど良い）。ウクレレの並び：0 = 4弦（ソ）、1 = 3弦（ド）、2 = 2弦（ミ）、3 = 1弦（ラ）
// 4弦はなるべく使わない（詳しい人の意見）
const SOLO_STRING_COST = [5, 2, 0.3, 0];
const SOLO_FOURTH_STRING_COST = 2; // 和音で 4弦を鳴らすときの減点（足りない音を補うときだけ使う）

/** メロディ全体を、ウクレレの 1弦・2弦で弾きやすい高さにそろえる（曲の形が崩れないよう、全体を同じだけオクターブ移動する） */
function soloMelodyPitches(notes, inst) {
  const top = inst.strings[inst.strings.length - 1].midi + inst.frets; // 1弦の最後のフレット
  const second = inst.strings[inst.strings.length - 2].midi; // 2弦の開放
  let bestShift = 0;
  let bestScore = -Infinity;
  for (const shift of [-24, -12, 0, 12, 24]) {
    const inRange = notes.filter((n) => n.pitch + shift >= second && n.pitch + shift <= top).length;
    const score = inRange - Math.abs(shift) * 0.001; // 同じなら動かさない方
    if (score > bestScore) {
      bestScore = score;
      bestShift = shift;
    }
  }
  return notes.map((n) => {
    let p = n.pitch + bestShift;
    while (p < inst.lowest) p += 12;
    while (p > top) p -= 12;
    return { ...n, pitch: p };
  });
}

/** メロディの弦とフレットを、曲全体で一番弾きやすい流れになるように選ぶ（道案内と同じ考え方で、点数の合計が一番小さい道を探す） */
function soloPositions(notes, inst, strumTimes) {
  const cands = notes.map((n) => {
    const list = [];
    inst.strings.forEach((st, s) => {
      const fret = n.pitch - st.midi;
      if (fret < 0 || fret > inst.frets) return;
      let cost = SOLO_STRING_COST[s] ?? 0;
      if (fret >= 10) cost += 0.3;
      // 和音を弾くところでは、メロディを上の弦（1弦・2弦）に置いて、下の弦で和音を鳴らせるようにする
      if (strumTimes.has(n.start) && s <= 1) cost += 1.5;
      list.push({ string: s, fret, cost });
    });
    return list;
  });
  const move = (a, b, dt) => {
    if (a.fret === 0 || b.fret === 0) return a.string === b.string ? 0.1 : 0.3; // 開放弦は手の位置に関係なく弾ける
    const d = Math.abs(a.fret - b.fret);
    let c = a.string === b.string ? 0.25 * d : 0.4 + (d <= SOLO_SPAN ? 0.15 * d : 0.45 + 0.6 * (d - SOLO_SPAN));
    if (dt < 250) c *= 1.8; // 速いところでの大きな移動は難しい
    return c;
  };
  const best = [];
  const from = [];
  cands.forEach((list, i) => {
    best.push(list.map((c) => (i === 0 ? c.cost : Infinity)));
    from.push(list.map(() => -1));
    if (i === 0) return;
    const dt = notes[i].start - notes[i - 1].start;
    list.forEach((c, j) => {
      cands[i - 1].forEach((p, k) => {
        const v = best[i - 1][k] + move(p, c, dt) + c.cost;
        if (v < best[i][j]) {
          best[i][j] = v;
          from[i][j] = k;
        }
      });
    });
  });
  if (!notes.length) return [];
  // 最後の音から、選んだ道を逆にたどる
  let j = best[best.length - 1].indexOf(Math.min(...best[best.length - 1]));
  const out = new Array(notes.length);
  for (let i = notes.length - 1; i >= 0; i--) {
    const c = cands[i][j] || { string: 0, fret: 0 };
    out[i] = { ...notes[i], string: c.string, fret: c.fret };
    j = from[i][j];
  }
  return out;
}

/**
 * 節目の和音の押さえ方を探す。
 * melody があれば、その音をいちばん上にして、メロディより下の弦（4弦側）だけで和音を作る。
 * なければ、手の位置 hand の近くで 4 本すべてを使う。戻り値：弦ごとのフレット（-1 は弾かない）
 */
function soloVoicing(chord, melody, hand, inst) {
  const intervals = CHORD_INTERVALS[chord.quality] || CHORD_INTERVALS[""];
  const tones = intervals.map((i) => (chord.root + i) % 12);
  const n = inst.strings.length;
  const topString = melody ? melody.string : n; // この弦より下（4弦側）で和音を作る
  const center = melody ? melody.fret : hand;
  const lo = Math.max(1, center - SOLO_SPAN);
  const hi = Math.min(inst.frets, center + SOLO_SPAN);
  const options = (s) => {
    const list = [-1, 0];
    for (let f = lo; f <= hi; f++) list.push(f);
    return list.filter((f) => {
      if (f < 0) return true;
      const p = inst.strings[s].midi + f;
      return tones.includes(p % 12) && (!melody || p <= melody.pitch);
    });
  };
  const strings = [];
  for (let s = 0; s < topString; s++) strings.push(s);
  let best = null;
  let bestScore = Infinity;
  const frets = new Array(n).fill(-1);
  if (melody) frets[melody.string] = melody.fret;
  const visit = (k) => {
    if (k < strings.length) {
      for (const f of options(strings[k])) {
        frets[strings[k]] = f;
        visit(k + 1);
      }
      frets[strings[k]] = -1;
      return;
    }
    const played = frets.map((f, s) => ({ f, s })).filter((x) => x.f >= 0);
    const others = played.filter((x) => !melody || x.s !== melody.string);
    if (others.length === 0) return;
    const pressed = played.filter((x) => x.f > 0).map((x) => x.f);
    const minF = pressed.length ? Math.min(...pressed) : 0;
    const span = pressed.length ? Math.max(...pressed) - minF : 0;
    if (span > SOLO_SPAN) return;
    const atMin = pressed.filter((f) => f === minF).length;
    const barre = atMin >= 3; // 3 本以上を同じフレットで押さえる＝セーハ（人差し指 1 本で押さえる）
    const fingers = barre ? pressed.length - atMin + 1 : pressed.length;
    // 弾かない弦は 4弦側の端だけにする（間の弦だけ鳴らさないのは難しいので、その形は使わない）
    const firstPlayed = frets.findIndex((f) => f >= 0);
    if (frets.slice(firstPlayed, topString).some((f) => f < 0)) return;
    if (fingers > 4) return;
    const fingering = chordFingering(frets.map((f) => Math.max(f, 0)));
    if (!fingering) return; // 人間の手で押さえられない形は使わない
    const pcs = played.map((x) => (inst.strings[x.s].midi + x.f) % 12);
    let score = 0;
    if (fingering.includes(3)) score += 1.5; // 小指を使う形はなるべく避ける
    if (!pcs.includes(tones[0])) score += 3; // ルート（根音）がない
    if (!pcs.includes(tones[1])) score += 2; // 3 度の音がない
    for (const t of tones.slice(2)) if (!pcs.includes(t)) score += 0.5;
    // 弾かない弦は少ない方がジャラーンと響く。ただし 4弦はなるべく使わないので、休ませても減点しない
    score += strings.filter((s) => s !== 0 && frets[s] < 0).length * 0.8;
    if (frets[0] >= 0 && (!melody || melody.string !== 0)) score += SOLO_FOURTH_STRING_COST;
    if (barre) score += atMin >= 4 ? 3 : 1; // 4 本すべてのセーハは特に避ける
    // 指の数が少なく、広げる幅が狭く、開放弦を使う形ほど弾きやすい
    score += span * 0.5 + fingers * 0.5 - played.filter((x) => x.f === 0).length * 0.2;
    if (!melody) score += Math.abs((pressed.length ? minF : 0) - hand) * 0.3; // 手の位置から近い方
    if (score < bestScore) {
      bestScore = score;
      best = frets.slice();
    }
  };
  visit(0);
  return best;
}

/**
 * ソロ・アレンジを作る。
 * 戻り値：{ melody: [{ pitch, start, end, string, fret }], strums: [{ start, end, chord, frets, top }] }
 *   strums の frets は弦ごとのフレット（-1 は弾かない）、top はメロディの弦（ない時は -1）
 */
function buildSoloArrangement({ melodyNotes, chords, measureStarts, beatMs, inst }) {
  const chordAtTime = (t) => {
    let cur = null;
    for (const c of chords) if (c.start <= t + 1) cur = c;
    return cur;
  };
  // 節目：小節の頭とコードが変わるところ（コードが決まっていない所＝曲の前の弱起などは除く）
  const times = [...new Set([...measureStarts, ...chords.map((c) => c.start)].map((t) => Math.round(t)))].sort((a, b) => a - b);
  const strumTimes = new Set();
  const melodyStarts = melodyNotes.map((n) => Math.round(n.start));
  const snap = (t) => melodyStarts.find((m) => Math.abs(m - t) <= 30) ?? t; // メロディと同時なら時刻をそろえる
  for (const t of times) if (chordAtTime(t)) strumTimes.add(snap(t));

  const pitched = soloMelodyPitches(melodyNotes, inst).map((n) => ({ ...n, start: Math.round(n.start) }));
  const melody = soloPositions(pitched, inst, strumTimes);

  const strums = [];
  let hand = 0;
  let mi = 0;
  for (const t of [...strumTimes].sort((a, b) => a - b)) {
    while (mi < melody.length && melody[mi].start < t) {
      if (melody[mi].fret > 0) hand = melody[mi].fret;
      mi++;
    }
    const m = melody[mi] && melody[mi].start === t ? melody[mi] : null;
    const chord = chordAtTime(t).chord;
    const frets = soloVoicing(chord, m, hand, inst);
    if (!frets) continue;
    const next = melody.find((x) => x.start > t);
    const end = Math.min(t + Math.max(beatMs, m ? m.end - t : 0), next ? next.start : Infinity, t + beatMs * 2);
    strums.push({ start: t, end, chord, frets, top: m ? m.string : -1 });
  }
  return { melody, strums };
}

// ---------- 描画 ----------

class FrettedView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.melody = [];
    this.chords = [];
    this.estimated = false;
    this.chordBars = [];
    this.chordColors = new Map();
    this.maxFret = 5;
    this.beatMs = 500;
    // 次に押さえる場所の予告："off"（出さない）、"ring"（輪で予告）、"shrink"（輪が縮んでタイミングも知らせる）
    this.hintMode = "off";
    this.inst = FRETTED.ukulele;
    // 弾き方："chords"（メロディ＋コード）か "solo"（ソロ・アレンジ：メロディ＋節目の和音。ウクレレだけ）
    this.arrangement = "chords";
    this.strums = []; // ソロ・アレンジの節目の和音
  }

  /** これより高くしても、弦の間が広がらず下が空くだけ、という高さ（ヘッダー・コードの帯・フレット番号＋弦 1 本 120px） */
  /** 上の欄（今のコード名と、次のコードの押さえ方の図）の高さ。図の丸に指の名前が入る大きさにする */
  headerHeight() {
    return Math.max(84, this.inst.strings.length * 16 + 12);
  }

  maxUsefulHeight() {
    return this.headerHeight() + 26 + 16 + this.inst.strings.length * 120 + 8;
  }

  /** 今ソロ・アレンジで表示しているか */
  isSolo() {
    return this.arrangement === "solo" && this.inst.id === "ukulele";
  }

  /** "ukulele" か "guitar" */
  setInstrument(name) {
    this.inst = FRETTED[name] || FRETTED.ukulele;
  }

  /** コードの押さえ方（今の楽器で） */
  shape(chord) {
    return chordShape(chord, this.inst);
  }

  /**
   * 楽譜と速さから、メロディとコードを準備する。
   * tune: { visualObj, qpm, meter, msPerMeasure, timing（setTiming の結果）, tracks（setUpAudio のトラック）}
   */
  setTune(tune) {
    const { visualObj, qpm, meter, msPerMeasure, timing } = tune;
    const msPerWhole = msPerMeasure / (meter.num / meter.den);
    const toNotes = (track) =>
      track
        .filter((e) => e.cmd === "note")
        .map((e) => ({ pitch: e.pitch, start: e.start * msPerWhole, end: (e.start + e.duration) * msPerWhole }));

    this.chords = chordSymbolsFromScore(visualObj, timing);
    this.estimated = this.chords.length === 0;
    // コード名からの自動伴奏は作らない（chordsOff）ので、トラックはすべて楽譜のパート
    const voiceTracks = tune.tracks;
    this.melody = frettedMelody(toNotes(voiceTracks[0] || []), this.inst).map((n) => ({
      ...n,
      end: n.start + Math.max(n.end - n.start - 40, (n.end - n.start) * 0.6),
    }));
    if (this.estimated) {
      const all = voiceTracks.flatMap(toNotes);
      const endMs = Math.max(0, ...all.map((n) => n.end));
      this.chords = estimateChords(all, msPerMeasure, endMs);
    }
    this.chordColors = new Map();
    for (const c of this.chords) {
      const name = chordDisplayName(c.chord);
      if (!this.chordColors.has(name)) this.chordColors.set(name, CHORD_COLORS[this.chordColors.size % CHORD_COLORS.length]);
    }
    this.beatMs = 60000 / qpm; // 1 拍の長さ（次のコードを予告し始める時間に使う）
    this.strums = [];
    if (this.isSolo()) {
      const measureStarts = timing.filter((ev) => ev.type === "event" && ev.measureStart).map((ev) => ev.milliseconds);
      const raw = toNotes(voiceTracks[0] || []);
      // 同じ時刻の音は、一番高い音をメロディにする
      const byStart = new Map();
      for (const n of raw) if (!byStart.has(n.start) || n.pitch > byStart.get(n.start).pitch) byStart.set(n.start, n);
      const melodyNotes = [...byStart.values()].sort((a, b) => a.start - b.start);
      const arr = buildSoloArrangement({ melodyNotes, chords: this.chords, measureStarts, beatMs: this.beatMs, inst: this.inst });
      this.melody = arr.melody.map((n) => ({ ...n, end: n.start + Math.max(n.end - n.start - 40, (n.end - n.start) * 0.6) }));
      // 同じ弦で続けて弾く音は「スライド」（指を離さずに横へ動かす）として線でつなぐ
      this.melody.forEach((n, i) => {
        const prev = this.melody[i - 1];
        n.slide = !!prev && prev.string === n.string && prev.fret > 0 && n.fret > 0 && prev.fret !== n.fret && n.start - prev.end < 160;
      });
      this.strums = arr.strums;
      // 和音の音（メロディの弦と開放弦を除く）を、弦の上を流れる棒にする
      this.chordBars = this.strums.flatMap((st) =>
        st.frets
          .map((fret, string) => ({ string, fret, start: st.start, end: st.end - 30, chord: st.chord }))
          .filter((b) => b.fret > 0 && b.string !== st.top && b.end - b.start >= 60)
      );
    } else {
      this.chordBars = chordBarsWithoutMelody(this.chords, this.melody, this.inst);
    }
    const shapeFrets = this.isSolo() ? this.strums.flatMap((st) => st.frets) : this.chords.flatMap((c) => this.shape(c.chord));
    const frets = this.melody.map((n) => n.fret).concat(shapeFrets);
    this.maxFret = Math.min(this.inst.frets, Math.max(5, ...frets));
  }

  /** ソロ・アレンジ：時刻 now に鳴っている和音と、次の和音 */
  strumAt(now) {
    let cur = null;
    let next = null;
    for (const st of this.strums) {
      if (st.start <= now && now < st.end) cur = st;
      if (st.start > now) {
        next = st;
        break;
      }
    }
    return { cur, next };
  }

  resize(width, height) {
    const dpr = window.devicePixelRatio || 1;
    this.width = width;
    this.height = height;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  chordAt(now) {
    let cur = null;
    let next = null;
    for (const c of this.chords) {
      if (c.start <= now) cur = c;
      else {
        next = c;
        break;
      }
    }
    return { cur, next };
  }

  /**
   * 次に押さえる場所を、指板に「輪」で予告する。
   * ・メロディ：次の音の場所に濃い青の輪（鳴ったら今までどおり塗りつぶしの丸になる）
   * ・コード：切り替わる 1 拍前から、次のコードの押さえる場所にそのコードの色の輪
   * "shrink" のときは、輪が大きいところから縮んでいき、ちょうど点の大きさになったときが弾くタイミング
   */
  drawHints(now, { sounding, next, fretX, yOf, r }) {
    const shrink = this.hintMode === "shrink";
    const leadMs = Math.max(this.beatMs, 600); // この時間だけ前から予告する
    const ring = (x, y, color, t, lead) => {
      // t：弾くまでの残り時間
      const k = shrink ? Math.min(1, Math.max(0, t / lead)) : 0;
      const radius = r * (1 + k * 1.6);
      ctx.globalAlpha = shrink ? 1 - k * 0.6 : 1;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    const ctx = this.ctx;
    // 次のコード
    if (next && next.start - now <= leadMs) {
      const color = this.chordColor(next.chord);
      next.shape.forEach((f, s) => {
        if (f > 0) ring(fretX(f), yOf(s), color, next.start - now, leadMs);
      });
    }
    // 次のメロディの音（今鳴っている音の次）
    const upcoming = this.melody.find((n) => n.start > now && n !== sounding);
    if (upcoming) {
      const t = upcoming.start - now;
      // "ring" は次の音をずっと出す。"shrink" は予告の時間に入ってから出す
      if (!shrink || t <= leadMs) ring(fretX(upcoming.fret), yOf(upcoming.string), MELODY_COLOR, t, leadMs);
    }
  }

  /** コード名ごとの色（曲の中で出てきた順に色を割り当てる） */
  chordColor(chord) {
    return this.chordColors.get(chordDisplayName(chord)) || CHORD_COLORS[0];
  }

  // ウクレレを構えたときの向きで描く：左がヘッド（ナット）、右が胴。弦の並びは TAB 譜と同じで、上の線が 1弦（ラ）、下の線が 4弦（ソ）。
  // メロディは右から左へ弦の上を流れてきて、指板の右の線に届いたら弾く。
  draw(now) {
    const { ctx, width: W, height: H } = this;
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const headerH = this.headerHeight(); // 今のコード名と、次のコードの押さえ方の小さな図
    const chordLaneH = 26;
    const fretNumH = 16;
    const top = headerH + chordLaneH;
    const nStr = this.inst.strings.length;
    const laneH = Math.min(120, (H - top - fretNumH) / nStr);
    const yOf = (s) => top + laneH * (nStr - 1 - s) + laneH / 2; // TAB 譜と同じ並び：上が 1弦、下が一番太い弦
    const bottom = top + laneH * nStr;

    const labelW = W < 500 ? 36 : 46; // 弦の名前の幅（スマホの縦画面では狭くして、指板と流れる場所を広くする）
    const openW = Math.max(18, Math.min(34, W * 0.05));
    const fretW = Math.max(16, Math.min(56, (W * (W >= 700 ? 0.5 : 0.58) - labelW - openW) / this.maxFret));
    const nutX = labelW + openW;
    const hitX = nutX + this.maxFret * fretW + 6; // ここに届いたら弾く
    const fretX = (f) => (f === 0 ? labelW + openW / 2 : nutX + (f - 0.5) * fretW);
    const windowMs = W - hitX < 260 ? 2000 : FRET_FALL_MS;
    const pxPerMs = (W - hitX) / windowMs;
    const tx = (t) => hitX + (t - now) * pxPerMs;

    const { cur, next } = this.chordAt(now);
    const solo = this.isSolo();
    const strum = solo ? this.strumAt(now) : { cur: null, next: null };

    // 上：今のコードと次のコード
    ctx.textAlign = "left";
    ctx.fillStyle = "#4a5568";
    ctx.font = "11px system-ui, sans-serif";
    const label = this.estimated ? "コード（推定）" : "コード";
    ctx.fillText(label, 8, 12);
    let leftW = ctx.measureText(label).width;
    if (cur) {
      ctx.fillStyle = this.chordColor(cur.chord);
      ctx.font = "bold 24px system-ui, sans-serif";
      ctx.fillText(chordDisplayName(cur.chord), 8, 36);
      leftW = Math.max(leftW, ctx.measureText(chordDisplayName(cur.chord)).width);
    }
    // ソロ・アレンジでは、次の「節目の和音」の押さえ方（メロディの音を含む）を出す
    const nextGrip = solo ? strum.next && { chord: strum.next.chord, shape: strum.next.frets } : next && { chord: next.chord, shape: this.shape(next.chord) };
    if (nextGrip) {
      // 今のコード名のすぐ右に、次のコードの名前と押さえ方の小さな図（下の指板と同じ向き）を並べる
      let x = 8 + leftW + 18;
      ctx.fillStyle = "#4a5568";
      ctx.font = "12px system-ui, sans-serif";
      ctx.fillText("次", x, 34);
      x += ctx.measureText("次").width + 4;
      const nm = chordDisplayName(nextGrip.chord);
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.fillStyle = this.chordColor(nextGrip.chord);
      ctx.fillText(nm, x, 34);
      x += ctx.measureText(nm).width + 8;
      const dw = Math.min(150, Math.max(96, W * 0.26));
      drawMiniChord(ctx, nextGrip.shape, this.chordColor(nextGrip.chord), x, 6, dw, headerH - 12);
    }
    ctx.textAlign = "center";

    // 指板（木の色）と、流れてくる場所（暗い色）
    ctx.fillStyle = "#f7e9d7";
    ctx.fillRect(0, top, hitX, bottom - top);
    ctx.fillStyle = "#1f2433";
    ctx.fillRect(hitX, top - chordLaneH, W - hitX, bottom - top + chordLaneH);

    // コードの帯（右から流れてくる。色はコードごと）
    for (let i = 0; i < this.chords.length; i++) {
      const c = this.chords[i];
      const end = i + 1 < this.chords.length ? this.chords[i + 1].start : c.start + 4000;
      if (end < now || c.start > now + windowMs) continue;
      const x1 = Math.max(tx(c.start), hitX);
      const x2 = Math.min(tx(end), W);
      if (x2 - x1 < 2) continue;
      ctx.fillStyle = this.chordColor(c.chord);
      roundRect(ctx, x1 + 1, top - chordLaneH + 3, x2 - x1 - 2, chordLaneH - 6, 5);
      ctx.fill();
      if (x2 - x1 > 22) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x1, top - chordLaneH, x2 - x1, chordLaneH);
        ctx.clip();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(chordDisplayName(c.chord), x1 + 6, top - chordLaneH / 2);
        ctx.restore();
        ctx.textAlign = "center";
      }
    }

    // 弦の名前、弦、フレット
    ctx.font = "12px system-ui, sans-serif";
    this.inst.strings.forEach((st, i) => {
      ctx.fillStyle = "#4a5568";
      if (laneH >= 30) {
        ctx.fillText(`${nStr - i} ${st.label}`, labelW / 2, yOf(i) - 7);
        ctx.font = "10px system-ui, sans-serif";
        ctx.fillText(`(${st.name})`, labelW / 2, yOf(i) + 8);
      } else {
        // 弦の間が狭いとき（ギターの横画面など）は 1 行にまとめる
        ctx.font = `${Math.max(9, Math.min(12, laneH - 4))}px system-ui, sans-serif`;
        ctx.fillText(`${nStr - i} ${st.label}`, labelW / 2, yOf(i));
      }
      ctx.font = "12px system-ui, sans-serif";
      ctx.fillStyle = "#718096";
      ctx.fillRect(labelW, yOf(i) - 1, hitX - labelW, 2);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(hitX, yOf(i) - 1, W - hitX, 2);
    });
    ctx.fillStyle = "#4a5568";
    ctx.fillRect(nutX - 3, top + 4, 5, bottom - top - 8); // ナット
    ctx.fillStyle = "#a0aec0";
    for (let f = 1; f <= this.maxFret; f++) ctx.fillRect(nutX + f * fretW - 1, top + 4, 2, bottom - top - 8);
    ctx.fillStyle = "#718096";
    ctx.font = "10px system-ui, sans-serif";
    ctx.fillText("開放", fretX(0), bottom + fretNumH / 2);
    for (let f = 1; f <= this.maxFret; f++) ctx.fillText(String(f), fretX(f), bottom + fretNumH / 2);

    // 弦の上を流れる棒は 2 種類：コード（コード名の帯と同じ色を少し透かす）とメロディ（濃い青）。中にフレット番号
    // 開放弦（0）のコードの音は流さない。同じ弦でメロディと重なるところはメロディだけを流す
    const barH = Math.max(12, Math.min(40, laneH * 0.62));
    const fontPx = Math.max(10, Math.min(14, barH - 3));
    const bar = (s, t1, t2, fill, text, textColor) => {
      const x1 = Math.max(tx(t1), hitX);
      const x2 = Math.min(tx(t2), W);
      if (x2 - x1 <= 0) return;
      const y = yOf(s) - barH / 2;
      ctx.fillStyle = fill;
      roundRect(ctx, x1, y, x2 - x1, barH, Math.min(6, barH / 2));
      ctx.fill();
      if (x2 - x1 > 12) {
        ctx.fillStyle = textColor;
        ctx.font = `bold ${fontPx}px system-ui, sans-serif`;
        ctx.fillText(text, Math.min(x1 + 8, x2 - 6), y + barH / 2 + 0.5);
      }
    };
    for (const b of this.chordBars) {
      if (b.end < now || b.start > now + windowMs) continue;
      const on = b.start <= now;
      // いちばん上のコード名の帯と同じ色を、少し透かして使う
      ctx.globalAlpha = on ? CHORD_FLOW_ALPHA_ON : CHORD_FLOW_ALPHA;
      bar(b.string, b.start, b.end, this.chordColor(b.chord), String(b.fret), "#fff");
      ctx.globalAlpha = 1;
    }
    let sounding = null;
    for (const n of this.melody) {
      if (n.end < now || n.start > now + windowMs) continue;
      const on = n.start <= now;
      if (on) sounding = n;
      bar(n.string, n.start, n.end, on ? MELODY_ON : MELODY_COLOR, String(n.fret), "#fff");
    }
    if (solo) {
      // スライド：同じ弦で続く 2 つの音を線でつなぐ（指を離さずに横へ動かす）
      ctx.strokeStyle = MELODY_ON;
      ctx.lineWidth = 3;
      for (let i = 1; i < this.melody.length; i++) {
        const n = this.melody[i];
        if (!n.slide || n.start < now - 200 || this.melody[i - 1].end > now + windowMs) continue;
        const x1 = Math.max(tx(this.melody[i - 1].end), hitX);
        const x2 = Math.min(tx(n.start), W);
        if (x2 <= x1) continue;
        const y = yOf(n.string);
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();
      }
      // 節目の和音（ジャラーン）：鳴らす弦の範囲に、コードの色の縦の線を引く
      // 弾くタイミングの線より左（指板の側）へははみ出さないように、右側だけに描く
      ctx.save();
      ctx.beginPath();
      ctx.rect(hitX, top, W - hitX, bottom - top);
      ctx.clip();
      for (const st of this.strums) {
        const x = tx(st.start);
        if (x < hitX - 2 || x > W) continue;
        const played = st.frets.map((f, i) => (f >= 0 ? i : -1)).filter((i) => i >= 0);
        if (played.length < 2) continue;
        const yTop = yOf(Math.max(...played)) - barH / 2;
        const yBottom = yOf(Math.min(...played)) + barH / 2;
        ctx.fillStyle = this.chordColor(st.chord);
        roundRect(ctx, x - 3, yTop, 6, yBottom - yTop, 3);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = "rgba(251, 211, 141, 0.95)";
    ctx.fillRect(hitX - 1, top - chordLaneH, 3, bottom - top + chordLaneH); // 弾くタイミングの線

    // 今のコードの押さえ方（コードの色）
    const r = Math.max(5, Math.min(16, laneH * 0.3, fretW * 0.36));
    // ソロ・アレンジでは、節目の和音を鳴らしている間だけ、その押さえ方を出す（メロディの弦は下の青い丸で出す）
    const grip = solo ? strum.cur && { chord: strum.cur.chord, shape: strum.cur.frets.map((f, s) => (s === strum.cur.top ? 0 : f)) } : cur && { chord: cur.chord, shape: this.shape(cur.chord) };
    // 押さえる指（ソロ・アレンジでは、メロディの音も含めた和音全体で決める）
    const gripFingers = grip && chordFingering(solo ? strum.cur.frets : grip.shape);
    if (grip) {
      const color = this.chordColor(grip.chord);
      ctx.globalAlpha = 0.5; // コードの印は透けた薄い色にして、メロディの印を目立たせる
      grip.shape.forEach((f, s) => {
        if (f < 0) {
          // 弾かない弦（ギター）は、開放の位置に × を出す
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#c53030";
          ctx.font = `bold ${Math.max(11, Math.min(16, laneH * 0.6))}px system-ui, sans-serif`;
          ctx.fillText("×", fretX(0), yOf(s));
          ctx.globalAlpha = 0.5;
          return;
        }
        if (f === 0) return; // 開放弦の丸は出さない（押さえる場所だけを表示する）
        ctx.beginPath();
        ctx.arc(fretX(f), yOf(s), r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        // 丸の真ん中に押さえる指の名前（人・中・薬・小）。丸は薄いので、文字は濃い色ではっきり出す
        if (gripFingers && gripFingers[s] >= 0 && r >= 7) {
          ctx.globalAlpha = 1;
          drawFingerName(ctx, gripFingers[s], fretX(f), yOf(s), r, "#1a202c");
          ctx.globalAlpha = 0.5;
        }
      });
      ctx.globalAlpha = 1;
    }
    // 次に押さえる場所の予告（設定で切り替え）
    if (this.hintMode !== "off") {
      const nextHint = solo ? strum.next && { start: strum.next.start, chord: strum.next.chord, shape: strum.next.frets.map((f, s) => (s === strum.next.top ? 0 : f)) } : next && { start: next.start, chord: next.chord, shape: this.shape(next.chord) };
      this.drawHints(now, { sounding, next: nextHint, fretX, yOf, r });
    }

    // 今鳴っているメロディの場所（濃い青。白いふち）
    if (sounding) {
      const x = fretX(sounding.fret);
      const y = yOf(sounding.string);
      ctx.beginPath();
      ctx.arc(x, y, r * 1.15, 0, Math.PI * 2);
      ctx.fillStyle = MELODY_COLOR;
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText(String(sounding.fret), x, y);
    }
  }
}

// 流れてくるコードの棒：コード名の帯と同じ色を少し透かす（鳴っている間は少し濃く）
const CHORD_FLOW_ALPHA = 0.55;
const CHORD_FLOW_ALPHA_ON = 0.8;
// メロディ（主旋律）：濃い青（鳴っている間は明るい青）
const MELODY_COLOR = "#1e4fa8";
const MELODY_ON = "#3b82f6";

/**
 * 弦の上を流れるコードの棒を作る。開放弦（0）は除き、同じ弦でメロディが鳴っている間は切り取る
 * 戻り値：[{ string, fret, start, end }]
 */
function chordBarsWithoutMelody(chords, melody, inst) {
  const bars = [];
  chords.forEach((c, i) => {
    const end = (i + 1 < chords.length ? chords[i + 1].start : c.start + 4000) - 30;
    chordShape(c.chord, inst).forEach((fret, string) => {
      if (fret <= 0) return; // 開放弦と弾かない弦は流さない
      let pieces = [[c.start, end]];
      for (const n of melody) {
        if (n.string !== string || n.end <= c.start || n.start >= end) continue;
        pieces = pieces.flatMap(([a, b]) => {
          if (n.end <= a || n.start >= b) return [[a, b]];
          const out = [];
          if (n.start - 20 > a) out.push([a, n.start - 20]);
          if (n.end + 20 < b) out.push([n.end + 20, b]);
          return out;
        });
      }
      for (const [a, b] of pieces) if (b - a >= 60) bars.push({ string, fret, start: a, end: b, chord: c.chord });
    });
  });
  return bars;
}

/**
 * コードの押さえ方の小さな図。下の指板と同じ向き（左がナット、上が 1弦、下が 4弦）で、押さえる場所を点で示す。
 * 高い位置を押さえるコードは、左端に始まりのフレット番号を出す。
 */
const FINGER_NAMES = ["人", "中", "薬", "小"]; // 人差し指・中指・薬指・小指

/**
 * 押さえ方 shape（弦ごとのフレット。-1 は弾かない、0 は開放弦）を、どの指で押さえるかを決める。
 * 返り値は弦ごとの指（0 = 人差し指 … 3 = 小指、押さえない弦は -1）。4 本の指で足りなければ null。
 * - 押さえる場所が 1 つだけなら、フレットの番号の指（1 フレット = 人差し指、3 フレット = 薬指。C の 0003 は薬指）
 * - いちばん低いフレットに 2 つ以上あり、そこから 1弦までをまとめて押さえられ、さらに
 *   「3 つ以上ある」「1弦までつながって並ぶ」「指が 4 本では足りない」のどれかなら、人差し指のセーハ
 * - 残りは、フレットの低い順（同じフレットなら低い弦から）に、人差し指・中指・薬指・小指と割り当てる
 */
function chordFingering(shape) {
  // 押さえる指を決める（0=人 1=中 2=薬 3=小、-1=押さえない）。決まり：
  //  1. ヘッドに近いフレットから、人 → 中 → 薬 → 小 の順に並べる（逆向きにしない）
  //  2. 同じフレットで 2 本以上の指を使うときは、指を交差させない
  //     （ウクレレは画面の上の弦＝1弦側から人・中…。ギターは教本どおり 6弦側から）
  //  3. 1 つのコードの幅は 4 フレットまで（それより広い形は押さえられないので null）
  //  4. 小指はなるべく使わない（3 本で押さえられるときは 人・中・薬 だけにする）
  const uke = shape.length === 4;
  const fingers = shape.map(() => -1);
  const pressed = shape.map((f, s) => ({ f, s })).filter((p) => p.f > 0);
  if (!pressed.length) return fingers;
  const minF = Math.min(...pressed.map((p) => p.f));
  const maxF = Math.max(...pressed.map((p) => p.f));
  if (maxF - minF > 3) return null;
  if (pressed.length === 1) {
    const f = pressed[0].f;
    fingers[pressed[0].s] = Math.min(uke ? 2 : 3, f <= 4 ? f - 1 : 0);
    return fingers;
  }
  const atMin = pressed.filter((p) => p.f === minF);
  let next = 0;
  let rest = pressed;
  const from = Math.min(...atMin.map((p) => p.s));
  const strs = atMin.map((p) => p.s);
  const runToFirst = strs[strs.length - 1] === shape.length - 1 && strs.every((s, i) => i === 0 || s === strs[i - 1] + 1); // 1弦までつながって並ぶ
  const needBarre = atMin.length >= 3 || runToFirst || pressed.length > 4; // G（0232）のように指が足りる形はセーハにしない
  const barreOk = needBarre && atMin.length >= 2 && pressed.some((p) => p.f > minF) && shape.slice(from).every((f) => f >= minF);
  if (barreOk) {
    for (const p of atMin) fingers[p.s] = 0;
    rest = pressed.filter((p) => p.f > minF);
    next = 1;
  }
  // フレットの低い順。同じフレットは、ウクレレは 1弦側（画面の上）から、ギターは 6弦側から
  rest.sort((a, b) => a.f - b.f || (uke ? b.s - a.s : a.s - b.s));
  // 1 フレットごとに 1 本の指を受け持つ（1 と 3 フレットなら 人・薬。間があいたら指も 1 本とばす）
  let spread = rest.map(() => 0);
  let n = next;
  for (let k = 0; k < rest.length; k++) {
    spread[k] = Math.max(n, rest[k].f - minF);
    n = spread[k] + 1;
  }
  if (spread.length && spread[spread.length - 1] > 3) spread = null; // 指が足りない
  // 小指を使う形で、3 本で足りるなら、奥の指から順に薬指以下へ詰める（並び順は変えない）
  if (spread && spread.includes(3) && next + rest.length <= 3) {
    let limit = 2;
    for (let k = rest.length - 1; k >= 0; k--) {
      spread[k] = Math.min(spread[k], limit);
      limit = spread[k] - 1;
    }
    if (spread[0] < next) spread = null;
  }
  if (!spread) {
    // 詰めて割り当てる
    if (next + rest.length > 4) return null;
    spread = rest.map((_, k) => next + k);
  }
  rest.forEach((p, k) => { fingers[p.s] = spread[k]; });
  return fingers;
}

/** 丸（中心 x, y、半径 r）の真ん中に指の名前を書く */
function drawFingerName(ctx, finger, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `bold ${Math.round(Math.min(r * 1.3, 18))}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(FINGER_NAMES[finger], x, y + 0.5);
  ctx.restore();
}

function drawMiniChord(ctx, shape, color, x, y, w, h) {
  const fingering = chordFingering(shape);
  const pressed = shape.filter((f) => f > 0);
  const maxF = pressed.length ? Math.max(...pressed) : 0;
  const base = maxF > 4 ? Math.min(...pressed) : 1; // 1〜4 フレットに収まらなければ、始まりをずらす
  const cols = Math.max(4, maxF - base + 1);
  const labelW = (base > 1 ? 12 : 0) + (shape.includes(-1) ? 9 : 0); // 始まりのフレット番号と × の場所
  const gx = x + labelW;
  const gw = w - labelW;
  const colW = gw / cols;
  const nStr = shape.length;
  const rowH = h / nStr;
  const yOf = (s) => y + rowH * (nStr - 1 - s) + rowH / 2;
  ctx.fillStyle = "#fff";
  ctx.fillRect(x, y, w, h);
  // 弦（横線）とフレット（縦線）
  ctx.fillStyle = "#a0aec0";
  for (let s = 0; s < nStr; s++) ctx.fillRect(gx, yOf(s) - 0.5, gw, 1);
  for (let c = 1; c <= cols; c++) ctx.fillRect(gx + c * colW - 0.5, y + 2, 1, h - 4);
  ctx.fillStyle = "#4a5568";
  ctx.fillRect(gx - 1, y + 2, base === 1 ? 3 : 1, h - 4); // ナット（ずらしたときは細い線）
  if (base > 1) {
    ctx.font = "10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(base), x + 6, y + h / 2);
  }
  // 押さえる場所
  const r = Math.max(3.5, Math.min(colW, rowH) * 0.45);
  ctx.fillStyle = color;
  shape.forEach((f, s) => {
    if (f < 0) {
      // 弾かない弦は、ナットの左に小さな × を出す
      ctx.save();
      ctx.fillStyle = "#c53030";
      ctx.font = `bold ${Math.max(8, Math.min(11, rowH))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("×", gx - 5, yOf(s));
      ctx.restore();
      return;
    }
    if (f === 0) return;
    const cx = gx + (f - base + 0.5) * colW;
    ctx.beginPath();
    ctx.arc(cx, yOf(s), r, 0, Math.PI * 2);
    ctx.fill();
    // 丸の真ん中に、押さえる指の名前（人・中・薬・小）
    if (fingering && fingering[s] >= 0 && r >= 5) drawFingerName(ctx, fingering[s], cx, yOf(s), r, "#fff");
  });
}

// コードの色（指板の点とコード名に使う。メロディの濃い青と見分けやすい色）
const CHORD_COLORS = ["#38a169", "#805ad5", "#d53f8c", "#dd6b20", "#319795", "#975a16", "#e53e3e", "#718096"];
