// Service worker da Programação Semanal NPE
// Ao alterar qualquer arquivo do app, aumente a versão abaixo para forçar a atualização.
const VERSAO = 'programacao-npe-v310';
const CACHE_APP = VERSAO + '-app';
const CACHE_EXT = VERSAO + '-ext';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './firebase-config.js',
  './imagens/npelogob.png',
  './imagens/valelogob.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

const EXTERNOS = [
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const app = await caches.open(CACHE_APP);
    await app.addAll(APP_SHELL);
    const ext = await caches.open(CACHE_EXT);
    // Bibliotecas externas: se falhar offline na instalação, são guardadas depois no primeiro uso.
    await Promise.all(EXTERNOS.map(u => ext.add(u).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    // só apaga caches antigos DESTE app: o outro PWA do mesmo domínio (npeanalytics.github.io) tem os caches dele
    await Promise.all(nomes.filter(n => n.startsWith('programacao-npe-') && !n.startsWith(VERSAO)).map(n => caches.delete(n)));
    await self.clients.claim();
    await caches.delete('progsem-widget'); // widget do Windows retirado (12/12/2026): apaga a cópia local dos dados
  })());
});

// Rede primeiro, com cache de reserva: usado para as páginas (dados sempre atualizados quando online).
// Se a rede demorar (ex.: PC acabou de ligar e o Wi-Fi ainda conecta), abre na hora com a cópia guardada;
// a resposta da rede continua chegando e atualiza o cache para a próxima abertura.
async function redePrimeiro(req) {
  const cache = await caches.open(CACHE_APP);
  const guardada = () => cache.match(req, { ignoreSearch: true }).then(r => r || cache.match('./index.html'));
  const rede = fetch(req, { cache: 'no-cache' }).then(resp => {
    if (resp && resp.ok) cache.put(req, resp.clone());
    return resp;
  });
  rede.catch(() => {});
  const espera = new Promise(ok => setTimeout(ok, 1500)).then(guardada);
  try {
    return await Promise.race([rede, espera.then(r => r || rede)]);
  } catch (_) {
    return (await guardada()) || Response.error();
  }
}

// Cache primeiro: usado para bibliotecas, fontes e imagens (não mudam).
async function cachePrimeiro(req, nomeCache) {
  const cache = await caches.open(nomeCache);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const resp = await fetch(req);
    if (resp && (resp.ok || resp.type === 'opaque')) cache.put(req, resp.clone());
    return resp;
  } catch (_) {
    return hit || Response.error();
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/firebase-config.js')) {
      e.respondWith(redePrimeiro(req));
    } else {
      e.respondWith(cachePrimeiro(req, CACHE_APP));
    }
    return;
  }

  if (['cdnjs.cloudflare.com', 'cdn.sheetjs.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'].includes(url.hostname)) {
    e.respondWith(cachePrimeiro(req, CACHE_EXT));
  }
});

