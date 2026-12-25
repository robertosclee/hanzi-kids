// 漢字 Kids - schermen en navigatie.
// Gegevens: chars.js (onderwerpen + woorden), data-all.js (5000 karakters). Opslag per profiel: store.js.

const $ = (id) => document.getElementById(id);
const LEVEL_SIZE = 100;

// ---------- Gegevens ----------
const CURATED = new Map(CHARS.map((x) => [x.c, x]));
const ALL_ITEMS = ALL.map(([c, j, p, en, h]) => {
  const cur = CURATED.get(c);
  return cur ? { ...cur, en, h } : { c, j, p, en, h, nl: NL[c] };
});
const BY_CHAR = new Map(ALL_ITEMS.map((x) => [x.c, x]));
for (const x of CHARS) x.h = (BY_CHAR.get(x.c) || {}).h || "";
// Hakka voor woorden: samengesteld uit de losse karakters
for (const w of WORDS) {
  const hs = [...w.c].map((ch) => (BY_CHAR.get(ch) || {}).h);
  w.h = hs.every(Boolean) ? hs.join(" ") : "";
}
const BY_ANY = new Map([...ALL_ITEMS, ...WORDS].map((x) => [x.c, x]));
const LEVEL_COUNT = Math.ceil(ALL_ITEMS.length / LEVEL_SIZE);
const LEVEL_COLORS = ["#ffadad", "#ffd6a5", "#fdffb6", "#caffbf", "#9bf6ff", "#a0c4ff", "#bdb2ff", "#ffc6ff"];
const isWord = (item) => [...item.c].length > 1;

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
// Plaatje (uit images/) als dat er is, anders de emoji
const pic = (item, cls = "pic") => (IMAGES.has(item.c) ? `<img class="${cls}" src="images/${encodeURIComponent(item.c)}.webp" alt="">` : item.e || "");

// ---------- Beloningen ----------
function award(c, kind = "star") {
  const before = Stickers.unlocked();
  if (kind === "gold") Gold.add(c);
  Stars.add(c);
  const after = Stickers.unlocked();
  if (after > before) setTimeout(() => showStickerPop(STICKERS[after - 1]), 1600);
}
function showStickerPop(emoji) {
  $("sticker-pop-emoji").textContent = emoji;
  $("sticker-pop").hidden = false;
  Confetti.burst(200);
  Sound.fanfare();
}
$("btn-sticker-ok").addEventListener("click", () => { $("sticker-pop").hidden = true; });

// ---------- Vandaag: herhalen + 3 nieuwe karakters ----------
function todayItems() {
  const date = today();
  let saved = P.get("today", null);
  if (!saved || saved.date !== date) {
    const pool = [...CHARS, ...ALL_ITEMS.slice(0, 300)].filter((x) => !Stars.has(x.c));
    const uniq = [...new Map(pool.map((x) => [x.c, x])).values()];
    let seed = [...date].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
    const src = uniq.length >= 3 ? uniq : ALL_ITEMS;
    const picks = [];
    while (picks.length < 3) {
      const x = src[Math.floor(rnd() * Math.min(src.length, 60))];
      if (!picks.includes(x.c)) picks.push(x.c);
    }
    saved = { date, chars: picks };
    P.set("today", saved);
  }
  const review = Review.due().slice(0, 5);
  const list = [...review, ...saved.chars.filter((c) => !review.includes(c))];
  return list.map((c) => ({ ...(BY_ANY.get(c) || { c, j: "", p: "" }), review: review.includes(c) }));
}

// ---------- Onderwerpen ----------
function getSubject(id) {
  if (!id) return null;
  if (id === "today") return { id, title: "📅 Vandaag", color: "#ffe066", items: todayItems(), pictures: true };
  const [kind, rest] = [id.slice(0, 2), id.slice(2)];
  if (kind === "t-") {
    const g = GROUPS.find((x) => x.id === rest);
    return g && { id, title: `${g.e} ${g.nl}`, color: g.color, items: CHARS.filter((x) => x.g === g.id), pictures: true };
  }
  if (kind === "w-") {
    const g = WORD_GROUPS.find((x) => x.id === rest);
    return g && { id, title: `${g.e} ${g.nl}`, color: g.color, items: WORDS.filter((x) => x.g === g.id), pictures: true, words: true };
  }
  if (kind === "l-") {
    const n = parseInt(rest, 10);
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
  const parent = { c: `#/s/${parts[1]}`, w: `#/s/${parts[1]}`, g: `#/s/${parts[2]}` }[parts[0]] || "#/";
  location.replace(parent);
}

const SCREENS = ["home", "subject", "char", "word", "game", "profiles", "stickers", "progress"];
function showScreen(name, title, color) {
  for (const s of SCREENS) $(`screen-${s}`).hidden = s !== name;
  $("btn-back").hidden = name === "home";
  $("title").textContent = title || "漢字 Kids";
  document.querySelector(".topbar").style.background = color || "";
  const p = Profiles.current();
  $("btn-profile").textContent = `${p.e} ${p.name}`;
  window.scrollTo(0, 0);
}

function showSidePic(item) {
  const box = $("side-pic");
  box.hidden = !IMAGES.has(item.c);
  box.innerHTML = box.hidden ? "" : pic(item, "side-img");
}

function stopAll() {
  $("side-pic").hidden = true;
  if (writer) writer.cancelQuiz();
  for (const w of wordWriters) w.cancelQuiz();
  Games.stop();
}

function route() {
  stopAll();
  const [kind, a, b] = location.hash.slice(2).split("/").map(decodeURIComponent);
  const s = getSubject(kind === "g" ? b : a);
  if (kind === "s" && s) return showSubject(s);
  if (kind === "c" && s) return showChar(s, parseInt(b, 10) || 0);
  if (kind === "w" && s) return showWord(s, parseInt(b, 10) || 0);
  if (kind === "g" && s) {
    showScreen("game", s.title, s.color);
    return Games.start(a, s, back);
  }
  if (kind === "profiles") return showProfiles();
  if (kind === "stickers") return showStickers();
  if (kind === "progress") return showProgress();
  showHome();
}
addEventListener("hashchange", route);

// ---------- Home ----------
function subjectCard(s, emoji, name) {
  const done = Stars.count(s.items);
  const b = document.createElement("button");
  b.className = "subject-card";
  b.style.background = s.color;
  const sample = s.words ? s.items[0].c : s.items.slice(0, 4).map((x) => x.c).join("");
  b.innerHTML = `<span class="sc-emoji">${emoji}</span><span class="sc-name">${name}</span>
    <span class="sc-chars">${sample}</span>
    <span class="sc-progress">${done === s.items.length ? "🏆" : `⭐ ${done}/${s.items.length}`}</span>`;
  b.addEventListener("click", () => go(`#/s/${s.id}`));
  return b;
}

function showHome() {
  showScreen("home");
  const items = todayItems();
  $("today-chars").innerHTML = items.map((x) => (x.review ? `<span class="review-char">${x.c}</span>` : x.c)).join(" ");
  $("sticker-count").textContent = `${Stickers.unlocked()}/${STICKERS.length}`;

  $("theme-list").replaceChildren(...GROUPS.map((g) => subjectCard(getSubject(`t-${g.id}`), g.e, g.nl)));
  $("word-list").replaceChildren(...WORD_GROUPS.map((g) => subjectCard(getSubject(`w-${g.id}`), g.e, g.nl)));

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
  const stars = Stars.all();
  for (const b of levels.children) {
    const s = getSubject(`l-${b.dataset.n}`);
    const done = s.items.filter((x) => stars.has(x.c)).length;
    b.innerHTML = `<b>${b.dataset.n}</b><span>${s.items[0].c}${s.items[1].c}${s.items[2].c}</span>
      <small>${done === s.items.length ? "🏆" : done ? `⭐${done}` : ""}</small>`;
  }
}
$("today-card").addEventListener("click", () => go("#/s/today"));
$("btn-stickers").addEventListener("click", () => go("#/stickers"));
$("btn-progress").addEventListener("click", () => go("#/progress"));
$("btn-profile").addEventListener("click", () => go("#/profiles"));

// ---------- Onderwerp ----------
function showSubject(s) {
  showScreen("subject", s.title, s.color);
  const done = Stars.count(s.items);
  const prog = $("subject-progress");
  prog.querySelector(".progress-bar").style.width = `${(100 * done) / Math.max(1, s.items.length)}%`;
  prog.querySelector("span").textContent = done === s.items.length ? "🏆 Alles af!" : `⭐ ${done} / ${s.items.length}`;
  $("btn-game-picture").hidden = !s.pictures;
  for (const btn of document.querySelectorAll(".game-btn")) btn.onclick = () => go(`#/g/${btn.dataset.game}/${s.id}`);
  const grid = $("char-grid");
  grid.className = s.words ? "grid words" : "grid";
  grid.innerHTML = "";
  const stars = Stars.all(), gold = Gold.all();
  s.items.forEach((item, i) => {
    const b = document.createElement("button");
    b.className = "tile" + (stars.has(item.c) ? " starred" : "") + (isWord(item) ? " word" : "");
    b.style.setProperty("--tile-color", s.color);
    b.style.animationDelay = `${Math.min(i, 30) * 15}ms`;
    const badge = gold.has(item.c) ? "🌟" : stars.has(item.c) ? "⭐" : item.review ? "🔁" : "";
    b.innerHTML = `<span class="tile-text">${twoLines(item.c)}</span>${pic(item) ? `<i class="tile-emoji">${pic(item, "tile-pic")}</i>` : ""}${badge ? `<i class="tile-star">${badge}</i>` : ""}`;
    b.addEventListener("click", () => go(`#/${isWord(item) ? "w" : "c"}/${s.id}/${i}`));
    grid.appendChild(b);
  });
  if (s.id.startsWith("l-")) prefetch(s.items.map((x) => x.c));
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

const brushColor = (step = 0) => (settings.brush === "rainbow" ? RAINBOW[step % RAINBOW.length] : settings.brush);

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

function makeWriter(el, char, size) {
  return HanziWriter.create(el, char, {
    width: size,
    height: size,
    padding: Math.round(size * 0.06),
    showOutline: true,
    strokeColor: "#222",
    outlineColor: "#ddd",
    drawingColor: brushColor(),
    drawingWidth: Math.max(18, size / 16),
    strokeAnimationSpeed: 0.8,
    delayBetweenStrokes: 400,
    highlightColor: "#8ecae6",
    charDataLoader: loadStrokes,
  });
}

function setNav(prev, next, s, index) {
  $(prev).style.visibility = index > 0 ? "visible" : "hidden";
  $(next).style.visibility = index < s.items.length - 1 ? "visible" : "hidden";
}
const starBadge = (c) => (Gold.has(c) ? "🌟" : Stars.has(c) ? "⭐" : "");

function showChar(s, index) {
  currentSubject = s;
  currentIndex = Math.max(0, Math.min(index, s.items.length - 1));
  const item = s.items[currentIndex];
  if (isWord(item)) return location.replace(`#/w/${s.id}/${currentIndex}`);
  showScreen("char", s.title, s.color);
  $("char-emoji").innerHTML = IMAGES.has(item.c) ? "" : item.e || "";
  showSidePic(item);
  $("char-sound").textContent = reading(item);
  $("char-meaning").textContent = meaning(item);
  $("char-star").textContent = starBadge(item.c);
  setNav("btn-prev", "btn-next", s, currentIndex);
  buildBrushes();
  $("btn-record").hidden = !(settings.lang === "hak" && settings.recordMode);
  $("btn-record").classList.toggle("has-clip", Voice.has(item.c));

  const el = $("writer");
  el.innerHTML = "";
  el.classList.remove("tracing", "memory");
  writer = makeWriter(el, item.c, el.clientWidth);
  animate();
}

function animate() {
  if (!writer) return;
  writer.cancelQuiz();
  $("writer").classList.remove("tracing", "memory");
  speak(currentSubject.items[currentIndex].c);
  writer.showOutline();
  writer.showCharacter();
  writer.animateCharacter();
}

// Natekenen (met voorbeeld) of uit je hoofd (zonder voorbeeld, gouden ster)
function trace(memory = false) {
  if (!writer) return;
  const item = currentSubject.items[currentIndex];
  $("writer").classList.add(memory ? "memory" : "tracing");
  writer.updateColor("drawingColor", brushColor(0));
  writer.hideCharacter();
  if (memory) writer.hideOutline(); else writer.showOutline();
  writer.quiz({
    leniency: memory ? 1.3 : 1.6,
    showHintAfterMisses: memory ? 3 : 1,
    highlightOnComplete: true,
    onCorrectStroke: (d) => {
      Sound.ding(d.strokeNum);
      writer.updateColor("drawingColor", brushColor(d.strokeNum + 1));
    },
    onMistake: (d) => {
      Sound.oops();
      if (d.mistakesOnStroke === 1) Mascot.help();
    },
    onComplete: (summary) => {
      $("writer").classList.remove("tracing", "memory");
      if (memory) writer.showOutline();
      const mistakes = summary.totalMistakes;
      Log.add(memory ? "memory" : "trace");
      Log.mistake(item.c, mistakes);
      if (mistakes >= 3) Review.mark(item.c); else Review.pass(item.c);
      const allBefore = Stars.count(currentSubject.items) === currentSubject.items.length;
      const gold = memory && mistakes <= 2;
      award(item.c, gold ? "gold" : "star");
      $("char-star").textContent = starBadge(item.c);
      Sound.fanfare();
      speak(item.c);
      const allNow = Stars.count(currentSubject.items) === currentSubject.items.length;
      if (allNow && !allBefore) { Confetti.burst(250); Mascot.say("🏆 Alles af! Kampioen!", "happy", 3500); }
      else if (gold) { Confetti.burst(180); Mascot.say("🌟 Gouden ster! Uit je hoofd!", "happy", 3000); }
      else if (memory) { Confetti.burst(60); Mascot.say("Goed! Nog één keer voor goud 🌟", "happy", 3000); }
      else { Confetti.burst(); Mascot.cheer(); }
    },
  });
}

$("btn-speak").addEventListener("click", () => currentSubject && speak(currentSubject.items[currentIndex].c));
$("btn-animate").addEventListener("click", animate);
$("btn-trace").addEventListener("click", () => trace(false));
$("btn-memory").addEventListener("click", () => trace(true));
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

// ---------- Woord ----------
let wordWriters = [];
// Lange woorden/zinnetjes (4+ tekens) over 2 regels, zodat ze groot blijven.
function twoLines(text) {
  const c = [...text];
  if (c.length < 4) return text;
  const h = Math.ceil(c.length / 2);
  return c.slice(0, h).join("") + "<br>" + c.slice(h).join("");
}

function showWord(s, index) {
  currentSubject = s;
  currentIndex = Math.max(0, Math.min(index, s.items.length - 1));
  const item = s.items[currentIndex];
  showScreen("word", s.title, s.color);
  $("word-emoji").innerHTML = IMAGES.has(item.c) ? "" : item.e || "";
  showSidePic(item);
  $("word-sound").textContent = reading(item);
  $("word-meaning").textContent = meaning(item);
  $("word-star").textContent = starBadge(item.c);
  setNav("btn-wprev", "btn-wnext", s, currentIndex);
  const box = $("word-writers");
  box.innerHTML = "";
  const chars = [...item.c];
  // Lange zinnetjes over 2 regels, zodat de karakters groot blijven.
  const phone = innerWidth <= 600;
  const avail = Math.min(innerWidth - (phone ? 100 : 160), ($("screen-word").clientWidth || innerWidth) - (phone ? 110 : 180));
  const fit = (rows) => {
    const perRow = Math.ceil(chars.length / rows);
    return Math.floor(Math.min(avail / perRow - 12, (innerHeight * (rows > 1 ? 0.56 : 0.4)) / rows - 12, 300));
  };
  const rows = chars.length > 2 && fit(2) > fit(1) ? 2 : 1;
  const size = fit(rows);
  box.style.maxWidth = rows > 1 ? `${Math.ceil(chars.length / 2) * (size + 12)}px` : "";
  wordWriters = chars.map((ch) => {
    const el = document.createElement("div");
    el.className = "writer small";
    el.style.width = el.style.height = `${size}px`;
    box.appendChild(el);
    return makeWriter(el, ch, size);
  });
  animateWord();
}

function animateWord() {
  wordWriters.forEach((w) => { w.cancelQuiz(); w.showCharacter(); });
  speak(currentSubject.items[currentIndex].c);
  const step = (i) => { if (i < wordWriters.length) wordWriters[i].animateCharacter({ onComplete: () => step(i + 1) }); };
  step(0);
}

function traceWord() {
  const item = currentSubject.items[currentIndex];
  const els = [...$("word-writers").children];
  let strokeCount = 0;
  wordWriters.forEach((w) => w.hideCharacter());
  const next = (i) => {
    els.forEach((el, k) => el.classList.toggle("tracing", k === i));
    if (i >= wordWriters.length) {
      Log.add("trace");
      award(item.c);
      $("word-star").textContent = starBadge(item.c);
      Sound.fanfare();
      speak(item.c);
      Confetti.burst();
      Mascot.cheer();
      return;
    }
    wordWriters[i].quiz({
      leniency: 1.6,
      showHintAfterMisses: 1,
      onCorrectStroke: () => { Sound.ding(strokeCount++); },
      onMistake: (d) => { Sound.oops(); if (d.mistakesOnStroke === 1) Mascot.help(); },
      onComplete: (sum) => { Log.mistake([...item.c][i], sum.totalMistakes); Sound.pop(); next(i + 1); },
    });
  };
  next(0);
}
$("btn-wspeak").addEventListener("click", () => currentSubject && speak(currentSubject.items[currentIndex].c));
$("btn-wanimate").addEventListener("click", animateWord);
$("btn-wtrace").addEventListener("click", traceWord);
$("btn-wprev").addEventListener("click", () => location.replace(`#/w/${currentSubject.id}/${currentIndex - 1}`));
$("btn-wnext").addEventListener("click", () => location.replace(`#/w/${currentSubject.id}/${currentIndex + 1}`));

// ---------- Profielen ----------
const KID_EMOJIS = ["🧒", "👧", "👦", "🐼", "🦄", "🐯", "🐰", "🦖", "🐱", "🐶", "🚀", "🌸"];
let newEmoji = KID_EMOJIS[1];
function showProfiles() {
  showScreen("profiles", "Wie speelt er?");
  const cur = Profiles.current();
  $("profile-list").replaceChildren(...Profiles.list().map((p) => {
    const b = document.createElement("button");
    b.className = "profile-card" + (p.id === cur.id ? " active" : "") + (p.parent ? " parent" : "");
    b.innerHTML = `<span class="pc-emoji">${p.e}</span><span class="pc-name"></span>
      <span class="pc-stars">⭐ ${JSON.parse(localStorage.getItem(`p:${p.id}:stars`) || "[]").length}</span>`;
    b.querySelector(".pc-name").textContent = p.name;
    b.addEventListener("click", () => { Profiles.select(p.id); Sound.pop(); location.replace("#/"); });
    return b;
  }));
  $("new-profile-emojis").replaceChildren(...KID_EMOJIS.map((e) => {
    const b = document.createElement("button");
    b.textContent = e;
    b.className = e === newEmoji ? "active" : "";
    b.addEventListener("click", () => { newEmoji = e; showProfiles(); });
    return b;
  }));
}
$("btn-add-profile").addEventListener("click", () => {
  const name = $("new-profile-name").value.trim();
  if (!name) { $("new-profile-name").focus(); return; }
  const p = Profiles.add(name, newEmoji);
  Profiles.select(p.id);
  $("new-profile-name").value = "";
  location.replace("#/");
});

// ---------- Stickerboek ----------
function showStickers() {
  showScreen("stickers", "📒 Stickers", "#ffd6e7");
  const n = Stickers.unlocked();
  $("sticker-hint").textContent = n >= STICKERS.length
    ? "🏆 Je hebt alle stickers!"
    : `Nog ${Stickers.toNext()} ⭐ tot de volgende sticker`;
  $("sticker-book").replaceChildren(...STICKERS.map((e, i) => {
    const d = document.createElement("div");
    d.className = "sticker" + (i < n ? "" : " locked");
    d.textContent = i < n ? e : "?";
    if (i < n) d.addEventListener("click", () => { d.classList.remove("wiggle"); void d.offsetWidth; d.classList.add("wiggle"); Sound.pop(); });
    return d;
  }));
}

// ---------- Voortgang ----------
function showProgress() {
  const p = Profiles.current();
  showScreen("progress", `📊 ${p.e} ${p.name}`, "#bde0fe");
  const log = P.get("log", {});
  const stat = (e, n, label) => `<div class="stat"><span>${e}</span><b>${n}</b><small>${label}</small></div>`;
  $("progress-summary").innerHTML =
    stat("⭐", Stars.all().size, "sterren") + stat("🌟", Gold.all().size, "goud") +
    stat("📒", Stickers.unlocked(), "stickers") + stat("🔁", Review.due().length, "herhalen vandaag");

  const days = [...Array(7)].map((_, i) => addDays(today(), i - 6));
  const counts = days.map((d) => { const x = log[d] || {}; return (x.trace || 0) + (x.memory || 0) + (x.right || 0); });
  const max = Math.max(1, ...counts);
  const names = ["zo", "ma", "di", "wo", "do", "vr", "za"];
  $("progress-week").innerHTML = days.map((d, i) =>
    `<div class="bar-col"><b>${counts[i] || ""}</b><div class="bar" style="height:${(100 * counts[i]) / max}%"></div><small>${names[new Date(d + "T12:00:00").getDay()]}</small></div>`).join("");

  const mistakes = Object.entries(P.get("mistakes", {})).sort((a, b) => b[1] - a[1]).slice(0, 12);
  $("progress-hard").innerHTML = mistakes.length
    ? mistakes.map(([c, n]) => `<span class="hard-char" title="${n} fouten">${c}<small>${n}✗</small></span>`).join("")
    : '<span class="hint">Nog geen fouten bijgehouden.</span>';

  const rev = Object.entries(Review.all()).sort((a, b) => a[1].due.localeCompare(b[1].due));
  $("progress-review").innerHTML = rev.length
    ? rev.map(([c, e]) => `<span class="hard-char">${c}<small>${e.due <= today() ? "vandaag" : e.due.slice(5)}</small></span>`).join("")
    : "Niets om te herhalen. Karakters met 3 of meer fouten komen hier vanzelf.";

  const dictee = [...GROUPS.map((g) => [`t-${g.id}`, `${g.e} ${g.nl}`]), ...WORD_GROUPS.map((g) => [`w-${g.id}`, `💬 ${g.nl}`])]
    .map(([id, name]) => [name, P.get(`dictee-${id}`, null)]).filter(([, v]) => v !== null);
  $("progress-dictee").innerHTML = dictee.length
    ? dictee.map(([name, v]) => `<div>${name}: <b>${v}</b> goed (beste)</div>`).join("")
    : '<span class="hint">Nog geen dictee gedaan.</span>';
}
$("btn-reset-progress").addEventListener("click", () => {
  const btn = $("btn-reset-progress");
  const label = "🗑️ Voortgang van dit profiel wissen";
  if (!btn.dataset.sure) {
    btn.dataset.sure = "1";
    btn.textContent = "⚠️ Zeker weten? Tik nog een keer";
    setTimeout(() => { delete btn.dataset.sure; btn.textContent = label; }, 4000);
    return;
  }
  delete btn.dataset.sure;
  btn.textContent = label;
  P.clear();
  showProgress();
});

// ---------- Offline ----------
async function prefetch(chars, onProgress) {
  if (!navigator.onLine) return 0;
  let done = 0;
  const queue = [...chars];
  const worker = async () => {
    while (queue.length) {
      const c = queue.shift();
      try { await fetch(`data/strokes/${c}.json`); } catch (e) { /* later opnieuw */ }
      done++;
      if (onProgress) onProgress(done, chars.length);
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
    const chars = [...new Set([...ALL_ITEMS.map((x) => x.c), ...WORDS.flatMap((w) => [...w.c])])];
    await prefetch(chars, (n, total) => { status.textContent = `Bezig: ${n} / ${total}`; });
    status.textContent = "✅ Klaar! Alles werkt nu offline.";
    $("btn-download").disabled = false;
  });
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
initSettings();
// Ouder meldt een fout in de app zelf (uitspraak, schrijfwijze, betekenis, plaatje).
// Meldingen blijven op het apparaat; via Instellingen kopiëren en naar Claude sturen.
const Reports = {
  all: () => JSON.parse(localStorage.getItem("reports") || "[]"),
  add(r) { const l = Reports.all(); l.push(r); localStorage.setItem("reports", JSON.stringify(l)); },
  clear() { localStorage.removeItem("reports"); },
  text: () => Reports.all().map((r) => `${r.c} [${r.lang} ${r.reading}] ${r.what.join(", ")}${r.note ? ": " + r.note : ""} (${r.date})`).join("\n"),
};
function refreshReports() {
  const n = Reports.all().length;
  $("report-count").textContent = n ? `(${n})` : "";
  $("report-list").value = Reports.text() || "Nog niets gemeld.";
}
function setupReport() {
  const dlg = $("report");
  const open = () => {
    const item = currentSubject.items[currentIndex];
    $("report-char").textContent = item.c;
    $("report-reading").textContent = `${{ yue: "Kantonees", cmn: "Mandarijn", hak: "Hakka" }[settings.lang]}: ${reading(item)}`;
    dlg.querySelectorAll("input[name=what]").forEach((x) => (x.checked = false));
    $("report-note").value = "";
    dlg.showModal();
  };
  $("char-report").addEventListener("click", open);
  $("word-report").addEventListener("click", open);
  $("btn-report-save").addEventListener("click", () => {
    const what = [...dlg.querySelectorAll("input[name=what]:checked")].map((x) => x.value);
    const note = $("report-note").value.trim();
    if (!what.length && !note) return dlg.close();
    const item = currentSubject.items[currentIndex];
    Reports.add({ c: item.c, lang: settings.lang, reading: reading(item), what, note, date: today() });
    dlg.close();
    Mascot.say("Dank je! Fout genoteerd ⚑");
  });
  $("btn-report-copy").addEventListener("click", async () => {
    const t = Reports.text();
    if (!t) return;
    try { await navigator.clipboard.writeText(t); $("btn-report-copy").textContent = "✅ Gekopieerd"; }
    catch { $("report-list").select(); document.execCommand("copy"); $("btn-report-copy").textContent = "✅ Gekopieerd"; }
    setTimeout(() => ($("btn-report-copy").textContent = "📋 Kopiëren"), 2000);
  });
  let sure = false;
  $("btn-report-clear").addEventListener("click", () => {
    if (!sure) { sure = true; $("btn-report-clear").textContent = "Zeker? Tik nog eens"; setTimeout(() => { sure = false; $("btn-report-clear").textContent = "🗑️ Wissen"; }, 3000); return; }
    Reports.clear(); refreshReports(); sure = false; $("btn-report-clear").textContent = "🗑️ Wissen";
  });
  $("btn-settings").addEventListener("click", refreshReports);
}
setupReport();
Voice.ready.then(route);
