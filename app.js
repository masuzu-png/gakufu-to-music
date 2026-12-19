// 楽譜 to ミュージック
// 楽譜（ABC 記譜法）を表示して再生し、次に弾く音を上から落とし、鳴っている音の鍵盤を光らせる。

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
  tempo: document.getElementById("tempo"),
  tempoValue: document.getElementById("tempo-value"),
  status: document.getElementById("status"),
  keyboard: document.getElementById("keyboard"),
  keyboardScroll: document.getElementById("keyboard-scroll"),
  abcText: document.getElementById("abc-text"),
  apply: document.getElementById("apply-btn"),
  fileInput: document.getElementById("file-input"),
  roll: document.getElementById("roll"),
  keyWidth: document.getElementById("key-width"),
  keyWidthValue: document.getElementById("key-width-value"),
  fit: document.getElementById("fit-btn"),
  miniPlay: document.getElementById("mini-play"),
  miniStop: document.getElementById("mini-stop"),
  repeat: document.getElementById("repeat-btn"),
  narrow: document.getElementById("narrow-btn"),
  wide: document.getElementById("wide-btn"),
  miniFit: document.getElementById("mini-fit"),
  instrument: document.getElementById("instrument"),
  seek: document.getElementById("seek"),
  ukeHint: document.getElementById("uke-hint"),
  seekTime: document.getElementById("seek-time"),
  uke: document.getElementById("uke"),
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
let tempoChangeId = 0;
let tempoDebounce = 0;

const roll = new FallingNotes(els.roll, () => keyEls);
const uke = new UkuleleView(els.uke);
uke.hintMode = ["off", "ring", "shrink"].includes(localStorage.getItem("ukeHint")) ? localStorage.getItem("ukeHint") : "off";
let instrument = ["ukulele", "guitar"].includes(localStorage.getItem("instrument")) ? localStorage.getItem("instrument") : "piano";
// ウクレレとギターは同じ表示（指板と、弦の上を流れるフレット番号）を使う
const isFretted = () => instrument === "ukulele" || instrument === "guitar";
let keyHeight = 150;

// ---------- 楽譜 ----------

function loadAbc(abc) {
  stop();
  els.abcText.value = abc;
  const result = ABCJS.renderAbc(els.score, abc, {
    responsive: "resize",
    add_classes: true,
  });
  visualObj = result[0];
  if (!visualObj || !visualObj.lines.length) {
    setStatus("楽譜を読み込めませんでした。書き方を確認してください。");
    buildKeyboard(48, 84);
    return;
  }
  const warnings = visualObj.warnings || [];
  setStatus(warnings.length ? "楽譜に読めない部分がありました（一部の音が抜けるかもしれません）" : "");
  const [low, high] = pitchRange(visualObj);
  buildKeyboard(low, high);
  prepareRoll();
}

function currentQpm() {
  return visualObj.getBpm() * (Number(els.tempo.value) / 100);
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

// 今の楽器の表示（ピアノの落ちてくるノーツ、またはウクレレ）に、楽譜と速さを渡す
function setTunes(qpm) {
  if (isFretted()) uke.setTune(visualObj, qpm);
  else roll.setTune(visualObj, qpm);
}

// 時刻 now の画面を描く
function drawFrame(now) {
  if (isFretted()) {
    uke.draw(now);
  } else {
    roll.draw(now);
    if (playing) updateKeyLights(roll.activePitches(now));
  }
}

// ピアノとウクレレを切り替える
function applyInstrument() {
  if (isFretted()) uke.setInstrument(instrument);
  document.body.classList.toggle("ukulele", isFretted());
  document.body.classList.toggle("piano", !isFretted());
  els.instrument.value = instrument;
  localStorage.setItem("instrument", instrument);
  fitHeights();
  fitKeyboard();
}

// 曲で使う音の範囲を調べ、鍵盤に並べる範囲を決める。
// 鍵盤を画面の幅いっぱいに使えるよう、曲で使う音の 1 つ外側の白鍵までにする（最低 2 オクターブ）。
function pitchRange(tune) {
  let low = Infinity;
  let high = -Infinity;
  const audio = tune.setUpAudio({ chordsOff: true });
  for (const track of audio.tracks) {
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
  px = Math.max(12, Math.min(60, Math.round(px)));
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
  rollHeight = Math.round(Math.max(70, Math.min(tablet ? 360 : 200, h * 0.3)));
  const keyH = Math.round(Math.max(60, Math.min(tablet ? 220 : 150, h * 0.2)));
  keyHeight = keyH;
  els.keyboard.style.setProperty("--key-h", `${keyH}px`);
  roll.resize(els.keyboard.offsetWidth, rollHeight);
  uke.resize(Math.max(0, els.keyboardCard.clientWidth - 16), rollHeight + keyH);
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
  const now = performance.now() - startAt;
  drawFrame(now);
  if (!seeking) updateSeekBar(now, playQpm);
  frameId = requestAnimationFrame(animate);
}

// ---------- 再生位置のバー（シークバー） ----------

let seeking = false; // バーを指で動かしている間

/** 曲全体の長さ（ミリ秒、速さ qpm のとき） */
let lengthCache = { obj: null, qpm: 0, ms: 0 };
function tuneLengthMs(qpm) {
  if (!visualObj) return 0;
  if (lengthCache.obj !== visualObj || lengthCache.qpm !== qpm) {
    const events = visualObj.setTiming(qpm, 0);
    lengthCache = { obj: visualObj, qpm, ms: events.length ? events[events.length - 1].milliseconds : 0 };
  }
  return lengthCache.ms;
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
  const wasPlaying = playing;
  const qpm = wasPlaying ? playQpm : currentQpm();
  const posMs = tuneLengthMs(qpm) * fraction;
  if (playing) {
    if (audioStarted) pause();
    else stop();
  }
  // 一時停止の状態にして、その位置を覚える
  paused = true;
  pausedMs = posMs;
  pausedQpm = qpm;
  setTunes(qpm);
  drawFrame(posMs);
  updateSeekBar(posMs, qpm);
  setPlayButtons(false);
  if (wasPlaying) resume();
  else setStatus("▶ を押すと、この位置から再生します");
}

function clearScoreHighlight() {
  litScoreEls.forEach((el) => el.classList.remove("playing"));
  litScoreEls = [];
}

// ---------- 再生 ----------

async function play() {
  if (!visualObj || playing) return;
  if (paused) return resume();
  if (!ABCJS.synth.supportsAudio()) {
    setStatus("このブラウザでは音を鳴らせません");
    return;
  }
  playing = true;
  setPlayButtons(true);
  setStatus("音を準備しています…（初回は少し時間がかかります）");

  const qpm = currentQpm();

  try {
    synth = await createSynth(qpm);
  } catch (err) {
    console.error(err);
    setStatus("音の準備に失敗しました。通信状態を確認してください。");
    stop();
    return;
  }
  if (!playing) return; // 準備中に停止された

  timer = createTimer(qpm);
  playQpm = qpm;
  audioStarted = false;

  // 最初の音が上から落ちてくるのを待ってから鳴らし始める
  setStatus("");
  setTunes(qpm);
  startAt = performance.now() + LEAD_IN_MS;
  frameId = requestAnimationFrame(animate);
  startTimeout = setTimeout(() => {
    if (!playing) return;
    startAt = performance.now(); // 音と映像の開始をそろえる
    synth.start();
    timer.start();
    audioStarted = true;
  }, LEAD_IN_MS);
}

// 指定の速さで、音を鳴らす準備（音源の読み込みと音の合成）をする
async function createSynth(qpm) {
  const s = new ABCJS.synth.CreateSynth();
  await s.init({
    visualObj,
    millisecondsPerMeasure: visualObj.millisecondsPerMeasure(qpm),
    // 0 = アコースティックピアノ、24 = ナイロン弦ギター（ウクレレに近い音。ウクレレの音色はないため）
    // chordsOff: コード名（"C" など）から伴奏を自動で足さない（左手のパートと重なるため）
    // 25 = アコースティックギター（スチール弦）
    options: { program: instrument === "ukulele" ? 24 : instrument === "guitar" ? 25 : 0, chordsOff: true },
  });
  await s.prime();
  return s;
}

// 楽譜の進行に合わせて、楽譜の音符を光らせるタイマー（鍵盤は animate() が光らせる）
function createTimer(qpm) {
  return new ABCJS.TimingCallbacks(visualObj, {
    qpm,
    eventCallback: (ev) => {
      if (!ev) {
        // 曲の終わり。リピートがオンなら、最初からもう一度
        stop();
        if (repeat) play();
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
    },
  });
}

// 再生を止めずに速さを変える。
// 今の音を鳴らしたまま新しい速さの音を準備し、準備ができたら同じ位置から切り替える。
async function changeTempoWhilePlaying() {
  const newQpm = currentQpm();
  if (!playing || newQpm === playQpm) return;
  const myChange = ++tempoChangeId;

  if (!audioStarted) {
    // まだ鳴り始める前（最初の待ち時間）なら、新しい速さで始め直す
    stop();
    play();
    return;
  }

  let newSynth;
  setStatus("速さを切り替えています…");
  try {
    newSynth = await createSynth(newQpm);
  } catch (err) {
    console.error(err);
    setStatus("速さの切り替えに失敗しました");
    return;
  }
  // 準備している間に、止められたり、さらに速さが変えられたりしたら何もしない
  if (myChange !== tempoChangeId || !playing) return;

  // 今の位置（前の速さでの時刻）を、新しい速さでの時刻に直す
  const posMs = Math.max(0, ((performance.now() - startAt) * playQpm) / newQpm);
  synth.stop();
  timer.stop();
  synth = newSynth;
  playQpm = newQpm;
  synth.seek(posMs / 1000, "seconds"); // 鳴らし始める位置
  synth.start();
  timer = createTimer(newQpm);
  timer.start(posMs / 1000, "seconds");
  setTunes(newQpm);
  startAt = performance.now() - posMs;
  setStatus("");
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
  tempoChangeId++;
  clearTimeout(tempoDebounce);
  cancelAnimationFrame(frameId);
  clearTimeout(startTimeout);
  if (synth) synth.stop();
  if (timer) timer.stop();
  synth = null;
  timer = null;
  setPlayButtons(false);
  setStatus("一時停止中。▶ で続きから再生します");
}

// 一時停止した位置から続ける（少し前から音が落ちてくるのを見せてから鳴らす）
async function resume() {
  playing = true;
  paused = false;
  setPlayButtons(true);
  setStatus("音を準備しています…");
  const qpm = currentQpm();
  const posMs = (pausedMs * pausedQpm) / qpm; // 一時停止中に速さを変えたときは、位置を直す
  try {
    synth = await createSynth(qpm);
  } catch (err) {
    console.error(err);
    setStatus("音の準備に失敗しました。通信状態を確認してください。");
    stop();
    return;
  }
  if (!playing) return;
  timer = createTimer(qpm);
  playQpm = qpm;
  audioStarted = false;
  setStatus("");
  setTunes(qpm);
  startAt = performance.now() - posMs + RESUME_LEAD_MS;
  frameId = requestAnimationFrame(animate);
  startTimeout = setTimeout(() => {
    if (!playing) return;
    startAt = performance.now() - posMs;
    synth.seek(posMs / 1000, "seconds");
    synth.start();
    timer.start(posMs / 1000, "seconds");
    audioStarted = true;
  }, RESUME_LEAD_MS);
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
  tempoChangeId++; // 準備中の速さの切り替えを取り消す
  clearTimeout(tempoDebounce);
  cancelAnimationFrame(frameId);
  clearTimeout(startTimeout);
  if (synth) synth.stop();
  if (timer) timer.stop();
  synth = null;
  timer = null;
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

// 再生ボタン・停止ボタン（上の大きいものと、鍵盤の上の小さいもの）の状態をそろえる
function setPlayButtons(isPlaying) {
  els.play.disabled = els.miniPlay.disabled = false;
  els.play.textContent = isPlaying ? "⏸ 一時停止" : paused ? "▶ 続きから" : "▶ 再生";
  els.miniPlay.textContent = isPlaying ? "⏸" : "▶";
  els.miniPlay.setAttribute("aria-label", isPlaying ? "一時停止" : "再生");
  els.stop.disabled = els.miniStop.disabled = !isPlaying && !paused;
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
els.tempo.addEventListener("input", () => {
  els.tempoValue.textContent = `${els.tempo.value}%`;
  if (playing) {
    // スライダーを動かしている間は待ち、止めてから 0.3 秒後に切り替える
    clearTimeout(tempoDebounce);
    tempoDebounce = setTimeout(changeTempoWhilePlaying, 300);
  } else {
    prepareRoll();
  }
});
els.apply.addEventListener("click", () => loadAbc(els.abcText.value));
els.keyWidth.addEventListener("input", () => setKeyWidth(Number(els.keyWidth.value)));
els.fit.addEventListener("click", fitKeyboard);
els.miniFit.addEventListener("click", fitKeyboard);
// ウクレレ：次に押さえる場所の予告の出し方（選んだものは次回も使う）
els.ukeHint.value = uke.hintMode;
els.ukeHint.addEventListener("change", () => {
  uke.hintMode = els.ukeHint.value;
  localStorage.setItem("ukeHint", uke.hintMode);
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
  instrument = els.instrument.value;
  applyInstrument();
  if (wasPlaying) setStatus("楽器を切り替えたので止めました。もう一度 ▶ を押してください。");
});
els.miniPlay.addEventListener("click", togglePlay);
// リピート（最後まで弾いたら最初から繰り返す）。オン・オフは次回も覚えている
let repeat = localStorage.getItem("repeat") === "1";
function showRepeat() {
  els.repeat.setAttribute("aria-pressed", String(repeat));
}
els.repeat.addEventListener("click", () => {
  repeat = !repeat;
  localStorage.setItem("repeat", repeat ? "1" : "0");
  showRepeat();
  setStatus(repeat ? "🔁 リピート：最後まで弾いたら最初から繰り返します" : "リピートをやめました");
});
showRepeat();
els.miniStop.addEventListener("click", stop);
els.narrow.addEventListener("click", () => setKeyWidth(Number(els.keyWidth.value) - 4));
els.wide.addEventListener("click", () => setKeyWidth(Number(els.keyWidth.value) + 4));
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
loadAbc(SONGS[0].abc);
