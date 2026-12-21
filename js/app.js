// Hanzi Kids. De karakterlijst staat in chars.js.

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

let current = null;

function showChar(item) {
  current = item;
  $("char-big").textContent = item.c;
  $("char-emoji").textContent = item.e;
  $("char-sound").textContent = settings.lang === "yue" ? item.j : item.p;
  $("char-meaning").textContent = item.nl;
  $("screen-grid").hidden = true;
  $("screen-char").hidden = false;
  $("btn-home").hidden = false;
  speak(item.c);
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
  });
}

$("btn-home").addEventListener("click", showGrid);
$("btn-speak").addEventListener("click", () => current && speak(current.c));
buildGrid();
initSettings();
