// 漢字 Kids - hoofdscherm, onderwerpen, karakters en instellingen.
// Gegevens: chars.js (100 onderwerp-karakters met emoji), data-all.js (5000 karakters).

const $ = (id) => document.getElementById(id);
const LEVEL_SIZE = 100;

// ---------- Gegevens ----------
const CURATED = new Map(CHARS.map((x) => [x.c, x]));
const ALL_ITEMS = ALL.map(([c, j, p, en, h]) => {
  const cur = CURATED.get(c);
  return cur ? { ...cur, en, h } : { c, j, p, en, h };
});
// Hakka-uitspraak ook op de onderwerp-karakters zetten
for (const x of CHARS) x.h = (ALL_ITEMS.find((y) => y.c === x.c) || {}).h || "";
const LEVEL_COUNT = Math.ceil(ALL_ITEMS.length / LEVEL_SIZE);
const LEVEL_COLORS = ["#ffadad", "#ffd6a5", "#fdffb6", "#caffbf", "#9bf6ff", "#a0c4ff", "#bdb2ff", "#ffc6ff"];

const settings = {
  get lang() { return localStorage.getItem("lang") || "yue"; },
  set lang(v) { localStorage.setItem("lang", v); },
  get sound() { return localStorage.getItem("sound") !== "off"; },
  set sound(v) { localStorage.setItem("sound", v ? "on" : "off"); },
  get recordMode() { return localStorage.getItem("recordMode") === "on"; },
  set recordMode(v) { localStorage.setItem("recordMode", v ? "on" : "off"); },
  get brush() { return localStorage.getItem("brush") || "rainbow"; },
  set brush(v) { localStorage.setItem("brush", v); },
};

const reading = (item) => ({ yue: item.j, cmn: item.p, hak: item.h }[settings.lang] || "");
const meaning = (item) => item.nl || item.en || "";

// ---------- Sterren (voortgang) ----------
const Stars = (() => {
  const set = new Set(JSON.parse(localStorage.getItem("stars") || "[]"));
  const save = () => localStorage.setItem("stars", JSON.stringify([...set]));
  return {
    has: (c) => set.has(c),
    add: (c) => { set.add(c); save(); },
    count: (items) => items.filter((x) => set.has(x.c)).length,
  };
})();

// ---------- Vandaag: 3 karakters per dag ----------
function todayItems() {
  const date = new Date().toISOString().slice(0, 10);
  const saved = JSON.parse(localStorage.getItem("today") || "null");
  if (saved && saved.date === date) return saved.chars.map((c) => ALL_ITEMS.find((x) => x.c === c));
  // Eerst onderwerp-karakters zonder ster, daarna de meest gebruikte zonder ster
  const pool = [...CHARS, ...ALL_ITEMS.slice(0, 300)].filter((x) => !Stars.has(x.c));
  const uniq = [...new Map(pool.map((x) => [x.c, x])).values()];
  let seed = [...date].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  const picks = [];
  const src = uniq.length >= 3 ? uniq : ALL_ITEMS;
  while (picks.length < 3) {
    const x = src[Math.floor(rnd() * Math.min(src.length, 60))];
    if (!picks.includes(x)) picks.push(x);
  }
  localStorage.setItem("today", JSON.stringify({ date, chars: picks.map((x) => x.c) }));
  return picks.map((x) => ALL_ITEMS.find((y) => y.c === x.c));
}

// ---------- Onderwerpen ----------
function getSubject(id) {
  if (!id) return null;
  if (id === "today") {
    return { id, title: "📅 Vandaag", color: "#ffe066", items: todayItems(), pictures: true };
  }
  if (id.startsWith("t-")) {
    const g = GROUPS.find((x) => x.id === id.slice(2));
    if (!g) return null;
    return { id, title: `${g.e} ${g.nl}`, color: g.color, items: CHARS.filter((x) => x.g === g.id), pictures: true };
  }
  if (id.startsWith("l-")) {
    const n = parseInt(id.slice(2), 10);
    if (!(n >= 1 && n <= LEVEL_COUNT)) return null;
    const items = ALL_ITEMS.slice((n - 1) * LEVEL_SIZE, n * LEVEL_SIZE);
    return { id, title: `📚 Niveau ${n}`, color: LEVEL_COLORS[(n - 1) % LEVEL_COLORS.length], items, pictures: false };
  }
  return null;
}

// ---------- Navigatie (met de terugknop van Android) ----------
let depth = 0;
function go(route) { depth++; location.hash = route; }
function back() {
  if (depth > 0) { depth--; history.back(); return; }
  const parts = location.hash.slice(2).split("/");
  location.replace(parts[0] === "c" ? `#/s/${parts[1]}` : parts[0] === "g" ? `#/s/${parts[2]}` : "#/");
}

const SCREENS = ["home", "subject", "char", "game"];
function showScreen(name, title, color) {
  for (const s of SCREENS) $(`screen-${s}`).hidden = s !== name;
  $("btn-back").hidden = name === "home";
  $("title").textContent = title || "漢字 Kids";
  document.querySelector(".topbar").style.background = color || "";
  window.scrollTo(0, 0);
}

function route() {
  if (writer) writer.cancelQuiz();
  Games.stop();
  const [kind, a, b] = location.hash.slice(2).split("/").map(decodeURIComponent);
  if (kind === "s" && getSubject(a)) return showSubject(getSubject(a));
  if (kind === "c" && getSubject(a)) return showChar(getSubject(a), parseInt(b, 10) || 0);
  if (kind === "g" && getSubject(b)) {
    const s = getSubject(b);
    showScreen("game", s.title, s.color);
    return Games.start(a, s, back);
  }
  showHome();
}
addEventListener("hashchange", route);

// ---------- Home ----------
function showHome() {
  showScreen("home");
  $("today-chars").textContent = todayItems().map((x) => x.c).join(" ");

  const themes = $("theme-list");
  themes.innerHTML = "";
  for (const g of GROUPS) {
    const s = getSubject(`t-${g.id}`);
    const done = Stars.count(s.items);
    const b = document.createElement("button");
    b.className = "subject-card";
    b.style.background = g.color;
    b.innerHTML = `<span class="sc-emoji">${g.e}</span><span class="sc-name">${g.nl}</span>
      <span class="sc-chars">${s.items.slice(0, 4).map((x) => x.c).join("")}</span>
      <span class="sc-progress">${done === s.items.length ? "🏆" : `⭐ ${done}/${s.items.length}`}</span>`;
    b.addEventListener("click", () => go(`#/s/t-${g.id}`));
    themes.appendChild(b);
  }

  const levels = $("level-list");
  if (!levels.childElementCount) {
    for (let n = 1; n <= LEVEL_COUNT; n++) {
      const b = document.createElement("button");
      b.className = "level-card";
      b.dataset.n = n;
      b.style.background = LEVEL_COLORS[(n - 1) % LEVEL_COLORS.length];
      b.addEventListener("click", () => go(`#/s/l-${n}`));
      levels.appendChild(b);
    }
  }
  for (const b of levels.children) {
    const s = getSubject(`l-${b.dataset.n}`);
    const done = Stars.count(s.items);
    b.innerHTML = `<b>${b.dataset.n}</b><span>${s.items[0].c}${s.items[1].c}${s.items[2].c}</span>
      <small>${done === s.items.length ? "🏆" : done ? `⭐${done}` : ""}</small>`;
  }
}
$("today-card").addEventListener("click", () => go("#/s/today"));

// ---------- Onderwerp ----------
function showSubject(s) {
  showScreen("subject", s.title, s.color);
  const done = Stars.count(s.items);
  const prog = $("subject-progress");
  prog.querySelector(".progress-bar").style.width = `${(100 * done) / s.items.length}%`;
  prog.querySelector("span").textContent = done === s.items.length ? "🏆 Alles af!" : `⭐ ${done} / ${s.items.length}`;
  $("btn-game-picture").hidden = !s.pictures;
  for (const btn of document.querySelectorAll(".game-btn")) {
    btn.onclick = () => go(`#/g/${btn.dataset.game}/${s.id}`);
  }
  const grid = $("char-grid");
  grid.innerHTML = "";
  s.items.forEach((item, i) => {
    const b = document.createElement("button");
    b.className = "tile" + (Stars.has(item.c) ? " starred" : "");
    b.style.setProperty("--tile-color", s.color);
    b.style.animationDelay = `${Math.min(i, 30) * 15}ms`;
    b.innerHTML = `${item.c}${item.e ? `<i class="tile-emoji">${item.e}</i>` : ""}${Stars.has(item.c) ? '<i class="tile-star">⭐</i>' : ""}`;
    b.addEventListener("click", () => go(`#/c/${s.id}/${i}`));
    grid.appendChild(b);
  });
  if (s.id.startsWith("l-")) prefetch(s.items);
}

// ---------- Karakter ----------
let writer = null;
let currentSubject = null;
let currentIndex = 0;
const BRUSHES = ["rainbow", "#fb8500", "#e63946", "#2a9d8f", "#3a86ff", "#8338ec", "#ff006e"];
const RAINBOW = ["#e63946", "#fb8500", "#ffbe0b", "#2a9d8f", "#3a86ff", "#8338ec"];

function loadStrokes(char, onLoad, onError) {
  fetch(`data/strokes/${char}.json`).then((r) => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(onLoad).catch((e) => {
    Mascot.say("Even internet nodig 📶", "help", 3000);
    onError(e);
  });
}

function brushColor(step = 0) {
  return settings.brush === "rainbow" ? RAINBOW[step % RAINBOW.length] : settings.brush;
}

function buildBrushes() {
  const box = $("brushes");
  box.innerHTML = "";
  for (const b of BRUSHES) {
    const btn = document.createElement("button");
    btn.className = "brush" + (settings.brush === b ? " active" : "");
    btn.style.background = b === "rainbow" ? `conic-gradient(${RAINBOW.join(",")},${RAINBOW[0]})` : b;
    btn.setAttribute("aria-label", b === "rainbow" ? "Regenboog" : b);
    btn.addEventListener("click", () => {
      settings.brush = b;
      Sound.pop();
      buildBrushes();
      if (writer) writer.updateColor("drawingColor", brushColor());
    });
    box.appendChild(btn);
  }
}

function showChar(s, index) {
  currentSubject = s;
  currentIndex = Math.max(0, Math.min(index, s.items.length - 1));
  const item = s.items[currentIndex];
  showScreen("char", s.title, s.color);
  $("char-emoji").textContent = item.e || "";
  $("char-sound").textContent = reading(item);
  $("char-meaning").textContent = meaning(item);
  $("char-star").textContent = Stars.has(item.c) ? "⭐" : "";
  $("btn-prev").style.visibility = currentIndex > 0 ? "visible" : "hidden";
  $("btn-next").style.visibility = currentIndex < s.items.length - 1 ? "visible" : "hidden";
  buildBrushes();
  $("btn-record").hidden = !(settings.lang === "hak" && settings.recordMode);
  $("btn-record").classList.toggle("has-clip", Voice.has(item.c));

  const el = $("writer");
  el.innerHTML = "";
  el.classList.remove("tracing");
  const size = el.clientWidth;
  writer = HanziWriter.create(el, item.c, {
    width: size,
    height: size,
    padding: Math.round(size * 0.06),
    showOutline: true,
    strokeColor: "#222",
    outlineColor: "#ddd",
    drawingColor: brushColor(),
    drawingWidth: 34,
    strokeAnimationSpeed: 0.8,
    delayBetweenStrokes: 400,
    highlightColor: "#8ecae6",
    charDataLoader: loadStrokes,
  });
  animate();
}

function animate() {
  if (!writer) return;
  writer.cancelQuiz();
  $("writer").classList.remove("tracing");
  speak(currentSubject.items[currentIndex].c);
  writer.showCharacter();
  writer.animateCharacter();
}

function trace() {
  if (!writer) return;
  const item = currentSubject.items[currentIndex];
  $("writer").classList.add("tracing");
  writer.updateColor("drawingColor", brushColor(0));
  writer.quiz({
    leniency: 1.6, // kinderen mogen wat slordig zijn
    showHintAfterMisses: 1, // na 1 fout laat hij zien waar de streek moet
    highlightOnComplete: true,
    onCorrectStroke: (d) => {
      Sound.ding(d.strokeNum);
      writer.updateColor("drawingColor", brushColor(d.strokeNum + 1));
    },
    onMistake: (d) => {
      Sound.oops();
      if (d.mistakesOnStroke === 1) Mascot.help();
    },
    onComplete: () => {
      $("writer").classList.remove("tracing");
      const allBefore = Stars.count(currentSubject.items) === currentSubject.items.length;
      Stars.add(item.c);
      $("char-star").textContent = "⭐";
      Sound.fanfare();
      speak(item.c);
      const allNow = Stars.count(currentSubject.items) === currentSubject.items.length;
      if (allNow && !allBefore) {
        Confetti.burst(250);
        Mascot.say("🏆 Alles af! Kampioen!", "happy", 3500);
      } else {
        Confetti.burst();
        Mascot.cheer();
      }
    },
  });
}

$("btn-speak").addEventListener("click", () => currentSubject && speak(currentSubject.items[currentIndex].c));
$("btn-animate").addEventListener("click", animate);
$("btn-trace").addEventListener("click", trace);
$("btn-prev").addEventListener("click", () => location.replace(`#/c/${currentSubject.id}/${currentIndex - 1}`));
$("btn-next").addEventListener("click", () => location.replace(`#/c/${currentSubject.id}/${currentIndex + 1}`));
$("btn-back").addEventListener("click", back);

// Opnemen (Hakka, voor ouders)
let stopRecording = null;
$("btn-record").addEventListener("click", async () => {
  const btn = $("btn-record");
  if (stopRecording) { stopRecording(); return; }
  const item = currentSubject.items[currentIndex];
  try {
    const blob = await Voice.record((stop) => { stopRecording = stop; btn.classList.add("recording"); });
    await Voice.save(item.c, blob);
    btn.classList.add("has-clip");
    Voice.play(item.c);
  } catch (e) {
    Mascot.say("Microfoon werkt niet 🎤", "help", 3000);
  }
  stopRecording = null;
  btn.classList.remove("recording");
});

// ---------- Offline ----------
async function prefetch(items, onProgress) {
  if (!navigator.onLine) return 0;
  let done = 0;
  const queue = [...items];
  const worker = async () => {
    while (queue.length) {
      const it = queue.shift();
      try { await fetch(`data/strokes/${it.c}.json`); } catch (e) { /* later opnieuw */ }
      done++;
      if (onProgress) onProgress(done, items.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return done;
}

// ---------- Instellingen ----------
function initSettings() {
  const dlg = $("settings");
  $("btn-settings").addEventListener("click", () => {
    dlg.querySelector(`input[value="${settings.lang}"]`).checked = true;
    $("opt-sound").checked = settings.sound;
    $("opt-record").checked = settings.recordMode;
    dlg.showModal();
  });
  dlg.addEventListener("close", () => {
    settings.lang = dlg.querySelector('input[name="lang"]:checked').value;
    settings.sound = $("opt-sound").checked;
    settings.recordMode = $("opt-record").checked;
    route();
  });
  $("btn-download").addEventListener("click", async () => {
    const status = $("download-status");
    if (!navigator.onLine) { status.textContent = "Geen internet. Probeer het later opnieuw."; return; }
    $("btn-download").disabled = true;
    await prefetch(ALL_ITEMS, (n, total) => { status.textContent = `Bezig: ${n} / ${total}`; });
    status.textContent = "✅ Klaar! Alle 5000 karakters werken nu offline.";
    $("btn-download").disabled = false;
  });
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
initSettings();
Voice.ready.then(route);
