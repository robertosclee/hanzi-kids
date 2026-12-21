// Effecten: geluidjes, confetti en de panda. Alles werkt offline (geen geluidsbestanden nodig).

const Sound = (() => {
  let ctx = null;
  const enabled = () => localStorage.getItem("sound") !== "off";
  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type = "sine", vol = 0.25) {
    const a = ac();
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = freq;
    const t = a.currentTime + start;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  const play = (fn) => { if (enabled()) try { fn(); } catch (e) { /* geen geluid */ } };
  return {
    // Ding bij een goede streek: elke streek een beetje hoger
    ding: (step = 0) => play(() => tone(660 * Math.pow(2, (step % 8) / 12), 0, 0.35, "triangle")),
    // Zacht "boe" bij een fout, niet eng
    oops: () => play(() => { tone(330, 0, 0.18, "sine", 0.18); tone(262, 0.15, 0.25, "sine", 0.18); }),
    pop: () => play(() => tone(880, 0, 0.1, "square", 0.08)),
    fanfare: () => play(() => {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, "triangle"));
      tone(1047, 0.5, 0.6, "triangle");
      tone(1319, 0.5, 0.6, "sine", 0.15);
    }),
  };
})();

const Confetti = (() => {
  const canvas = document.getElementById("confetti");
  const c2d = canvas.getContext("2d");
  const COLORS = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93", "#ff924c"];
  let parts = [];
  let running = false;
  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  addEventListener("resize", resize);
  resize();
  function frame() {
    c2d.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter((p) => p.y < canvas.height + 20);
    for (const p of parts) {
      p.vy += 0.25;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      c2d.save();
      c2d.translate(p.x, p.y);
      c2d.rotate(p.rot);
      c2d.fillStyle = p.color;
      if (p.star) {
        c2d.font = `${p.size * 2.5}px sans-serif`;
        c2d.fillText("⭐", 0, 0);
      } else {
        c2d.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      c2d.restore();
    }
    if (parts.length) requestAnimationFrame(frame);
    else { running = false; c2d.clearRect(0, 0, canvas.width, canvas.height); }
  }
  return {
    burst(amount = 120) {
      for (let i = 0; i < amount; i++) {
        parts.push({
          x: canvas.width / 2 + (Math.random() - 0.5) * 100,
          y: canvas.height * 0.45,
          vx: (Math.random() - 0.5) * 22,
          vy: -Math.random() * 16 - 4,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.3,
          size: 8 + Math.random() * 8,
          color: COLORS[i % COLORS.length],
          star: i % 12 === 0,
        });
      }
      if (!running) { running = true; requestAnimationFrame(frame); }
    },
  };
})();

const Mascot = (() => {
  const el = document.getElementById("mascot");
  const bubble = document.getElementById("mascot-bubble");
  let timer = null;
  const HAPPY = ["Goed zo!", "Super!", "Knap hoor!", "Wauw!", "Hoera!", "Top!", "Heel goed!"];
  const HELP = ["Probeer nog eens!", "Bijna!", "Kijk, hier!", "Jij kan het!"];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function say(text, mood = "happy", ms = 2200) {
    bubble.textContent = text;
    bubble.hidden = false;
    el.classList.remove("happy", "help");
    void el.offsetWidth; // animatie opnieuw starten
    el.classList.add(mood);
    clearTimeout(timer);
    timer = setTimeout(() => { bubble.hidden = true; el.classList.remove("happy", "help"); }, ms);
  }
  el.addEventListener("click", () => say(pick(["Hoi! 👋", "Ik ben Bao 🐼", "你好!", "Kies een karakter!"]), "happy"));
  return {
    cheer: () => say(pick(HAPPY), "happy"),
    help: () => say(pick(HELP), "help"),
    say,
  };
})();

// Spreek een karakter uit met de stem van het apparaat
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  const lang = (localStorage.getItem("lang") || "yue") === "yue" ? "zh-HK" : "zh-CN";
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === lang);
  if (voice) u.voice = voice;
  u.rate = 0.8;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => {};
