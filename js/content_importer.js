// =============================================================================
// js/content_importer.js — Importação Fluida Direta (Artigo, .srt/.vtt, Anki)
// Etapa it-v2-e3 | 100% offline, sanitizado XSS, schema italiano
// =============================================================================

const ContentImporter = {
  _tab: 'texto',

  _stripHtml(str) {
    return String(str == null ? '' : str)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[<>]/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#039;|&apos;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim();
  },

  _esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  _estimateRead(text) {
    const tokens = String(text || '').match(/[A-Za-zÀ-ÿ']+/g) || [];
    return { totalTokens: tokens.length, tempoMin: Math.max(1, Math.round(tokens.length / 120)) };
  },

  // ── 1. Parser de Artigo / Texto Livre ─────────────────────
  parsePlainArticle(rawText, opts = {}) {
    const cleanRaw = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!cleanRaw) return null;
    const paragraphs = cleanRaw.split(/\n{2,}/).map(p => this._stripHtml(p)).filter(Boolean);
    if (!paragraphs.length) return null;

    const id = `stor_imp_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const nivel = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(opts.nivel) ? opts.nivel : 'B1';
    const titulo = this._stripHtml(opts.titulo || paragraphs[0].slice(0, 48)).slice(0, 90) || 'Articolo Importato';
    const autor = this._stripHtml(opts.autor || 'Importado pelo Usuário').slice(0, 60);
    const est = this._estimateRead(paragraphs.join(' '));

    return {
      id,
      titulo,
      titulo_pt: titulo,
      nivel,
      icone: opts.icone || '📄',
      autor,
      tema: 'articolo importato',
      descricao: `Lettura importata (${est.totalTokens} parole, ~${est.tempoMin} min).`,
      descricao_pt: `Leitura importada (${est.totalTokens} palavras, ~${est.tempoMin} min).`,
      xp_recompensa: 60,
      _custom: true,
      testo: paragraphs.slice(0, 60).map((it, idx) => ({
        id: `${id}_p${idx + 1}`,
        italiano: it,
        portugues: '',
        parole: []
      }))
    };
  },

  // ── 2. Parser de Legendas .srt / .vtt ─────────────────────
  parseSubtitles(rawSub, opts = {}) {
    const lines = String(rawSub || '')
      .replace(/^\uFEFF/, '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .split('\n');

    const speechLines = [];
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^WEBVTT/i.test(line)) continue;
      if (/^(NOTE|STYLE|REGION)\b/i.test(line)) continue;
      if (/^\d+$/.test(line)) continue;
      if (line.includes('-->')) continue;
      if (/^\d{1,2}:\d{2}(:\d{2})?[.,]\d{3}/.test(line)) continue;
      const cleaned = this._stripHtml(line.replace(/\{\\[^}]*\}/g, ''));
      if (cleaned) speechLines.push(cleaned);
    }
    if (!speechLines.length) return null;

    const groupSize = Math.max(1, Number(opts.groupSize) || 4);
    const paragraphs = [];
    for (let i = 0; i < speechLines.length; i += groupSize) {
      paragraphs.push(speechLines.slice(i, i + groupSize).join(' '));
    }
    return this.parsePlainArticle(paragraphs.join('\n\n'), {
      titulo: opts.titulo || 'Sottotitoli Importati',
      nivel: opts.nivel || 'B1',
      autor: opts.autor || 'Legenda .srt/.vtt',
      icone: '🎬'
    });
  },

  // ── 3. Parser Anki .tsv / .txt ────────────────────────────
  parseAnkiTSV(rawTsv) {
    const lines = String(rawTsv || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const cards = [];
    const seen = new Set();
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const sep = line.includes('\t') ? '\t' : (line.includes(';') ? ';' : null);
      if (!sep) continue;
      const parts = line.split(sep).map(p => this._stripHtml(p.replace(/\{\{c\d+::([^}:]+)(?:::[^}]+)?\}\}/gi, '$1')));
      const it = (parts[0] || '').trim();
      const pt = (parts[1] || '').trim();
      const ex = (parts[2] || '').trim();
      if (!it || !pt) continue;
      const key = it.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      cards.push({
        id: `w_anki_${Date.now()}_${cards.length}`,
        italiano: it,
        portugues: pt,
        exemplo: ex,
        categoria: 'anki',
        _custom: true
      });
    }
    return cards;
  },

  // ── 4. Persistência ───────────────────────────────────────
  salvarHistoria(story) {
    if (!story) return false;
    try {
      const cur = JSON.parse(localStorage.getItem('it_storie_custom') || '[]');
      cur.unshift(story);
      localStorage.setItem('it_storie_custom', JSON.stringify(cur));
    } catch (_) { return false; }
    if (typeof Storie !== 'undefined' && typeof Storie.renderizarSeletor === 'function') {
      try { Storie.renderizarSeletor(); } catch (_) {}
    }
    return true;
  },

  salvarCardsAnki(cards) {
    if (!Array.isArray(cards) || !cards.length) return 0;
    try {
      const cur = JSON.parse(localStorage.getItem('it_vocab_custom') || '[]');
      const next = [...cards, ...cur];
      localStorage.setItem('it_vocab_custom', JSON.stringify(next));
    } catch (_) { return 0; }
    if (typeof App !== 'undefined' && App.estado && Array.isArray(App.estado.vocabCache)) {
      App.estado.vocabCache = [...cards, ...App.estado.vocabCache];
    }
    return cards.length;
  },

  // ── 5. Modal 3 Abas ───────────────────────────────────────
  openModal(tab = 'texto') {
    if (typeof document === 'undefined') return;
    this._tab = ['texto', 'sub', 'anki'].includes(tab) ? tab : 'texto';
    let host = document.getElementById('content-importer-modal');
    if (!host) {
      host = document.createElement('div');
      host.id = 'content-importer-modal';
      host.className = 'byok-modal-overlay';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.addEventListener('click', (e) => { if (e.target === host) host.remove(); });
      document.body.appendChild(host);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') document.getElementById('content-importer-modal')?.remove();
      });
    }
    this._renderModal();
  },

  switchTab(tab) {
    this._tab = tab;
    this._renderModal();
  },

  _renderModal() {
    const host = document.getElementById('content-importer-modal');
    if (!host) return;
    const t = this._tab;
    const placeholder = t === 'texto'
      ? 'Cole aqui um artigo ou conto em italiano (parágrafos separados por linha em branco)...'
      : (t === 'sub'
        ? 'Cole aqui legendas .srt ou .vtt em italiano (timestamps são removidos automaticamente)...'
        : 'Cole linhas no formato: palavra_it [TAB ou ;] tradução_pt [TAB] exemplo');

    host.innerHTML = `
      <div class="byok-modal-box">
        <div class="byok-modal-header">
          <h3 class="byok-modal-title">📥 Importação Direta (100% Offline)</h3>
          <button type="button" class="byok-modal-close" aria-label="Fechar" onclick="document.getElementById('content-importer-modal')?.remove()">×</button>
        </div>
        <div class="ci-tabs" role="tablist">
          <button type="button" class="ci-tab-btn ${t === 'texto' ? 'ativa' : ''}" onclick="ContentImporter.switchTab('texto')">📄 Artigo/Texto</button>
          <button type="button" class="ci-tab-btn ${t === 'sub' ? 'ativa' : ''}" onclick="ContentImporter.switchTab('sub')">🎬 Legenda .srt/.vtt</button>
          <button type="button" class="ci-tab-btn ${t === 'anki' ? 'ativa' : ''}" onclick="ContentImporter.switchTab('anki')">🃏 Anki .tsv/.txt</button>
        </div>
        ${t !== 'anki' ? `
          <div style="display:flex;gap:0.45rem;margin-bottom:0.5rem;flex-wrap:wrap">
            <input id="ci-title-input" type="text" class="byok-input" style="flex:2;min-width:160px" placeholder="Título (opcional)">
            <select id="ci-level-select" class="byok-select" style="flex:1;min-width:90px">
              <option value="A1">A1</option><option value="A2">A2</option>
              <option value="B1" selected>B1</option><option value="B2">B2</option>
              <option value="C1">C1</option><option value="C2">C2</option>
            </select>
          </div>` : ''}
        <textarea id="ci-raw-input" class="byok-textarea" style="min-height:150px" placeholder="${placeholder}" oninput="ContentImporter._updatePreview()"></textarea>
        <div id="ci-preview-box" class="ci-preview-box">Cole o conteúdo acima para ver a prévia instantânea.</div>
        <div style="display:flex;gap:0.55rem;justify-content:flex-end;margin-top:0.75rem">
          <button type="button" class="btn-secondario" onclick="document.getElementById('content-importer-modal')?.remove()">Cancelar</button>
          <button type="button" class="btn-primario" onclick="ContentImporter._confirmImport()">✅ Importar</button>
        </div>
      </div>`;
  },

  _updatePreview() {
    if (typeof document === 'undefined') return;
    const raw = document.getElementById('ci-raw-input')?.value || '';
    const box = document.getElementById('ci-preview-box');
    if (!box) return;
    if (!raw.trim()) {
      box.textContent = 'Cole o conteúdo acima para ver a prévia instantânea.';
      return;
    }
    if (this._tab === 'anki') {
      const cards = this.parseAnkiTSV(raw);
      box.textContent = `🃏 ${cards.length} card(s) pronto(s) para importar em Flashcards.`;
    } else if (this._tab === 'sub') {
      const s = this.parseSubtitles(raw);
      box.textContent = s ? `🎬 ${s.testo.length} parágrafo(s) limpo(s) pronto(s) · ${s.descricao_pt}` : 'Nenhuma fala reconhecida.';
    } else {
      const s = this.parsePlainArticle(raw);
      box.textContent = s ? `📄 ${s.testo.length} parágrafo(s) pronto(s) · ${s.descricao_pt}` : 'Nenhum texto válido.';
    }
  },

  _confirmImport() {
    if (typeof document === 'undefined') return;
    const raw = document.getElementById('ci-raw-input')?.value || '';
    const titulo = document.getElementById('ci-title-input')?.value || '';
    const nivel = document.getElementById('ci-level-select')?.value || 'B1';
    if (this._tab === 'anki') {
      const cards = this.parseAnkiTSV(raw);
      const count = this.salvarCardsAnki(cards);
      if (typeof App !== 'undefined' && App.notificar) {
        App.notificar(count ? `📥 ${count} cards Anki importados!` : '⚠️ Nenhum card válido encontrado.', count ? 'sucesso' : 'alerta');
      }
      if (count) document.getElementById('content-importer-modal')?.remove();
      return;
    }
    const story = this._tab === 'sub'
      ? this.parseSubtitles(raw, { titulo, nivel })
      : this.parsePlainArticle(raw, { titulo, nivel });
    if (story && this.salvarHistoria(story)) {
      if (typeof App !== 'undefined' && App.notificar) {
        App.notificar(`📥 "${story.titulo}" adicionado em Histórias!`, 'sucesso');
      }
      document.getElementById('content-importer-modal')?.remove();
    } else if (typeof App !== 'undefined' && App.notificar) {
      App.notificar('⚠️ Cole um conteúdo válido antes de importar.', 'alerta');
    }
  }
};

if (typeof window !== 'undefined') window.ContentImporter = ContentImporter;
if (typeof globalThis !== 'undefined') globalThis.ContentImporter = ContentImporter;
if (typeof module !== 'undefined' && module.exports) module.exports = ContentImporter;
