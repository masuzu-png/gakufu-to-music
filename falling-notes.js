// 落ちてくるノーツ：これから弾く音を、鍵盤の上から棒が落ちてくる形で見せる。
// 棒の下の端が鍵盤に届いた瞬間がその音を弾くタイミング、棒の長さが音の長さ。

const FALL_WINDOW_MS = 3000; // 画面の上から下まで落ちるのにかかる時間
const NOTE_GAP_MS = 40; // 同じ音が続くときに区切りが見えるよう、棒の終わりを少し縮める

class FallingNotes {
  /**
   * @param {HTMLCanvasElement} canvas 描く場所（鍵盤のすぐ上に置く）
   * @param {() => Map<number, HTMLElement>} getKeys MIDI 番号 → 鍵盤の要素
   */
  constructor(canvas, getKeys) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.getKeys = getKeys;
    this.notes = []; // { pitch, start, end }（ミリ秒）
    this.bars = []; // 小節線の時刻（ミリ秒）
  }

  /** 楽譜と速さから、音の一覧を作る。tune: { meter, timing（setTiming の結果）, ... }（app.js の tuneData） */
  setTune(tune) {
    const { meter, timing } = tune;
    const lyrics = tune.lyrics || new Map();
    this.notes = [];
    this.bars = [];
    for (const ev of timing) {
      if (ev.type !== "event") continue;
      if (ev.measureStart) this.bars.push(ev.milliseconds);
      const wholeNoteMs = ev.millisecondsPerMeasure / (meter.num / meter.den);
      for (const p of ev.midiPitches || []) {
        const length = p.duration * wholeNoteMs;
        this.notes.push({
          pitch: p.pitch,
          lyric: lyrics.get(p.startChar) || "", // 歌詞（あれば）
          start: ev.milliseconds,
          end: ev.milliseconds + Math.max(length - NOTE_GAP_MS, length * 0.6),
        });
      }
    }
  }

  /** キャンバスの大きさを鍵盤の幅に合わせる */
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

  /** 今鳴っている音（MIDI 番号の集合）を返す */
  activePitches(now) {
    const set = new Set();
    for (const n of this.notes) {
      if (n.start <= now && now < n.end) set.add(n.pitch);
    }
    return set;
  }

  /** 時刻 now（ミリ秒、曲の始まりが 0）の画面を描く */
  draw(now) {
    const { ctx, width: W, height: H } = this;
    if (!W) return;
    const keys = this.getKeys();
    const pxPerMs = H / FALL_WINDOW_MS;
    const yOf = (t) => H - (t - now) * pxPerMs; // 時刻 → 画面の高さ

    ctx.clearRect(0, 0, W, H);

    // 背景（白鍵の列ごとにうっすら区切る）
    ctx.fillStyle = "#1f2433";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (const [midi, key] of keys) {
      if (midi % 12 === 0) ctx.fillRect(key.offsetLeft, 0, 1, H); // ドの位置に線
    }

    // 小節線
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    for (const t of this.bars) {
      const y = yOf(t);
      if (y >= 0 && y <= H) ctx.fillRect(0, Math.round(y), W, 1);
    }

    // 音の棒
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const n of this.notes) {
      if (n.end < now || n.start > now + FALL_WINDOW_MS) continue;
      const key = keys.get(n.pitch);
      if (!key) continue;
      const black = key.classList.contains("black");
      const x = key.offsetLeft + 2;
      const w = key.offsetWidth - 4;
      const top = Math.max(yOf(n.end), -4);
      const bottom = Math.min(yOf(n.start), H);
      const h = bottom - top;
      if (h <= 0) continue;
      const sounding = n.start <= now;

      ctx.fillStyle = sounding ? (black ? "#f6ad55" : "#fbd38d") : black ? "#dd6b20" : "#ed8936";
      roundRect(ctx, x, top, w, h, 5);
      ctx.fill();

      // 棒が十分に長ければ、下の端に音の名前を書く
      const name = DO_RE_MI[n.pitch % 12];
      if (name && h > 16 && w >= 14) {
        ctx.fillStyle = "#1a202c";
        ctx.fillText(name.slice(0, 2), x + w / 2, bottom - 5);
      }
    }

    // 歌詞：音の棒の右横、棒の下の端（弾くタイミング）の高さに書く
    ctx.textAlign = "left";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.lineJoin = "round";
    const items = [];
    for (const n of this.notes) {
      if (!n.lyric || n.end < now || n.start > now + FALL_WINDOW_MS) continue;
      const key = keys.get(n.pitch);
      if (!key) continue;
      items.push({ n, x: key.offsetLeft + key.offsetWidth + 1, y: Math.min(yOf(n.start), H) - 4 });
    }
    items.sort((a, b) => a.n.start - b.n.start);
    for (let i = 0; i < items.length; i++) {
      const { n, x, y } = items[i];
      // 鳴り終わりかけの歌詞に次の歌詞が重なるときは、次の歌詞だけを書く
      if (items[i + 1] && items[i + 1].y > y - 16) continue;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#1f2433";
      ctx.strokeText(n.lyric, x, y);
      ctx.fillStyle = n.start <= now ? "#fbd38d" : "#ffffff";
      ctx.fillText(n.lyric, x, y);
    }
    ctx.textAlign = "center";

    // 鍵盤に届くライン
    ctx.fillStyle = "rgba(251, 211, 141, 0.9)";
    ctx.fillRect(0, H - 2, W, 2);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
