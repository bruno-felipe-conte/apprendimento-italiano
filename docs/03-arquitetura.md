# 03 — Arquitetura & Integração — Italiano Autêntico v2

## Princípios
1. **Preservação estrutural:** manter `js/core/*` (`SafeStorage`, `AppState`, `AppNavigation`, `BroadcastChannel`/CRDT), módulos TypeScript (`plugins.ts`, `sync.ts`, `analytics.ts`, `collaboration.ts`, `modal_manager.ts`, `progression.ts`, `voice_engine.ts`) e a voz neural Piper WASM (`it_IT-riccardo`, cache `it-voice-*`).
2. **Módulos isolados aditivos (UMD zero-deps):** cada nova capacidade do `english-autentico` entra como par `js/<modulo>.js` + `css/<modulo>.css` com API pública única em `window.<Modulo>`, compatível com browser clássico, Vite/ESM e testes Vitest.
3. **Design Apple Liquid Glass:** os novos CSS consomem variáveis do `css/italia.css` (`--cor-rosso`/`#9B2335`, `--cor-oro`/`#D4A843`, `--cor-marmore`, `--cor-pergaminho`, `--cor-inchiostro`, `--cor-pietra`) com superfícies translúcidas (`backdrop-filter: blur(...)`) e suporte completo a `body.dark-mode`.
4. **Chaves `localStorage`:** estritamente prefixadas com `it_*` (usando `SafeStorage` quando disponível com fallback para `localStorage`).
5. **Service Worker (`sw.js`):** cache bump por onda (`italiano-v164+`), mantendo preservação obrigatória de caches `!k.startsWith('it-voice-')`.

## Tabela das 5 Fronteiras (`it-v2-e1` — `HabitEngine` & FSRS-5)
| Fronteira | Decisão |
|---|---|
| **Leitura** | `AppState.estado.progresso`, `flashcardData`, `templosData`, `it_diario`, `it_perfil_lente`, `it_starter_mode`, `it_starter_day`. |
| **Tempo** | Datas locais (`YYYY-MM-DD`), clock skew protegido (`tDays = 0` se `lastReview > now`), FSRS-5 same-day (`0 < tDays < 1`). |
| **Estado** | Migrations estritamente aditivas em `it_progresso` (`perfil_lente`, `meta_minutos`, `ancora_habito`, `modo_primeiros_passos`, `primeiros_passos_dia`, `streak_shields`, `streak_broken_repairable`). |
| **Módulo** | `js/habit_engine.js` isolado; comunicação via `App.navegar`, `App.salvarProgresso`, `App.pronunciar`, `FSRS.retrievability`. |
| **Ciclo** | Inicialização idempotente no `App.init()` e re-render em `i18n:changed` e `AppTemplos.renderizarTemplos()`. |
