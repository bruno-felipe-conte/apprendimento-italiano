// ============================================================
// sw.js — Service Worker  |  Cache v168  |  Offline-first PWA
// Estratégia:
//   • Static assets  → cache-first  (JS, CSS, HTML, ícones)
//   • /data/*.json   → network-first com fallback de cache
//   • Google Fonts   → stale-while-revalidate (cache após 1ª carga)
// ============================================================

const CACHE = 'italiano-v168';
 
// Todos os arquivos necessários para rodar 100% offline
const STATIC = [
  './',
  './favicon.ico',
  './index.html',
  './css/italia.css',
  './css/italia.css?v=165',
  './css/habit_engine.css',
  './css/habit_engine.css?v=164',
  './css/editorial_craft.css',
  './css/editorial_craft.css?v=166',
  './css/sync_engine.css',
  './css/sync_engine.css?v=167',
  './css/content_importer.css',
  './css/content_importer.css?v=167',
  './css/byok_ai.css',
  './css/byok_ai.css?v=167',
  './css/ui_primitives.css',
  './css/ui_primitives.css?v=168',
  './css/audio_ui.css',
  './css/audio_ui.css?v=168',
  // Dicionários desacoplados i18n
  './data/locales/pt-BR.json',
  './data/locales/it-IT.json',
  // JS & TS — módulos da aplicação
  './js/audio_cache.js',
  './js/audio_cache.js?v=91',
  './js/tts_worker.js',
  './js/tts_worker.js?v=89',
  './js/voice_engine.js',
  './js/voice_engine.js?v=95',
  './js/modal_manager.js',
  './js/modal_manager.js?v=95',
  './js/progression.js',
  './js/progression.js?v=95',
  './js/core/plugins.js',
  './js/core/plugins.js?v=98',
  './js/plugins/index.js',
  './js/plugins/index.js?v=99',
  './js/core/sync.js',
  './js/core/sync.js?v=95',
  './js/core/analytics.js',
  './js/core/analytics.js?v=95',
  './js/core/collaboration.js',
  './js/core/collaboration.js?v=95',
  './js/audio.js?v=91',
  './js/conquistas.js?v=88',
  './js/core/state.js',
  './js/core/state.js?v=93',
  './js/core/navigation.js',
  './js/core/navigation.js?v=168',
  './js/core/xp.js',
  './js/core/xp.js?v=93',
  './js/core/stats.js',
  './js/core/stats.js?v=93',
  './js/core/meta.js',
  './js/core/meta.js?v=93',
  './js/core/favorites.js',
  './js/core/favorites.js?v=93',
  './js/core/templo_data.js',
  './js/core/templo_data.js?v=93',
  './js/core/templo_modal.js',
  './js/core/templo_modal.js?v=93',
  './js/core/templos.js',
  './js/core/templos.js?v=165',
  './js/core/tts.js',
  './js/core/tts.js?v=93',
  './js/core/backup_reminder.js',
  './js/core/backup_reminder.js?v=97',
  './js/core.js',
  './js/core.js?v=164',
  './js/dialoghi.js?v=168',
  './js/canzoni.js?v=99',
  './js/imitazione.js?v=166',
  './js/ebbinghaus.js',
  './js/ebbinghaus.js?v=158',
  './js/flashcards.js?v=166',
  './js/production.js',
  './js/production.js?v=165',
  './js/grammar.js?v=166',
  './js/heatmap.js?v=99',
  './js/onboarding.js?v=164',
  './js/habit_engine.js',
  './js/habit_engine.js?v=164',
  './js/editorial_craft.js',
  './js/editorial_craft.js?v=166',
  './js/profilo.js?v=168',
  './js/sync_engine.js',
  './js/sync_engine.js?v=167',
  './js/content_importer.js',
  './js/content_importer.js?v=167',
  './js/byok_ai.js',
  './js/byok_ai.js?v=167',
  './js/progression.js?v=86',
  './js/quiz.js?v=168',
  './js/quiz_data.js',
  './js/vocab.js?v=99',
  './js/i18n.js?v=99',
  './js/notificacoes.js',
  './js/notificacoes.js?v=166',
  './js/ui_primitives.js',
  './js/ui_primitives.js?v=168',
  './js/audio_ui.js',
  './js/audio_ui.js?v=168',
  './js/tour.js',
  './js/storie.js',
  './js/storie.js?v=167',
  './js/ia-import.js',
  './js/ia-import.js?v=91',
  // WASM Config
  './wasm/it_IT-riccardo-x_low.json',
  // Dados
  './data/conjugacoes.json',
  './data/grammar.json',
  './data/quizzes.json',
  './data/dialogi.json',
  './data/canzoni.json',
  './data/imitazioni.json',
  './data/storie.json',
  './data/top1000_vocabulario.json',
  './data/top500_flashcards.json',
  // Templos 1-51 (gerados dinamicamente)
  ...Array.from({length: 51}, (_, i) => `./data/templo-${i+1}.json`),
  // Manifesto e ícone
  './manifest.webmanifest',
  './icons/icon.svg',
];

// ── Install: pré-cache de tudo ────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      // addAll falha se qualquer recurso não for encontrado;
      // tentamos individualmente para não abortar por arquivos opcionais
      Promise.allSettled(STATIC.map(url => cache.add(url)))
    )
  );
  self.skipWaiting();
});

// ── Activate: apaga caches antigos (preservando o cache da voz neural) ──
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE && !k.startsWith('it-voice-')).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── Fetch ─────────────────────────────────────────────────
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 1. Google Fonts — stale-while-revalidate
  //    Após a primeira visita ficam disponíveis offline
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match(req, { ignoreSearch: true }).then(cached => {
          const network = fetch(req).then(res => {
            if (res && (res.status === 200 || res.type === 'opaque')) {
              cache.put(req, res.clone());
            }
            return res;
          }).catch(() => cached);
          return cached || network;
        })
      )
    );
    return;
  }

  // Ignora requisições cross-origin que não sejam fontes
  if (url.origin !== self.location.origin) return;

  // 2. /data/*.json — Stale-While-Revalidate (retorna cache instantâneo e revalida em background)
  if (url.pathname.includes('/data/')) {
    event.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match(req, { ignoreSearch: true }).then(cached => {
          const networkFetch = fetch(req).then(res => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          }).catch(() => cached || new Response('{"palavras":[],"storie":[],"nome":"","numero":0,"dialogi":[],"canzoni":[],"perguntas":[],"fases":[],"imitazioni":[]}', { status: 503, headers: { 'Content-Type': 'application/json' } }));
          return cached || networkFetch;
        })
      )
    );
    return;
  }

  // 3. Tudo o mais — cache-first com ignoreSearch para resiliência de cache-busting
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => cached || fetch(req).then(res => {
      if (res.ok) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(req, clone));
      }
      return res;
    }))
  );
});

// ── Push Notifications ────────────────────────────────────
// Recebe mensagem da página para agendar lembretes locais
self.addEventListener('message', event => {
  if (!event.data) return;

  if (event.data.type === 'AGENDAR_LEMBRETE') {
    const { delayMs, titulo, corpo, tag } = event.data;
    // Agenda a notificação via setTimeout dentro do SW
    // (funciona enquanto o SW estiver ativo; ao acordar o SW dispara)
    setTimeout(() => {
      self.registration.showNotification(titulo, {
        body:    corpo,
        icon:    './icons/icon.svg',
        badge:   './icons/icon.svg',
        tag:     tag || 'italiano-lembrete',
        renotify: true,
        data:    { url: './' },
      });
    }, delayMs);
  }
});

// Clique na notificação → abre o app
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
      const existente = lista.find(c => c.url.includes('italiano') || c.url.endsWith('/'));
      if (existente) return existente.focus();
      return clients.openWindow(event.notification.data?.url || './');
    })
  );
});

// ── Background Sync (EV-02) ───────────────────────────────
self.addEventListener('sync', event => {
  if (event.tag === 'app-sync-queue') {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
        for (const client of lista) {
          client.postMessage({ type: 'EXECUTE_SYNC_QUEUE' });
        }
      })
    );
  }
});


