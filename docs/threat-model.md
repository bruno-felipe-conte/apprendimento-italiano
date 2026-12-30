# Threat Model (STRIDE) — Italiano Autêntico v2

| Ameaça | Superfície | Mitigação |
|---|---|---|
| **Spoofing** | Código de transferência `IA3:...` / Gist privado (`it-v2-e3`) | Opt-in explícito; validação de schema/tipo no `mergeStates()`. |
| **Tampering** | Importação de artigos, `.srt`/`.vtt`, Anki `.tsv`, tabelas Markdown em `Grammatica` | Sanitização HTML/XSS na borda (`escapeHtml` / strip tags), proibido `eval` / `new Function`. |
| **Repudiation** | Logs locais de revisão SRS (`it_fsrs_revlog`) | Timestamps monotônicos locais, sem dados pessoais identificáveis. |
| **Information Disclosure** | Chave BYOK e token Gist (`it-v2-e3`) | Armazenamento em `sessionStorage` por padrão (`localStorage` apenas opt-in), exclusão obrigatória de backups JSON/códigos `IA3:...`/Gist, cabeçalhos HTTP (`x-goog-api-key` / `Authorization: Bearer`), CSP `connect-src` sem wildcards. |
| **Denial of Service** | `QuotaExceededError` em `localStorage`, avalanche de revisões FSRS | Uso de `SafeStorage` existente + `history.slice(-5)` + limite anti-avalanche em `HabitEngine`. |
| **Elevation of Privilege** | Bypass de CSP ou quebra do worker neural Piper WASM | CSP mantém `'wasm-unsafe-eval'` e `worker-src 'self' blob:` apenas para os hosts já autorizados (`huggingface.co`), sem wildcards. |
