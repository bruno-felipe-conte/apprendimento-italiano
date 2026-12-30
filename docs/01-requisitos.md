# 01 — Requisitos e Matriz de Rastreabilidade — Italiano Autêntico v2

**Status:** Aprovado via `/auto-process recomendadas` em `2026-12-30`  
**Origem:** Portabilidade das evoluções `v2` + `v3` + `v4` do `english-autentico` (`15c2d91`) para o `apprendimento-italiano` (`b2ec7e6`), preservando 100% do acervo, arquitetura TS/Vite/Vitest, voz neural Piper WASM e redesign Apple Liquid Glass.

## Decisões Confirmadas (`Q1..Q5`)
- **Q1 (`a`):** Portar todas as evoluções aplicáveis (`v2` + `v3` + `v4`) em 4 ondas PDCA (`it-v2-e1` .. `it-v2-e4`).
- **Q2 (`a`):** Preservar identidade italiana (`#9B2335`, ouro `#D4A843`) e Apple Liquid Glass (`b2ec7e6`), harmonizando os novos módulos via CSS aditivo.
- **Q3 (`a`):** Instalar `node_modules` localmente (`npm install`) e validar com `vitest run`, `tsc --noEmit`, `fsrs:validate` e QA visual ao vivo.
- **Q4 (`a`):** Trabalhar localmente na branch `main` com commits e tags por onda (`it-v2-e1-fechada`..`it-v2-e4-fechada`); **zero `git push` / deploy em produção** sem aprovação final no `/release`.
- **Q5 (`b`):** Condução via `/auto-process` contínuo com portões de segurança preservados.

## Fora de Escopo (por design)
- `Phrasal Verbs` (específico do idioma inglês; não portado).
- Remoção ou substituição do design Apple Liquid Glass, da voz neural Piper WASM (`it-voice-*`), de `SafeStorage`, ou dos módulos TypeScript existentes (`plugins.ts`, `sync.ts`, `analytics.ts`, `collaboration.ts`).

## Requisitos Funcionais (`RF`)

| ID | Descrição | Onda | Teste | Status |
|---|---|---|---|---|
| `RF-01` | Motor de hábito `HabitEngine` (`js/habit_engine.js`) com Hero `"Hoje"` acima da dobra, CTA único por lente e botão `"⚡ Dia Corrido (2 min)"`. | `it-v2-e1` | `tests/it_v2_e1_habit_fsrs.test.js` + QA ao vivo | ✅ Concluído |
| `RF-02` | 3 lentes adaptativas (`iniciante`, `intermediario`, `avancado`) sem bloquear módulos, persistidas em `it_perfil_lente`. | `it-v2-e1` | `tests/it_v2_e1_habit_fsrs.test.js` + QA ao vivo | ✅ Concluído |
| `RF-03` | Modo Primeiros Passos (14 dias sem jargão) com trilha guiada de 3 passos em italiano (`ciao/acqua/grazie`, etc.) e alternador 1-toque para Modo Completo. | `it-v2-e1` | `tests/it_v2_e1_habit_fsrs.test.js` + QA ao vivo | ✅ Concluído |
| `RF-04` | Onboarding comportamental 3 passos (`B=MAP` + mínimo diário + plano `Se–Então`) gravando em `HabitEngine`. | `it-v2-e1` | `tests/it_v2_e1_habit_fsrs.test.js` + QA ao vivo | ✅ Concluído |
| `RF-05` | Evolução `FSRS-4.5 → FSRS-5` (`sameDayStability`), Escudo Anti-Avalanche e *Streak Repair* compassivo. | `it-v2-e1` | `tests/it_v2_e1_habit_fsrs.test.js` + `fsrs:validate` | ✅ Concluído |
| `RF-06` | Barra inferior mobile ergonômica de 5 abas (estilo Apple Liquid Glass) + hub `#mobile-explore-sheet` (9 módulos) + aliases PT/IT. | `it-v2-e1` | `tests/it_v2_e1_habit_fsrs.test.js` + QA ao vivo | ✅ Concluído |
| `RF-07` | Card de Competência Real no Perfil e contagem unificada de `51` templos. | `it-v2-e1` | `tests/it_v2_e1_habit_fsrs.test.js` + QA ao vivo | ✅ Concluído |
| `RF-08` | Ponte `i+1` (Laufer 95%) em `Storie`: ordenação CEFR, sinopse PT, tempo estimado, filtro `Ideal i+1` e modal `🔑 5 Chaves`. | `it-v2-e2` | `tests/it_v2_e2_active_editorial.test.js` + QA ao vivo | ✅ Concluído |
| `RF-09` | *Sentence Mining* em 1 toque de `Storie`/`Dialoghi` para `Flashcards` (`_mined: true`). | `it-v2-e2` | `tests/it_v2_e2_active_editorial.test.js` + QA ao vivo | ✅ Concluído |
| `RF-10` | Shadowing 2.0 em `Imitazione` (Anterior/Próxima, feedback não-punitivo) + 4 Microdrills Fonéticos italianos para brasileiros (*doppie*, `gl`/`gn`, `sc`, vogais abertas/fechadas). | `it-v2-e2` | `tests/it_v2_e2_active_editorial.test.js` + QA ao vivo | ✅ Concluído |
| `RF-11` | `EditorialCraft`: `View Transitions API` (fallback + `prefers-reduced-motion`), Modo Foco Imersivo, NMA *step scrubber* e renderizador seguro de tabelas Markdown → `<table>`. | `it-v2-e2` | `tests/it_v2_e2_active_editorial.test.js` + QA ao vivo | ✅ Concluído |
| `RF-12` | Preset Avançado SRS (`fastMode`, limite diário, repetição intra-sessão `.push()`, `it_fsrs_revlog`), correção do espaço vazio pós-sessão em Flashcards e lembrete `.ics` (RFC 5545). | `it-v2-e2` | `tests/it_v2_e2_active_editorial.test.js` + QA ao vivo | ✅ Concluído |
| `RF-13` | `SyncEngine` local-first opt-in (`mergeStates()` idempotente, código offline `IA3:...`, Gist privado e alerta iOS Safari) sem quebrar `SafeStorage` nem `BroadcastChannel`. | `it-v2-e3` | `tests/it_v2_e3_sync_import_byok.test.js` + QA ao vivo | ✅ Concluído |
| `RF-14` | `ContentImporter` direto com 3 abas: Artigo/Texto, Legenda `.srt`/`.vtt` e Anki `.tsv`/`.txt` com preview `i+1` e sanitização XSS. | `it-v2-e3` | `tests/it_v2_e3_sync_import_byok.test.js` + QA ao vivo | ✅ Concluído |
| `RF-15` | `ByokAI` opcional (desligado por padrão, chave em `sessionStorage`) com 8 cenários ramificados de Roleplay em italiano + Gerador `i+1` com fallback 100% offline. | `it-v2-e3` | `tests/it_v2_e3_sync_import_byok.test.js` + QA ao vivo | ✅ Concluído |
| `RF-16` | `UIPrimitives` (*Circular Progress*, *Annotation Text* / *Correction Diff*, *Toggle Tooltip*, `--ease-*`) + correção `#quiz-feedback` no Modo Sem Rede. | `it-v2-e4` | `tests/it_v2_e4_ui_audio.test.js` + QA ao vivo | ✅ Concluído |
| `RF-17` | `AudioUI` (*Voice Selector* pesquisável para vozes italianas `it-IT` + voz neural Piper Riccardo, *Audio Player* compacto em pílula e Transcrição sincronizada em `Dialoghi`). | `it-v2-e4` | `tests/it_v2_e4_ui_audio.test.js` + QA ao vivo | ✅ Concluído |

## Requisitos Não-Funcionais (`RNF`)

| ID | Descrição | Onda | Teste | Status |
|---|---|---|---|---|
| `RNF-01` | Offline-first PWA: paridade `index.html` ↔ `sw.js`, preservação do cache `it-voice-*` e da CSP (`'wasm-unsafe-eval'`). | Todas | `tests/it_v2_e1_habit_fsrs.test.js` | ✅ Verificado (`it-v2-e1`) |
| `RNF-02` | Preservação integral dos dados/chaves `it_*`, `SafeStorage` e sincronização multi-aba `BroadcastChannel`. | Todas | Suíte existente + novos | ✅ Verificado (`it-v2-e1`) |
| `RNF-03` | Segurança por padrão: sanitização XSS em toda entrada/import/tabela, segredos BYOK/Gist fora de backups e logs, `sessionStorage` padrão. | `it-v2-e2` / `it-v2-e3` | `tests/security.test.js` + `it_v2_e3_sync_import_byok.test.js` | ✅ Verificado (`it-v2-e3`) |
| `RNF-04` | Responsividade `360px–1440px`, `100dvh` com fallback, zero overflow horizontal e contraste WCAG 2.2 AA (claro/escuro). | Todas | QA visual ao vivo (Ondas 1–4) | ✅ Verificado |
| `RNF-05` | Zero novas dependências de runtime em `package.json`. | Todas | Auditoria `package.json` | ✅ Verificado |
