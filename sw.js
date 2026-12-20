// CAMADA PWA: o service worker cuida do cache para permitir que o app abra sem internet.
// Ao mudar os arquivos que devem ser baixados no primeiro acesso, atualize também esta lista.
const CACHE_NAME = "solo-sagrado-v124";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest?v=2",
  "./css/styles.css?v=103",
  "./js/app.js?v=106",
  "./js/data.js?v=55",
  "./assets/ball.svg",
  "./assets/futbrasil-varzea-pro.jpg",
  "./assets/futbrasil-varzea-pro.jpg?v=2",
  "./assets/teams/america-campinense.png",
  "./assets/teams/aracatuba-fc.png",
  "./assets/teams/braguense-master.png",
  "./assets/teams/campinense-fc.png",
  "./assets/teams/engenho-velho-fc.png",
  "./assets/teams/esperafico-utb-campinense.png",
  "./assets/teams/fox-futebol-clube.png",
  "./assets/teams/juventus-fc.png",
  "./assets/teams/motta-fc.png",
  "./assets/teams/skemetrepys-fc.png",
  "./assets/teams/tchuruu-futebol-clube.png",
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
