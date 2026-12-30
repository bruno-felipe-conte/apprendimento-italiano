# 05 — Registro de Buracos — Italiano Autêntico v2

| ID | Descrição | Severidade | Dono | Etapa-Alvo | Status |
|---|---|---|---|---|---|
| `B-01` | `driver.js` via CDN sem atributo `integrity` (SRI) — legado pré-existente. | Baixa | Eng | Backlog segurança | Aberto (não-bloqueante) |
| `B-02` | Contagem hardcoded de templos (`/ 50` em `profilo.js` e `/10` em `index.html`) divergente dos 51 arquivos `data/templo-*.json`. | Média | Eng | `it-v2-e1` | ✅ Fechado (`it-v2-e1`) |
| `B-03` | Modal legado `🩺 Diagnóstico & Saúde PWA` exibe string estática `v136` e baixo contraste em `body.dark-mode`. | Baixa | Eng | Backlog UI | Aberto (não-bloqueante) |
