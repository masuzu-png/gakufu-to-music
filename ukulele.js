// ウクレレ（ハイG：4弦から ソ・ド・ミ・ラ = G4 C4 E4 A4）の表示。
// ・メロディ：弾く弦の上から「フレット番号」の棒が落ちてきて、下の指板で押さえる場所が光る
// ・コード：今のコードと次のコードの名前と押さえ方の図を右側に出す。指板にも今のコードの押さえ方を薄く出す
// コード名は楽譜に書かれたもの（C、Am など）を使い、書かれていなければ音から推定する。

const UKE_STRINGS = [
  { name: "G", label: "ソ", midi: 67 }, // 4弦（ハイG）
  { name: "C", label: "ド", midi: 60 }, // 3弦
  { name: "E", label: "ミ", midi: 64 }, // 2弦
  { name: "A", label: "ラ", midi: 69 }, // 1弦
];
const UKE_LOWEST = 60; // ハイG で出せる一番低い音（C4）
const UKE_HIGHEST = 81; // 1弦 12 フレット（A5）
const UKE_FALL_MS = 3000;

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

/** コードのウクレレの押さえ方（4 本のフレット）を返す */
function ukuleleShape(chord) {
  const key = chordDisplayName(chord);
  if (UKE_SHAPES[key]) return UKE_SHAPES[key];
  if (shapeCache.has(key)) return shapeCache.get(key);
  const shape = findShape(chord);
  shapeCache.set(key, shape);
  return shape;
}

// 0〜5 フレットの組み合わせから、コードの音をすべて含み（5 度は省いてよい）、押さえやすいものを探す
function findShape({ root, quality }) {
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

// ---------- 楽譜から、メロディとコードを取り出す ----------

/** 楽譜に書かれたコード名を、時刻（ミリ秒）付きで返す */
function chordSymbolsFromScore(visualObj, qpm) {
  const list = [];
  for (const ev of visualObj.setTiming(qpm, 0)) {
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

/** メロディ（いちばん上のパート）の音を、ウクレレで弾ける高さ・弦・フレットにする */
function ukuleleMelody(trackNotes) {
  // 同じ時刻に複数の音があれば、一番高い音をメロディとする
  const byStart = new Map();
  for (const n of trackNotes) {
    const prev = byStart.get(n.start);
    if (!prev || n.pitch > prev.pitch) byStart.set(n.start, n);
  }
  return [...byStart.values()]
    .sort((a, b) => a.start - b.start)
    .map((n) => {
      let p = n.pitch;
      while (p < UKE_LOWEST) p += 12; // 低すぎる音はオクターブ上げる
      while (p > UKE_HIGHEST) p -= 12; // 高すぎる音はオクターブ下げる
      // 一番低いフレットで弾ける弦を選ぶ
      let best = null;
      UKE_STRINGS.forEach((s, i) => {
        const fret = p - s.midi;
        if (fret >= 0 && fret <= 12 && (!best || fret < best.fret)) best = { string: i, fret };
      });
      return { ...n, pitch: p, string: best.string, fret: best.fret };
    });
}

// ---------- 描画 ----------

class UkuleleView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.melody = [];
    this.chords = [];
    this.estimated = false;
  }

  setTune(visualObj, qpm) {
    const meter = visualObj.getMeterFraction();
    const msPerMeasure = visualObj.millisecondsPerMeasure(qpm);
    const msPerWhole = msPerMeasure / (meter.num / meter.den);
    const audio = visualObj.setUpAudio();
    const toNotes = (track) =>
      track
        .filter((e) => e.cmd === "note")
        .map((e) => ({ pitch: e.pitch, start: e.start * msPerWhole, end: (e.start + e.duration) * msPerWhole }));

    this.chords = chordSymbolsFromScore(visualObj, qpm);
    this.estimated = this.chords.length === 0;
    // コード名があるときは、最後のトラックが abcjs の作った伴奏なので除く
    const voiceTracks = this.estimated ? audio.tracks : audio.tracks.slice(0, -1);
    this.melody = ukuleleMelody(toNotes(voiceTracks[0] || [])).map((n) => ({
      ...n,
      end: n.start + Math.max(n.end - n.start - 40, (n.end - n.start) * 0.6),
    }));
    if (this.estimated) {
      const all = voiceTracks.flatMap(toNotes);
      const endMs = Math.max(0, ...all.map((n) => n.end));
      this.chords = estimateChords(all, msPerMeasure, endMs);
    }
    const frets = this.melody.map((n) => n.fret).concat(this.chords.flatMap((c) => ukuleleShape(c.chord)));
    this.maxFret = Math.min(12, Math.max(5, ...frets));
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

  draw(now) {
    const { ctx, width: W, height: H } = this;
    if (!W) return;
    ctx.clearRect(0, 0, W, H);

    const panelW = Math.round(W * (W >= 700 ? 0.3 : 0.36));
    const LW = W - panelW; // 落ちてくるノーツと指板の幅
    const laneW = LW / 4;
    const xOf = (s) => laneW * s + laneW / 2;
    const neckH = Math.round(H * 0.45);
    const fallH = H - neckH;
    const pxPerMs = fallH / UKE_FALL_MS;
    const yOf = (t) => fallH - (t - now) * pxPerMs;

    // 落ちてくる場所の背景と弦のレーン
    ctx.fillStyle = "#1f2433";
    ctx.fillRect(0, 0, LW, fallH);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let s = 1; s < 4; s++) ctx.fillRect(Math.round(laneW * s), 0, 1, fallH);

    // メロディの棒（中にフレット番号）
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let sounding = null;
    for (const n of this.melody) {
      if (n.end < now || n.start > now + UKE_FALL_MS) continue;
      const top = Math.max(yOf(n.end), -4);
      const bottom = Math.min(yOf(n.start), fallH);
      if (bottom - top <= 0) continue;
      const on = n.start <= now;
      if (on) sounding = n;
      ctx.fillStyle = on ? "#fbd38d" : "#ed8936";
      roundRect(ctx, laneW * n.string + 6, top, laneW - 12, bottom - top, 6);
      ctx.fill();
      if (bottom - top > 14) {
        ctx.fillStyle = "#1a202c";
        ctx.font = "bold 13px system-ui, sans-serif";
        ctx.fillText(String(n.fret), xOf(n.string), bottom - 9);
      }
    }
    ctx.fillStyle = "rgba(251, 211, 141, 0.9)";
    ctx.fillRect(0, fallH - 2, LW, 2);

    // 指板（上が 0 フレット。横に並ぶ 4 本の線が弦）
    const { cur, next } = this.chordAt(now);
    const nutY = fallH + 34;
    const fretH = (neckH - 34 - 10) / this.maxFret;
    ctx.fillStyle = "#f7e9d7";
    ctx.fillRect(0, fallH, LW, neckH);
    ctx.fillStyle = "#4a5568";
    ctx.fillRect(xOf(0) - 4, nutY - 3, xOf(3) - xOf(0) + 8, 4); // ナット
    ctx.fillStyle = "#a0aec0";
    for (let f = 1; f <= this.maxFret; f++) ctx.fillRect(xOf(0), nutY + f * fretH, xOf(3) - xOf(0), 2);
    ctx.fillStyle = "#718096";
    for (let s = 0; s < 4; s++) ctx.fillRect(xOf(s) - 1, nutY, 2, this.maxFret * fretH);
    ctx.font = "10px system-ui, sans-serif";
    ctx.fillStyle = "#718096";
    for (let f = 1; f <= this.maxFret; f++) ctx.fillText(String(f), 10, nutY + (f - 0.5) * fretH);
    UKE_STRINGS.forEach((s, i) => ctx.fillText(`${s.label}(${s.name})`, xOf(i), fallH + 9));

    const dot = (s, fret, color, r, ring) => {
      const y = fret === 0 ? nutY - 11 : nutY + (fret - 0.5) * fretH;
      if (fret === 0) r = Math.min(r, 7);
      ctx.beginPath();
      ctx.arc(xOf(s), y, r, 0, Math.PI * 2);
      if (ring || fret === 0) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.fill();
      }
    };
    // 今のコードの押さえ方（青）
    if (cur) ukuleleShape(cur.chord).forEach((f, s) => dot(s, f, "rgba(49,130,206,0.55)", Math.min(9, fretH * 0.32)));
    // 今鳴っているメロディの場所（オレンジ）
    if (sounding) {
      dot(sounding.string, sounding.fret, "#dd6b20", Math.min(12, fretH * 0.42));
      if (sounding.fret > 0) {
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.fillText(String(sounding.fret), xOf(sounding.string), nutY + (sounding.fret - 0.5) * fretH);
      }
    }

    // 右側：今のコードと次のコード
    const px = LW;
    ctx.fillStyle = "#fff";
    ctx.fillRect(px, 0, panelW, H);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(px, 0, 1, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#4a5568";
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(this.estimated ? "コード（音から推定）" : "コード", px + panelW / 2, 12);
    ctx.fillStyle = "#4a5568";
    ctx.font = "11px system-ui, sans-serif";
    if (panelW >= H * 0.8) {
      // 横長（スマホの横画面など）：今のコードと次のコードを横に並べる
      const half = panelW / 2;
      ctx.fillText("次", px + half + half / 2, 30);
      drawChordBox(ctx, cur && cur.chord, px + 6, 24, half - 6, H - 30, true);
      drawChordBox(ctx, next && next.chord, px + half + half * 0.1, 40, half * 0.8, H - 46, false);
    } else {
      const bigH = H * 0.5;
      drawChordBox(ctx, cur && cur.chord, px + 8, 24, panelW - 16, bigH, true);
      ctx.fillStyle = "#4a5568";
      ctx.font = "11px system-ui, sans-serif";
      ctx.fillText("次", px + panelW / 2, 24 + bigH + 12);
      drawChordBox(ctx, next && next.chord, px + panelW * 0.2, 24 + bigH + 22, panelW * 0.6, H - (24 + bigH + 22) - 6, false);
    }
  }
}

// コード名と押さえ方の図（縦に 4 本の弦、横線がフレット）を描く
function drawChordBox(ctx, chord, x, y, w, h, big) {
  if (!chord) return;
  const name = chordDisplayName(chord);
  const shape = ukuleleShape(chord);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = big ? "#2b6cb0" : "#4a5568";
  ctx.font = `bold ${big ? 22 : 15}px system-ui, sans-serif`;
  ctx.fillText(name, x + w / 2, y + (big ? 12 : 8));

  const top = y + (big ? 46 : 32); // コード名の下に、開放弦の丸を描く余白をとる
  const pressed = shape.filter((f) => f > 0);
  const base = pressed.length && Math.max(...pressed) > 5 ? Math.min(...pressed) : 1; // 高い位置なら開始フレットをずらす
  const rows = 4;
  const gw = Math.min(w * 0.8, (h - (top - y) - 8) * 0.75);
  const gh = Math.max(20, Math.min(h - (top - y) - 8, gw * 1.3));
  const gx = x + (w - gw) / 2;
  const sx = gw / 3;
  const fh = gh / rows;
  ctx.strokeStyle = "#4a5568";
  ctx.lineWidth = 1;
  for (let s = 0; s < 4; s++) {
    ctx.beginPath();
    ctx.moveTo(gx + s * sx, top);
    ctx.lineTo(gx + s * sx, top + gh);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.lineWidth = r === 0 && base === 1 ? 4 : 1;
    ctx.beginPath();
    ctx.moveTo(gx, top + r * fh);
    ctx.lineTo(gx + gw, top + r * fh);
    ctx.stroke();
  }
  if (base > 1) {
    ctx.fillStyle = "#4a5568";
    ctx.font = "10px system-ui, sans-serif";
    ctx.fillText(`${base}`, gx - 10, top + fh / 2);
  }
  const r = Math.min(sx, fh) * 0.32;
  shape.forEach((f, s) => {
    const cx = gx + s * sx;
    if (f === 0) {
      ctx.strokeStyle = "#2b6cb0";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const or = Math.min(r * 0.8, big ? 6 : 4.5);
      ctx.arc(cx, top - or - 4, or, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#2b6cb0";
      ctx.beginPath();
      ctx.arc(cx, top + (f - base + 0.5) * fh, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
