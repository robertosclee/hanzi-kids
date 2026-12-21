// Opslag per profiel: sterren, gouden sterren, herhalen, logboek, stickers.
// Alles staat in localStorage onder "p:<profiel-id>:<sleutel>".

const today = () => new Date().toLocaleDateString("sv"); // JJJJ-MM-DD in lokale tijd
const addDays = (date, n) => {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("sv");
};

const Profiles = (() => {
  const load = () => JSON.parse(localStorage.getItem("profiles") || "null");
  let list = load();
  if (!list) {
    // Eerste keer (of oude versie): maak een kind- en een ouderprofiel, en neem bestaande voortgang over
    list = [
      { id: "kid1", name: "Kind", e: "🧒" },
      { id: "parent", name: "Ouder (test)", e: "🧑‍💻", parent: true },
    ];
    for (const key of Object.keys(localStorage)) {
      if (key === "stars" || key === "today" || key.startsWith("dictee-")) {
        localStorage.setItem(`p:kid1:${key}`, localStorage.getItem(key));
        localStorage.removeItem(key);
      }
    }
    localStorage.setItem("profiles", JSON.stringify(list));
    localStorage.setItem("profile", "kid1");
  }
  const save = () => localStorage.setItem("profiles", JSON.stringify(list));
  return {
    list: () => list,
    current: () => list.find((p) => p.id === localStorage.getItem("profile")) || list[0],
    select: (id) => localStorage.setItem("profile", id),
    add(name, e) {
      const p = { id: `kid${Date.now()}`, name, e };
      list.splice(list.length - 1, 0, p); // ouderprofiel blijft onderaan
      save();
      return p;
    },
    remove(id) { list = list.filter((p) => p.id !== id); save(); },
  };
})();

const P = {
  key: (k) => `p:${Profiles.current().id}:${k}`,
  get(k, def) { const v = localStorage.getItem(this.key(k)); return v === null ? def : JSON.parse(v); },
  set(k, v) { localStorage.setItem(this.key(k), JSON.stringify(v)); },
  clear() {
    const prefix = `p:${Profiles.current().id}:`;
    for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key);
  },
};

const makeSet = (name) => ({
  all: () => new Set(P.get(name, [])),
  has: (c) => P.get(name, []).includes(c),
  add(c) { const s = new Set(P.get(name, [])); s.add(c); P.set(name, [...s]); },
  count: (items) => { const s = new Set(P.get(name, [])); return items.filter((x) => s.has(x.c)).length; },
});
const Stars = makeSet("stars");
const Gold = makeSet("gold");

// Logboek per dag: wat is er geoefend
const Log = {
  add(field, n = 1) {
    const log = P.get("log", {});
    const d = (log[today()] = log[today()] || {});
    d[field] = (d[field] || 0) + n;
    P.set("log", log);
  },
  mistake(c, n = 1) {
    if (!n) return;
    const m = P.get("mistakes", {});
    m[c] = (m[c] || 0) + n;
    P.set("mistakes", m);
  },
};

// Slim herhalen: moeilijke karakters komen terug na 1, 3, 7 en 14 dagen
const Review = (() => {
  const STEPS = [1, 3, 7, 14];
  return {
    mark(c) {
      const r = P.get("review", {});
      r[c] = { stage: 0, due: addDays(today(), 1) };
      P.set("review", r);
    },
    pass(c) {
      const r = P.get("review", {});
      const e = r[c];
      if (!e || e.due > today()) return;
      e.stage++;
      if (e.stage >= STEPS.length) delete r[c];
      else e.due = addDays(today(), STEPS[e.stage]);
      P.set("review", r);
    },
    due: () => Object.entries(P.get("review", {})).filter(([, e]) => e.due <= today()).map(([c]) => c),
    all: () => P.get("review", {}),
  };
})();

// Stickers: één nieuwe sticker per 10 sterren (gewone + gouden)
const STICKERS = [
  "🐶", "🐱", "🐰", "🐼", "🦁", "🐯", "🐨", "🐸", "🐵", "🐧", "🦄", "🐲",
  "🐬", "🐳", "🦋", "🐞", "🦖", "🦕", "🐙", "🦀", "🐢", "🦒", "🐘", "🦩",
  "🚗", "🚒", "🚓", "🚜", "🚀", "🚁", "⛵", "🚂", "🛸", "🚲", "🏎️", "🚌",
  "🍎", "🍓", "🍉", "🍌", "🍦", "🍩", "🍰", "🍭", "🥟", "🍜", "🍣", "🧁",
  "⚽", "🏀", "🎈", "🎨", "🎸", "🪁", "🧸", "🎠", "🌈", "⭐", "🌸", "🏆",
];
const Stickers = {
  points: () => Stars.all().size + Gold.all().size,
  unlocked() { return Math.min(STICKERS.length, Math.floor(this.points() / 10)); },
  toNext() { return 10 - (this.points() % 10); },
};
