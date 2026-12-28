// 楽譜 to ミュージック
// 楽譜（ABC 記譜法）を表示して再生し、次に弾く音を上から落とし（ピアノ）、または弦の上を流し（ウクレレ・ギター）、
// 鳴っている音の場所を光らせる。

const DO_RE_MI = ["ド", "", "レ", "", "ミ", "ファ", "", "ソ", "", "ラ", "", "シ"];
const LEAD_IN_MS = 2000; // 再生前に、最初の音が落ちてくるまでの待ち時間
const RESUME_LEAD_MS = 1000; // 一時停止から続けるとき、音が鳴り始めるまでの待ち時間
// 落ちてくるノーツと鍵盤の高さは、画面の高さに合わせて決める（横画面では低くする）
let rollHeight = 200;
const BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];

const els = {
  songSelect: document.getElementById("song-select"),
  score: document.getElementById("score"),
  play: document.getElementById("play-btn"),
  stop: document.getElementById("stop-btn"),
  tempoValue: document.getElementById("tempo-value"),
  slower: document.getElementById("slower-btn"),
  faster: document.getElementById("faster-btn"),
  scoreBtn: document.getElementById("score-btn"),
  toolbar: document.getElementById("toolbar"),
  status: document.getElementById("status"),
  keyboard: document.getElementById("keyboard"),
  keyboardScroll: document.getElementById("keyboard-scroll"),
  abcText: document.getElementById("abc-text"),
  apply: document.getElementById("apply-btn"),
  fileInput: document.getElementById("file-input"),
  roll: document.getElementById("roll"),
  keyWidth: document.getElementById("key-width"),
  avDelay: document.getElementById("av-delay"),
  avDelayValue: document.getElementById("av-delay-value"),
  avDelayNote: document.getElementById("av-delay-note"),
  keyWidthValue: document.getElementById("key-width-value"),
  fit: document.getElementById("fit-btn"),
  repeat: document.getElementById("repeat-btn"),
  loop: document.getElementById("loop-btn"),
  loopLabel: document.getElementById("loop-label"),
  instrument: document.getElementById("instrument"),
  seek: document.getElementById("seek"),
  hintMode: document.getElementById("hint-mode"),
  arrangement: document.getElementById("arrangement"),
  ukeFrets: document.getElementById("uke-frets"),
  sound: document.getElementById("sound"),
  scoreMode: document.getElementById("score-mode"),
  hands: document.getElementById("hands"),
  handsNote: document.getElementById("hands-note"),
  scoreCard: document.getElementById("score-card"),
  seekTime: document.getElementById("seek-time"),
  fretboard: document.getElementById("fretboard"),
  keyboardCard: document.querySelector(".keyboard-card"),
};

let visualObj = null; // 表示中の楽譜
let synth = null; // 音を鳴らす部品
let timer = null; // 楽譜の進行に合わせて呼ばれるタイマー
let keyEls = new Map(); // MIDI 番号 → 鍵盤の要素
let whiteKeyCount = 0;
let litKeys = new Set(); // 光らせている鍵盤の MIDI 番号
let litScoreEls = [];
let playing = false;
let paused = false; // 一時停止中か
let pausedMs = 0; // 一時停止した位置（その時の速さでのミリ秒）
let pausedQpm = 0;
let startAt = 0; // 曲の始まり（0 ミリ秒）にあたる performance.now() の値
let frameId = 0;
let startTimeout = 0;
let playQpm = 0; // 今鳴らしている速さ（1 分間の四分音符の数）
let audioStarted = false; // 最初の待ち時間が終わって音が鳴り始めたか
let tempoDebounce = 0;

// 楽器の音色（General MIDI の番号）。楽器に合わせるときの音と、選べる音色（種類ごとに代表的なもの 1 つ）
const SOUND_PROGRAM = { piano: 0, ukulele: 24, guitar: 25 }; // 0 = ピアノ、24 = ナイロン弦ギター（ウクレレの音色がないため）、25 = スチール弦ギター
const SOUND_CHOICES = {
  0: "ピアノ",
  4: "エレクトリック・ピアノ（鍵盤）",
  12: "マリンバ（木琴・鉄琴）",
  27: "エレキギター（ギター）",
  40: "バイオリン（弦楽器）",
  73: "フルート（管楽器）",
  77: "尺八（和楽器）",
  80: "ピコピコ音（電子音）",
  52: "合唱（歌声）",
};

// ---------- 設定（次に開いたときも使う） ----------
// 保存する名前は、前の版で保存したものもそのまま読めるように変えない
const STORAGE_KEYS = { instrument: "instrument", hintMode: "ukeHint2", repeat: "repeat", scoreHidden: "scoreHidden", arrangement: "ukeArrangement3", avDelay: "avDelay", ukeFrets: "ukeFrets", sound: "sound", scoreMode: "scoreMode" };
const settings = {
  instrument: pick(localStorage.getItem(STORAGE_KEYS.instrument), ["piano", "ukulele", "guitar"], "piano"),
  hintMode: pick(localStorage.getItem(STORAGE_KEYS.hintMode), ["off", "ring", "shrink"], "shrink"), // 標準は「縮む輪でタイミングも」。保存名を変えて、前の選択に関係なく一度これから始める
  arrangement: pick(localStorage.getItem(STORAGE_KEYS.arrangement), ["chords", "solo"], "chords"), // ウクレレの弾き方（メロディ＋コードが標準。保存名を変えて、前の選択に関係なく一度メロディ＋コードから始める）
  ukeFrets: pick(localStorage.getItem(STORAGE_KEYS.ukeFrets), ["12", "15", "18"], "15"), // ウクレレのフレット数
  sound: pick(localStorage.getItem(STORAGE_KEYS.sound), ["auto", ...Object.keys(SOUND_CHOICES)], "auto"), // 音色（auto＝楽器に合わせる）
  scoreMode: pick(localStorage.getItem(STORAGE_KEYS.scoreMode), ["normal", "follow"], "normal"), // 楽譜の見せ方（follow＝鍵盤と一緒に見る）
  repeat: localStorage.getItem(STORAGE_KEYS.repeat) === "1",
  scoreHidden: localStorage.getItem(STORAGE_KEYS.scoreHidden) === "1", // 楽譜を隠して、ノーツと鍵盤（指板）を大きく出す
  avDelay: Math.max(-100, Math.min(400, Number(localStorage.getItem(STORAGE_KEYS.avDelay)) || 0)), // 音と映像のずれの手動調整（ミリ秒）
};

/**
 * 音が実際にスピーカーから出るまでの遅れ（ミリ秒）。端末が教えてくれる値（自動）＋手動の調整。
 * 映像をこの分だけ遅らせて、ブロックが線に届く瞬間と音をそろえる。
 */
function deviceAudioLatencyMs() {
  const ctx = window.ABCJS && ABCJS.synth && ABCJS.synth.activeAudioContext && ABCJS.synth.activeAudioContext();
  if (!ctx) return 0;
  const sec = (Number(ctx.outputLatency) || 0) + (Number(ctx.baseLatency) || 0);
  return Math.max(0, Math.min(1000, sec * 1000));
}
function visualDelayMs() {
  return deviceAudioLatencyMs() + settings.avDelay;
}
let hands = "both"; // 鳴らす手（both・right・left）。曲の練習ごとに変えるので保存しない
let tempoPercent = 100; // 速さ（楽譜の速さに対する %）。曲ごとに変えることが多いので保存しない
function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}
function saveSetting(name, value) {
  settings[name] = value;
  localStorage.setItem(STORAGE_KEYS[name], typeof value === "boolean" ? (value ? "1" : "0") : value);
}

const roll = new FallingNotes(els.roll, () => keyEls);
const fretView = new FrettedView(els.fretboard);
fretView.hintMode = settings.hintMode;
fretView.arrangement = settings.arrangement;
// ウクレレとギターは同じ表示（指板と、弦の上を流れるフレット番号）を使う
const isFretted = () => settings.instrument !== "piano";

// ---------- 楽譜 ----------

function loadAbc(abc) {
  stop();
  els.abcText.value = abc;
  const result = ABCJS.renderAbc(els.score, abc, {
    responsive: "resize",
    add_classes: true,
  });
  visualObj = result[0];
  tuneId++;
  els.scoreCard.scrollTop = 0;
  showHandsNote();
  clearLoop();
  if (!visualObj || !visualObj.lines.length) {
    setStatus("楽譜を読み込めませんでした。書き方を確認してください。");
    buildKeyboard(48, 84);
    return;
  }
  const warnings = visualObj.warnings || [];
  setStatus(warnings.length ? "楽譜に読めない部分がありました（一部の音が抜けるかもしれません）" : "");
  const [low, high] = pitchRange();
  buildKeyboard(low, high);
  prepareRoll();
}

function currentQpm() {
  return visualObj.getBpm() * (tempoPercent / 100);
}

// 落ちてくるノーツを、再生前の状態（最初の音が上から見え始めたところ）で描く
function prepareRoll() {
  if (!visualObj) return;
  const qpm = currentQpm();
  setTunes(qpm);
  if (paused) {
    // 一時停止中は、止めた位置の画面のままにする（速さを変えたときは位置を直す）
    const posMs = (pausedMs * pausedQpm) / qpm;
    drawFrame(posMs);
    updateSeekBar(posMs, qpm);
  } else {
    drawFrame(-LEAD_IN_MS);
    updateSeekBar(0, qpm);
  }
}

// ---------- 曲のデータ（計算は 1 回だけにして使い回す） ----------
let tuneId = 0; // 楽譜を読み込むたびに増やす
let tuneCache = { id: -1, tracks: null, timing: new Map() };

/** 今の楽譜の、速さ qpm でのデータ（音の並びと時刻）。同じ楽譜・速さなら前に計算したものを返す */
function tuneData(qpm) {
  if (tuneCache.id !== tuneId) {
    // 音の並び（全音符を 1 とした長さ）。速さには関係ないので楽譜ごとに 1 回だけ
    tuneCache = { id: tuneId, tracks: visualObj.setUpAudio({ chordsOff: true }).tracks, timing: new Map(), lyrics: collectLyrics(visualObj) };
  }
  let timing = tuneCache.timing.get(qpm);
  if (!timing) {
    if (tuneCache.timing.size > 8) tuneCache.timing.clear(); // 速さを何度も変えても増えすぎないように
    timing = visualObj.setTiming(qpm, 0);
    tuneCache.timing.set(qpm, timing);
  }
  return {
    visualObj,
    qpm,
    meter: visualObj.getMeterFraction(),
    msPerMeasure: visualObj.millisecondsPerMeasure(qpm),
    timing,
    tracks: tuneCache.tracks,
    lyrics: tuneCache.lyrics,
  };
}

/** 楽譜の歌詞を集める。音符の位置（startChar）→ 歌詞の文字。歌詞のない曲では空 */
function collectLyrics(vo) {
  const map = new Map();
  for (const line of vo.lines) {
    if (!line.staff) continue;
    for (const staff of line.staff) {
      for (const voice of staff.voices) {
        for (const el of voice) {
          if (!el.lyric || el.startChar == null) continue;
          const text = el.lyric.map((l) => l.syllable).filter(Boolean).join("/");
          if (text) map.set(el.startChar, text);
        }
      }
    }
  }
  return map;
}

// 今の楽器の表示（ピアノの落ちてくるノーツ、またはウクレレ・ギター）に、楽譜と速さを渡す。
// 楽譜・速さ・楽器が前と同じなら、作り直さない
let viewKey = "";
function setTunes(qpm) {
  const key = `${tuneId}|${qpm}|${settings.instrument}|${settings.arrangement}`;
  if (key === viewKey) return;
  viewKey = key;
  const tune = tuneData(qpm);
  if (isFretted()) fretView.setTune(tune);
  else roll.setTune(tune);
}

// 時刻 now の画面を描く
function drawFrame(now) {
  if (isFretted()) {
    fretView.draw(now);
  } else {
    roll.draw(now);
    if (playing) updateKeyLights(roll.activePitches(now));
  }
}

// ピアノ・ウクレレ・ギターを切り替える
function applyInstrument() {
  if (isFretted()) fretView.setInstrument(settings.instrument);
  document.body.classList.toggle("fretted", isFretted());
  document.body.classList.toggle("piano", !isFretted());
  document.body.dataset.instrument = settings.instrument;
  els.instrument.value = settings.instrument;
  fitHeights();
  fitKeyboard();
}

// 曲で使う音の範囲を調べ、鍵盤に並べる範囲を決める。
// 鍵盤を画面の幅いっぱいに使えるよう、曲で使う音の 1 つ外側の白鍵までにする（最低 2 オクターブ）。
function pitchRange() {
  let low = Infinity;
  let high = -Infinity;
  for (const track of tuneData(currentQpm()).tracks) {
    for (const ev of track) {
      if (ev.cmd === "note") {
        low = Math.min(low, ev.pitch);
        high = Math.max(high, ev.pitch);
      }
    }
  }
  if (!isFinite(low)) return [48, 72];
  // 狭すぎる曲は、真ん中を中心に 2 オクターブまで広げる
  while (high - low < 24) {
    low--;
    if (high - low < 24) high++;
  }
  // 両端は白鍵にし、さらに白鍵 1 つ分の余裕を持たせる
  const whiteBelow = (m) => { do m--; while (BLACK[m % 12]); return m; };
  const whiteAbove = (m) => { do m++; while (BLACK[m % 12]); return m; };
  low = whiteBelow(low);
  high = whiteAbove(high);
  return [Math.max(21, low), Math.min(108, high)];
}

// ---------- 鍵盤 ----------

function buildKeyboard(low, high) {
  els.keyboard.innerHTML = "";
  keyEls = new Map();
  let whiteIndex = 0;
  for (let midi = low; midi <= high; midi++) {
    const pc = midi % 12;
    const key = document.createElement("div");
    key.dataset.midi = midi;
    if (BLACK[pc]) {
      key.className = "key black";
      key.style.left = `calc(${whiteIndex} * var(--white-w) - var(--black-w) / 2)`;
    } else {
      key.className = "key white";
      const label = document.createElement("span");
      label.textContent = DO_RE_MI[pc] + (pc === 0 ? Math.floor(midi / 12) - 1 : "");
      key.appendChild(label);
      whiteIndex++;
    }
    els.keyboard.appendChild(key);
    keyEls.set(midi, key);
  }
  els.keyboard.style.setProperty("--white-count", whiteIndex);
  whiteKeyCount = whiteIndex;
  fitKeyboard(); // 曲の音域が画面の幅いっぱいに収まる幅にする
}

// 白鍵の幅（px）を変える。黒鍵は白鍵の 6 割の幅にする
function setKeyWidth(px) {
  px = Math.max(10, Math.min(60, Math.round(px))); // 音域の広い曲もスマホの縦画面に収まるよう、最小 10px
  els.keyboard.style.setProperty("--white-w", `${px}px`);
  els.keyboard.style.setProperty("--black-w", `${Math.round(px * 0.6)}px`);
  els.keyWidth.value = px;
  els.keyWidthValue.textContent = `${px}px`;
  roll.resize(els.keyboard.offsetWidth, rollHeight);
  if (!playing) prepareRoll();
}

// 画面の高さに合わせて、落ちてくるノーツと鍵盤の高さを決める
function fitHeights() {
  const h = window.innerHeight;
  // タブレット（短い辺が 600px 以上）では、ノーツと鍵盤をより大きくする
  const tablet = Math.min(window.innerWidth, window.innerHeight) >= 600;
  let keyH;
  if (settings.scoreHidden) {
    // 楽譜を隠しているときは、画面の高さのほとんどをノーツと鍵盤（指板）に使う
    const avail = Math.max(200, h - els.toolbar.offsetHeight - 48);
    keyH = Math.round(Math.max(60, Math.min(tablet ? 260 : 170, avail * 0.32)));
    rollHeight = Math.round(Math.max(70, Math.min(tablet ? 760 : 520, avail - keyH)));
  } else if (scoreFollow()) {
    // 鍵盤と一緒に見るときは、ノーツと鍵盤を少し低くして、残りを楽譜に使う
    rollHeight = Math.round(Math.max(60, Math.min(tablet ? 300 : 170, h * 0.22)));
    keyH = Math.round(Math.max(50, Math.min(tablet ? 200 : 130, h * 0.16)));
  } else {
    rollHeight = Math.round(Math.max(70, Math.min(tablet ? 360 : 200, h * 0.3)));
    keyH = Math.round(Math.max(60, Math.min(tablet ? 220 : 150, h * 0.2)));
  }
  els.keyboard.style.setProperty("--key-h", `${keyH}px`);
  roll.resize(els.keyboard.offsetWidth, rollHeight);
  fretView.resize(Math.max(0, els.keyboardCard.clientWidth - 16), Math.min(rollHeight + keyH, fretView.maxUsefulHeight()));
  // 練習の場所（操作ボタン＋鍵盤・指板）が画面の 6 割以下なら、画面の下に固定する。
  // それより高いとき（楽譜を隠したとき・スマホの横画面）は固定せず、ふつうにスクロールする
  els.keyboardCard.classList.toggle("pinned", scoreFollow() || els.keyboardCard.offsetHeight <= h * 0.6);
  // 鍵盤と一緒に見るときは、楽譜の枠を「画面の高さ − 練習の場所」にして、枠の中でスクロールする
  const boxH = Math.max(120, h - els.keyboardCard.offsetHeight - 16);
  document.body.style.setProperty("--score-box-h", `${boxH}px`);
  if (!playing) prepareRoll();
}

// 鍵盤全体が画面の幅にちょうど収まる幅にする（曲を開いたときと、画面の向きが変わったときに自動で行う）
function fitKeyboard() {
  if (!whiteKeyCount) return;
  setKeyWidth(Math.floor((els.keyboardScroll.clientWidth - 18) / whiteKeyCount));
  els.keyboardScroll.scrollLeft = 0;
}

// 鳴っている音の鍵盤だけを光らせる
function updateKeyLights(active) {
  for (const midi of litKeys) {
    if (!active.has(midi)) keyEls.get(midi)?.classList.remove("lit");
  }
  for (const midi of active) {
    if (!litKeys.has(midi)) keyEls.get(midi)?.classList.add("lit");
  }
  litKeys = active;
}

function clearLights() {
  updateKeyLights(new Set());
  clearScoreHighlight();
}

// 毎フレーム：ノーツを落とし、鍵盤を光らせる
function animate() {
  if (loopReached()) return;
  const now = performance.now() - startAt - visualDelayMs(); // 音が出るまでの遅れの分だけ映像を遅らせる
  drawFrame(now);
  if (!seeking) updateSeekBar(now, playQpm);
  frameId = requestAnimationFrame(animate);
}

// ---------- 区間リピート ----------
// 🔂 を 1 回目に押した小節が始め、2 回目に押した小節が終わり。3 回目で解除。
// 区間は曲の長さに対する割合で覚えるので、速さを変えても同じ小節をくり返す
let loop = null; // { a, b, from, to }：a・b は割合（0〜1）、from・to は小節の番号（1 から）
let loopStartMeasure = -1; // 始めだけ決めたときの小節（0 から）。決めていなければ -1

/** 小節の区切りの時刻（ミリ秒、速さ qpm のとき）。最後は曲の終わり */
function measureBounds(qpm) {
  const total = tuneLengthMs(qpm);
  const starts = [...new Set(tuneData(qpm).timing.filter((e) => e.measureStart).map((e) => e.milliseconds))].filter((ms) => ms < total);
  if (!starts.length || starts[0] > 1) starts.unshift(0);
  starts.push(total);
  return starts;
}

/** 今見えている位置（ミリ秒、速さ qpm のとき） */
function visiblePosMs(qpm) {
  if (playing) return (Math.max(0, performance.now() - startAt - visualDelayMs()) * playQpm) / qpm;
  if (paused) return (pausedMs * pausedQpm) / qpm;
  return 0;
}

function measureIndexAt(bounds, posMs) {
  let i = 0;
  while (i < bounds.length - 2 && posMs >= bounds[i + 1]) i++;
  return i;
}

function showLoop() {
  const on = !!loop || loopStartMeasure >= 0;
  els.loop.setAttribute("aria-pressed", String(on));
  els.loop.classList.toggle("on", on);
  els.loopLabel.textContent = loop ? ` ${loop.from}〜${loop.to}小節 ✕` : loopStartMeasure >= 0 ? ` ${loopStartMeasure + 1}〜？` : " 区間";
}

function clearLoop() {
  loop = null;
  loopStartMeasure = -1;
  if (els.loop) showLoop();
}

/** 再生中に区間の終わりまで来たら、区間の始めから続ける。戻したら true */
function loopReached() {
  if (!loop || !playing || !audioStarted) return false;
  const total = tuneLengthMs(playQpm);
  if (performance.now() - startAt < loop.b * total) return false;
  startPlayback(loop.a * total, playQpm, RESUME_LEAD_MS);
  return true;
}

els.loop.addEventListener("click", () => {
  if (!visualObj) return;
  if (loop) {
    clearLoop();
    setStatus("区間リピートを解除しました");
    return;
  }
  const qpm = playing ? playQpm : currentQpm();
  const bounds = measureBounds(qpm);
  const total = bounds[bounds.length - 1] || 1;
  const i = measureIndexAt(bounds, visiblePosMs(qpm));
  if (loopStartMeasure < 0) {
    loopStartMeasure = i;
    showLoop();
    setStatus(`区間の始め：${i + 1} 小節目。終わりにしたい小節で、もう一度 🔂 を押してください`);
    return;
  }
  const from = Math.min(loopStartMeasure, i);
  const to = Math.max(loopStartMeasure, i);
  loopStartMeasure = -1;
  loop = { a: bounds[from] / total, b: bounds[to + 1] / total, from: from + 1, to: to + 1 };
  showLoop();
  setStatus(`${loop.from}〜${loop.to} 小節をくり返します（もう一度 🔂 で解除）`);
  if (playing) {
    const pos = performance.now() - startAt;
    if (pos < bounds[from] || pos >= bounds[to + 1]) startPlayback(bounds[from], qpm, RESUME_LEAD_MS);
  } else {
    seekTo(loop.a); // 止まっているときは、区間の始めで待つ
    setStatus(`${loop.from}〜${loop.to} 小節をくり返します。▶ で再生（もう一度 🔂 で解除）`);
  }
});
showLoop();

// ---------- 再生位置のバー（シークバー） ----------

let seeking = false; // バーを指で動かしている間

/** 曲全体の長さ（ミリ秒、速さ qpm のとき） */
function tuneLengthMs(qpm) {
  if (!visualObj) return 0;
  const events = tuneData(qpm).timing;
  return events.length ? events[events.length - 1].milliseconds : 0;
}

function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** バーと時間の表示を、位置 posMs（速さ qpm のときのミリ秒）に合わせる */
function updateSeekBar(posMs, qpm) {
  const total = tuneLengthMs(qpm) || 1;
  els.seek.value = String(Math.round((Math.min(Math.max(posMs, 0), total) / total) * 1000));
  const wide = window.innerWidth >= 600;
  els.seekTime.textContent = wide ? `${formatTime(posMs)} / ${formatTime(total)}` : formatTime(posMs);
}

/** バーで選んだ位置へ移動する。再生中なら、その位置から続けて鳴らす */
function seekTo(fraction) {
  if (!visualObj) return;
  const qpm = currentQpm();
  const posMs = tuneLengthMs(qpm) * fraction;
  if (playing) {
    // 再生中なら、その位置から続けて鳴らす
    startPlayback(posMs, qpm, RESUME_LEAD_MS);
    return;
  }
  // 止まっているときは一時停止の状態にして、その位置を覚える
  paused = true;
  pausedMs = posMs;
  pausedQpm = qpm;
  setTunes(qpm);
  drawFrame(posMs);
  updateSeekBar(posMs, qpm);
  setPlayButtons(false);
  setStatus("▶ を押すと、この位置から再生します");
}

// ---------- 楽譜の見せ方：鍵盤と一緒に見る ----------
let followLine = -1; // 最後に表示を合わせた楽譜の行
function scoreFollow() {
  return settings.scoreMode === "follow" && !settings.scoreHidden;
}
/** 今鳴っている行が楽譜の枠の上のほうに来るように、枠の中をスクロールする */
function followScoreLine() {
  if (!scoreFollow()) return;
  const rects = litScoreEls.map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0);
  if (!rects.length) return;
  const top = Math.min(...rects.map((r) => r.top));
  const box = els.scoreCard.getBoundingClientRect();
  const delta = top - box.top - 40; // 行の上に少し余白（加線の高い音や歌詞の分）
  if (Math.abs(delta) > 4) els.scoreCard.scrollBy({ top: delta, behavior: "smooth" });
}
function applyScoreMode() {
  document.body.classList.toggle("score-follow", scoreFollow());
  els.scoreMode.value = settings.scoreMode;
  followLine = -1;
  fitHeights();
  if (scoreFollow()) {
    // 楽譜の枠の上の端を画面の上にそろえて、楽譜と鍵盤が一緒に見えるようにする
    window.scrollTo({ top: window.scrollY + els.scoreCard.getBoundingClientRect().top - 4, behavior: "smooth" });
  }
}
els.scoreMode.addEventListener("change", () => {
  saveSetting("scoreMode", els.scoreMode.value);
  applyScoreMode();
});

function clearScoreHighlight() {
  litScoreEls.forEach((el) => el.classList.remove("playing"));
  litScoreEls = [];
}

// ---------- 再生 ----------
// 再生の始め方は 1 つ（startPlayback）にまとめる：最初から・一時停止から・シーク・リピートのどれも同じ流れ。
// 1. 音を準備する（同じ曲・速さ・楽器なら、前に作った音をそのまま使う）
// 2. 待ち時間の間、音が落ちてくる（流れてくる）のを見せる
// 3. 指定の位置から音を鳴らす

let generation = 0; // 再生・停止・速さの変更のたびに増やす。準備中に別の操作があったら、古い準備は捨てる

/** 再生ボタン：最初から、または一時停止した位置から */
function play() {
  if (!visualObj || playing) return;
  if (!ABCJS.synth.supportsAudio()) {
    setStatus("このブラウザでは音を鳴らせません");
    return;
  }
  showPracticeArea();
  const qpm = currentQpm();
  if (loop) {
    // 区間リピート中：一時停止した位置が区間の中ならそこから、そうでなければ区間の始めから
    const total = tuneLengthMs(qpm);
    const pos = paused ? (pausedMs * pausedQpm) / qpm : -1;
    const inside = pos >= loop.a * total && pos < loop.b * total;
    startPlayback(inside ? pos : loop.a * total, qpm, paused ? RESUME_LEAD_MS : LEAD_IN_MS);
  } else if (paused) {
    // 一時停止中に速さを変えたときは、位置を新しい速さに直す
    startPlayback((pausedMs * pausedQpm) / qpm, qpm, RESUME_LEAD_MS);
  } else {
    startPlayback(0, qpm, LEAD_IN_MS);
  }
}

/** 位置 posMs（速さ qpm でのミリ秒）から、待ち時間 leadMs のあとで鳴らす */
async function startPlayback(posMs, qpm, leadMs) {
  stopAudio();
  followLine = -1; // 位置が飛んでも、楽譜の表示を合わせ直す
  const gen = generation;
  playing = true;
  paused = false;
  setPlayButtons(true);
  let s;
  try {
    s = await getSynth(qpm, () => setStatus("音を準備しています…（初回は少し時間がかかります）"));
  } catch (err) {
    console.error(err);
    setStatus("音の準備に失敗しました。通信状態を確認してください。");
    stop();
    return;
  }
  if (gen !== generation) return; // 準備中に止められた・別の操作があった
  synth = s;
  timer = createTimer(qpm);
  playQpm = qpm;
  audioStarted = false;
  setStatus("");
  setTunes(qpm);
  startAt = performance.now() - posMs + leadMs;
  frameId = requestAnimationFrame(animate);
  startTimeout = setTimeout(() => {
    if (gen !== generation) return;
    startAt = performance.now() - posMs; // 音と映像の開始をそろえる
    synth.seek(posMs / 1000, "seconds");
    synth.start();
    timer.start(posMs / 1000, "seconds");
    audioStarted = true;
    showAvDelay(); // 端末の遅れが分かったので表示を更新
  }, leadMs);
}

// 作った音を 1 つだけ覚えておく。同じ曲・速さ・楽器なら作り直さない（リピートや再生し直しがすぐ始まる）
let synthCache = null; // { key, synth }

/** 速さ qpm の音を用意する。新しく作るときだけ onBuild を呼ぶ（「準備しています」の表示用） */
/**
 * 楽譜の段ごとのパート番号。abcjs は上の段から順に、段の中の声部も順に番号を付ける。
 * いちばん段の多い行で数える（[[右手の番号…], [左手の番号…]]）
 */
function staffVoices() {
  let best = [];
  for (const line of visualObj ? visualObj.lines : []) {
    if (line.staff && line.staff.length > best.length) best = line.staff;
  }
  let n = 0;
  return best.map((st) => st.voices.map(() => n++));
}
/** 鳴らさないパートの番号。ピアノで、2 段以上の楽譜のときだけ。上の段が右手、下の段が左手 */
function mutedVoices() {
  const staves = staffVoices();
  if (settings.instrument !== "piano" || hands === "both" || staves.length < 2) return [];
  return hands === "right" ? staves.slice(1).flat() : staves[0];
}
function showHandsNote() {
  els.handsNote.hidden = !(hands !== "both" && staffVoices().length < 2);
}
els.hands.addEventListener("change", () => {
  hands = els.hands.value;
  showHandsNote();
  if (playing) changeTempoWhilePlaying(true, "鳴らす手を切り替えています…");
});

async function getSynth(qpm, onBuild) {
  const program = settings.sound === "auto" ? SOUND_PROGRAM[settings.instrument] : Number(settings.sound);
  const voicesOff = mutedVoices();
  const key = `${tuneId}|${qpm}|${program}|${voicesOff.join(",")}`;
  if (synthCache && synthCache.key === key) return synthCache.synth;
  if (onBuild) onBuild();
  const s = new ABCJS.synth.CreateSynth();
  await s.init({
    visualObj,
    millisecondsPerMeasure: visualObj.millisecondsPerMeasure(qpm),
    // chordsOff: コード名（"C" など）から伴奏を自動で足さない（左手のパートと重なるため）
    // voicesOff: 鳴らさないパート（右手だけ・左手だけのとき）
    options: { program, chordsOff: true, voicesOff },
  });
  await s.prime(); // 楽器の音を取ってきて、曲全体の音を作る（取ってきた音はページを開いている間は覚えている）
  synthCache = { key, synth: s };
  return s;
}

// 楽譜の進行に合わせて、楽譜の音符を光らせるタイマー（鍵盤や指板は animate() が光らせる）
function createTimer(qpm) {
  return new ABCJS.TimingCallbacks(visualObj, {
    qpm,
    eventCallback: (ev) => {
      if (!ev) {
        // 曲の終わり。リピートがオンなら、最初からもう一度
        if (loop) {
          // 区間が曲の終わりまでのときは、区間の始めに戻る
          startPlayback(loop.a * tuneLengthMs(playQpm), playQpm, RESUME_LEAD_MS);
          return;
        }
        stop();
        if (settings.repeat) play();
        else setStatus("おしまい");
        return;
      }
      clearScoreHighlight();
      for (const group of ev.elements || []) {
        for (const el of group) {
          el.classList.add("playing");
          litScoreEls.push(el);
        }
      }
      if (ev.line !== followLine) {
        followLine = ev.line;
        followScoreLine();
      }
    },
  });
}

// 再生を止めずに速さを変える。
// 今の音を鳴らしたまま新しい速さの音を準備し、準備ができたら同じ位置から切り替える。
async function changeTempoWhilePlaying(force = false, message = "速さを切り替えています…") {
  const newQpm = currentQpm();
  if (!playing || (!force && newQpm === playQpm)) return;
  if (!audioStarted) {
    // まだ鳴り始める前（最初の待ち時間）なら、新しい速さで始め直す
    stop();
    play();
    return;
  }
  const gen = ++generation;
  let newSynth;
  try {
    newSynth = await getSynth(newQpm, () => setStatus(message));
  } catch (err) {
    console.error(err);
    setStatus(force ? "音色を読み込めませんでした（通信を確かめてください）" : "速さの切り替えに失敗しました");
    return;
  }
  if (gen !== generation || !playing) return; // 準備している間に、止められたり、さらに速さが変えられたりした

  // 今の位置（前の速さでの時刻）を、新しい速さでの時刻に直す
  const posMs = Math.max(0, ((performance.now() - startAt) * playQpm) / newQpm);
  synth.stop();
  timer.stop();
  synth = newSynth;
  playQpm = newQpm;
  synth.seek(posMs / 1000, "seconds");
  synth.start();
  timer = createTimer(newQpm);
  timer.start(posMs / 1000, "seconds");
  setTunes(newQpm);
  startAt = performance.now() - posMs;
  setStatus("");
}

/** 鳴っている音・タイマー・アニメーションを止める（画面はそのまま） */
function stopAudio() {
  generation++; // 準備中の再生や速さの切り替えを取り消す
  clearTimeout(tempoDebounce);
  cancelAnimationFrame(frameId);
  clearTimeout(startTimeout);
  if (synth) synth.stop();
  if (timer) timer.stop();
  synth = null;
  timer = null;
}

// 一時停止：今の位置を覚えて音を止める。画面（光っている鍵盤など）はそのまま残す
function pause() {
  if (!playing) return;
  if (!audioStarted) {
    // まだ鳴り始める前なら、最初に戻す
    stop();
    return;
  }
  pausedMs = Math.max(0, performance.now() - startAt);
  pausedQpm = playQpm;
  playing = false;
  paused = true;
  stopAudio();
  setPlayButtons(false);
  setStatus("一時停止中。▶ で続きから再生します");
}

// 再生ボタン：再生中なら一時停止、そうでなければ再生（一時停止中なら続きから）
function togglePlay() {
  if (playing) pause();
  else play();
}

function stop() {
  if (paused) setStatus("");
  playing = false;
  paused = false;
  stopAudio();
  clearLights();
  prepareRoll();
  setPlayButtons(false);
}

// ---------- 画面を消さない ----------
// 楽器の前に置いて使うので、ページを開いている間は画面が自動で消えないようにする
let wakeLock = null;
async function keepScreenOn() {
  if (!("wakeLock" in navigator) || document.visibilityState !== "visible" || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => (wakeLock = null));
  } catch (err) {
    // 省電力モードなどで断られたときは、何もしない（ふつうに画面が消えるだけ）
  }
}
document.addEventListener("visibilitychange", keepScreenOn);
document.addEventListener("click", keepScreenOn);
keepScreenOn();

// 再生ボタン（再生中は一時停止ボタンになる）と停止ボタンの表示
function setPlayButtons(isPlaying) {
  const [icon, label] = isPlaying ? ["⏸", "一時停止"] : paused ? ["▶", "続きから"] : ["▶", "再生"];
  els.play.innerHTML = `${icon}<span class="kb-toolbar-label"> ${label}</span>`;
  els.play.setAttribute("aria-label", label);
  els.stop.disabled = !isPlaying && !paused;
}

function setStatus(text) {
  els.status.textContent = text;
}

// ---------- 画面の操作 ----------

SONGS.forEach((song, i) => {
  const opt = document.createElement("option");
  opt.value = i;
  opt.textContent = song.title;
  els.songSelect.appendChild(opt);
});

els.songSelect.addEventListener("change", () => loadAbc(SONGS[els.songSelect.value].abc));
els.play.addEventListener("click", togglePlay);
els.stop.addEventListener("click", stop);
// 速さ：25%〜300%。150% までは － ＋ で 5% ずつ、150% より上は 10% ずつ。数字を押すと 100% に戻る
function setTempo(percent) {
  tempoPercent = Math.max(25, Math.min(300, percent));
  els.tempoValue.textContent = `${tempoPercent}%`;
  els.slower.disabled = tempoPercent <= 25;
  els.faster.disabled = tempoPercent >= 300;
  if (playing) {
    // 続けて押している間は待ち、押し終わってから 0.4 秒後に切り替える
    clearTimeout(tempoDebounce);
    tempoDebounce = setTimeout(changeTempoWhilePlaying, 400);
  } else {
    prepareRoll();
  }
}
els.slower.addEventListener("click", () => setTempo(tempoPercent - (tempoPercent > 150 ? 10 : 5)));
els.faster.addEventListener("click", () => setTempo(tempoPercent + (tempoPercent >= 150 ? 10 : 5)));
els.tempoValue.addEventListener("click", () => setTempo(100));

// 楽譜の表示・非表示（隠すと、ノーツと鍵盤・指板を大きく出す）。次回も覚えている
function applyScoreHidden() {
  document.body.classList.toggle("score-hidden", settings.scoreHidden);
  document.body.classList.toggle("score-follow", scoreFollow());
  els.scoreBtn.setAttribute("aria-pressed", String(!settings.scoreHidden));
  els.scoreBtn.setAttribute("aria-label", settings.scoreHidden ? "楽譜を表示する" : "楽譜を隠す");
  fitHeights();
  fitKeyboard();
}
els.scoreBtn.addEventListener("click", () => {
  saveSetting("scoreHidden", !settings.scoreHidden);
  applyScoreHidden();
  showPracticeArea();
});

/** 練習の場所が画面からはみ出していたら、全体が見えるところまでスクロールする */
function showPracticeArea() {
  const r = els.keyboardCard.getBoundingClientRect();
  if (r.top < 0 || r.bottom > window.innerHeight + 1) els.keyboardCard.scrollIntoView({ block: "end", behavior: "smooth" });
}
els.apply.addEventListener("click", () => loadAbc(els.abcText.value));
els.keyWidth.addEventListener("input", () => setKeyWidth(Number(els.keyWidth.value)));
els.fit.addEventListener("click", fitKeyboard);
// 音と映像のずれ調整（選んだ値は次回も使う）
function showAvDelay() {
  const v = settings.avDelay;
  els.avDelayValue.textContent = (v > 0 ? "+" : "") + v + "ms";
  const auto = Math.round(deviceAudioLatencyMs());
  els.avDelayNote.textContent = "音が遅れて聞こえるときは右へ（Bluetooth イヤホンでは大きめに）" + (auto > 0 ? `。端末の遅れ ${auto}ms は自動で補正しています` : "");
}
els.avDelay.value = settings.avDelay;
els.avDelay.addEventListener("input", () => {
  saveSetting("avDelay", String(Number(els.avDelay.value)));
  settings.avDelay = Number(els.avDelay.value);
  showAvDelay();
});
showAvDelay();
// ウクレレ・ギター：次に押さえる場所の予告の出し方（選んだものは次回も使う）
els.hintMode.value = settings.hintMode;
// ウクレレの弾き方（メロディ＋コード／ソロ・アレンジ）
els.arrangement.value = settings.arrangement;
// 音色（表示の楽器はそのままで、鳴らす音だけを変える）。再生中なら、今の位置のまま新しい音色に切り替える
els.sound.value = settings.sound;
els.sound.addEventListener("change", () => {
  saveSetting("sound", els.sound.value);
  if (playing) changeTempoWhilePlaying(true, "音色を読み込んでいます…");
});
// ウクレレのフレット数（12・15・18）。使えるいちばん高い音と、指板に出すフレットの数が変わる
function applyUkeFrets() {
  const n = Number(settings.ukeFrets);
  FRETTED.ukulele.frets = n;
  FRETTED.ukulele.highest = FRETTED.ukulele.strings[FRETTED.ukulele.strings.length - 1].midi + n;
}
applyUkeFrets();
els.ukeFrets.value = settings.ukeFrets;
els.ukeFrets.addEventListener("change", () => {
  saveSetting("ukeFrets", els.ukeFrets.value);
  applyUkeFrets();
  if (playing) setTunes(playQpm);
  else prepareRoll();
});
els.arrangement.addEventListener("change", () => {
  saveSetting("arrangement", els.arrangement.value);
  fretView.arrangement = settings.arrangement;
  if (playing) {
    // 再生中なら、今の位置のまま表示だけ切り替える
    setTunes(playQpm);
  } else {
    prepareRoll();
  }
});
els.hintMode.addEventListener("change", () => {
  saveSetting("hintMode", els.hintMode.value);
  fretView.hintMode = settings.hintMode;
  if (!playing) prepareRoll();
});
// シークバー：動かしている間は時間だけ（止まっているときは画面も）動かし、指を離したらその位置へ移動する
els.seek.addEventListener("input", () => {
  if (!visualObj) return;
  seeking = true;
  const qpm = playing ? playQpm : currentQpm();
  const posMs = (tuneLengthMs(qpm) * Number(els.seek.value)) / 1000;
  els.seekTime.textContent = formatTime(posMs) + (window.innerWidth >= 600 ? ` / ${formatTime(tuneLengthMs(qpm))}` : "");
  if (!playing) {
    setTunes(qpm);
    drawFrame(posMs);
  }
});
els.seek.addEventListener("change", () => {
  seeking = false;
  seekTo(Number(els.seek.value) / 1000);
});
els.instrument.addEventListener("change", () => {
  const wasPlaying = playing;
  if (playing || paused) stop();
  saveSetting("instrument", els.instrument.value);
  applyInstrument();
  if (wasPlaying) setStatus("楽器を切り替えたので止めました。もう一度 ▶ を押してください。");
});
// リピート（最後まで弾いたら最初から繰り返す）。オン・オフは次回も覚えている
function showRepeat() {
  els.repeat.setAttribute("aria-pressed", String(settings.repeat));
}
els.repeat.addEventListener("click", () => {
  saveSetting("repeat", !settings.repeat);
  showRepeat();
  setStatus(settings.repeat ? "🔁 リピート：最後まで弾いたら最初から繰り返します" : "リピートをやめました");
});
showRepeat();
// 画面の向きや大きさが変わったら高さを合わせ直す
window.addEventListener("resize", () => {
  fitHeights();
  fitKeyboard();
});

// MusicXML ファイルを開いたら、ABC に変換して曲の一覧に加える
els.fileInput.addEventListener("change", async () => {
  const file = els.fileInput.files[0];
  els.fileInput.value = ""; // 同じファイルをもう一度選べるようにする
  if (!file) return;
  stop();
  setStatus(`「${file.name}」を読み込んでいます…`);
  try {
    const abc = await musicXmlFileToAbc(file);
    SONGS.push({ title: `📄 ${file.name}`, abc });
    const opt = document.createElement("option");
    opt.value = SONGS.length - 1;
    opt.textContent = SONGS[SONGS.length - 1].title;
    els.songSelect.appendChild(opt);
    els.songSelect.value = opt.value;
    loadAbc(abc);
    if (!els.status.textContent) setStatus(`「${file.name}」を読み込みました`);
  } catch (err) {
    console.error(err);
    setStatus(err.message || "ファイルを読み込めませんでした");
  }
});

applyInstrument();
applyScoreHidden();
els.scoreMode.value = settings.scoreMode;
loadAbc(SONGS[0].abc);

// 自動テスト（tests/run.js）が中の状態を確かめるための窓口。画面の動きには関係しない
window.gakufuDebug = {
  state: () => ({
    playing,
    paused,
    audioStarted,
    playQpm,
    posMs: playing ? performance.now() - startAt : paused ? pausedMs : 0,
    instrument: settings.instrument,
    settings: { ...settings },
    tuneId,
    keyCount: keyEls.size,
    keyWidth: Number(els.keyWidth.value),
    tempoPercent,
  }),
  fret: () => ({
    solo: fretView.isSolo(),
    strums: fretView.strums.map((st) => ({ start: Math.round(st.start), end: Math.round(st.end), name: chordDisplayName(st.chord), frets: st.frets, top: st.top })),
    strings: fretView.inst.strings.length,
    estimated: fretView.estimated,
    melody: fretView.melody.map((n) => ({ pitch: n.pitch, string: n.string, fret: n.fret, start: Math.round(n.start), slide: !!n.slide })),
    chords: fretView.chords.map((c) => ({ name: chordDisplayName(c.chord), start: Math.round(c.start), shape: fretView.shape(c.chord) })),
  }),
};
