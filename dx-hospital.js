// 理想のDX病院ページ・GLP-1のページ：解説動画（SVGの場面を順番に再生する）
// 1ページに動画が2つ以上あるときは、id の後ろに同じ語尾をつける（例：movie-box-alli, movie-cap-alli）
(function () {
  const players = [];
  document.querySelectorAll('.movie[id^="movie-box"]').forEach(box => setup(box, box.id.slice("movie-box".length)));

  function setup(box, sfx) {
  const scenes = Array.from(box.querySelectorAll(".sc"));
  const data = scenes.map(s => ({ title: s.dataset.title, cap: s.dataset.cap, dur: parseFloat(s.dataset.dur) || 8 }));
  const total = data.reduce((a, d) => a + d.dur, 0);
  const $ = id => document.getElementById(id + sfx);
  const cap = $("movie-cap"), label = $("movie-label"), bar = $("movie-bar");
  const startBtn = $("movie-start"), playBtn = $("movie-play"), voiceBtn = $("movie-voice");
  const chaps = $("movie-chaps");
  const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  // 英語ページ（<html lang="en">）では英語の表示と読み上げにする
  const EN = document.documentElement.lang === "en";
  const L = EN
    ? { play: "▶ Play", pause: "❚❚ Pause", again: "↺ Watch again", voice: "Voice guide: ", on: "on", off: "off", lang: "en-US" }
    : { play: "▶ 再生", pause: "❚❚ 一時停止", again: "↺ もう一度見る", voice: "音声ガイド：", on: "オン", off: "オフ", lang: "ja-JP" };

  let idx = 0, elapsed = 0, playing = false, last = null, voice = false, speaking = false, ended = false;

  // 場面ボタン
  const chapBtns = data.map((d, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = d.title;
    b.addEventListener("click", () => { show(i); play(); });
    li.appendChild(b);
    chaps.appendChild(li);
    return b;
  });

  function show(i) {
    idx = i; elapsed = 0; ended = false;
    scenes.forEach(s => s.classList.remove("on"));
    void box.offsetWidth; // 動きを最初からやり直すため
    scenes.forEach((s, j) => {
      s.classList.toggle("on", j === i);
      s.setAttribute("aria-hidden", j === i ? "false" : "true");
    });
    cap.textContent = data[i].cap;
    label.textContent = data[i].title;
    chapBtns.forEach((b, j) => { if (j === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    if (playing && voice) speak();
    drawBar();
  }

  function speak() {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(EN ? data[idx].cap : data[idx].cap.replace(/DX/g, "ディーエックス"));
    u.lang = L.lang;
    u.rate = 0.95;
    const jp = speechSynthesis.getVoices().find(v => v.lang.replace("_", "-").toLowerCase().startsWith(L.lang.slice(0, 2)));
    if (jp) u.voice = jp;
    speaking = true;
    u.onend = u.onerror = () => { speaking = false; };
    speechSynthesis.speak(u);
  }
  function hush() { if (canSpeak) speechSynthesis.cancel(); speaking = false; }

  function drawBar() {
    let done = 0;
    for (let j = 0; j < idx; j++) done += data[j].dur;
    done += Math.min(elapsed, data[idx].dur);
    bar.style.width = (done / total * 100).toFixed(2) + "%";
  }

  function tick(ts) {
    if (!playing) return;
    if (last !== null) elapsed += Math.min(ts - last, 250) / 1000;
    last = ts;
    const d = data[idx].dur;
    // 読み上げ中は、言い終わるまで次の場面へ進まない（念のため最大12秒まで）
    if (elapsed >= d && (!speaking || elapsed >= d + 12)) {
      if (idx < data.length - 1) show(idx + 1);
      else { elapsed = d; ended = true; pause(); playBtn.textContent = L.again; }
    }
    drawBar();
    if (playing) requestAnimationFrame(tick);
  }

  function play() {
    players.forEach(p => { if (p !== self) p.pause(); }); // ほかの動画は止める
    if (ended) show(0);
    startBtn.hidden = true;
    playing = true; last = null;
    box.classList.remove("paused");
    playBtn.textContent = L.pause;
    if (voice) speak();
    requestAnimationFrame(tick);
  }
  function pause() {
    if (!playing) return;
    playing = false;
    box.classList.add("paused");
    if (!ended) playBtn.textContent = L.play;
    hush();
  }

  startBtn.addEventListener("click", () => { show(0); play(); });
  playBtn.addEventListener("click", () => (playing ? pause() : play()));
  $("movie-prev").addEventListener("click", () => { show(Math.max(0, idx - 1)); play(); });
  $("movie-next").addEventListener("click", () => { show(Math.min(data.length - 1, idx + 1)); play(); });

  if (!canSpeak) voiceBtn.hidden = true;
  voiceBtn.addEventListener("click", () => {
    voice = !voice;
    voiceBtn.setAttribute("aria-pressed", String(voice));
    voiceBtn.textContent = L.voice + (voice ? L.on : L.off);
    if (voice && playing) speak(); else hush();
  });

  // 画面から見えなくなったら一時停止
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => {
      es.forEach(e => { if (!e.isIntersecting && playing) pause(); });
    }, { threshold: 0.15 }).observe(box);
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && playing) pause(); });

  const self = { pause };
  players.push(self);
  show(0);
  }
})();
