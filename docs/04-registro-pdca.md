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
