// =============================================================================
// js/audio_ui.js — Voice Selector (IT / Neural), Audio Player Compacto
// & Transcrição Sincronizada nos Diálogos (it-v2-e4 / RF-17)
// Zero dependências • UMD (Browser + Node)
// =============================================================================

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') root.AudioUI = api;
  if (typeof window !== 'undefined') window.AudioUI = api;
  if (typeof globalThis !== 'undefined') globalThis.AudioUI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function _escape(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function classifyVoice(voice = {}) {
    const name = String(voice.name || '');
    const rawLang = String(voice.lang || '').replace(/_/g, '-');
    const langLower = rawLang.toLowerCase();
    const nameLower = name.toLowerCase();

    let accent = 'OTHER';
    let flag = '🌐';
    if (voice.isNeuralWasm || nameLower.includes('riccardo') || nameLower.includes('piper')) {
      accent = 'NEURAL';
      flag = '🎙️';
    } else if (langLower.startsWith('it-it') || langLower === 'it') {
      accent = 'IT';
      flag = '🇮🇹';
    } else if (langLower.startsWith('it-ch')) {
      accent = 'CH';
      flag = '🇨🇭';
    }

    let tier = 'Sistema';
    if (voice.isNeuralWasm || nameLower.includes('natural') || nameLower.includes('online') || nameLower.includes('neural')) {
      tier = 'Neural';
    } else if (nameLower.includes('premium') || nameLower.includes('enhanced')) {
      tier = 'Premium';
    } else if (nameLower.includes('google')) {
      tier = 'Google';
    }

    return {
      name,
      lang: rawLang || 'it-IT',
      voiceURI: String(voice.voiceURI || name),
      accent,
      flag,
      tier,
      searchKey: `${name} ${rawLang} ${accent} ${tier}`.toLowerCase(),
      raw: voice
    };
  }

  function filterVoices(voices = [], { accent = 'ALL', query = '' } = {}) {
    const list = Array.isArray(voices) ? voices : [];
    const targetAccent = String(accent || 'ALL').toUpperCase();
    const q = String(query || '').trim().toLowerCase();
    return list.filter(v => {
      if (targetAccent !== 'ALL' && v.accent !== targetAccent) return false;
      if (q && !String(v.searchKey || '').includes(q)) return false;
      return true;
    });
  }

  // ── 1. Voice Selector Modal (IT / CH / Neural Piper) ───────
  const VoiceSelector = {
    _accentFilter: 'ALL',
    _query: '',
    _escListener: null,

    getVoices() {
      let raw = [];
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          raw = (window.speechSynthesis.getVoices() || []).filter(v => /^it/i.test(v.lang || ''));
        } catch (_) { raw = []; }
      }
      const list = raw.map(classifyVoice);
      list.unshift(classifyVoice({ name: 'Piper Riccardo (WASM Offline)', lang: 'it-IT', isNeuralWasm: true }));
      return list;
    },

    _getSavedVoiceName() {
      try { return (typeof localStorage !== 'undefined' && localStorage.getItem('it_voz_preferida')) || 'auto'; }
      catch (_) { return 'auto'; }
    },

    open() {
      if (typeof document === 'undefined') return false;
      this.close();
      this._accentFilter = 'ALL';
      this._query = '';

      const backdrop = document.createElement('div');
      backdrop.id = 'ui-voice-selector-modal';
      backdrop.className = 'vs-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-label', 'Seletor de Vozes em Italiano');
      backdrop.onclick = (e) => { if (e.target === backdrop) this.close(); };
      document.body.appendChild(backdrop);

      this._escListener = (e) => { if (e.key === 'Escape') this.close(); };
      document.addEventListener('keydown', this._escListener);
      this._render();
      return true;
    },

    close() {
      if (typeof document === 'undefined') return;
      document.getElementById('ui-voice-selector-modal')?.remove();
      if (this._escListener) {
        document.removeEventListener('keydown', this._escListener);
        this._escListener = null;
      }
    },

    previewVoice(name) {
      if (typeof App !== 'undefined' && typeof App.pronunciar === 'function') {
        App.pronunciar('Ciao! Benvenuto in Italiano Autentico.');
      }
      return name;
    },

    selectVoice(name) {
      try { if (typeof localStorage !== 'undefined') localStorage.setItem('it_voz_preferida', name); } catch (_) {}
      if (typeof Profilo !== 'undefined' && typeof Profilo.salvarVozItaliana === 'function') {
        try { Profilo.salvarVozItaliana(name); } catch (_) {}
      }
      if (typeof App !== 'undefined' && typeof App.notificar === 'function') {
        App.notificar(`🗣️ Voz selecionada: ${name}`, 'sucesso');
      }
      this._render();
    },

    _render() {
      const host = document.getElementById('ui-voice-selector-modal');
      if (!host) return;
      const all = this.getVoices();
      const filtered = filterVoices(all, { accent: this._accentFilter, query: this._query });
      const saved = this._getSavedVoiceName();
      const pill = (val, lbl) => `<button type="button" class="vs-pill ${this._accentFilter === val ? 'ativa' : ''}" onclick="AudioUI.VoiceSelector._accentFilter='${val}';AudioUI.VoiceSelector._render()">${lbl}</button>`;

      host.innerHTML = `
        <div class="vs-modal">
          <div class="vs-header">
            <h3 class="vs-title">🎙️ Vozes em Italiano</h3>
            <button type="button" class="vs-close" aria-label="Fechar" onclick="AudioUI.VoiceSelector.close()">×</button>
          </div>
          <div class="vs-search-wrap">
            <input type="search" id="vs-search-input" class="vs-search" placeholder="Buscar voz (ex.: Riccardo, Google, Alice...)" value="${_escape(this._query)}" oninput="AudioUI.VoiceSelector._query=this.value;AudioUI.VoiceSelector._renderListOnly()">
          </div>
          <div class="vs-pills">
            ${pill('ALL', 'Todas')}
            ${pill('IT', '🇮🇹 it-IT')}
            ${pill('NEURAL', '🎙️ Neural')}
            ${pill('CH', '🇨🇭 it-CH')}
          </div>
          <div class="vs-list" id="vs-list">
            ${this._renderItems(filtered, saved)}
          </div>
        </div>`;
    },

    _renderListOnly() {
      const listEl = document.getElementById('vs-list');
      if (!listEl) return;
      const filtered = filterVoices(this.getVoices(), { accent: this._accentFilter, query: this._query });
      listEl.innerHTML = this._renderItems(filtered, this._getSavedVoiceName());
    },

    _renderItems(list, saved) {
      if (!list.length) return '<div class="vs-empty">Nenhuma voz encontrada com esse filtro.</div>';
      return list.map(v => {
        const safe = v.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        const isSel = saved === v.name;
        return `
          <div class="vs-item ${isSel ? 'selecionada' : ''}">
            <div class="vs-item-info">
              <div class="vs-item-name">${v.flag} ${_escape(v.name)}</div>
              <div class="vs-item-meta">${_escape(v.lang)} · <span class="vs-tier">${_escape(v.tier)}</span></div>
            </div>
            <div class="vs-item-actions">
              <button type="button" class="vs-btn-mini" onclick="AudioUI.VoiceSelector.previewVoice('${safe}')" aria-label="Ouvir prévia">🔊</button>
              <button type="button" class="vs-btn-mini primary" onclick="AudioUI.VoiceSelector.selectVoice('${safe}')">${isSel ? 'Ativa ✓' : 'Usar'}</button>
            </div>
          </div>`;
      }).join('');
    }
  };

  // ── 2. Dialogue Audio Player Compacto + Transcrição Sincronizada ──
  const DialoguePlayer = {
    SPEEDS: [0.75, 0.85, 1.0, 1.15],
    _turns: [],
    _idx: 0,
    _playing: false,
    _muted: false,
    _rate: 0.85,
    _keyListener: null,
    _timer: null,

    renderBarHTML(totalTurns = 0) {
      const total = Math.max(0, Number(totalTurns) || 0);
      return `
        <div class="dap-bar" id="dial-audio-player" role="region" aria-label="Player de áudio do diálogo">
          <button type="button" class="dap-btn" onclick="AudioUI.DialoguePlayer.prev()" aria-label="Turno anterior">⏮</button>
          <button type="button" class="dap-btn dap-play" id="dap-play-btn" onclick="AudioUI.DialoguePlayer.togglePlay()" aria-label="Reproduzir ou pausar">▶</button>
          <button type="button" class="dap-btn" onclick="AudioUI.DialoguePlayer.next()" aria-label="Próximo turno">⏭</button>
          <span class="dap-counter" id="dap-counter">${total > 0 ? 1 : 0} / ${total}</span>
          <div class="dap-speeds">
            ${this.SPEEDS.map(s => `<button type="button" class="dap-speed-btn ${this._rate === s ? 'ativo' : ''}" data-rate="${s}" onclick="AudioUI.DialoguePlayer.setRate(${s})">${s}x</button>`).join('')}
          </div>
          <button type="button" class="dap-btn" id="dap-mute-btn" onclick="AudioUI.DialoguePlayer.toggleMute()" aria-label="Silenciar">🔊</button>
        </div>`;
    },

    mount(turns = []) {
      this.unmount();
      this._turns = Array.isArray(turns) ? turns : [];
      this._idx = 0;
      this._playing = false;
      this._highlightTurn(0);

      if (typeof document !== 'undefined') {
        this._keyListener = (e) => {
          const tag = (e.target?.tagName || '').toUpperCase();
          if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
          if (!document.getElementById('dial-audio-player')) return;
          const k = e.key.toLowerCase();
          if (k === 'j') { e.preventDefault(); this.next(); }
          else if (k === 'k') { e.preventDefault(); this.prev(); }
          else if (k === 'm') { e.preventDefault(); this.toggleMute(); }
        };
        document.addEventListener('keydown', this._keyListener);
      }
    },

    unmount() {
      this.stop();
      if (this._keyListener && typeof document !== 'undefined') {
        document.removeEventListener('keydown', this._keyListener);
        this._keyListener = null;
      }
      this._turns = [];
    },

    _highlightTurn(idx) {
      if (typeof document === 'undefined') return;
      document.querySelectorAll('.dialogo-turno[data-turn-index]').forEach(el => {
        const isActive = Number(el.getAttribute('data-turn-index')) === idx;
        el.setAttribute('data-active', isActive ? 'true' : 'false');
        if (isActive) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
        el.classList.toggle('dial-turno-speaking', isActive && this._playing);
      });
      const counter = document.getElementById('dap-counter');
      if (counter) counter.textContent = `${this._turns.length ? idx + 1 : 0} / ${this._turns.length}`;
      const playBtn = document.getElementById('dap-play-btn');
      if (playBtn) playBtn.textContent = this._playing ? '⏸' : '▶';
    },

    playTurn(idx) {
      if (!this._turns.length) return;
      const safe = Math.max(0, Math.min(this._turns.length - 1, Number(idx) || 0));
      this._idx = safe;
      this._playing = true;
      this._highlightTurn(safe);
      if (this._timer) { clearTimeout(this._timer); this._timer = null; }
      const txt = String(this._turns[safe] || '');
      if (!this._muted && txt && typeof App !== 'undefined' && typeof App.pronunciar === 'function') {
        App.pronunciar(txt, this._rate);
      }
    },

    togglePlay() {
      if (this._playing) {
        this.pause();
      } else {
        this.playTurn(this._idx);
      }
    },

    pause() {
      this._playing = false;
      if (this._timer) { clearTimeout(this._timer); this._timer = null; }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      this._highlightTurn(this._idx);
    },

    stop() {
      this._playing = false;
      this._idx = 0;
      if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    },

    next() {
      if (!this._turns.length) return;
      this.playTurn((this._idx + 1) % this._turns.length);
    },

    prev() {
      if (!this._turns.length) return;
      this.playTurn((this._idx - 1 + this._turns.length) % this._turns.length);
    },

    setRate(rate) {
      const r = this.SPEEDS.includes(Number(rate)) ? Number(rate) : 0.85;
      this._rate = r;
      if (typeof document !== 'undefined') {
        document.querySelectorAll('.dap-speed-btn').forEach(b => {
          b.classList.toggle('ativo', Number(b.getAttribute('data-rate')) === r);
        });
      }
      if (typeof App !== 'undefined' && App.estado && App.estado.progresso) {
        App.estado.progresso.audio_rate = r;
        if (typeof App.atualizarAudioSpeedUI === 'function') App.atualizarAudioSpeedUI();
      }
    },

    toggleMute() {
      this._muted = !this._muted;
      const btn = typeof document !== 'undefined' ? document.getElementById('dap-mute-btn') : null;
      if (btn) btn.textContent = this._muted ? '🔇' : '🔊';
      return this._muted;
    }
  };

  return { classifyVoice, filterVoices, VoiceSelector, DialoguePlayer };
});
