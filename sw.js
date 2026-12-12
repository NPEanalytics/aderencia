// Service worker da Programação Semanal NPE
// Ao alterar qualquer arquivo do app, aumente a versão abaixo para forçar a atualização.
const VERSAO = 'programacao-npe-v309';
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
  './icons/favicon-32.png',
  './widgets/hoje.json',
  './widgets/hoje-dados.json',
  './widgets/screenshot.png'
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
    try { await wAtualiza(); } catch (_) {} // versão nova: redesenha o widget já aberto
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
    if (url.pathname.endsWith('/widgets/hoje-dados.json')) { e.respondWith(wResposta()); return; } // dados do widget: montados aqui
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

// ---------- Widget do Windows 11 "Atividade de hoje" (Edge, com o site instalado como app) ----------
// O site, quando aberto neste PC, grava no cache "progsem-widget" as atividades de hoje e dos próximos dias por equipe (chave "dados").
// Aqui só se lê essa cópia: o widget não acessa o Firebase. A equipe escolhida e a atividade mostrada ficam na chave "estado".
const W_CACHE = 'progsem-widget', W_TAG = 'hoje';
async function wLer(k) { try { const r = await (await caches.open(W_CACHE)).match(k); return r ? await r.json() : null; } catch (_) { return null; } }
async function wGrava(k, v) { await (await caches.open(W_CACHE)).put(k, new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } })); }
const wIso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const W_DS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
async function wDados() {
  const D = await wLer('dados'), E = (await wLer('estado')) || {}, hoje = new Date(), dia = wIso(hoje), eq = E.eq === 'PAC' ? 'PAC' : 'REC', nomeEq = eq === 'PAC' ? 'LTPAC' : 'LTREC';
  const L = (((D && D.dias) || {})[dia] || {})[eq] || [], total = L.length, i = total ? ((E.dia === dia ? (E.i || 0) : 0) % total + total) % total : 0, a = L[i];
  const o = { titulo: 'Hoje · ' + nomeEq, sub: W_DS[hoje.getDay()].replace(/^./, c => c.toUpperCase()) + ', ' + dia.split('-').reverse().join('/'),
    stRec: eq === 'REC' ? 'positive' : 'default', stPac: eq === 'PAC' ? 'positive' : 'default', tRec: (eq === 'REC' ? '✓ ' : '') + 'LTREC', tPac: (eq === 'PAC' ? '✓ ' : '') + 'LTPAC', tem: !!a, total, pos: total ? (i + 1) + ' de ' + total : '',
    atv: '', meta: '', txt: '', nPes: 0, pessoas: [], vazio: '', rodape: '' };
  if (a) {
    o.atv = a.t; o.meta = [a.nota ? 'Nota ' + a.nota : '', a.ativo ? 'Local/Ativo ' + a.ativo : '', a.site].filter(Boolean).join(' · '); o.txt = a.txt || '';
    o.nPes = (a.ps || []).length; o.pessoas = (a.ps || []).map(p => ({ l: (p.e ? '★ ' : '• ') + p.n + (p.c ? ' — ' + p.c : '') }));
  } else o.vazio = !D ? 'Abra o site Programação NPE neste computador para carregar as atividades do dia.'
    : (D.dias && D.dias[dia]) ? 'Nenhuma atividade da ' + nomeEq + ' com equipe escalada hoje.' : 'Sem programação carregada para hoje. Abra o site neste computador para atualizar.';
  if (D && D.em) { const t = new Date(D.em); o.rodape = 'Atualizado ' + (wIso(t) === dia ? 'hoje' : 'em ' + wIso(t).split('-').reverse().slice(0, 2).join('/')) + ' às ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); }
  return o;
}
async function wResposta() { return new Response(JSON.stringify(await wDados()), { headers: { 'content-type': 'application/json' } }); }
// Card já montado aqui (sem $when/$data do modelo): o painel do Windows não mostrava o corpo em alguns casos (ex.: LTPAC).
function wCard(o) {
  const tb = (text, x) => Object.assign({ type: 'TextBlock', text: String(text), wrap: true }, x || {});
  const bt = (title, verb, x) => Object.assign({ type: 'Action.Execute', title, verb }, x || {});
  const body = [{ type: 'ColumnSet', columns: [
    { type: 'Column', width: 'stretch', verticalContentAlignment: 'Center', items: [tb(o.titulo, { weight: 'Bolder', size: 'Medium' }), tb(o.sub, { isSubtle: true, size: 'Small', spacing: 'None' })] },
    { type: 'Column', width: 'auto', items: [{ type: 'ActionSet', actions: [bt(o.tRec, 'rec', { style: o.stRec }), bt(o.tPac, 'pac', { style: o.stPac })] }] }] }];
  if (o.tem) {
    const it = [tb(o.atv, { weight: 'Bolder', maxLines: 3 })];
    if (o.meta) it.push(tb(o.meta, { isSubtle: true, size: 'Small', spacing: 'None' }));
    if (o.txt) it.push(tb(o.txt, { size: 'Small', maxLines: 3 }));
    it.push(tb('Equipe escalada (' + o.nPes + ')', { weight: 'Bolder', size: 'Small', spacing: 'Medium' }));
    o.pessoas.forEach(p => it.push(tb(p.l, { size: 'Small', spacing: 'None' })));
    body.push({ type: 'Container', style: 'emphasis', spacing: 'Small', items: it });
  } else body.push(tb(o.vazio || 'Sem atividade para mostrar.', { isSubtle: true, spacing: 'Medium' }));
  if (o.total > 1) body.push({ type: 'ColumnSet', spacing: 'Small', columns: [
    { type: 'Column', width: 'auto', items: [{ type: 'ActionSet', actions: [bt('◀', 'ant')] }] },
    { type: 'Column', width: 'stretch', verticalContentAlignment: 'Center', items: [tb(o.pos, { horizontalAlignment: 'Center', isSubtle: true, size: 'Small' })] },
    { type: 'Column', width: 'auto', items: [{ type: 'ActionSet', actions: [bt('▶', 'prox')] }] }] });
  if (o.rodape) body.push(tb(o.rodape, { isSubtle: true, size: 'Small', spacing: 'Small' }));
  return { type: 'AdaptiveCard', $schema: 'http://adaptivecards.io/schemas/adaptive-card.json', version: '1.5', body };
}
async function wAtualiza() {
  if (!self.widgets) return;
  const w = await self.widgets.getByTag(W_TAG); if (!w) return;
  const o = await wDados();
  await self.widgets.updateByTag(W_TAG, { template: JSON.stringify(wCard(o)), data: JSON.stringify(o) });
}
async function wPeriodico(w) { // atualiza sozinho (troca de dia) enquanto o widget estiver na tela
  try { if (self.registration.periodicSync) await self.registration.periodicSync.register(W_TAG, { minInterval: ((w && w.definition && w.definition.update) || 900) * 1000 }); } catch (_) {}
}
self.addEventListener('widgetinstall', e => e.waitUntil(Promise.all([wPeriodico(e.widget), wAtualiza()])));
self.addEventListener('widgetresume', e => e.waitUntil(wAtualiza()));
self.addEventListener('widgetuninstall', e => e.waitUntil((async () => { try { if (self.registration.periodicSync) await self.registration.periodicSync.unregister(W_TAG); } catch (_) {} })()));
self.addEventListener('periodicsync', e => { if (e.tag === W_TAG) e.waitUntil(wAtualiza()); });
self.addEventListener('widgetclick', e => {
  const v = e.action; if (!['rec', 'pac', 'ant', 'prox'].includes(v)) return;
  e.waitUntil((async () => {
    const E = (await wLer('estado')) || {}, dia = wIso(new Date());
    if (E.dia !== dia) { E.dia = dia; E.i = 0; }
    if (v === 'rec' || v === 'pac') { const eq = v === 'pac' ? 'PAC' : 'REC'; if (E.eq !== eq) { E.eq = eq; E.i = 0; } }
    else E.i = (E.i || 0) + (v === 'prox' ? 1 : -1);
    await wGrava('estado', E); await wAtualiza();
  })());
});
self.addEventListener('message', e => { if (e.data && e.data.t === 'widget') e.waitUntil(wAtualiza().catch(() => {})); });
