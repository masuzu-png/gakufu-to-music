// 楽譜 to ミュージック
// 楽譜（ABC 記譜法）を表示して再生し、鳴っている音の鍵盤を光らせる。

const DO_RE_MI = ["ド", "", "レ", "", "ミ", "ファ", "", "ソ", "", "ラ", "", "シ"];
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
};

let visualObj = null; // 表示中の楽譜
let synth = null; // 音を鳴らす部品
let timer = null; // 楽譜の進行に合わせて呼ばれるタイマー
let keyEls = new Map(); // MIDI 番号 → 鍵盤の要素
let litCount = new Map(); // MIDI 番号 → 光らせている数（和音や重なりのため）
let offTimers = [];
let litScoreEls = [];
let playing = false;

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
  // 真ん中のド（C4）が見えるようにする
  const middleC = keyEls.get(60);
  if (middleC) {
    els.keyboardScroll.scrollLeft = middleC.offsetLeft - els.keyboardScroll.clientWidth / 3;
  }
}

function lightKey(midi, ms) {
  const key = keyEls.get(midi);
  if (!key) return;
  litCount.set(midi, (litCount.get(midi) || 0) + 1);
  key.classList.add("lit");
  // 光っている鍵盤が画面の外なら見える位置までスクロール
  const box = els.keyboardScroll;
  if (key.offsetLeft < box.scrollLeft || key.offsetLeft + key.offsetWidth > box.scrollLeft + box.clientWidth) {
    box.scrollTo({ left: key.offsetLeft - box.clientWidth / 2, behavior: "smooth" });
  }
  // 同じ音が続くときに区切りが見えるよう、少し早めに消す
  offTimers.push(setTimeout(() => unlightKey(midi), Math.max(80, ms * 0.9)));
}

function unlightKey(midi) {
  const n = (litCount.get(midi) || 1) - 1;
  litCount.set(midi, n);
  if (n <= 0) keyEls.get(midi)?.classList.remove("lit");
}

function clearLights() {
  offTimers.forEach(clearTimeout);
  offTimers = [];
  litCount = new Map();
  keyEls.forEach((k) => k.classList.remove("lit"));
  clearScoreHighlight();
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
  els.play.disabled = true;
  els.stop.disabled = false;
  setStatus("音を準備しています…（初回は少し時間がかかります）");

  const speed = Number(els.tempo.value) / 100;
  const qpm = visualObj.getBpm() * speed;
  const meter = visualObj.getMeterFraction();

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
      clearScoreHighlight();
      for (const group of ev.elements || []) {
        for (const el of group) {
          el.classList.add("playing");
          litScoreEls.push(el);
        }
      }
      const wholeNoteMs = ev.millisecondsPerMeasure / (meter.num / meter.den);
      for (const p of ev.midiPitches || []) {
        lightKey(p.pitch, p.duration * wholeNoteMs);
      }
    },
  });

  setStatus("");
  synth.start();
  timer.start();
}

function stop() {
  playing = false;
  if (synth) synth.stop();
  if (timer) timer.stop();
  synth = null;
  timer = null;
  clearLights();
  els.play.disabled = false;
  els.stop.disabled = true;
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
  }
});
els.apply.addEventListener("click", () => loadAbc(els.abcText.value));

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

loadAbc(SONGS[0].abc);
