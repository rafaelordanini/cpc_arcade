// Jurisplay instalável: guarda o jogo no aparelho para abrir rápido e sem internet.
// Troque a VERSAO quando mudar arquivos do jogo, para o aparelho buscar tudo de novo.
const VERSAO = 'jurisplay-v1';
const BASICO = [
  '/', '/index.html', '/manifest.webmanifest',
  '/css/visual-novo.css',
  '/js/teste.js', '/js/casos.js', '/js/acesso.js', '/js/conta.js', '/js/firebase-config.js', '/js/visual-novo.js',
  '/cases/manifest.json',
  '/img/icones/apple-180.png', '/img/icones/icone-192.png',
  '/img/personagens/juiz/neutro.webp', '/img/personagens/juiz/feliz.webp', '/img/personagens/juiz/bravo.webp',
  '/img/personagens/juiz/surpreso.webp', '/img/personagens/juiz/preocupado.webp',
  '/img/personagens/advogado/neutro.webp', '/img/personagens/advogado/feliz.webp', '/img/personagens/advogado/bravo.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(BASICO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Páginas: tenta a internet primeiro (para pegar a versão nova) e, sem rede, usa a guardada.
// Arquivos (casos, imagens, scripts, fontes): usa o guardado na hora e atualiza por trás.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mesmoSite = url.origin === self.location.origin;
  const fonteOuSdk = /fonts\.(googleapis|gstatic)\.com$|www\.gstatic\.com$/.test(url.hostname);
  if (!mesmoSite && !fonteOuSdk) return; // login, banco de dados e e-mails vão direto para a rede
  if (mesmoSite && url.pathname.startsWith('/_vercel')) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put('/index.html', copia)); return r; })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  e.respondWith(
    caches.open(VERSAO).then(async (c) => {
      const guardado = await c.match(req);
      const daRede = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => guardado);
      return guardado || daRede;
    })
  );
});
