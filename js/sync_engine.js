// =============================================================================
// js/sync_engine.js — Sync Local-First Opt-In com Merge Determinístico (it-v2-e3)
// API pública única: window.SyncEngine (UMD / CommonJS)
// Segredos (it_byok_key, it_byok_config, it_sync_token) NUNCA entram no snapshot!
// =============================================================================

const SyncEngine = {
  CONFIG_KEY: 'it_sync_config',
  TOKEN_KEY: 'it_sync_token',
  LAST_SYNC_KEY: 'it_sync_last_at',
  GIST_FILENAME: 'italiano-autentico-backup.json',
  FORBIDDEN_KEYS: new Set(['it_byok_key', 'it_byok_config', 'it_sync_token']),

  _ls() {
    try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (_) { return null; }
  },
  _ss() {
    try { return typeof sessionStorage !== 'undefined' ? sessionStorage : null; } catch (_) { return null; }
  },
  _parseJSON(raw, fallback) {
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (_) { return fallback; }
  },
  _esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  // ── 1. Snapshot limpo (sem chaves/tokens) ─────────────────
  collectSnapshot() {
    const ls = this._ls();
    if (!ls) return { versao: 4, data: new Date().toISOString(), progresso: {}, flashcards: {}, diario: {} };

    const get = (k, fb = null) => (this.FORBIDDEN_KEYS.has(k) ? fb : ls.getItem(k));
    return {
      versao: 4,
      data: new Date().toISOString(),
      progresso: this._parseJSON(get('it_progresso'), {}),
      flashcards: this._parseJSON(get('it_flashcards'), {}),
      diario: this._parseJSON(get('it_diario'), {}),
      quiz_historico: this._parseJSON(get('it_quiz_historico'), []),
      storie_lidas: this._parseJSON(get('it_storie_lidas'), []),
      canzoni_custom: this._parseJSON(get('it_canzoni_custom'), []),
      dialoghi_custom: this._parseJSON(get('it_dialoghi_custom'), []),
      storie_custom: this._parseJSON(get('it_storie_custom'), []),
      imitazioni_custom: this._parseJSON(get('it_imitazioni_custom'), []),
      vocab_custom: this._parseJSON(get('it_vocab_custom'), []),
      onboarding: get('it_onboarding_done'),
      tema: get('it_tema'),
      idioma: get('it_idioma') || 'pt',
      audio_speed: get('it_audio_speed') || '0.85'
    };
  },

  // ── 2. Merge determinístico e idempotente ─────────────────
  _unionPrimitives(a, b) {
    const arrA = Array.isArray(a) ? a : [];
    const arrB = Array.isArray(b) ? b : [];
    return [...new Set([...arrA, ...arrB])];
  },

  _unionById(a, b) {
    const out = [];
    const seen = new Set();
    for (const item of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
      if (!item || typeof item !== 'object') continue;
      const key = item.id != null ? String(item.id) : JSON.stringify(item);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  },

  _mergeCard(a, b) {
    if (!a) return b;
    if (!b) return a;
    const tA = Number(a.lastReview || 0);
    const tB = Number(b.lastReview || 0);
    const winner = tB > tA ? b : (tA > tB ? a : ((Number(b.reps || 0) > Number(a.reps || 0)) ? b : a));
    const histMap = new Map();
    for (const h of [...(Array.isArray(a.history) ? a.history : []), ...(Array.isArray(b.history) ? b.history : [])]) {
      if (h && h.timestamp != null) histMap.set(String(h.timestamp), h);
    }
    const mergedHistory = [...histMap.values()]
      .sort((x, y) => Number(x.timestamp || 0) - Number(y.timestamp || 0))
      .slice(-5);
    return Object.assign({}, winner, { history: mergedHistory });
  },

  mergeStates(localSnap, remoteSnap) {
    const a = localSnap && typeof localSnap === 'object' ? localSnap : {};
    const b = remoteSnap && typeof remoteSnap === 'object' ? remoteSnap : {};

    const pA = a.progresso && typeof a.progresso === 'object' ? a.progresso : {};
    const pB = b.progresso && typeof b.progresso === 'object' ? b.progresso : {};
    const lastA = Number(pA.ultimo_estudo || 0);
    const lastB = Number(pB.ultimo_estudo || 0);
    const newerP = lastB >= lastA ? pB : pA;
    const olderStart = [pA.data_inicio, pB.data_inicio].filter(x => Number.isFinite(Number(x)) && Number(x) > 0);
    const progresso = Object.assign({}, pA, pB, newerP, {
      xp: Math.max(Number(pA.xp || 0), Number(pB.xp || 0)),
      nivel: Math.max(Number(pA.nivel || 1), Number(pB.nivel || 1)),
      streak: Math.max(Number(pA.streak || 0), Number(pB.streak || 0)),
      ultimo_estudo: Math.max(lastA, lastB) || undefined,
      data_inicio: olderStart.length ? Math.min(...olderStart.map(Number)) : (pA.data_inicio || pB.data_inicio),
      templos_desbloqueados: this._unionPrimitives(pA.templos_desbloqueados, pB.templos_desbloqueados),
      templos_concluidos: this._unionPrimitives(pA.templos_concluidos, pB.templos_concluidos),
      grammatica_completadas: this._unionPrimitives(pA.grammatica_completadas, pB.grammatica_completadas),
      conquistas: this._unionPrimitives(pA.conquistas, pB.conquistas),
      favoritos: this._unionPrimitives(pA.favoritos, pB.favoritos)
    });

    const fcA = a.flashcards && typeof a.flashcards === 'object' ? a.flashcards : {};
    const fcB = b.flashcards && typeof b.flashcards === 'object' ? b.flashcards : {};
    const flashcards = {};
    for (const id of new Set([...Object.keys(fcA), ...Object.keys(fcB)])) {
      flashcards[id] = this._mergeCard(fcA[id], fcB[id]);
    }

    const dA = a.diario && typeof a.diario === 'object' ? a.diario : {};
    const dB = b.diario && typeof b.diario === 'object' ? b.diario : {};
    const diario = {};
    for (const day of new Set([...Object.keys(dA), ...Object.keys(dB)])) {
      const eA = typeof dA[day] === 'number' ? { cards: dA[day], xp: 0 } : (dA[day] || { cards: 0, xp: 0 });
      const eB = typeof dB[day] === 'number' ? { cards: dB[day], xp: 0 } : (dB[day] || { cards: 0, xp: 0 });
      diario[day] = {
        cards: Math.max(Number(eA.cards || 0), Number(eB.cards || 0)),
        xp: Math.max(Number(eA.xp || 0), Number(eB.xp || 0))
      };
    }

    return {
      versao: 4,
      data: new Date().toISOString(),
      progresso,
      flashcards,
      diario,
      quiz_historico: this._unionById(a.quiz_historico, b.quiz_historico),
      storie_lidas: this._unionPrimitives(a.storie_lidas, b.storie_lidas),
      canzoni_custom: this._unionById(a.canzoni_custom, b.canzoni_custom),
      dialoghi_custom: this._unionById(a.dialoghi_custom, b.dialoghi_custom),
      storie_custom: this._unionById(a.storie_custom, b.storie_custom),
      imitazioni_custom: this._unionById(a.imitazioni_custom, b.imitazioni_custom),
      vocab_custom: this._unionById(a.vocab_custom, b.vocab_custom),
      onboarding: a.onboarding || b.onboarding || null,
      tema: a.tema || b.tema || null,
      idioma: a.idioma || b.idioma || 'pt',
      audio_speed: a.audio_speed || b.audio_speed || '0.85'
    };
  },

  applyMergedSnapshot(merged) {
    const ls = this._ls();
    if (!ls || !merged || typeof merged !== 'object') return false;
    try {
      if (merged.progresso) ls.setItem('it_progresso', JSON.stringify(merged.progresso));
      if (merged.flashcards) ls.setItem('it_flashcards', JSON.stringify(merged.flashcards));
      if (merged.diario) ls.setItem('it_diario', JSON.stringify(merged.diario));
      if (merged.quiz_historico) ls.setItem('it_quiz_historico', JSON.stringify(merged.quiz_historico));
      if (merged.storie_lidas) ls.setItem('it_storie_lidas', JSON.stringify(merged.storie_lidas));
      if (merged.canzoni_custom) ls.setItem('it_canzoni_custom', JSON.stringify(merged.canzoni_custom));
      if (merged.dialoghi_custom) ls.setItem('it_dialoghi_custom', JSON.stringify(merged.dialoghi_custom));
      if (merged.storie_custom) ls.setItem('it_storie_custom', JSON.stringify(merged.storie_custom));
      if (merged.imitazioni_custom) ls.setItem('it_imitazioni_custom', JSON.stringify(merged.imitazioni_custom));
      if (merged.vocab_custom) ls.setItem('it_vocab_custom', JSON.stringify(merged.vocab_custom));
      if (merged.onboarding) ls.setItem('it_onboarding_done', String(merged.onboarding));
      ls.setItem(this.LAST_SYNC_KEY, new Date().toISOString());
      return true;
    } catch (_) {
      return false;
    }
  },

  // ── 3. Código de Transferência Rápida IA3:... (100% offline) ──
  _utf8ToB64(str) {
    if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64');
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin);
  },

  _b64ToUtf8(b64) {
    if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  },

  encodeTransferCode(snap) {
    const clean = snap || this.collectSnapshot();
    return `IA3:${this._utf8ToB64(JSON.stringify(clean))}`;
  },

  decodeTransferCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith('IA3:')) return null;
    try {
      const remote = JSON.parse(this._b64ToUtf8(trimmed.slice(4)));
      return (remote && typeof remote === 'object' && remote.progresso) ? remote : null;
    } catch (_) {
      return null;
    }
  },

  importTransferCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith('IA3:')) {
      return { ok: false, error: 'Código inválido (deve começar com IA3:).' };
    }
    const remote = this.decodeTransferCode(trimmed);
    if (!remote) return { ok: false, error: 'Não foi possível ler este código.' };
    const merged = this.mergeStates(this.collectSnapshot(), remote);
    this.applyMergedSnapshot(merged);
    if (typeof App !== 'undefined' && App.estado) {
      App.estado.progresso = merged.progresso;
      App.estado.flashcardData = merged.flashcards;
      if (typeof App.atualizarStats === 'function') App.atualizarStats();
    }
    return {
      ok: true,
      merged,
      cardsCount: Object.keys(merged.flashcards || {}).length,
      xp: merged.progresso.xp || 0
    };
  },

  // ── 4. GitHub Gist Privado (Opt-In, zero backend próprio) ─
  getGistConfig() {
    const ls = this._ls();
    const cfg = ls ? this._parseJSON(ls.getItem(this.CONFIG_KEY), {}) : {};
    return {
      gistId: String(cfg.gistId || '').trim(),
      persistToken: cfg.persistToken === true
    };
  },

  getToken() {
    const ss = this._ss();
    const ls = this._ls();
    try {
      return (ss && ss.getItem(this.TOKEN_KEY)) || (ls && ls.getItem(this.TOKEN_KEY)) || '';
    } catch (_) {
      return '';
    }
  },

  saveGistConfig({ gistId, token, persistToken } = {}) {
    const ls = this._ls();
    const ss = this._ss();
    const cleanId = String(gistId || '').trim();
    const shouldPersist = persistToken === true;
    const effToken = (typeof token === 'string' && token.trim()) ? token.trim() : this.getToken();

    if (ls) {
      try { ls.setItem(this.CONFIG_KEY, JSON.stringify({ gistId: cleanId, persistToken: shouldPersist })); } catch (_) {}
    }
    if (ss) { try { ss.removeItem(this.TOKEN_KEY); } catch (_) {} }
    if (ls) { try { ls.removeItem(this.TOKEN_KEY); } catch (_) {} }
    if (effToken) {
      const target = shouldPersist ? ls : ss;
      if (target) { try { target.setItem(this.TOKEN_KEY, effToken); } catch (_) {} }
    }
    return { gistId: cleanId, persistToken: shouldPersist, hasToken: Boolean(effToken) };
  },

  clearGistConfig() {
    const ls = this._ls();
    const ss = this._ss();
    if (ss) { try { ss.removeItem(this.TOKEN_KEY); } catch (_) {} }
    if (ls) {
      try {
        ls.removeItem(this.TOKEN_KEY);
        ls.removeItem(this.CONFIG_KEY);
      } catch (_) {}
    }
    return true;
  },

  async syncWithGist(opts = {}) {
    const token = this.getToken();
    if (!token) return { ok: false, reason: 'no_token' };
    const fetchFn = opts.fetchFn || (typeof fetch === 'function' ? fetch : null);
    if (!fetchFn) return { ok: false, reason: 'no_fetch' };
    const cfg = this.getGistConfig();
    const headers = {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
    const localSnap = this.collectSnapshot();
    try {
      if (!cfg.gistId) {
        const res = await fetchFn('https://api.github.com/gists', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            description: 'Italiano Autentico — Backup Privado',
            public: false,
            files: { [this.GIST_FILENAME]: { content: JSON.stringify(localSnap) } }
          })
        });
        if (!res.ok) return { ok: false, reason: `http_${res.status}` };
        const data = await res.json();
        this.saveGistConfig({ gistId: data.id, persistToken: cfg.persistToken });
        return { ok: true, created: true, gistId: data.id };
      }
      const getRes = await fetchFn(`https://api.github.com/gists/${encodeURIComponent(cfg.gistId)}`, { headers });
      if (!getRes.ok) return { ok: false, reason: `http_${getRes.status}` };
      const gistData = await getRes.json();
      const rawContent = gistData?.files?.[this.GIST_FILENAME]?.content;
      const remoteSnap = this._parseJSON(rawContent, null);
      const merged = remoteSnap ? this.mergeStates(localSnap, remoteSnap) : localSnap;
      this.applyMergedSnapshot(merged);
      const patchRes = await fetchFn(`https://api.github.com/gists/${encodeURIComponent(cfg.gistId)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ files: { [this.GIST_FILENAME]: { content: JSON.stringify(merged) } } })
      });
      return patchRes.ok ? { ok: true, merged } : { ok: false, reason: `http_${patchRes.status}` };
    } catch (_) {
      return { ok: false, reason: 'network_error' };
    }
  },

  // ── 5. UI no Perfil (#sync-profile-card) ──────────────────
  _gerarCodigoUI() {
    if (typeof document === 'undefined') return;
    const area = document.getElementById('sync-code-area');
    const fb = document.getElementById('sync-feedback');
    const code = this.encodeTransferCode();
    if (area) area.value = code;
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    if (fb) { fb.textContent = '✅ Código IA3 gerado (e copiado se permitido).'; fb.className = 'byok-feedback ok'; }
  },

  _importarCodigoUI() {
    if (typeof document === 'undefined') return;
    const area = document.getElementById('sync-code-area');
    const fb = document.getElementById('sync-feedback');
    const res = this.importTransferCode(area ? area.value : '');
    if (fb) {
      if (res.ok) {
        fb.textContent = `✅ Merge concluído! ${res.cardsCount} cards FSRS · ${res.xp} XP preservados.`;
        fb.className = 'byok-feedback ok';
      } else {
        fb.textContent = `⚠️ ${res.error}`;
        fb.className = 'byok-feedback warn';
      }
    }
  },

  _salvarGistUI() {
    if (typeof document === 'undefined') return;
    const idEl = document.getElementById('sync-gist-id');
    const tokEl = document.getElementById('sync-gist-token');
    const perEl = document.getElementById('sync-gist-persist');
    const fb = document.getElementById('sync-feedback');
    this.saveGistConfig({
      gistId: idEl ? idEl.value : '',
      token: tokEl ? tokEl.value : '',
      persistToken: perEl ? perEl.checked : false
    });
    if (fb) { fb.textContent = '✅ Config Gist salva localmente (sem segredos em backups).'; fb.className = 'byok-feedback ok'; }
  },

  renderProfileCard() {
    const ls = this._ls();
    const last = ls ? ls.getItem(this.LAST_SYNC_KEY) : null;
    const cfg = this.getGistConfig();
    const hasToken = Boolean(this.getToken());
    const lastTxt = last ? new Date(last).toLocaleString('pt-BR') : 'Ainda não sincronizado';
    return `
      <div class="profilo-card sync-card" id="sync-profile-card">
        <div class="profilo-card-titulo">🔄 Sync Local-First &amp; Transferência (IA3)</div>
        <div class="sync-meta-row">
          <span>Último merge: <strong>${this._esc(lastTxt)}</strong></span>
          <span>Status Gist: <strong>${hasToken ? 'Configurado (opt-in)' : 'Offline (padrão)'}</strong></span>
        </div>
        <div class="sync-ios-banner">
          📱 <strong>Aviso iPhone/iPad (Safari):</strong> o iOS pode limpar dados locais após 7 dias sem abrir o app. Gere seu código <code>IA3:...</code> ou instale na Tela de Início para proteger seu progresso.
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.4rem">
          <button type="button" class="btn-primario" onclick="SyncEngine._gerarCodigoUI()" style="font-size:0.82rem">📤 Gerar código IA3</button>
          <button type="button" class="btn-secondario" onclick="SyncEngine._importarCodigoUI()" style="font-size:0.82rem">📥 Mesclar código IA3</button>
        </div>
        <textarea id="sync-code-area" class="sync-code-area" placeholder="Cole aqui um código IA3:... para mesclar progresso de outro aparelho sem perder dados..."></textarea>
        <details class="byok-details" style="margin-top:0.65rem">
          <summary><span>☁️ Sincronizar via GitHub Gist privado (opcional)</span><span>▾</span></summary>
          <div class="byok-form">
            <label class="byok-field-label" for="sync-gist-id">ID do Gist (deixe vazio para criar um privado)</label>
            <input type="text" id="sync-gist-id" class="byok-input" value="${this._esc(cfg.gistId)}" placeholder="ex.: a1b2c3d4...">
            <label class="byok-field-label" for="sync-gist-token">GitHub Token (escopo gist)</label>
            <input type="password" id="sync-gist-token" class="byok-input" autocomplete="off" placeholder="ghp_...">
            <label class="byok-checkbox-row">
              <input type="checkbox" id="sync-gist-persist" ${cfg.persistToken ? 'checked' : ''}>
              <span>Salvar token neste navegador (padrão: apenas nesta sessão via sessionStorage).</span>
            </label>
            <div style="display:flex;flex-wrap:wrap;gap:0.45rem">
              <button type="button" class="btn-secondario" onclick="SyncEngine._salvarGistUI()">Salvar config</button>
              <button type="button" class="btn-primario" onclick="SyncEngine.syncWithGist().then(r=>{const fb=document.getElementById('sync-feedback');if(fb)fb.textContent=r.ok?'✅ Gist sincronizado!':'⚠️ '+(r.reason||'erro');})">Sincronizar agora</button>
              <button type="button" class="btn-secondario" onclick="SyncEngine.clearGistConfig();if(typeof Profilo!=='undefined')Profilo.renderizar();">Limpar token</button>
            </div>
          </div>
        </details>
        <div id="sync-feedback" class="byok-feedback" role="status" aria-live="polite"></div>
      </div>
    `;
  }
};

if (typeof window !== 'undefined') window.SyncEngine = SyncEngine;
if (typeof globalThis !== 'undefined') globalThis.SyncEngine = SyncEngine;
if (typeof module !== 'undefined' && module.exports) module.exports = SyncEngine;
