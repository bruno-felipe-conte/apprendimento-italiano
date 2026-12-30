# 04 — Registro PDCA — Italiano Autêntico v2

## Ciclo `/auto-process` — Sincronização com `english-autentico` (`15c2d91`)

- **Início:** `2026-12-30 09:00 (-03:00)`
- **Modo:** `/auto-process recomendadas` (`Q1:a, Q2:a, Q3:a, Q4:a, Q5:b`)
- **Base de partida:** `main` em `b2ec7e6` (Apple Liquid Glass redesign, 0 tags)
- **Referência:** `/mnt/c/Users/bruno/Documents/english-autentico` em `15c2d91` (`v4-e2`)
- **Etapa inicial:** `it-v2-e1` (Fundação PDCA, Mobile-First 5 abas, `HabitEngine`, Primeiros Passos & FSRS-5)
- **Portões ativos:** zero `git push`, zero deploy em `gh-pages`, zero comandos destrutivos.

### Fechamento Etapa `it-v2-e1` (`/check` + `/act` → tag `it-v2-e1-fechada`)

| Item | Status | Evidência |
|---|---|---|
| Sintaxe JS (`node --check js/**/*.js`) & Scan | ✅ | `ALL IT JS SYNTAX OK`, `SECURITY SCAN CLEAN` |
| Suíte `npm test` (Vitest) | ✅ | `32/32` arquivos, `517/517` testes aprovados (após fixes: `it_v2_e1_habit_fsrs.test.js` `6/6` + `production_validator.test.ts` `27/27`) |
| TypeScript (`npm run typecheck`) | ✅ | `0` erros |
| `npm run fsrs:validate` | ✅ | `3/3` aprovados (`0` falhas) |
| QA ao vivo (`http://localhost:8093/?cb=165`, Desktop `1280×800` e Mobile `390×844`, claro e escuro) | ✅ | Onboarding 3 passos (`B=MAP` + `Se–Então`), Primeiros Passos (`ciao/acqua/grazie` → `Dia 1 concluído!`, `0` jargões), `⚡ Dia Corrido (2 min)` (`1/5`, `ciao`), Perfil Competência Real (`1 / 51`), `#bottom-nav` 5 abas sem overlap (`6px` folga), `#mobile-explore-sheet` 9 módulos, `Tempio 1: 0/113 palavras dominadas`, `#espelho-home-banner` legível no dark mode, `0` console errors, `0` HTTP `>= 400`, `0` overflow horizontal |
| Service Worker | ✅ | `sw.js` `italiano-v165` (preserva `it-voice-*` e CSP `'wasm-unsafe-eval'`) |

**5 Porquês (4 achados detectados e corrigidos no QA ao vivo de `it-v2-e1`):**
1. **`iniciarComPalavrasCustom is not a function`:** o `js/flashcards.js` italiano não possuía esse helper do app inglês. Adicionado antes de `iniciarDiaCorrido()` e revalidado (`1/5`, `ciao`).
2. **`SyntaxError: Unexpected token 'export'` em `js/production.js`:** `index.html` carregava `js/production.js` sem `type="module"`. Alterado para `<script type="module" src="js/production.js?v=165">` preservando imports ESM do Vitest.
3. **`{a}/{b} palavras dominadas` literal em `Tempio 1`:** `js/core/templos.js` substituía `{dom}`/`{tot}`, mas `data/locales/pt-BR.json` usa `{a}`/`{b}`. Corrigido para substituir `{a}` e `{b}` (mantendo `{dom}`/`{tot}` como fallback).
4. **Contraste de `#espelho-home-banner` no modo escuro:** faltava regra `body.dark-mode .espelho-banner-card` em `css/italia.css`. Adicionado gradiente escuro translúcido com tipografia clara.

**Rollback:** `git revert --no-commit it-v2-e1-fechada~1..it-v2-e1-fechada` + bump de `CACHE` em `sw.js`.

### Fechamento Etapa `it-v2-e2` (`/check` + `/act` → tag `it-v2-e2-fechada`)

| Item | Status | Evidência |
|---|---|---|
| Sintaxe JS (`node --check js/**/*.js`) & Scan | ✅ | `ALL IT JS SYNTAX OK`, `SECURITY SCAN CLEAN` |
| Suíte `npm test` (Vitest) | ✅ | `33/33` arquivos, `523/523` testes aprovados (após expor `window.Notificacoes` — `it_v2_e2_active_editorial.test.js` `6/6`) |
| TypeScript (`npm run typecheck`) | ✅ | `0` erros |
| `npm run fsrs:validate` | ✅ | `3/3` aprovados (`0` falhas) |
| QA ao vivo (`http://localhost:8094/?cb=166`, Desktop `1280×800` e Mobile `390×844`, claro e escuro) | ✅ | `#storie` (`38` cards com `🎯 Ideal i+1`, `⏱️ ~Xm`, `🔑 5 Chaves` → 5 palavras reais, leitor com `⛏️ Minar` e `🎯`), `#imitazione` (`← Anterior`/`Próxima →`, 4 microdrills italianos), `#grammatica` (`.nma-scrubber`, `Modo Foco`, `tableCount = 1`, `0` `|---|`), `#flashcard` (`#fc-adv-details` com 3 controles), `#profilo` (botão `.ics`), `0` console errors, `0` HTTP `>= 400`, `0` overflow horizontal |
| Service Worker | ✅ | `sw.js` `italiano-v166` |

**5 Porquês (1 falha no 1º `npm test` da Onda 2):**
`js/notificacoes.js` declarava `const Notificacoes = {...}` sem anexar em `window`/`globalThis`/`module.exports`, causando `TypeError` no sandbox `vm`. Adicionadas exportações globais seguras; `6/6` aprovados em seguida.

**Rollback:** `git revert --no-commit it-v2-e2-fechada~1..it-v2-e2-fechada` + bump de `CACHE` em `sw.js`.

### Fechamento Etapa `it-v2-e3` (`/check` + `/act` → tag `it-v2-e3-fechada`)

| Item | Status | Evidência |
|---|---|---|
| Sintaxe JS (`node --check js/**/*.js`) & Scan | ✅ | `ALL IT JS SYNTAX OK`, `SECURITY SCAN CLEAN` |
| Testes `it_v2_e3_sync_import_byok.test.js` + `security.test.js` | ✅ | `4/4` + `7/7` aprovados (`0` falhas) |
| TypeScript (`npm run typecheck`) | ✅ | `0` erros |
| `npm run fsrs:validate` | ✅ | `3/3` aprovados (`0` falhas) |
| QA ao vivo (`http://localhost:8096/?cb=167`, Desktop `1280×800` e Mobile `390×844`, claro e escuro) | ✅ | `#sync-profile-card` (`IA3:...` gerado e mesclado), `#byok-profile-card` (offline, `type="password"`, persistência desmarcada), Roleplay **8 cenários italianos** (`Al Bar Italiano` ramificou sobre `cappuccino` + selo offline honesto, fecha com `Escape`), Gerador `i+1` (5 chips + prompt JSON), `ContentImporter` (3 abas, prévia artigo e Anki `1 card(s) pronto(s)`), `0` console errors, `0` HTTP `>= 400`, `0` overflow horizontal |
| Service Worker & CSP | ✅ | `sw.js` `italiano-v167`, CSP preserva `'wasm-unsafe-eval'` e adiciona apenas `generativelanguage.googleapis.com`, `api.openai.com`, `api.github.com` |

**Rollback:** `git revert --no-commit it-v2-e3-fechada~1..it-v2-e3-fechada` + bump de `CACHE` em `sw.js`.

### Fechamento Etapa `it-v2-e4` (`/check` + `/act` → tag `it-v2-e4-fechada`)

| Item | Status | Evidência |
|---|---|---|
| Sintaxe JS (`node --check js/**/*.js`) & Scan | ✅ | `ALL IT JS SYNTAX OK`, `SECURITY SCAN CLEAN` |
| Suíte `npm test` (Vitest completa — 35 arquivos) | ✅ | `530/530` testes aprovados após relaxar regex de `CACHE` nas suítes `e2`/`e3` (`19/19` nas 4 ondas) |
| TypeScript (`npm run typecheck`) | ✅ | `0` erros |
| `npm run fsrs:validate` | ✅ | `3/3` aprovados (`0` falhas) |
| QA ao vivo (`http://localhost:8097/?cb=168`, Desktop `1280×800` e Mobile `390×844`, claro e escuro) | ✅ | `#ui-voice-selector-modal` (`Piper Riccardo WASM`, filtros `Todas/IT/Neural/CH`, busca `"riccardo"`, fecha com `Escape`), `#dialoghi` (`200` diálogos, `#dial-audio-player` `1/6` → turno 2 `data-active="true"` + `aria-current="step"`, desmonta em `✍️` e volta limpo), `#quiz` Modo Sem Rede (`.ui-annot-diff` + `2` SVGs `.ui-annot-svg`), `0` console errors, `0` HTTP `>= 400`, `0` overflow horizontal |
| Service Worker | ✅ | `sw.js` `italiano-v168` (preserva `it-voice-*` e `'wasm-unsafe-eval'`) |

### Pré-Voo `/release` Local (`it-v2.0.0` — SEM `git push`)

- **Tags locais:** `it-v2-e1-fechada` (`7d83d62`) · `it-v2-e2-fechada` (`99c9a10`) · `it-v2-e3-fechada` (`1b8251e`) · `it-v2-e4-fechada` · `it-v2.0.0`
- **Publicação remota:** 🔒 **Pausada** (portão de segurança `/auto-process`: aguardando confirmação explícita do usuário para `git push` em `origin main` e `origin gh-pages`).
- **Rollback:** `git revert --no-commit b2ec7e6..HEAD` + bump de `CACHE` em `sw.js`.

### Fechamento `/release` v2.0.0 (Produção Verificada)

| Item | Status | Evidência |
|---|---|---|
| Branches & tags remotas (`origin`) | ✅ | `origin/main`, `origin/gh-pages` e 5 tags (`it-v2-e1-fechada`..`it-v2-e4-fechada`, `it-v2.0.0`) confirmadas em `ad0f060` |
| Smoke test em produção (`https://bruno-felipe-conte.github.io/apprendimento-italiano/?cb=200`) | ✅ | `4/4` blocos `PASS` em Desktop `1280×800` e Mobile `390×844` (claro e escuro) |
| Service Worker & Assets em produção | ✅ | `sw.js` `italiano-v168` (`HTTP 200`); todos os 9 novos assets (`css/habit_engine.css`, `js/habit_engine.js`, `css/editorial_craft.css`, `js/editorial_craft.js`, `js/sync_engine.js`, `js/content_importer.js`, `js/byok_ai.js`, `js/ui_primitives.js`, `js/audio_ui.js`) retornaram `HTTP 200` |
| Fluxos das 4 ondas em produção | ✅ | Hero `"Hoje"` + Primeiros Passos (`0` jargões) + `⚡ Dia Corrido` (`1/5`, `ciao`); `#storie` (`38`×`🔑 5 Chaves`, `🎯 Ideal i+1`, `📥 Importar`, `✨ Gerador i+1`); `#imitazione` (4 microdrills IT); `#grammatica` (`.nma-scrubber` + `🎯 Modo Foco`); `#dialoghi` (`#dial-audio-player` `1/6`); `#quiz` (`#quiz-feedback`); `#profilo` (`1/51`, Competência Real, `IA3:...`, BYOK offline, `.ics`, Vozes IT/Neural); `#bottom-nav` 5 abas (`0` overlap) + `#mobile-explore-sheet` 10 módulos |
| Console, Rede & Overflow | ✅ | `0` console errors · `0` HTTP `>= 400` · `0` overflow horizontal (`htmlW = bodyW = 384px ≤ 390px` em `templi` e `#profilo` dark) |
| Alinhamento SemVer (`package.json` / `package-lock.json`) | ✅ | `1.0.0 → 2.0.0` (commit local de metadados/docs, sem `git push` automático) |
