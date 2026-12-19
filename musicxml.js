// MusicXML ファイルを読み込んで ABC 記譜法に変換する。
// 変換は xml2abc（vendor/xml2abc.js）が行う。すべてブラウザの中で処理し、外部には送らない。

/**
 * ファイル（.musicxml / .xml / .mxl）を読み、ABC の文字列を返す。
 * 読めないときは日本語のメッセージ付きの Error を投げる。
 */
async function musicXmlFileToAbc(file) {
  await loadConverter();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK" = 圧縮された .mxl
  const xmlText = isZip ? await extractMusicXmlFromMxl(bytes) : new TextDecoder().decode(bytes);
  return musicXmlTextToAbc(xmlText, file.name);
}

// 変換の部品（jQuery と xml2abc、合わせて約 110KB）は、MusicXML を開くときに初めて読み込む。
// アプリを開いたときの読み込みと通信量を減らすため。
let converterLoading = null;
function loadConverter() {
  if (typeof vertaal === "function") return Promise.resolve();
  const load = (src) =>
    new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = resolve;
      el.onerror = () => reject(new Error("変換の部品を読み込めませんでした。通信状態を確認してください。"));
      document.head.appendChild(el);
    });
  converterLoading ||= load("vendor/jquery.min.js").then(() => load("vendor/xml2abc.js"));
  // 失敗したときは、次に開いたときにもう一度読み込めるようにする
  converterLoading.catch(() => (converterLoading = null));
  return converterLoading;
}

function musicXmlTextToAbc(xmlText, fileName) {
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) {
    throw new Error("XML として読めませんでした。ファイルが壊れていないか確認してください。");
  }
  const root = doc.documentElement.nodeName;
  if (root === "score-timewise") {
    throw new Error("この形式（score-timewise）には対応していません。楽譜アプリで「MusicXML（partwise）」として書き出してください。");
  }
  if (root !== "score-partwise") {
    throw new Error("MusicXML のファイルではないようです。");
  }

  // xml2abc は jQuery で XML をたどるので、jQuery 用の XML 文書を渡す
  // noped: abcjs が読めないペダル記号は省く
  // b: 1 段に 4 小節ずつ並べる（すべてのパートで同じ位置で改行され、小節がずれない）
  // 速さの指定がパート 1 つにしかないと、abcjs は他のパートの速さを変えずに鳴らしてしまうので、全パートにそろえる
  shareTempoAcrossParts(doc);
  const [abc, info] = vertaal($.parseXML(new XMLSerializer().serializeToString(doc)), { p: "f", noped: 1, b: 4 });
  if (!abc || !/^K:/m.test(abc)) {
    console.warn(info);
    throw new Error("楽譜に変換できませんでした（音符が見つかりません）。");
  }
  return addTitleIfMissing(useNewlineBreaks(moveVoiceUnitLengths(abc)), fileName);
}

/** 要素の中の速さ（<sound tempo="...">）を返す。なければ null */
function tempoOf(el) {
  if (el.nodeName === "sound" && el.getAttribute("tempo")) return el.getAttribute("tempo");
  if (el.nodeName !== "direction") return null;
  const snd = [...el.getElementsByTagName("sound")].find((x) => x.getAttribute("tempo"));
  return snd ? snd.getAttribute("tempo") : null;
}

/**
 * 小節の中の要素を順にたどり、それぞれの位置（四分音符いくつ目か）を返す。
 * divisions（四分音符 1 つの細かさ）はパートごとに続くので、state で受け渡す。
 */
function measureTimeline(measure, state) {
  const items = [];
  let pos = 0;
  for (const el of measure.children) {
    const name = el.nodeName;
    if (name === "attributes") {
      const d = el.getElementsByTagName("divisions")[0];
      if (d) state.divisions = Number(d.textContent) || state.divisions;
    }
    const durEl = [...el.children].find((c) => c.nodeName === "duration");
    const dur = durEl ? Number(durEl.textContent) / state.divisions : 0;
    const isChordNote = name === "note" && [...el.children].some((c) => c.nodeName === "chord");
    const isGrace = name === "note" && [...el.children].some((c) => c.nodeName === "grace");
    items.push({ el, pos, starts: name === "note" && !isChordNote && !isGrace });
    if (name === "note" && !isChordNote) pos += dur;
    else if (name === "forward") pos += dur;
    else if (name === "backup") pos -= dur;
  }
  return items;
}

// 速さの指定（どれかのパートにあるもの）を、同じ小節の同じ位置で、ほかのすべてのパートにも入れる
function shareTempoAcrossParts(doc) {
  const parts = [...doc.getElementsByTagName("part")].filter((p) => p.parentNode === doc.documentElement);
  if (parts.length < 2) return;
  const info = parts.map((part) => {
    const state = { divisions: 1 };
    return [...part.children]
      .filter((m) => m.nodeName === "measure")
      .map((measure) => {
        const timeline = measureTimeline(measure, state);
        const tempos = timeline.filter((it) => tempoOf(it.el)).map((it) => ({ pos: it.pos, tempo: tempoOf(it.el) }));
        return { measure, timeline, tempos };
      });
  });
  const count = Math.max(...info.map((m) => m.length));
  for (let i = 0; i < count; i++) {
    const source = info.find((p) => p[i] && p[i].tempos.length);
    if (!source) continue;
    for (const p of info) {
      const target = p[i];
      if (!target || target.tempos.length) continue;
      for (const { pos, tempo } of source[i].tempos) {
        const sound = doc.createElement("sound");
        sound.setAttribute("tempo", tempo);
        const at = target.timeline.find((it) => it.starts && it.pos >= pos - 1e-6);
        if (at) target.measure.insertBefore(sound, at.el);
        else target.measure.appendChild(sound);
      }
    }
  }
}

// xml2abc はパートごとの基本の音の長さ（L:）を、ヘッダーのパート定義（V:）の直後に書く。
// abcjs はこれを正しく扱えず、別のパートの音の長さが 2 倍や半分になってしまう。
// そこで、すべてのパートの音符の始まりに、そのパートの基本の長さを書き入れる。
//   ヘッダー: L:1/4               ← 曲全体の基本の長さ
//             V:2 bass nm="..."  ← 1 回目（定義）
//             L:1/8               ← パート専用の長さ（あれば外す）
//   本文:     V:2                 ← 2 回目（音符の始まり）の直後に、そのパートの長さを入れる
function moveVoiceUnitLengths(abc) {
  const lines = abc.split("\n");
  const firstVoice = lines.findIndex((l) => /^V:/.test(l));
  const globalUnit = lines.slice(0, firstVoice).find((l) => /^L:/.test(l)) || "L:1/8";
  const seen = new Set();
  const unitOf = new Map(); // パート → L: の行
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const v = lines[i].match(/^V:\s*(\S+)/);
    if (!v) {
      out.push(lines[i]);
      continue;
    }
    const id = v[1];
    out.push(lines[i]);
    if (!seen.has(id)) {
      seen.add(id);
      if (/^L:/.test(lines[i + 1] || "")) unitOf.set(id, lines[++i]); // 定義の直後の L: を預かる
    } else {
      out.push(unitOf.get(id) || globalUnit); // 音符の始まりに、そのパートの長さを入れる
    }
  }
  return out.join("\n");
}

// xml2abc は元の楽譜の段の区切りを「$」で書く（I:linebreak $）が、abcjs はこれを読めない。
// 段は 4 小節ずつの改行で区切るので、「$」は取り除く（曲名や歌詞の行はそのまま）。
// ※「$」を改行に置き換えると、パートごとに改行の位置がずれて、小節が合わなくなる。
function useNewlineBreaks(abc) {
  if (!/^I:linebreak \$/m.test(abc)) return abc;
  return abc
    .split("\n")
    .filter((line) => !/^I:linebreak \$/.test(line))
    .map((line) => (/^([A-Za-z]:|%)/.test(line) ? line : line.replace(/\$/g, "")))
    .join("\n");
}

// 曲名がない楽譜は、ファイル名を曲名にする（xml2abc は曲名がないと「Title」と書く）
function addTitleIfMissing(abc, fileName) {
  const title = fileName.replace(/\.(musicxml|mxl|xml)$/i, "");
  if (/^T:Title\s*$/m.test(abc)) return abc.replace(/^T:Title\s*$/m, `T:${title}`);
  if (/^T:/m.test(abc)) return abc;
  return abc.replace(/^(X:.*\n)/m, `$1T:${title}\n`);
}

// ---------- .mxl（ZIP 圧縮）を開く ----------

async function extractMusicXmlFromMxl(bytes) {
  const entries = readZipEntries(bytes);
  const byName = new Map(entries.map((e) => [e.name, e]));

  // META-INF/container.xml に本体のファイル名が書いてある
  let target = null;
  const container = byName.get("META-INF/container.xml");
  if (container) {
    const xml = new TextDecoder().decode(await unzipEntry(bytes, container));
    const rootfile = new DOMParser().parseFromString(xml, "application/xml").querySelector("rootfile");
    const path = rootfile && rootfile.getAttribute("full-path");
    if (path) target = byName.get(path);
  }
  if (!target) {
    target = entries.find((e) => !e.name.startsWith("META-INF/") && /\.(xml|musicxml)$/i.test(e.name));
  }
  if (!target) throw new Error(".mxl ファイルの中に楽譜が見つかりませんでした。");
  return new TextDecoder().decode(await unzipEntry(bytes, target));
}

// ZIP の目次（セントラルディレクトリ）を読む
function readZipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error(".mxl ファイルを開けませんでした（ZIP の形式が正しくありません）。");

  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const entries = [];
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) break;
    const method = view.getUint16(p + 10, true);
    const compressedSize = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOffset = view.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    entries.push({ name, method, compressedSize, localOffset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

async function unzipEntry(bytes, entry) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const p = entry.localOffset;
  const nameLen = view.getUint16(p + 26, true);
  const extraLen = view.getUint16(p + 28, true);
  const start = p + 30 + nameLen + extraLen;
  const data = bytes.subarray(start, start + entry.compressedSize);

  if (entry.method === 0) return data; // 圧縮なし
  if (entry.method !== 8) throw new Error(".mxl ファイルの圧縮方式に対応していません。");
  if (typeof DecompressionStream === "undefined") {
    throw new Error("このブラウザでは .mxl を開けません。Chrome を最新にするか、圧縮していない .musicxml で書き出してください。");
  }
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
