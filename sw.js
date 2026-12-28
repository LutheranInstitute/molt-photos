// æ://motion_pictures service worker (GPL-3.0-or-later): keeps the sala shell offline.
// Videos are not precached (large, range requests); a played video is cached whole on its first full fetch.
const V = 'molt-f6a377b3ba38';
const SHELL = ["./", "index.html", "assets/sala.css", "assets/sala.js", "assets/icon.svg", "assets/waetz.webp", "assets/asimov.webp", "fonts/NimbusSansNarrow-Bold.otf", "fonts/JetBrainsMono.ttf", "motion_pictures.json", "cast/waetz.json", "cast/asimov.json", "films/iaamano-es/", "films/iaamano-es/index.html", "films/iaamano-es/poster.jpg", "films/iaamano-es/manifest.json", "films/iaamano-es/captions.es.vtt", "films/iaamano-es/captions.en.vtt", "films/luxar-ae-space-es/", "films/luxar-ae-space-es/index.html", "films/luxar-ae-space-es/poster.jpg", "films/luxar-ae-space-es/manifest.json", "films/luxar-ae-space-es/captions.es.vtt", "films/luxar-ae-space-es/captions.en.vtt", "films/tu-sala-es/", "films/tu-sala-es/index.html", "films/tu-sala-es/poster.jpg", "films/tu-sala-es/manifest.json", "films/tu-sala-es/captions.es.vtt", "films/tu-sala-es/captions.en.vtt", "films/ola-abierta-emprende-es/", "films/ola-abierta-emprende-es/index.html", "films/ola-abierta-emprende-es/poster.jpg", "films/ola-abierta-emprende-es/manifest.json", "films/ola-abierta-emprende-es/captions.es.vtt", "films/ola-abierta-emprende-es/captions.en.vtt", "films/origin-flight-es/", "films/origin-flight-es/index.html", "films/origin-flight-es/poster.jpg", "films/origin-flight-es/manifest.json", "films/origin-flight-es/captions.es.vtt", "films/origin-flight-es/captions.en.vtt", "films/aguanta-ae-dude-es/", "films/aguanta-ae-dude-es/index.html", "films/aguanta-ae-dude-es/poster.jpg", "films/aguanta-ae-dude-es/manifest.json", "films/aguanta-ae-dude-es/captions.es.vtt", "films/aguanta-ae-dude-es/captions.en.vtt", "films/opensourceware-since-1517-es/", "films/opensourceware-since-1517-es/index.html", "films/opensourceware-since-1517-es/poster.jpg", "films/opensourceware-since-1517-es/manifest.json", "films/opensourceware-since-1517-es/captions.es.vtt", "films/opensourceware-since-1517-es/captions.en.vtt", "films/elenco-es/", "films/elenco-es/index.html", "films/elenco-es/poster.jpg", "films/elenco-es/manifest.json", "films/elenco-es/captions.es.vtt", "films/elenco-es/captions.en.vtt", "films/clillc-es/", "films/clillc-es/index.html", "films/clillc-es/poster.jpg", "films/clillc-es/manifest.json", "films/clillc-es/captions.es.vtt", "films/clillc-es/captions.en.vtt", "films/opensourcesince1517-es/", "films/opensourcesince1517-es/index.html", "films/opensourcesince1517-es/poster.jpg", "films/opensourcesince1517-es/manifest.json", "films/opensourcesince1517-es/captions.es.vtt", "films/opensourcesince1517-es/captions.en.vtt", "films/waetz-asimov-01-es/", "films/waetz-asimov-01-es/index.html", "films/waetz-asimov-01-es/poster.jpg", "films/waetz-asimov-01-es/manifest.json", "films/waetz-asimov-01-es/captions.es.vtt", "films/waetz-asimov-01-es/captions.en.vtt", "films/waetz-asimov-01-en/", "films/waetz-asimov-01-en/index.html", "films/waetz-asimov-01-en/poster.jpg", "films/waetz-asimov-01-en/manifest.json", "films/waetz-asimov-01-en/captions.es.vtt", "films/waetz-asimov-01-en/captions.en.vtt", "films/laboratorio-de-voz-es/", "films/laboratorio-de-voz-es/index.html", "films/laboratorio-de-voz-es/poster.jpg", "films/laboratorio-de-voz-es/manifest.json", "films/laboratorio-de-voz-es/captions.es.vtt", "films/laboratorio-de-voz-es/captions.en.vtt"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('molt-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.headers.has('range')) return; // let the browser stream video directly
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => {
    const net = fetch(r).then(res => {
      if (res && res.status === 200 && res.type === 'basic') { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
