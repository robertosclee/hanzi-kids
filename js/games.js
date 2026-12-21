// Spelletjes: Luister & zoek, Plaatje zoeken en Dictee (meerkeuze).

const Games = (() => {
  const $g = (id) => document.getElementById(id);
  let timers = [];
  let state = null;

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const shuffle = (a) => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const lang = () => localStorage.getItem("lang") || "yue";
  // Klank zonder toon: karakters die hetzelfde klinken mogen niet samen als keuze verschijnen
  const sound = (x) => {
    if (lang() === "yue") return x.j.replace(/\d/g, "");
    if (lang() === "hak") return (x.h || x.c).replace(/\d/g, "");
    return x.p.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };
  // In Hakka zijn er alleen eigen opnames: luisterspelletjes gebruiken alleen opgenomen karakters
  const playable = (items, game) => (lang() === "hak" && game !== "picture" ? items.filter((x) => Voice.has(x.c)) : items);

  function pool(subject, game) {
    let items = game === "picture" ? subject.items.filter((x) => pic(x)) : subject.items;
    if (items.length < 6) {
      const extra = subject.words ? WORDS : game === "picture" ? CHARS : ALL_ITEMS.slice(0, 200);
      items = [...new Map([...items, ...extra].map((x) => [x.c, x])).values()];
    }
    return items;
  }

  function choicesFor(target, items, n) {
    const out = [target];
    const used = new Set([sound(target)]);
    for (const x of shuffle(items)) {
      if (out.length >= n) break;
      if (x.c === target.c || used.has(sound(x))) continue;
      out.push(x);
      used.add(sound(x));
    }
    return shuffle(out);
  }

  function renderChoices(choices, onPick) {
    const box = $g("game-choices");
    box.innerHTML = "";
    box.className = `game-choices n${choices.length}`;
    for (const x of choices) {
      const b = document.createElement("button");
      const n = [...x.c].length;
      b.className = "choice" + (n >= 4 ? " wrap" : n > 2 ? " long" : n > 1 ? " multi" : "");
      b.innerHTML = twoLines(x.c);
      b.addEventListener("click", () => onPick(x, b));
      box.appendChild(b);
    }
  }

  function promptSpeaker(target) {
    const p = $g("game-prompt");
    p.innerHTML = "";
    const b = document.createElement("button");
    b.className = "prompt-speaker";
    b.textContent = "🔊";
    b.setAttribute("aria-label", "Nog een keer horen");
    b.addEventListener("click", () => speak(target.c));
    p.appendChild(b);
    later(() => speak(target.c), 300);
  }

  function promptPicture(target) {
    $g("game-prompt").innerHTML = `<div class="prompt-picture">${pic(target, "prompt-pic")}</div>`;
  }

  // ---------- Luister & zoek / Plaatje zoeken (oneindig, geen verliezen) ----------
  function nextFree() {
    const { subject, game, items } = state;
    const candidates = playable(subject.items, game).filter((x) => game !== "picture" || pic(x));
    let target;
    do target = candidates[Math.floor(Math.random() * candidates.length)];
    while (state.last && target.c === state.last.c && candidates.length > 1);
    state.last = target;
    if (game === "picture") promptPicture(target); else promptSpeaker(target);
    $g("game-dots").textContent = state.streak ? `🔥 ${state.streak}` : "";
    let wrong = false;
    renderChoices(choicesFor(target, items, 3), (x, btn) => {
      if (btn.disabled) return;
      if (x.c === target.c) {
        if (!wrong) { Log.add("right"); Review.pass(target.c); }
        btn.classList.add("right");
        Sound.ding(state.streak);
        if (game === "picture") speak(target.c);
        state.streak = wrong ? 0 : state.streak + 1;
        if (state.streak && state.streak % 5 === 0) { Confetti.burst(); Sound.fanfare(); Mascot.say(`🔥 ${state.streak} goed op rij!`); }
        else { Confetti.burst(30); Mascot.cheer(); }
        for (const b of document.querySelectorAll(".choice")) b.disabled = true;
        later(nextFree, 1400);
      } else {
        if (!wrong) { Log.add("wrong"); Review.mark(target.c); Log.mistake(target.c); }
        wrong = true;
        btn.classList.add("wrong");
        btn.disabled = true;
        Sound.oops();
        Mascot.help();
        if (game !== "picture") later(() => speak(target.c), 500);
      }
    });
  }

  // ---------- Dictee: 10 vragen, 4 keuzes, score aan het eind ----------
  function nextDictee() {
    const { questions, q, items } = state;
    renderDots();
    if (q >= questions.length) return endDictee();
    const target = questions[q];
    promptSpeaker(target);
    renderChoices(choicesFor(target, items, 4), (x, btn) => {
      for (const b of document.querySelectorAll(".choice")) b.disabled = true;
      const ok = x.c === target.c;
      state.results.push(ok);
      Log.add(ok ? "right" : "wrong");
      if (ok) Review.pass(target.c); else { Review.mark(target.c); Log.mistake(target.c); }
      if (ok) {
        btn.classList.add("right");
        Sound.ding(state.q);
        Mascot.cheer();
      } else {
        btn.classList.add("wrong");
        [...document.querySelectorAll(".choice")].find((b) => b.textContent === target.c)?.classList.add("right");
        Sound.oops();
        later(() => speak(target.c), 400);
      }
      state.q++;
      later(nextDictee, ok ? 1100 : 2200);
    });
  }

  function renderDots() {
    $g("game-dots").innerHTML = state.questions
      .map((_, i) => `<span class="dot ${i < state.results.length ? (state.results[i] ? "ok" : "bad") : i === state.q ? "now" : ""}"></span>`)
      .join("");
  }

  function endDictee() {
    const score = state.results.filter(Boolean).length;
    const total = state.questions.length;
    const ratio = score / total;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
    const key = `dictee-${state.subject.id}`;
    const best = Math.max(score, P.get(key, 0));
    P.set(key, best);
    $g("game-prompt").innerHTML = "";
    $g("game-choices").innerHTML = "";
    $g("game-end").hidden = false;
    $g("game-end-stars").textContent = "⭐".repeat(stars) + "☆".repeat(3 - stars);
    $g("game-end-score").innerHTML = `${score} / ${total} goed<br><small>Beste score: ${best} / ${total}</small>`;
    if (stars >= 2) { Confetti.burst(stars === 3 ? 250 : 120); Sound.fanfare(); }
    Mascot.say(stars === 3 ? "🏆 Kampioen!" : stars === 2 ? "Goed gedaan!" : "Oefenen maakt beter!", "happy", 3500);
  }

  function start(game, subject, onDone) {
    stop();
    $g("game-end").hidden = true;
    const items = pool(subject, game);
    state = { game, subject, items, streak: 0, last: null };
    $g("btn-game-done").onclick = onDone;
    $g("btn-game-again").onclick = () => start(game, subject, onDone);
    if (!playable(subject.items, game).length) {
      Mascot.say("🎤 Neem eerst Hakka-woordjes op", "help", 3500);
      return onDone();
    }
    if (game === "dictee") {
      const targets = playable(subject.items, game);
      const n = Math.min(10, targets.length);
      state.questions = shuffle(targets).slice(0, n);
      state.q = 0;
      state.results = [];
      nextDictee();
    } else {
      if (game === "picture" && !subject.items.some((x) => x.e)) return onDone();
      nextFree();
    }
  }

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    state = null;
  }

  return { start, stop };
})();
