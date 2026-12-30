# Changelog — Italiano Autêntico PWA

Todas as mudanças notáveis deste projeto são documentadas neste arquivo.  
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

---

## [2.0.0] — 2026-12-30 (`it-v2.0.0`)

Sincronização completa das evoluções (`v2` + `v3` + `v4`) do `english-autentico` (`15c2d91`), integralmente adaptadas para o idioma italiano e preservando **100% do acervo italiano** (51 templos, 82 lições NMA, 200 diálogos, 100 canções, 200 imitações, 38 histórias), **Apple Liquid Glass**, **`SafeStorage`**, **`BroadcastChannel`/CRDT**, **TypeScript/Vite/Vitest** e voz neural **Piper WASM** (`it-voice-*`).

### Onda 1 (`it-v2-e1-fechada` — `7d83d62`)
- **Motor de Hábito (`js/habit_engine.js`, `css/habit_engine.css`):** Hero `"Hoje"` acima da dobra, `"⚡ Dia Corrido (2 min)"`, 3 lentes adaptativas (`iniciante`, `intermediario`, `avancado`), Escudo Anti-Avalanche, *Streak Repair* compassivo e card de Competência Real no Perfil.
- **Modo Primeiros Passos (14 dias sem jargão):** trilha guiada de 3 passos em italiano (`ciao/acqua/grazie`, etc.) com alternador livre 1-toque para Modo Completo.
- **Onboarding Comportamental (`B=MAP` + `Se–Então`):** 3 passos gravando lente, mínimo diário (`2/5/10 min`) e âncora de horário.
- **FSRS-5 (`js/flashcards.js`):** `sameDayStability` (`w[17..18]`) + `iniciarComPalavrasCustom` / `iniciarDiaCorrido` / `iniciarRevisaoPreSono`.
- **Navegação Mobile-First:** `#bottom-nav` com 5 abas ergonômicas (Apple Liquid Glass) + hub `#mobile-explore-sheet` (módulos completos) + aliases PT/IT/EN.
- **Correções de QA:** `js/production.js` como `type="module"`, placeholder `{a}/{b}` em `Tempio 1`, contraste de `#espelho-home-banner` em dark mode e contagem unificada `/51`.

### Onda 2 (`it-v2-e2-fechada` — `99c9a10`)
- **`EditorialCraft` (`js/editorial_craft.js`, `css/editorial_craft.css`):** `View Transitions API` (fallback síncrono + `prefers-reduced-motion`), Modo Foco Imersivo (`#focus-exit-bar` + `Escape`).
- **Gramática NMA (`js/grammar.js`):** `.nma-scrubber`, botão `🎯 Modo Foco` e conversor seguro de tabelas Markdown → `<table>` HTML (com escape XSS).
- **Ponte `i+1` & *Sentence Mining* (`js/storie.js`):** ordenação CEFR `A1→C2`, sinopse PT, tempo estimado (`⏱️ ~Xm`), filtro `🎯 Ideal i+1`, modal `🔑 5 Chaves` e `⛏️ Minar` em 1 toque.
- **Shadowing 2.0 & Fonética IT (`js/imitazione.js`):** botões `← Anterior` / `Próxima →` e 4 microdrills italianos para brasileiros (*Doppie*, `GL`/`GN`, `SC`/`CI`/`CHI`, `R` vibrante & vogais).
- **Preset Avançado SRS & Lembrete `.ics`:** `it_fsrs_adv` (`fastMode`, `intraDayAgain`, `dailyLimit`), `it_fsrs_revlog` e lembrete diário RFC 5545 (`.ics`) visível mesmo no iOS Safari sem `Notification` API.

### Onda 3 (`it-v2-e3-fechada` — `1b8251e`)
- **`SyncEngine` Local-First (`js/sync_engine.js`, `css/sync_engine.css`):** snapshot limpo (exclui segredos), `mergeStates()` determinístico/idempotente, código offline `IA3:...`, alerta iOS Safari e sync opt-in via GitHub Gist privado (`sessionStorage` padrão).
- **`ContentImporter` (`js/content_importer.js`, `css/content_importer.css`):** modal 3 abas 100% offline para Artigo/Texto, Legenda `.srt`/`.vtt` e Anki `.tsv`/`.txt` com limpeza HTML/cloze e sanitização XSS.
- **`ByokAI` Opcional (`js/byok_ai.js`, `css/byok_ai.css`):** desligado por padrão (`sessionStorage`), **8 cenários de Roleplay em italiano** com ramificações offline (`Aeroporto`, `Bar`, `Trattoria`, `Colloquio`, `Treno`, `Riunione`, `Boutique`, `Farmacia`) e Gerador `i+1`.

### Onda 4 (`it-v2-e4-fechada`)
- **`UIPrimitives` (`js/ui_primitives.js`, `css/ui_primitives.css`):** *Circular Progress*, *Annotation Text* / *Correction Diff* (integrado em `#quiz-feedback` no Modo Sem Rede), *Toggle Tooltip* com clamping de viewport e tokens `--ease-*`.
- **`AudioUI` (`js/audio_ui.js`, `css/audio_ui.css`):** *Voice Selector* pesquisável (`it-IT`, `it-CH` e **Piper Riccardo WASM Offline**), *Audio Player* compacto em pílula e Transcrição sincronizada em `Dialoghi` (desmonta limpo no modo prática e ao sair da aba).

### Service Worker & Segurança
- Cache atual: **`italiano-v168`** (preserva `it-voice-*` e CSP `'wasm-unsafe-eval'`).
- `connect-src` ampliada apenas com `generativelanguage.googleapis.com`, `api.openai.com` e `api.github.com` (sem wildcards).
- **Zero** novas dependências de runtime em `package.json`.
