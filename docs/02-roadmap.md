# 02 — Roadmap em Ondas — Italiano Autêntico v2

**Convenção de tags:** `it-v2-e1-fechada` .. `it-v2-e4-fechada` *(commits locais na branch `main`, sem `git push` até `/release`)*.

| Onda | Nome | Requisitos | Tag de Fechamento |
|---|---|---|---|
| **it-v2-e1** | Fundação PDCA, Mobile-First 5 abas, `HabitEngine`, Primeiros Passos & FSRS-5 | `RF-01..RF-07`, `RNF-01`, `RNF-02`, `RNF-04`, `RNF-05` | `it-v2-e1-fechada` *(atual)* |
| **it-v2-e2** | Ponte `i+1` (`Storie`), *Sentence Mining*, Shadowing 2.0 + Fonética IT, `EditorialCraft`, SRS Avançado & `.ics` | `RF-08..RF-12`, `RNF-03`, `RNF-04` | `it-v2-e2-fechada` |
| **it-v2-e3** | `SyncEngine` Local-First (`IA3:...`), `ContentImporter` & `ByokAI` (8 Roleplays IT + Gerador `i+1`) | `RF-13..RF-15`, `RNF-03` | `it-v2-e3-fechada` |
| **it-v2-e4** | `UIPrimitives` (`CircularProgress`, `AnnotationText`, `ToggleTooltip`, `#quiz-feedback`) & `AudioUI` (Vozes `it-IT`/Piper + Player + Transcrição `Dialoghi`) | `RF-16`, `RF-17`, `RNF-04` | `it-v2-e4-fechada` |

## Contratos entre Ondas
- **`it-v2-e1` → `it-v2-e2`:**
  - `window.HabitEngine` exposto com `getLens`, `setLens`, `isStarterMode`, `setStarterMode`, `setHabitPlan`, `avaliarStreakCompassivo`, `classificarFilaAntiAvalanche`, `calcularCompetenciaReal`, `renderCompetenciaCard`, `renderTodayHero`, `iniciarDiaCorrido`, `iniciarSessaoHoje`, `iniciarSessaoPrimeirosPassos`.
  - `FSRS.sameDayStability(s, rating)` disponível em `js/flashcards.js`.
  - `#bottom-nav` com 5 abas + `#mobile-explore-sheet` com 9 módulos; `App.toggleExploreHub()` / `App.fecharExploreHub()`.
  - `docs/01-requisitos.md` e `docs/04-registro-pdca.md` atualizados.
- **Slots previstos:**
  - `it-v2-e2`: slot `#storie-container` (`i+1` + `🔑 5 Chaves`), `#imitazione-container` (Shadowing 2.0 + microdrills IT), `#grammatica-container` (scrubber + tabelas HTML), `Notificacoes.baixarLembreteICS`.
  - `it-v2-e3`: slot `#profilo-container` (`#sync-profile-card` e `#byok-profile-card`), `#mobile-explore-sheet` (atalho Roleplay), `#storie-container` / `#flashcard` (`ContentImporter`).
  - `it-v2-e4`: slot `#profilo-container` (`AudioUI.VoiceSelector`), `#dialoghi-container` (`AudioUI.DialoguePlayer`), `#quiz-feedback` (`UIPrimitives.renderCorrectionDiff`).
