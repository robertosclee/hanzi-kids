// Hanzi Kids - basisversie (stap 1).
// Stap 2 vervangt deze tijdelijke lijst door de 100 karakters met Jyutping/Pinyin.
const CHARS = ["一", "二", "三", "人", "大", "小", "山", "水", "火", "日", "月", "口"];

const $ = (id) => document.getElementById(id);
const settings = {
  get lang() { return localStorage.getItem("lang") || "yue"; },
  set lang(v) { localStorage.setItem("lang", v); },
};

function showGrid() {
  $("screen-grid").hidden = false;
  $("screen-char").hidden = true;
  $("btn-home").hidden = true;
}

function showChar(ch) {
  $("char-big").textContent = ch;
  $("screen-grid").hidden = true;
  $("screen-char").hidden = false;
  $("btn-home").hidden = false;
  speak(ch);
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = settings.lang === "yue" ? "zh-HK" : "zh-CN";
  u.rate = 0.8;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function buildGrid() {
  const grid = $("grid");
  for (const ch of CHARS) {
    const b = document.createElement("button");
    b.className = "tile";
    b.textContent = ch;
    b.addEventListener("click", () => showChar(ch));
    grid.appendChild(b);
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
  });
}

$("btn-home").addEventListener("click", showGrid);
$("btn-speak").addEventListener("click", () => speak($("char-big").textContent));
buildGrid();
initSettings();
