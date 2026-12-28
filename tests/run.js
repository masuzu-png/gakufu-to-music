// 自動テスト：アプリをブラウザ（Playwright の Chromium）で開き、主な機能が動くかを確かめる。
// 使い方：リポジトリのいちばん上のフォルダで  node tests/run.js
// 必要なもの：Node.js と Playwright（npm install playwright など）。音は実際には鳴らさない（音の部品を差し替えて、呼ばれた回数だけ数える）。

const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const FIXTURES = path.join(__dirname, "fixtures");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".musicxml": "application/xml" };

// ---------- 小さな Web サーバー（リポジトリのファイルをそのまま返す） ----------
function startServer() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(ROOT, url === "/" ? "index.html" : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

// ---------- 結果の記録 ----------
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? "✅" : "❌"} ${name}${detail ? `  (${detail})` : ""}`);
}

// 音の部品を差し替える：音は鳴らさず、作った回数・鳴らし始めた回数・位置の指定を記録する
function stubAudio() {
  window.addEventListener("DOMContentLoaded", () => {
    window.__audio = { builds: 0, starts: 0, seeks: [], programs: [] };
    ABCJS.synth.CreateSynth = function () {
      this.init = async (o) => { window.__audio.builds++; window.__audio.programs.push(o.options.program); window.__audio.voicesOff = o.options.voicesOff; };
      this.prime = async () => {};
      this.start = () => { window.__audio.starts++; };
      this.stop = () => {};
      this.seek = (sec) => { window.__audio.seeks.push(sec); };
    };
    ABCJS.synth.supportsAudio = () => true;
  });
}

async function openPage(browser, viewport, { storage } = {}) {
  const page = await browser.newPage({ viewport });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.addInitScript(stubAudio);
  if (storage) {
    await page.addInitScript((s) => {
      if (!sessionStorage.getItem("__seeded")) {
        localStorage.clear();
        for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
        sessionStorage.setItem("__seeded", "1");
      }
    }, storage);
  }
  await page.goto(page.baseUrl || BASE);
  await page.waitForSelector("#score svg", { state: "attached" });
  return page;
}

const state = (page) => page.evaluate(() => gakufuDebug.state());
const audio = (page) => page.evaluate(() => window.__audio);
const wait = (page, ms) => page.waitForTimeout(ms);

// 曲 index を選んだときの、各パートの長さ（全音符を 1 とした長さ）と警告の数
async function songInfo(page, index) {
  await page.selectOption("#song-select", String(index));
  return page.evaluate(() => {
    const t = ABCJS.renderAbc(document.createElement("div"), document.getElementById("abc-text").value)[0];
    const ends = t.setUpAudio({ chordsOff: true }).tracks.map((tr) => {
      const notes = tr.filter((e) => e.cmd === "note");
      const last = notes[notes.length - 1];
      return last ? +(last.start + last.duration).toFixed(4) : 0;
    });
    return { title: document.querySelector("#song-select option:checked").textContent, warnings: (t.warnings || []).length, ends };
  });
}

let BASE = "";

(async () => {
  const server = await startServer();
  BASE = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    // ---------- 1. サンプル曲 ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 }, { storage: {} });
      const count = await page.$$eval("#song-select option", (o) => o.length);
      check("サンプル曲が一覧にある", count >= 10, `${count} 曲`);
      for (let i = 0; i < count; i++) {
        const info = await songInfo(page, i);
        const sameLength = info.ends.every((e) => Math.abs(e - info.ends[0]) < 1e-3);
        check(`曲「${info.title}」：警告なし・全パートが同じ長さ`, info.warnings === 0 && sameLength, `長さ ${info.ends.join(" / ")}`);
        const overflow = await page.$eval("#keyboard-scroll", (el) => el.scrollWidth - el.clientWidth);
        if (overflow > 1) check(`曲「${info.title}」：鍵盤が画面に収まる`, false, `${overflow}px はみ出し`);
      }
      check("ページのエラーなし（サンプル曲）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 2. 再生・一時停止・シーク・速さ・リピート ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 }, { storage: {} });
      await page.selectOption("#song-select", "0");
      await page.click("#play-btn");
      await wait(page, 300);
      let s = await state(page);
      check("再生：最初の待ち時間の間は、まだ音を鳴らさない", s.playing && !s.audioStarted);
      await wait(page, 2300);
      s = await state(page);
      let a = await audio(page);
      check("再生：待ち時間のあとで鳴り始める", s.playing && s.audioStarted && a.starts === 1, `starts=${a.starts}`);

      await page.click("#play-btn"); // 再生中に押すと一時停止
      s = await state(page);
      check("一時停止：位置を覚えて止まる", !s.playing && s.paused && s.posMs > 100, `位置 ${Math.round(s.posMs)}ms`);
      check("一時停止：ボタンが「続きから」になる", (await page.textContent("#play-btn")).includes("続きから"));
      const pausedAt = s.posMs;
      await page.click("#play-btn");
      await wait(page, 1300);
      a = await audio(page);
      const lastSeek = a.seeks[a.seeks.length - 1];
      check("続きから：止めた位置から鳴らす", Math.abs(lastSeek * 1000 - pausedAt) < 30, `${Math.round(lastSeek * 1000)}ms`);
      check("続きから：音を作り直さない（同じ曲・速さ・楽器）", a.builds === 1, `builds=${a.builds}`);

      // 速さの変更（再生中）
      for (let i = 0; i < 10; i++) await page.click("#slower-btn"); // 100% → 50%
      check("速さ：－ で 5% ずつ下がる", (await page.textContent("#tempo-value")) === "50%");
      await wait(page, 900);
      s = await state(page);
      const base = await page.evaluate(() => visualObj.getBpm());
      a = await audio(page);
      check("速さの変更：再生を止めずに切り替わる", s.playing && Math.abs(s.playQpm - base * 0.5) < 1e-6 && a.builds === 2, `qpm=${s.playQpm}`);
      // 音色：再生中に変えても止まらず、新しい音色の音を作って同じ位置から続ける。「楽器に合わせる」に戻す
      await page.evaluate(() => { const e = document.getElementById("sound"); e.value = "77"; e.dispatchEvent(new Event("change")); });
      await wait(page, 300);
      s = await state(page);
      a = await audio(page);
      check("音色：再生中に尺八に変えると、止まらずに尺八の音で続く", s.playing && a.programs[a.programs.length - 1] === 77, `programs=${a.programs.join(",")}`);
      await page.evaluate(() => { const e = document.getElementById("sound"); e.value = "auto"; e.dispatchEvent(new Event("change")); });
      await wait(page, 300);
      a = await audio(page);
      check("音色：「楽器に合わせる」に戻すとピアノの音", a.programs[a.programs.length - 1] === 0);
      await page.click("#tempo-value"); // 数字を押すと 100% に戻る
      check("速さ：数字を押すと 100% に戻る", (await page.textContent("#tempo-value")) === "100%");
      await wait(page, 900);

      // シーク（止まっているとき）
      await page.click("#stop-btn");
      await page.$eval("#seek", (el) => { el.value = "500"; el.dispatchEvent(new Event("input")); el.dispatchEvent(new Event("change")); });
      s = await state(page);
      const total = await page.evaluate(() => tuneLengthMs(currentQpm()));
      check("シーク：止まっているときは、その位置で一時停止になる", s.paused && Math.abs(s.posMs - total / 2) < 5, `${Math.round(s.posMs)} / ${Math.round(total)}ms`);
      await page.click("#stop-btn");

      // リピート：短い曲を速く再生して、最後まで行ったら最初からもう一度鳴るか
      await page.selectOption("#song-select", "2");
      for (let i = 0; i < 10; i++) await page.click("#faster-btn"); // 150% までは 5% ずつ
      const at150 = await page.textContent("#tempo-value");
      await page.click("#faster-btn");
      const at160 = await page.textContent("#tempo-value"); // 150% より上は 10% ずつ
      for (let i = 0; i < 14; i++) await page.click("#faster-btn"); // 300% まで（それ以上は押せない）
      check("速さ：150% までは 5%、その上は 10% ずつで、300% で止まる", at150 === "150%" && at160 === "160%" && (await page.textContent("#tempo-value")) === "300%" && (await page.isDisabled("#faster-btn")), `${at150} → ${at160} → ${await page.textContent("#tempo-value")}`);
      await page.click("#slower-btn");
      check("速さ：300% から － で 290%", (await page.textContent("#tempo-value")) === "290%");
      for (let i = 0; i < 14; i++) await page.click("#slower-btn"); // 150% に戻す（このあとのリピートの確認は 150% で行う）
      await page.click("#repeat-btn");
      check("リピート：ボタンがオンになる", (await page.getAttribute("#repeat-btn", "aria-pressed")) === "true");
      const len = await page.evaluate(() => tuneLengthMs(currentQpm()));
      const before = (await audio(page)).starts;
      await page.click("#play-btn");
      await wait(page, 2000 + len + 2600);
      a = await audio(page);
      s = await state(page);
      check("リピート：最後まで行ったら最初からもう一度鳴る", a.starts - before >= 2 && s.playing, `鳴り始め ${a.starts - before} 回`);
      await page.click("#repeat-btn");
      await page.click("#stop-btn");
      check("ページのエラーなし（再生）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 2a. 区間リピート ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 });
      await page.selectOption("#song-select", "0");
      const bounds = await page.evaluate(() => measureBounds(currentQpm()));
      // 2 小節目で始め、3 小節目で終わりを決める（止まっているとき）
      await page.$eval("#seek", (el, v) => { el.value = v; el.dispatchEvent(new Event("change")); }, String(Math.round(((bounds[1] + 10) / bounds[bounds.length - 1]) * 1000)));
      await page.click("#loop-btn");
      check("区間リピート：1 回目で始めの小節が決まる", (await page.textContent("#loop-label")).includes("2〜"), await page.textContent("#loop-label"));
      await page.$eval("#seek", (el, v) => { el.value = v; el.dispatchEvent(new Event("change")); }, String(Math.round(((bounds[2] + 10) / bounds[bounds.length - 1]) * 1000)));
      await page.click("#loop-btn");
      check("区間リピート：2 回目で終わりの小節が決まる（2〜3 小節）", (await page.textContent("#loop-label")).includes("2〜3小節"), await page.textContent("#loop-label"));
      let s = await state(page);
      check("区間リピート：止まっているときは区間の始めで待つ", s.paused && Math.abs(s.posMs - bounds[1]) < 5, `${Math.round(s.posMs)} / ${Math.round(bounds[1])}`);
      // 速くして再生し、区間の終わりで始めに戻るか
      for (let i = 0; i < 10; i++) await page.click("#faster-btn");
      for (let i = 0; i < 15; i++) await page.click("#faster-btn"); // 300%
      await page.click("#play-btn");
      const len = await page.evaluate(() => { const b = measureBounds(currentQpm()); return b[3] - b[1]; });
      await wait(page, 1000 + len + 1600);
      s = await state(page);
      let a = await audio(page);
      const b300 = await page.evaluate(() => measureBounds(currentQpm()));
      check("区間リピート：区間の終わりまで来ると、区間の始めからもう一度鳴る", s.playing && a.starts >= 2 && Math.abs(a.seeks[a.seeks.length - 1] * 1000 - b300[1]) < 5, `starts=${a.starts} 最後の位置=${Math.round(a.seeks[a.seeks.length - 1] * 1000)}ms`);
      check("区間リピート：区間の外へは進まない", s.posMs < b300[3] + 50, `${Math.round(s.posMs)} < ${Math.round(b300[3])}`);
      await page.click("#loop-btn");
      check("区間リピート：3 回目で解除", (await page.getAttribute("#loop-btn", "aria-pressed")) === "false");
      await page.click("#stop-btn");
      await page.selectOption("#song-select", "1");
      check("ページのエラーなし（区間リピート）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 2b. 歌詞を落ちてくる音の横に出す ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 });
      const r = await page.evaluate(() => {
        loadAbc("X:1\nT:t\nM:4/4\nL:1/4\nK:C\nC D E F|G4|]\nw: た か く さ の\n");
        setTunes(currentQpm());
        drawFrame(500);
        return roll.notes.filter((n) => n.lyric).map((n) => n.lyric).join("");
      });
      check("歌詞：楽譜の歌詞が落ちてくる音に付く", r === "たかくさの", r);
      const none = await page.evaluate(() => { loadAbc(SONGS[0].abc); setTunes(currentQpm()); return roll.notes.filter((n) => n.lyric).length; });
      check("歌詞：歌詞のない曲では何も出さない", none === 0, String(none));
      check("ページのエラーなし（歌詞）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 2c. 鳴らす手（右手だけ・左手だけ）と、楽譜を鍵盤と一緒に見る ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 }, { storage: {} });
      await page.evaluate(() => { document.getElementById("settings-more").open = true; });
      const two = "X:1\nT:t\nM:4/4\nL:1/4\nQ:1/4=120\nK:C\n%%score (1) (2)\nV:1 clef=treble\nV:2 clef=bass\n[V:1] C D E F|G4|]\n[V:2] C,4|G,,4|]\n";
      const playWith = async (value) => {
        await page.selectOption("#hands", value);
        await page.evaluate(() => { window.__audio.voicesOff = null; });
        await page.click("#play-btn");
        await wait(page, 400);
        const v = await page.evaluate(() => window.__audio.voicesOff);
        await page.click("#stop-btn");
        return JSON.stringify(v);
      };
      await page.evaluate((abc) => loadAbc(abc), two);
      check("鳴らす手：両手のときは全部鳴らす", (await playWith("both")) === "[]");
      check("鳴らす手：右手だけのときは下の段（左手）を止める", (await playWith("right")) === "[1]");
      check("鳴らす手：左手だけのときは上の段（右手）を止める", (await playWith("left")) === "[0]");
      check("鳴らす手：2 段の楽譜ではお知らせを出さない", await page.$eval("#hands-note", (e) => e.hidden));
      await page.evaluate(() => loadAbc("X:1\nT:t\nM:4/4\nL:1/4\nK:C\nC D E F|G4|]\n"));
      check("鳴らす手：1 段だけの楽譜では、両手で鳴らすとお知らせする", !(await page.$eval("#hands-note", (e) => e.hidden)));
      check("鳴らす手：1 段だけの楽譜では何も止めない", (await playWith("right")) === "[]");
      await page.selectOption("#hands", "both");

      // 楽譜を鍵盤と一緒に見る：いちばん長い曲で、楽譜の枠が鍵盤の上に収まり、今の行まで自動で動く
      await page.evaluate(() => { let best = 0; SONGS.forEach((s, i) => { if (s.abc.length > SONGS[best].abc.length) best = i; }); document.getElementById("song-select").value = String(best); document.getElementById("song-select").dispatchEvent(new Event("change")); });
      await wait(page, 300);
      await page.selectOption("#score-mode", "follow");
      await wait(page, 600);
      const lay = await page.evaluate(() => {
        const sc = document.getElementById("score-card").getBoundingClientRect();
        const kb = document.querySelector(".keyboard-card").getBoundingClientRect();
        return { scoreBottom: sc.bottom, kbTop: kb.top, kbBottom: kb.bottom, vh: innerHeight };
      });
      check("楽譜を鍵盤と一緒に見る：楽譜と鍵盤が同じ画面に収まる", lay.scoreBottom <= lay.kbTop + 1 && lay.kbBottom <= lay.vh + 1, JSON.stringify(lay));
      const scrolled = await page.evaluate(async () => {
        const notes = [...document.querySelectorAll("#score .abcjs-note")];
        const last = notes[notes.length - 1];
        clearScoreHighlight();
        last.classList.add("playing"); litScoreEls.push(last);
        followScoreLine();
        await new Promise((r) => setTimeout(r, 900));
        const box = document.getElementById("score-card").getBoundingClientRect();
        const r = last.getBoundingClientRect();
        return { top: document.getElementById("score-card").scrollTop, inside: r.top >= box.top && r.bottom <= box.bottom };
      });
      check("楽譜を鍵盤と一緒に見る：今鳴っている行まで楽譜が自動で動く", scrolled.top > 0 && scrolled.inside, JSON.stringify(scrolled));
      await page.selectOption("#score-mode", "normal");
      await wait(page, 300);
      check("楽譜の見せ方：ふつうに戻すと枠の高さの制限がなくなる", await page.evaluate(() => !document.body.classList.contains("score-follow")));
      check("ページのエラーなし（鳴らす手・楽譜の見せ方）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 3. ウクレレ・ギター ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 }, { storage: {} });
      // 押さえ方の表がコードの音と合っているか
      const tableErrors = await page.evaluate(() => {
        const bad = [];
        for (const [inst, table] of [[FRETTED.ukulele, UKE_SHAPES], [FRETTED.guitar, GUITAR_SHAPES]]) {
          for (const [name, shape] of Object.entries(table)) {
            const c = parseChordName(name);
            const iv = CHORD_INTERVALS[c.quality];
            const tones = new Set(iv.map((i) => (c.root + i) % 12));
            const pcs = shape.map((f, i) => (f < 0 ? null : (inst.strings[i].midi + f) % 12)).filter((x) => x !== null);
            const missing = [...tones].filter((t) => !pcs.includes(t) && !(iv.length >= 4 && t === (c.root + 7) % 12));
            if (shape.length !== inst.strings.length || missing.length || pcs.some((p) => !tones.has(p))) bad.push(`${inst.id}:${name}`);
          }
        }
        return bad;
      });
      check("押さえ方の表：すべてコードの音と合っている", tableErrors.length === 0, tableErrors.join(", "));

      const jingle = await page.$$eval("#song-select option", (o) => o.findIndex((x) => x.textContent.includes("ジングルベル")));
      await page.selectOption("#song-select", String(jingle));
      await page.selectOption("#instrument", "ukulele");
      let f = await page.evaluate(() => gakufuDebug.fret());
      const visible = await page.$eval("#fretboard", (el) => el.offsetHeight > 0);
      check("ウクレレ：指板が表示され、4 本の弦になる", visible && f.strings === 4);
      check("ウクレレ：楽譜のコード名を使う（推定ではない）", !f.estimated && f.chords[0].name === "C");
      check("ウクレレ：C の押さえ方が 0003", JSON.stringify(f.chords[0].shape) === "[0,0,0,3]");
      const fing = await page.evaluate(() => {
        const F = ["人", "中", "薬", "小"];
        const name = (inst, n) => { const sh = chordShape(parseChordName(n), FRETTED[inst]); return (chordFingering(sh) || []).map((f, i) => (sh[i] > 0 ? F[f] : "-")).join(""); };
        return { C: name("ukulele", "C"), G: name("ukulele", "G"), Bb: name("ukulele", "Bb"), Dm: name("ukulele", "Dm"), gC: name("guitar", "C"), gF: name("guitar", "F"), gAm: name("guitar", "Am") };
      });
      check("コード図の指：ウクレレ C=薬、G=中薬人、B♭=人のセーハ、Dm=薬中人、ギター C・F・Am も教本どおり",
        fing.C === "---薬" && fing.G === "-中薬人" && fing.Bb === "薬中人人" && fing.Dm === "薬中人-" && fing.gAm === "--中薬人-" && fing.gC === "-薬中-人-" && fing.gF === "人薬小中人人", JSON.stringify(fing));
      const gap = await page.evaluate(() => {
        const F = ["人", "中", "薬", "小"];
        return [[-1, -1, 10, 12], [-1, 1, 3, -1], [-1, 4, 1, -1], [-1, 0, 3, 5]].map((sh) => (chordFingering(sh) || []).map((f, i) => (sh[i] > 0 ? F[f] : "-")).join(""));
      });
      check("コード図の指：1 フレットごとに 1 本の指（間があいたら指もとばす）", gap.join(",") === "--人薬,-人薬-,-薬人-,--人薬", gap.join(","));
      // ウクレレの指の 4 つの決まり（全サンプル曲のコードと、ソロ・アレンジの和音すべて）
      const fingerRules = async () => page.evaluate(() => {
        const bad = [];
        const checkShape = (label, sh) => {
          const fg = chordFingering(sh);
          const p = sh.map((f, s) => ({ f, s, g: fg && fg[s] })).filter((x) => x.f > 0);
          if (!p.length) return;
          if (!fg) { bad.push(label + " 押さえられない " + sh.join("")); return; }
          if (Math.max(...p.map((x) => x.f)) - Math.min(...p.map((x) => x.f)) > 3) bad.push(label + " 幅が広すぎる " + sh.join(""));
          for (const a of p) for (const b of p) {
            if (a.f < b.f && a.g >= b.g) bad.push(label + " 並び順 " + sh.join("") + " " + fg.join(""));
            if (a.f === b.f && a.g !== b.g && a.s > b.s && a.g > b.g) bad.push(label + " 交差 " + sh.join("") + " " + fg.join(""));
          }
        };
        for (const n of ["C", "G", "F", "Am", "Dm", "Em", "G7", "C7", "A7", "D7", "E7", "Am7", "Dm7", "Em7", "A", "D", "Bb", "Gm", "Bm", "F#m", "Cm"]) {
          const sh = chordShape(parseChordName(n), FRETTED.ukulele);
          checkShape(n, sh);
          if (["C", "G", "F", "Am", "Dm", "Em", "G7", "C7", "A7", "Am7", "Em7"].includes(n) && chordFingering(sh).includes(3)) bad.push(n + " 小指を使っている");
        }
        for (const st of fretView.strums || []) checkShape("ソロ " + st.chord.name, st.frets.map((f) => Math.max(f, 0)));
        return bad;
      });
      check("ウクレレの指：並び順・交差なし・幅 4 フレットまで・基本コードは小指なし", (await fingerRules()).length === 0, (await fingerRules()).slice(0, 5).join(" / "));
      check("ウクレレ：メロディは 0〜15 フレット（標準は 15 フレット）", f.melody.length > 0 && f.melody.every((n) => n.fret >= 0 && n.fret <= 15));
      // フレット数の設定：12 にすると、全曲のメロディが 12 フレットまでに収まる。15 に戻す
      const fretLimit = async (n) => {
        await page.evaluate((v) => { const e = document.getElementById("uke-frets"); e.value = v; e.dispatchEvent(new Event("change")); }, n);
        return page.evaluate(() => Math.max(...SONGS.map((song) => {
          const notes = ABCJS.renderAbc(document.createElement("div"), song.abc)[0].setUpAudio({ chordsOff: true }).tracks[0].filter((e) => e.cmd === "note");
          return Math.max(...frettedMelody(notes, FRETTED.ukulele).map((x) => x.fret));
        })));
      };
      const f12 = await fretLimit("12");
      const f15 = await fretLimit("15");
      check("ウクレレのフレット数：12 なら 12 まで、15 なら 15 まで", f12 <= 12 && f15 <= 15 && f15 > 12, `12→最高 ${f12}、15→最高 ${f15}`);
      const fourth = await page.evaluate(() => SONGS.map((song) => {
        const div = document.createElement("div");
        const notes = ABCJS.renderAbc(div, song.abc)[0].setUpAudio({ chordsOff: true }).tracks[0].filter((e) => e.cmd === "note");
        return frettedMelody(notes, FRETTED.ukulele).filter((n) => n.string === 0).length;
      }).reduce((a, b) => a + b, 0));
      check("ウクレレ：メロディは 4弦（ソ）を使わない（全サンプル曲）", fourth === 0, `${fourth} 音`);

      await page.selectOption("#instrument", "guitar");
      f = await page.evaluate(() => gakufuDebug.fret());
      check("ギター：6 本の弦になる", f.strings === 6);
      check("ギター：C の押さえ方が x32010", JSON.stringify(f.chords[0].shape) === "[-1,3,2,0,1,0]");
      check("ギター：メロディは 1 オクターブ低く、0〜12 フレット", f.melody.every((n) => n.pitch <= 76 && n.fret >= 0 && n.fret <= 12));
      const auto = await page.evaluate(() => ["Bbm", "C#m", "Ab", "Dmaj7"].map((n) => chordShape(parseChordName(n), FRETTED.guitar)));
      check("ギター：表にないコードも押さえ方が見つかる", auto.every((s) => s.length === 6 && s.some((x) => x > 0)), JSON.stringify(auto));

      // 予告の設定と、楽器の設定が次回も残るか
      await page.click("#settings-more summary"); // 「表示の設定」を開く
      check("予告：最初は「縮む輪でタイミングも」", (await page.inputValue("#hint-mode")) === "shrink");
      await page.selectOption("#hint-mode", "ring");
      await page.click("#play-btn");
      await wait(page, 2600);
      check("ギター：再生できる", (await state(page)).audioStarted);
      await page.click("#stop-btn");
      await page.evaluate(() => { const r = document.getElementById("av-delay"); r.value = "120"; r.dispatchEvent(new Event("input")); });
      await page.reload();
      await page.waitForSelector("#score svg", { state: "attached" });
      check("音と映像のずれ調整が次回も残り、映像の遅らせに使われる", (await page.inputValue("#av-delay")) === "120" && (await page.evaluate(() => visualDelayMs() - deviceAudioLatencyMs())) === 120 && (await page.textContent("#av-delay-value")) === "+120ms");
      check("設定が次回も残る（楽器・予告）", (await page.inputValue("#instrument")) === "guitar" && (await page.inputValue("#hint-mode")) === "ring");
      await page.selectOption("#instrument", "piano");
      check("ピアノに戻すと鍵盤が出る", await page.$eval("#keyboard-scroll", (el) => el.offsetHeight > 0));
      check("ページのエラーなし（ウクレレ・ギター）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 3a. ウクレレのソロ・アレンジ ----------
    {
      const page = await openPage(browser, { width: 915, height: 900 }, { storage: { instrument: "guitar" } });
      await page.click("#settings-more summary");
      check("ソロ・アレンジ：ギターでは選択が出ない", !(await page.isVisible("#arrangement")));
      await page.selectOption("#instrument", "ukulele");
      check("ソロ・アレンジ：ウクレレでは選択が出る", await page.isVisible("#arrangement"));
      check("ウクレレの弾き方：最初はメロディ＋コードが選ばれている", (await page.inputValue("#arrangement")) === "chords" || (await page.evaluate(() => localStorage.getItem("ukeArrangement3"))) !== null);
      await page.selectOption("#arrangement", "solo");
      const names = await page.$$eval("#song-select option", (o) => o.map((x) => x.textContent));
      for (const song of ["ハッピーバースデー", "きよしこの夜", "ジングルベル", "きらきら星"]) {
        await page.selectOption("#song-select", String(names.findIndex((n) => n.includes(song))));
        const r = await page.evaluate(() => {
          const f = gakufuDebug.fret();
          const open = FRETTED.ukulele.strings.map((x) => x.midi);
          const problems = [];
          for (const st of f.strums) {
            const played = st.frets.map((fr, s) => ({ fr, s })).filter((x) => x.fr >= 0);
            const pressed = played.filter((x) => x.fr > 0).map((x) => x.fr);
            const span = pressed.length ? Math.max(...pressed) - Math.min(...pressed) : 0;
            const first = st.frets.findIndex((x) => x >= 0);
            const last = st.top >= 0 ? st.top : 3;
            const gap = st.frets.slice(first, last + 1).some((x) => x < 0);
            const allBarre = pressed.length === 4 && new Set(pressed).size === 1;
            let above = false;
            if (st.top >= 0) {
              const top = open[st.top] + st.frets[st.top];
              above = played.some((x) => open[x.s] + x.fr > top);
            }
            if (span > 3 || gap || allBarre || above || played.length < 2) problems.push(`${st.name}[${st.frets.join(",")}]`);
          }
          return {
            solo: f.solo,
            strums: f.strums.length,
            problems,
            topStrings: f.melody.filter((n) => n.string >= 2).length / f.melody.length,
            maxFret: Math.max(...f.melody.map((n) => n.fret)),
            slides: f.melody.filter((n) => n.slide).length,
            fourth: f.strums.filter((st) => st.frets[0] >= 0).length + f.melody.filter((n) => n.string === 0).length,
          };
        });
        check(`ソロ・アレンジ「${song}」：節目の和音がある`, r.solo && r.strums >= 4, `${r.strums} か所`);
        check(`ソロ・アレンジ「${song}」：和音は指を広げすぎず・間の弦を休ませず・全部のセーハなし・メロディが一番上`, r.problems.length === 0, r.problems.join(" "));
        const soloBad = await page.evaluate(() => (fretView.strums || []).filter((st) => {
          const sh = st.frets.map((f) => Math.max(f, 0));
          const fg = chordFingering(sh);
          if (!fg) return true;
          const p = sh.map((f, s) => ({ f, s, g: fg[s] })).filter((x) => x.f > 0);
          return p.some((a) => p.some((b) => (a.f < b.f && a.g >= b.g) || (a.f === b.f && a.g !== b.g && a.s > b.s && a.g > b.g)));
        }).map((st) => st.frets.join(",")));
        check(`ソロ・アレンジ「${song}」：和音の指が並び順どおり・交差なし`, soloBad.length === 0, soloBad.join(" "));
        check(`ソロ・アレンジ「${song}」：4弦はなるべく使わない`, r.fourth <= 1, `4弦を使う所 ${r.fourth} か所`);
        check(`ソロ・アレンジ「${song}」：メロディはおもに 1弦・2弦、5 フレットより上も使う`, r.topStrings >= 0.8 && r.maxFret >= 5, `1・2弦 ${Math.round(r.topStrings * 100)}%、最高 ${r.maxFret} フレット、スライド ${r.slides} か所`);
      }
      await page.click("#play-btn");
      await wait(page, 3000);
      check("ソロ・アレンジ：再生できる", (await state(page)).audioStarted);
      await page.selectOption("#arrangement", "chords");
      check("ソロ・アレンジ：再生中にメロディ＋コードへ戻せる", !(await page.evaluate(() => gakufuDebug.fret().solo)) && (await state(page)).playing);
      await page.selectOption("#arrangement", "solo");
      await page.click("#stop-btn");
      await page.reload();
      await page.waitForSelector("#score svg", { state: "attached" });
      check("ソロ・アレンジ：次回も覚えている", (await page.inputValue("#arrangement")) === "solo");
      check("ページのエラーなし（ソロ・アレンジ）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 3b. 楽譜を隠す ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 }, { storage: {} });
      const rollBefore = await page.$eval("#roll", (el) => el.offsetHeight);
      await page.click("#score-btn");
      const hidden = await page.$eval("#score-card", (el) => el.offsetHeight === 0);
      const rollAfter = await page.$eval("#roll", (el) => el.offsetHeight);
      check("楽譜を隠す：楽譜が消えて、落ちてくるノーツが高くなる", hidden && rollAfter > rollBefore, `${rollBefore} → ${rollAfter}px`);
      const cardH = await page.$eval(".keyboard-card", (el) => el.offsetHeight);
      check("楽譜を隠す：練習の場所が画面に収まる", cardH <= 900, `${cardH}px`);
      await page.selectOption("#instrument", "ukulele");
      const fretH = await page.$eval("#fretboard", (el) => el.offsetHeight);
      check("楽譜を隠す：ウクレレの指板も大きくなる", fretH > 400, `${fretH}px`);
      await page.reload();
      await page.waitForSelector("#score svg", { state: "attached" });
      check("楽譜を隠す：次回も覚えている", await page.$eval("#score-card", (el) => el.offsetHeight === 0));
      await page.click("#score-btn");
      check("楽譜を表示に戻せる", await page.$eval("#score-card", (el) => el.offsetHeight > 0));
      check("ページのエラーなし（楽譜を隠す）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 4. 前の版で保存した設定を読めるか ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 }, { storage: { instrument: "ukulele", ukeHint2: "ring", repeat: "1" } });
      const ok = (await page.inputValue("#instrument")) === "ukulele" && (await page.inputValue("#hint-mode")) === "ring" && (await page.getAttribute("#repeat-btn", "aria-pressed")) === "true";
      check("前の版で保存した設定をそのまま読める", ok);
      await page.close();
    }

    // ---------- 5. MusicXML を開く ----------
    {
      const page = await openPage(browser, { width: 412, height: 900 }, { storage: {} });
      const before = await page.evaluate(() => typeof vertaal);
      check("MusicXML の変換部品は、最初は読み込まない", before === "undefined");
      await page.setInputFiles("#file-input", path.join(FIXTURES, "two_parts_tempo_change.musicxml"));
      await page.waitForFunction(() => document.querySelector("#song-select option:checked").textContent.startsWith("📄"), null, { timeout: 10000 });
      const status = await page.textContent("#status");
      const info = await page.evaluate(() => {
        const t = visualObj;
        const ends = t.setUpAudio({ chordsOff: true }).tracks.map((tr) => {
          const notes = tr.filter((e) => e.cmd === "note");
          const last = notes[notes.length - 1];
          return last ? +(last.start + last.duration).toFixed(4) : 0;
        });
        // 速さの変更（[Q:...]）が、すべてのパート（V:1、V:2）の中に入っているか
        const bodies = document.getElementById("abc-text").value.split(/^V:\d+\s*$/m).slice(1);
        const tempoInAll = bodies.length === 2 && bodies.every((b) => b.includes("[Q:"));
        return { ends, warnings: (t.warnings || []).length, tracks: ends.length, tempoInAll };
      });
      check("MusicXML：開いて一覧に加わる", status.includes("読み込みました"), status);
      check("MusicXML：2 パートとも同じ長さ", info.tracks === 2 && Math.abs(info.ends[0] - info.ends[1]) < 1e-3 && info.warnings === 0, info.ends.join(" / "));
      check("MusicXML：途中の速さの変更が、すべてのパートに入る", info.tempoInAll);
      await page.setInputFiles("#file-input", { name: "bad.txt", mimeType: "text/plain", buffer: Buffer.from("not xml") });
      await wait(page, 500);
      check("MusicXML：読めないファイルは日本語で知らせる", /XML|MusicXML/.test(await page.textContent("#status")));
      check("ページのエラーなし（MusicXML）", page.errors.length === 0, page.errors.join(" | "));
      await page.close();
    }

    // ---------- 6. 画面の大きさ ----------
    for (const [name, viewport] of [["スマホ縦", { width: 412, height: 900 }], ["スマホ横", { width: 915, height: 412 }], ["タブレット", { width: 800, height: 1280 }]]) {
      for (const instrument of ["piano", "guitar"]) {
        const page = await openPage(browser, viewport, { storage: { instrument } });
        const m = await page.evaluate(() => {
          const tb = document.querySelector(".kb-toolbar");
          const ks = document.getElementById("keyboard-scroll");
          const fb = document.getElementById("fretboard");
          return { toolbar: tb.scrollWidth - tb.clientWidth, keyboard: ks.scrollWidth - ks.clientWidth, fret: [fb.offsetWidth, fb.offsetHeight], card: document.querySelector(".keyboard-card").clientWidth };
        });
        const ok = m.toolbar <= 1 && (instrument === "piano" ? m.keyboard <= 1 : m.fret[0] > 0 && m.fret[0] <= m.card && m.fret[1] > 100);
        check(`画面「${name}・${instrument === "piano" ? "ピアノ" : "ギター"}」：はみ出さない`, ok, JSON.stringify(m));
        // 練習の場所が、上の「曲を選ぶ」や「楽器」に重なって押せなくなっていないか（楽譜を表示・非表示の両方）
        for (const hide of [false, true]) {
          if (hide) await page.click("#score-btn");
          await page.evaluate(() => window.scrollTo(0, 0));
          await wait(page, 100);
          const covered = await page.evaluate(() =>
            ["song-select", "instrument"].filter((id) => {
              const el = document.getElementById(id);
              const r = el.getBoundingClientRect();
              if (r.bottom > innerHeight) return false; // 画面の外なら、スクロールすれば押せる
              return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== el;
            })
          );
          check(`画面「${name}・${instrument === "piano" ? "ピアノ" : "ギター"}${hide ? "・楽譜なし" : ""}」：曲と楽器の選択が隠れない`, covered.length === 0, covered.join(", "));
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length} / ${results.length} 件 OK`);
  process.exit(failed.length ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
