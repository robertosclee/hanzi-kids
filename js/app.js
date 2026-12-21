// Hanzi Kids. De karakterlijst staat in chars.js, de streekgegevens in data/strokes/.

const $ = (id) => document.getElementById(id);
const settings = {
  get lang() { return localStorage.getItem("lang") || "yue"; },
  set lang(v) { localStorage.setItem("lang", v); },
};

let current = null;
let writer = null;

function showGrid() {
  if (writer) writer.cancelQuiz();
  $("screen-grid").hidden = false;
  $("screen-char").hidden = true;
  $("btn-home").hidden = true;
}

function loadStrokes(char, onLoad, onError) {
  fetch(`data/strokes/${char}.json`)
    .then((r) => r.json())
    .then(onLoad)
    .catch(onError);
}

function createWriter(char) {
  const el = $("writer");
  el.innerHTML = "";
  el.classList.remove("tracing");
  const size = el.clientWidth;
  writer = HanziWriter.create(el, char, {
    width: size,
    height: size,
    padding: Math.round(size * 0.06),
    showOutline: true,
    strokeColor: "#222",
    outlineColor: "#ddd",
    radicalColor: null,
    drawingColor: "#fb8500",
    drawingWidth: 30,
    strokeAnimationSpeed: 0.8,
    delayBetweenStrokes: 400,
    highlightColor: "#8ecae6",
    charDataLoader: loadStrokes,
  });
}

function showChar(item) {
  current = item;
  $("char-emoji").textContent = item.e;
  $("char-sound").textContent = settings.lang === "yue" ? item.j : item.p;
  $("char-meaning").textContent = item.nl;
  $("screen-grid").hidden = true;
  $("screen-char").hidden = false;
  $("btn-home").hidden = false;
  createWriter(item.c);
  animate();
}

function animate() {
  if (!writer) return;
  writer.cancelQuiz();
  $("writer").classList.remove("tracing");
  speak(current.c);
  writer.animateCharacter();
}

function trace() {
  if (!writer) return;
  $("writer").classList.add("tracing");
  writer.hideCharacter();
  writer.quiz({
    leniency: 1.6,            // kinderen mogen wat slordig zijn
    showHintAfterMisses: 1,   // na 1 fout laat hij zien waar de streek moet
    highlightOnComplete: true,
    onComplete: () => {
      $("writer").classList.remove("tracing");
      celebrate();
      speak(current.c);
    },
  });
}

const PRAISE = ["🎉", "⭐", "🌈", "🥳", "👏", "🏆", "💖"];
function celebrate() {
  const el = $("celebrate");
  el.textContent = PRAISE[Math.floor(Math.random() * PRAISE.length)];
  el.hidden = false;
  el.style.animation = "none";
  void el.offsetWidth; // animatie opnieuw starten
  el.style.animation = "";
  setTimeout(() => { el.hidden = true; }, 1300);
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = settings.lang === "yue" ? "zh-HK" : "zh-CN";
  const voice = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === u.lang);
  if (voice) u.voice = voice;
  u.rate = 0.8;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function buildGrid() {
  const grid = $("grid");
  for (const group of GROUPS) {
    const h = document.createElement("h2");
    h.className = "group-title";
    h.textContent = `${group.e} ${group.nl}`;
    grid.appendChild(h);
    for (const item of CHARS.filter((x) => x.g === group.id)) {
      const b = document.createElement("button");
      b.className = "tile";
      b.textContent = item.c;
      b.addEventListener("click", () => showChar(item));
      grid.appendChild(b);
    }
  }
}

function initSettings() {
  const dlg = $("settings");
  $("btn-settings").addEventListener("click", () => {
    dlg.querySelector(`input[value="${settings.lang}"]`).checked = true;
    dlg.showModal();
  });
  dlg.addEventListener("close", () => {
    settings.lang = dlg.querySelector('input[name="lang"]:checked').value;
    if (current) $("char-sound").textContent = settings.lang === "yue" ? current.j : current.p;
  });
}

$("btn-home").addEventListener("click", showGrid);
$("btn-speak").addEventListener("click", () => current && speak(current.c));
$("btn-animate").addEventListener("click", animate);
$("btn-trace").addEventListener("click", trace);
// Android laadt stemmen soms later in
if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => {};
buildGrid();
initSettings();
// Offline: service worker registreren
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

// Direct openen via een link, bijv. index.html?c=馬
const start = CHARS.find((x) => x.c === new URLSearchParams(location.search).get("c"));
if (start) showChar(start);
