// CAMADA PWA: o service worker cuida do cache para permitir que o app abra sem internet.
// Ao mudar os arquivos que devem ser baixados no primeiro acesso, atualize também esta lista.
const CACHE_NAME = "solo-sagrado-v68";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/styles.css?v=65",
  "./js/app.js?v=65",
  "./js/data.js?v=53",
  "./assets/ball.svg",
  "./assets/teams/Gemini_Generated_Image_nfswlrnfswlrnfsw (3).jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_nfswlrnfswlrnfsw (1).jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_4856wg4856wg4856.jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_nfswlrnfswlrnfsw.jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_4856wg4856wg4856 (3).jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_4856wg4856wg4856 (2).jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_4856wg4856wg4856 (1).jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_nfswlrnfswlrnfsw (2).jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_88zto988zto988zt.jpeg?v=2",
  "./assets/teams/Gemini_Generated_Image_88zto988zto988zt (1).jpeg?v=2",
  "./assets/teams/motta-fc.jpeg?v=2",
  "./assets/players/rogerio.jpeg?v=2",
  "./assets/players/lucas-oliveira.svg",
  "./assets/players/andre-costa.svg",
  "./assets/players/pedro-henrique.svg",
  "./assets/players/marcos-vinicius.svg",
  "./assets/players/joao-paulo.svg",
  "./assets/sponsors/bar-do-zeca.svg",
  "./assets/sponsors/constrular.svg",
  "./assets/sponsors/esporte-e-cia.svg",
  "./assets/sponsors/clinica-vida.svg"
];

// Instalação: salva os arquivos essenciais do app e ativa esta versão do worker.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// Ativação: remove caches antigos e passa a controlar as páginas já abertas.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Rede: só trata GETs do próprio domínio; navegações tentam a rede e usam o HTML salvo se ela falhar.
// Outros arquivos usam primeiro o cache e, se necessário, são buscados na rede.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  if (request.destination === "video" || request.headers.has("range")) {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
        }
        return response;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
