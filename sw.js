// Service worker: bewaart de app op het apparaat, zodat hij offline werkt.
// Verhoog VERSION na elke wijziging aan de app, dan haalt de tablet de nieuwe versie op.
const VERSION = "hanzi-kids-v13";
const STROKES = "hanzi-kids-strokes"; // blijft bewaard tussen versies
const CORE = ["./","index.html","manifest.webmanifest","css/style.css","js/app.js","js/chars.js","js/data-all.js", "js/nl-meanings.js","js/images.js","js/store.js","js/fx.js","js/games.js","js/vendor/hanzi-writer.min.js","icons/icon-192.png","icons/icon-512.png"];
// De onderwerp-karakters zijn altijd offline; de andere worden bewaard zodra ze één keer geladen zijn.
const CORE_STROKES = ["data/strokes/一.json","data/strokes/二.json","data/strokes/三.json","data/strokes/四.json","data/strokes/五.json","data/strokes/六.json","data/strokes/七.json","data/strokes/八.json","data/strokes/九.json","data/strokes/十.json","data/strokes/百.json","data/strokes/人.json","data/strokes/我.json","data/strokes/你.json","data/strokes/他.json","data/strokes/媽.json","data/strokes/爸.json","data/strokes/哥.json","data/strokes/姐.json","data/strokes/弟.json","data/strokes/妹.json","data/strokes/男.json","data/strokes/女.json","data/strokes/子.json","data/strokes/王.json","data/strokes/朋.json","data/strokes/友.json","data/strokes/口.json","data/strokes/目.json","data/strokes/耳.json","data/strokes/手.json","data/strokes/足.json","data/strokes/心.json","data/strokes/頭.json","data/strokes/牙.json","data/strokes/毛.json","data/strokes/力.json","data/strokes/日.json","data/strokes/月.json","data/strokes/山.json","data/strokes/水.json","data/strokes/火.json","data/strokes/木.json","data/strokes/土.json","data/strokes/石.json","data/strokes/田.json","data/strokes/天.json","data/strokes/雨.json","data/strokes/雲.json","data/strokes/風.json","data/strokes/花.json","data/strokes/草.json","data/strokes/星.json","data/strokes/馬.json","data/strokes/牛.json","data/strokes/羊.json","data/strokes/魚.json","data/strokes/鳥.json","data/strokes/狗.json","data/strokes/貓.json","data/strokes/豬.json","data/strokes/虎.json","data/strokes/龍.json","data/strokes/紅.json","data/strokes/白.json","data/strokes/黑.json","data/strokes/黃.json","data/strokes/藍.json","data/strokes/綠.json","data/strokes/大.json","data/strokes/小.json","data/strokes/上.json","data/strokes/下.json","data/strokes/中.json","data/strokes/左.json","data/strokes/右.json","data/strokes/多.json","data/strokes/少.json","data/strokes/長.json","data/strokes/門.json","data/strokes/車.json","data/strokes/書.json","data/strokes/米.json","data/strokes/飯.json","data/strokes/刀.json","data/strokes/衣.json","data/strokes/家.json","data/strokes/食.json","data/strokes/飲.json","data/strokes/走.json","data/strokes/來.json","data/strokes/去.json","data/strokes/看.json","data/strokes/好.json","data/strokes/不.json","data/strokes/是.json","data/strokes/有.json","data/strokes/愛.json","data/strokes/笑.json","data/strokes/學.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(Promise.all([
    caches.open(VERSION).then((c) => c.addAll(CORE)),
    caches.open(STROKES).then((c) => c.addAll(CORE_STROKES)),
  ]).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== STROKES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.pathname.includes("/data/strokes/") || url.pathname.includes("/images/")) {
    // Streekgegevens: eerst uit de cache, anders downloaden en bewaren
    e.respondWith(caches.open(STROKES).then((c) =>
      c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
        if (r.ok) c.put(e.request, r.clone());
        return r;
      }))
    ));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
