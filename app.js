// 楽譜 to ミュージック
// 楽譜（ABC 記譜法）を表示して再生し、次に弾く音を上から落とし、鳴っている音の鍵盤を光らせる。

const DO_RE_MI = ["ド", "", "レ", "", "ミ", "ファ", "", "ソ", "", "ラ", "", "シ"];
const LEAD_IN_MS = 2000; // 再生前に、最初の音が落ちてくるまでの待ち時間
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
  narrow: document.getElementById("narrow-btn"),
  wide: document.getElementById("wide-btn"),
  miniFit: document.getElementById("mini-fit"),
};

let visualObj = null; // 表示中の楽譜
let synth = null; // 音を鳴らす部品
let timer = null; // 楽譜の進行に合わせて呼ばれるタイマー
let keyEls = new Map(); // MIDI 番号 → 鍵盤の要素
let whiteKeyCount = 0;
let litKeys = new Set(); // 光らせている鍵盤の MIDI 番号
let litScoreEls = [];
let playing = false;
let startAt = 0; // 曲の始まり（0 ミリ秒）にあたる performance.now() の値
let frameId = 0;
let startTimeout = 0;

const roll = new FallingNotes(els.roll, () => keyEls);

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
  roll.setTune(visualObj, currentQpm());
  roll.draw(-LEAD_IN_MS);
}

// 曲で使う音の範囲を調べ、前後に余裕を持たせて C から C までにそろえる
function pitchRange(tune) {
  let low = Infinity;
  let high = -Infinity;
  const audio = tune.setUpAudio();
  for (const track of audio.tracks) {
    for (const ev of track) {
      if (ev.cmd === "note") {
        low = Math.min(low, ev.pitch);
        high = Math.max(high, ev.pitch);
      }
    }
  }
  if (!isFinite(low)) return [48, 84];
  low = Math.min(48, Math.floor((low - 2) / 12) * 12); // 最低でも C3 から
  high = Math.max(84, Math.ceil((high + 2) / 12) * 12); // 最低でも C6 まで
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
  roll.resize(els.keyboard.offsetWidth, rollHeight);
  // 真ん中のド（C4）が見えるようにする
  const middleC = keyEls.get(60);
  if (middleC) {
    els.keyboardScroll.scrollLeft = middleC.offsetLeft - els.keyboardScroll.clientWidth / 3;
  }
}

// 白鍵の幅（px）を変える。黒鍵は白鍵の 6 割の幅にする
function setKeyWidth(px) {
  px = Math.max(12, Math.min(60, Math.round(px)));
  els.keyboard.style.setProperty("--white-w", `${px}px`);
  els.keyboard.style.setProperty("--black-w", `${Math.round(px * 0.6)}px`);
  els.keyWidth.value = px;
  els.keyWidthValue.textContent = `${px}px`;
  localStorage.setItem("keyWidth", px);
  roll.resize(els.keyboard.offsetWidth, rollHeight);
  if (!playing) prepareRoll();
}

// 画面の高さに合わせて、落ちてくるノーツと鍵盤の高さを決める
function fitHeights() {
  const h = window.innerHeight;
  rollHeight = Math.round(Math.max(70, Math.min(200, h * 0.28)));
  const keyH = Math.round(Math.max(60, Math.min(150, h * 0.2)));
  els.keyboard.style.setProperty("--key-h", `${keyH}px`);
  roll.resize(els.keyboard.offsetWidth, rollHeight);
  if (!playing) prepareRoll();
}

// 鍵盤全体が画面の幅に収まる幅にする
function fitKeyboard() {
  if (!whiteKeyCount) return;
  setKeyWidth((els.keyboardScroll.clientWidth - 16) / whiteKeyCount);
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

// 次に弾く鍵盤が画面の外なら、見える位置までスクロールする
function keepInView(pitches) {
  const box = els.keyboardScroll;
  for (const midi of pitches) {
    const key = keyEls.get(midi);
    if (!key) continue;
    const left = key.offsetLeft;
    if (left < box.scrollLeft || left + key.offsetWidth > box.scrollLeft + box.clientWidth) {
      box.scrollTo({ left: left - box.clientWidth / 2, behavior: "smooth" });
      return;
    }
  }
}

function clearLights() {
  updateKeyLights(new Set());
  clearScoreHighlight();
}

// 毎フレーム：ノーツを落とし、鍵盤を光らせる
function animate() {
  const now = performance.now() - startAt;
  roll.draw(now);
  updateKeyLights(roll.activePitches(now));
  keepInView(roll.upcomingPitches(now));
  frameId = requestAnimationFrame(animate);
}

function clearScoreHighlight() {
  litScoreEls.forEach((el) => el.classList.remove("playing"));
  litScoreEls = [];
}

// ---------- 再生 ----------

async function play() {
  if (!visualObj || playing) return;
  if (!ABCJS.synth.supportsAudio()) {
    setStatus("このブラウザでは音を鳴らせません");
    return;
  }
  playing = true;
  setPlayButtons(true);
  setStatus("音を準備しています…（初回は少し時間がかかります）");

  const qpm = currentQpm();

  try {
    synth = new ABCJS.synth.CreateSynth();
    await synth.init({
      visualObj,
      millisecondsPerMeasure: visualObj.millisecondsPerMeasure(qpm),
      options: { program: 0 }, // 0 = アコースティックピアノ
    });
    await synth.prime();
  } catch (err) {
    console.error(err);
    setStatus("音の準備に失敗しました。通信状態を確認してください。");
    stop();
    return;
  }
  if (!playing) return; // 準備中に停止された

  timer = new ABCJS.TimingCallbacks(visualObj, {
    qpm,
    eventCallback: (ev) => {
      if (!ev) {
        // 曲の終わり
        stop();
        setStatus("おしまい");
        return;
      }
      // 楽譜の音符を光らせる（鍵盤は animate() が光らせる）
      clearScoreHighlight();
      for (const group of ev.elements || []) {
        for (const el of group) {
          el.classList.add("playing");
          litScoreEls.push(el);
        }
      }
    },
  });

  // 最初の音が上から落ちてくるのを待ってから鳴らし始める
  setStatus("");
  roll.setTune(visualObj, qpm);
  startAt = performance.now() + LEAD_IN_MS;
  frameId = requestAnimationFrame(animate);
  startTimeout = setTimeout(() => {
    if (!playing) return;
    startAt = performance.now(); // 音と映像の開始をそろえる
    synth.start();
    timer.start();
  }, LEAD_IN_MS);
}

function stop() {
  playing = false;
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

// 再生ボタン・停止ボタン（上の大きいものと、鍵盤の上の小さいもの）の状態をそろえる
function setPlayButtons(isPlaying) {
  els.play.disabled = els.miniPlay.disabled = isPlaying;
  els.stop.disabled = els.miniStop.disabled = !isPlaying;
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
els.play.addEventListener("click", play);
els.stop.addEventListener("click", stop);
els.tempo.addEventListener("input", () => {
  els.tempoValue.textContent = `${els.tempo.value}%`;
  if (playing) {
    stop();
    setStatus("速さを変えたので止めました。もう一度 ▶ を押してください。");
  } else {
    prepareRoll();
  }
});
els.apply.addEventListener("click", () => loadAbc(els.abcText.value));
els.keyWidth.addEventListener("input", () => setKeyWidth(Number(els.keyWidth.value)));
els.fit.addEventListener("click", fitKeyboard);
els.miniFit.addEventListener("click", fitKeyboard);
els.miniPlay.addEventListener("click", play);
els.miniStop.addEventListener("click", stop);
els.narrow.addEventListener("click", () => setKeyWidth(Number(els.keyWidth.value) - 4));
els.wide.addEventListener("click", () => setKeyWidth(Number(els.keyWidth.value) + 4));
// 画面の向きや大きさが変わったら高さを合わせ直す
window.addEventListener("resize", fitHeights);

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

setKeyWidth(Number(localStorage.getItem("keyWidth")) || 36); // 前回の幅を使う
fitHeights();
loadAbc(SONGS[0].abc);
