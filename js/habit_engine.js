// ============================================================
// js/habit_engine.js — Motor de Hábito, 3 Lentes, Anti-Avalanche,
// Primeiros Passos (14 dias) & Competência Real (it-v2-e1)
// API pública única: window.HabitEngine (UMD / CommonJS)
// ============================================================

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.HabitEngine = api;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.HabitEngine = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const LENSES = ['iniciante', 'intermediario', 'avancado'];

  const ANCORAS = {
    cafe:   { hora: '08:00', pt: 'depois do café',    it: 'dopo il caffè',     emoji: '☕' },
    almoco: { hora: '12:30', pt: 'no almoço',         it: 'a pranzo',          emoji: '🍝' },
    noite:  { hora: '21:30', pt: 'antes de dormir',   it: 'prima di dormire',  emoji: '🌙' },
    custom: { hora: '20:00', pt: 'no meu horário',    it: 'al mio orario',     emoji: '⏰' }
  };

  const META_XP_BY_MIN = { 2: 50, 5: 100, 10: 200 };

  function _isIt() {
    return typeof I18n !== 'undefined' && I18n.idioma === 'it';
  }

  function _localDateISO(ts = Date.now()) {
    const d = new Date(ts);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function _getStorage(k) {
    try {
      if (typeof SafeStorage !== 'undefined' && typeof SafeStorage.getRaw === 'function') {
        return SafeStorage.getRaw(k);
      }
      return typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null;
    } catch (_) {
      return null;
    }
  }

  function _setStorage(k, v) {
    try {
      if (typeof SafeStorage !== 'undefined' && typeof SafeStorage.setItem === 'function') {
        if (typeof v === 'string') {
          try { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v); } catch (_) {}
          return;
        }
        SafeStorage.setItem(k, v);
        return;
      }
      if (typeof localStorage !== 'undefined') localStorage.setItem(k, String(v));
    } catch (_) {}
  }

  function _getProgresso() {
    return (typeof App !== 'undefined' && App.estado && App.estado.progresso) || null;
  }

  function _salvarProgresso() {
    if (typeof App !== 'undefined' && typeof App.salvarProgresso === 'function') {
      App.salvarProgresso();
    }
  }

  function _escape(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function _speakItalian(text) {
    if (typeof App !== 'undefined' && typeof App.pronunciar === 'function') {
      App.pronunciar(text);
    }
  }

  const HabitEngine = {
    LENSES,
    ANCORAS,
    DEFAULT_DAILY_LIMIT: 15,

    init() {
      if (typeof document === 'undefined') return;
      const lens = this.getLens();
      const starter = this.isStarterMode();
      if (document.body && document.body.dataset) {
        document.body.dataset.lens = lens;
      }
      if (document.body && document.body.classList) {
        document.body.classList.toggle('starter-mode', starter);
      }
      this.renderTodayHero();
    },

    // ── 1. Três Lentes Adaptativas (RF-02) ───────────────────
    getLens() {
      const p = _getProgresso();
      const raw = (p && p.perfil_lente) || _getStorage('it_perfil_lente') || 'iniciante';
      return LENSES.includes(raw) ? raw : 'iniciante';
    },

    setLens(lens, opts = {}) {
      const safe = LENSES.includes(lens) ? lens : 'iniciante';
      const p = _getProgresso();
      if (p) {
        p.perfil_lente = safe;
        _salvarProgresso();
      }
      _setStorage('it_perfil_lente', safe);
      if (typeof document !== 'undefined' && document.body && document.body.dataset) {
        document.body.dataset.lens = safe;
      }
      if (!opts.silent) {
        this.renderTodayHero();
        if (typeof App !== 'undefined' && typeof App.notificar === 'function') {
          const labels = _isIt()
            ? { iniciante: 'Percorso base (A1–A2)', intermediario: 'Sblocca-plateau (B1–B2)', avancado: 'Laboratorio scioltezza (C1–C2)' }
            : { iniciante: 'Trilha Iniciante (A1–A2)', intermediario: 'Quebra-Platô (B1–B2)', avancado: 'Fluência Fina (C1–C2)' };
          App.notificar(`🎯 ${labels[safe]}`, 'sucesso');
        }
      }
      return safe;
    },

    // ── 1b. Modo Primeiros Passos (14 dias sem jargão — RF-03) ─
    STARTER_DAYS: [
      {
        words: [
          ['ciao', 'olá / tchau', 'Ciao, piacere di conoscerti!'],
          ['acqua', 'água', "Vorrei dell'acqua, per favore."],
          ['grazie', 'obrigado(a)', 'Grazie per il tuo aiuto!']
        ],
        sentence: { prompt: 'Complete: "___ per il tuo aiuto!"', answer: 'Grazie', options: ['Grazie', 'Acqua', 'Ciao'], pt: 'Obrigado(a) pela sua ajuda!' }
      },
      {
        words: [
          ['buongiorno', 'bom dia', 'Buongiorno a tutti!'],
          ['caffè', 'café', 'Prendo un caffè ogni mattina.'],
          ['per favore', 'por favor', 'Un espresso, per favore.']
        ],
        sentence: { prompt: 'Complete: "Un espresso, ___."', answer: 'per favore', options: ['buongiorno', 'caffè', 'per favore'], pt: 'Um café expresso, por favor.' }
      },
      {
        words: [
          ['lavoro', 'trabalho', 'Vado al lavoro la mattina.'],
          ['casa', 'casa', 'Torno a casa adesso.'],
          ['stanco', 'cansado', 'Oggi sono un po’ stanco.']
        ],
        sentence: { prompt: 'Complete: "Torno a ___ adesso."', answer: 'casa', options: ['stanco', 'casa', 'lavoro'], pt: 'Estou voltando para casa agora.' }
      },
      {
        words: [
          ['amico', 'amigo', 'È il mio migliore amico.'],
          ['tempo', 'tempo / hora', 'Hai un po’ di tempo?'],
          ['oggi', 'hoje', 'Oggi è una bella giornata.']
        ],
        sentence: { prompt: 'Complete: "___ è una bella giornata."', answer: 'Oggi', options: ['Oggi', 'Amico', 'Tempo'], pt: 'Hoje é um belo dia.' }
      },
      {
        words: [
          ['aiuto', 'ajuda', 'Mi puoi dare un aiuto?'],
          ['nome', 'nome', 'Il mio nome è Marco.'],
          ['bene', 'bem / bom', 'Va tutto bene, grazie!']
        ],
        sentence: { prompt: 'Complete: "Mi puoi dare un ___?"', answer: 'aiuto', options: ['bene', 'nome', 'aiuto'], pt: 'Você pode me dar uma ajuda?' }
      }
    ],

    getStarterDay() {
      const p = _getProgresso();
      const raw = Number((p && p.primeiros_passos_dia) || _getStorage('it_starter_day') || 1);
      return Number.isFinite(raw) && raw >= 1 ? Math.min(raw, 14) : 1;
    },

    isStarterMode() {
      const p = _getProgresso();
      if (p && typeof p.modo_primeiros_passos === 'boolean') return p.modo_primeiros_passos;
      const stored = _getStorage('it_starter_mode');
      if (stored === 'true') return true;
      if (stored === 'false') return false;
      return this.getLens() === 'iniciante' && this.getStarterDay() <= 14;
    },

    setStarterMode(active, opts = {}) {
      const flag = Boolean(active);
      const p = _getProgresso();
      if (p) {
        p.modo_primeiros_passos = flag;
        _salvarProgresso();
      }
      _setStorage('it_starter_mode', flag ? 'true' : 'false');
      if (typeof document !== 'undefined' && document.body && document.body.classList) {
        document.body.classList.toggle('starter-mode', flag);
      }
      if (!opts.silent) {
        this.renderTodayHero();
        if (typeof App !== 'undefined' && typeof App.notificar === 'function') {
          App.notificar(flag ? '🌱 Modo Primeiros Passos ativado' : '🧭 Modo Completo ativado', 'sucesso');
        }
      }
      return flag;
    },

    _getStarterPayload(dayNum) {
      const idx = ((dayNum || 1) - 1) % this.STARTER_DAYS.length;
      return this.STARTER_DAYS[idx];
    },

    _starterSession: null,

    iniciarSessaoPrimeirosPassos() {
      if (typeof document === 'undefined') return;
      const day = this.getStarterDay();
      const data = this._getStarterPayload(day);
      this._starterSession = { day, step: 0, data, sentenceDone: false, quizIdx: 0, quizScore: 0 };

      let host = document.getElementById('starter-session-modal');
      if (!host) {
        host = document.createElement('div');
        host.id = 'starter-session-modal';
        host.className = 'starter-modal-overlay';
        host.setAttribute('role', 'dialog');
        host.setAttribute('aria-modal', 'true');
        host.addEventListener('click', (e) => { if (e.target === host) host.remove(); });
        document.body.appendChild(host);
      }
      this._renderStarterSession();
    },

    _playStarterWord(idx) {
      const st = this._starterSession;
      if (!st || !st.data || !st.data.words[idx]) return;
      const [it, , ex] = st.data.words[idx];
      _speakItalian(`${it}. ${ex}`);
    },

    _renderStarterSession() {
      const host = document.getElementById('starter-session-modal');
      const st = this._starterSession;
      if (!host || !st) return;
      const pct = st.step === 0 ? 33 : (st.step === 1 ? 66 : (st.step === 2 ? 90 : 100));

      let bodyHtml = '';
      if (st.step === 0) {
        bodyHtml = `
          <h3 class="starter-step-title">Passo 1 de 3 · Suas 3 palavras de hoje</h3>
          <p class="starter-step-sub">Toque no alto-falante para ouvir a pronúncia italiana sem pressa.</p>
          <div class="starter-words-list">
            ${st.data.words.map(([it, pt, ex], i) => `
              <div class="starter-word-card">
                <div>
                  <div class="starter-word-it">${_escape(it)}</div>
                  <div class="starter-word-pt">${_escape(pt)}</div>
                  <div class="starter-word-ex">"${_escape(ex)}"</div>
                </div>
                <button type="button" class="starter-audio-btn" onclick="HabitEngine._playStarterWord(${i})" aria-label="Ouvir ${_escape(it)}">🔊</button>
              </div>
            `).join('')}
          </div>
          <button type="button" class="today-cta-primary" style="width:100%;margin-top:0.85rem;" onclick="HabitEngine._starterNext(1)">Próximo passo →</button>
        `;
      } else if (st.step === 1) {
        const sent = st.data.sentence;
        bodyHtml = `
          <h3 class="starter-step-title">Passo 2 de 3 · Complete uma frase fácil</h3>
          <p class="starter-step-sub">${_escape(sent.prompt)}</p>
          <p class="starter-word-ex" style="margin-bottom:0.75rem;">Tradução: ${_escape(sent.pt)}</p>
          <div class="starter-opts-grid">
            ${sent.options.map(opt => `
              <button type="button" class="starter-opt-btn" onclick="HabitEngine._starterAnswerSentence('${opt.replace(/'/g, "\\'")}')">${_escape(opt)}</button>
            `).join('')}
          </div>
          <div id="starter-feedback" class="starter-feedback" role="status" aria-live="polite"></div>
        `;
      } else if (st.step === 2) {
        const target = st.data.words[st.quizIdx];
        const allPts = st.data.words.map(w => w[1]);
        bodyHtml = `
          <h3 class="starter-step-title">Passo 3 de 3 · Revisão rápida (${st.quizIdx + 1}/3)</h3>
          <p class="starter-step-sub">O que significa <strong style="font-size:1.15rem;color:var(--cor-inchiostro);">${_escape(target[0])}</strong>?</p>
          <div class="starter-opts-grid">
            ${allPts.map(pt => `
              <button type="button" class="starter-opt-btn" onclick="HabitEngine._starterAnswerQuiz('${pt.replace(/'/g, "\\'")}')">${_escape(pt)}</button>
            `).join('')}
          </div>
          <div id="starter-feedback" class="starter-feedback" role="status" aria-live="polite"></div>
        `;
      } else {
        bodyHtml = `
          <div style="text-align:center;padding:0.7rem 0;">
            <div style="font-size:2.4rem;">🎉</div>
            <h3 class="starter-step-title" style="margin-top:0.4rem;">Dia ${st.day} concluído!</h3>
            <p class="starter-step-sub">Você praticou 3 palavras reais em italiano, uma frase completa e uma revisão leve. Amanhã tem mais 3 minutinhos!</p>
            <button type="button" class="today-cta-primary" style="width:100%;margin-top:0.9rem;" onclick="document.getElementById('starter-session-modal')?.remove();HabitEngine.renderTodayHero();">Voltar ao início</button>
          </div>
        `;
      }

      host.innerHTML = `
        <div class="starter-modal-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.55rem;">
            <span style="font-size:0.78rem;font-weight:700;color:var(--cor-pietra);">🌱 Primeiros Passos · Dia ${st.day}/14</span>
            <button type="button" class="starter-modal-close" aria-label="Fechar" onclick="document.getElementById('starter-session-modal')?.remove()">×</button>
          </div>
          <div class="starter-progress-track"><div class="starter-progress-fill" style="width:${pct}%"></div></div>
          ${bodyHtml}
        </div>
      `;
    },

    _starterNext(step) {
      if (!this._starterSession) return;
      this._starterSession.step = step;
      this._renderStarterSession();
    },

    _starterAnswerSentence(chosen) {
      const st = this._starterSession;
      if (!st) return;
      const fb = document.getElementById('starter-feedback');
      if (chosen === st.data.sentence.answer) {
        if (fb) { fb.textContent = '✨ Bravissimo! Vamos para a revisão rápida.'; fb.className = 'starter-feedback ok'; }
        setTimeout(() => this._starterNext(2), 550);
      } else {
        if (fb) { fb.textContent = `Sem problema! A resposta certa é "${st.data.sentence.answer}". Tente tocar nela.`; fb.className = 'starter-feedback warn'; }
      }
    },

    _starterAnswerQuiz(chosenPt) {
      const st = this._starterSession;
      if (!st) return;
      const target = st.data.words[st.quizIdx];
      const fb = document.getElementById('starter-feedback');
      if (chosenPt === target[1]) {
        st.quizScore++;
        if (st.quizIdx < st.data.words.length - 1) {
          st.quizIdx++;
          this._renderStarterSession();
        } else {
          const nextDay = Math.min(14, st.day + 1);
          const p = _getProgresso();
          if (p) {
            p.primeiros_passos_dia = nextDay;
            _salvarProgresso();
          }
          _setStorage('it_starter_day', String(nextDay));
          if (typeof App !== 'undefined' && typeof App.ganharXP === 'function') {
            try { App.ganharXP(30); } catch (_) {}
          }
          if (typeof Calor !== 'undefined' && typeof Calor.registrar === 'function') {
            try { Calor.registrar(3); } catch (_) {}
          }
          st.step = 3;
          this._renderStarterSession();
        }
      } else if (fb) {
        fb.textContent = `Quase! "${target[0]}" significa "${target[1]}". Toque nela para continuar.`;
        fb.className = 'starter-feedback warn';
      }
    },

    // ── 2. Plano de Hábito B=MAP + Se–Então (RF-04) ──────────
    setHabitPlan({ lens, metaMinutos, ancoraId, ancoraHora } = {}) {
      const p = _getProgresso();
      const safeLens = LENSES.includes(lens) ? lens : this.getLens();
      const safeMin = [2, 5, 10].includes(Number(metaMinutos)) ? Number(metaMinutos) : 5;
      const safeAncoraId = ANCORAS[ancoraId] ? ancoraId : 'noite';
      const safeHora = (ancoraHora && /^\d{2}:\d{2}$/.test(ancoraHora))
        ? ancoraHora
        : ANCORAS[safeAncoraId].hora;

      if (p) {
        p.perfil_lente = safeLens;
        p.meta_minutos = safeMin;
        p.meta_diaria = META_XP_BY_MIN[safeMin] || 100;
        p.ancora_habito = { id: safeAncoraId, hora: safeHora };
        _salvarProgresso();
      }
      _setStorage('it_perfil_lente', safeLens);
      _setStorage('it_meta_minutos', String(safeMin));
      _setStorage('it_ancora_habito', JSON.stringify({ id: safeAncoraId, hora: safeHora }));
      _setStorage('it_notif_hora', safeHora);

      if (typeof document !== 'undefined' && document.body && document.body.dataset) {
        document.body.dataset.lens = safeLens;
      }
      if (typeof App !== 'undefined' && typeof App.atualizarStats === 'function') {
        App.atualizarStats();
      }
      this.renderTodayHero();
      return { lens: safeLens, metaMinutos: safeMin, ancoraId: safeAncoraId, ancoraHora: safeHora };
    },

    getAncora() {
      const p = _getProgresso();
      if (p && p.ancora_habito && p.ancora_habito.id) return p.ancora_habito;
      try {
        const raw = _getStorage('it_ancora_habito');
        if (raw) return JSON.parse(raw);
      } catch (_) {}
      return null;
    },

    getMetaMinutos() {
      const p = _getProgresso();
      const m = Number((p && p.meta_minutos) || _getStorage('it_meta_minutos') || 5);
      return [2, 5, 10].includes(m) ? m : 5;
    },

    formatAncoraPhrase(ancora) {
      const a = ancora || this.getAncora();
      if (!a || !ANCORAS[a.id]) return '';
      const def = ANCORAS[a.id];
      return `${def.emoji} ${_isIt() ? def.it : def.pt}`;
    },

    // ── 3. Escudos, Reparo Compassivo & Fresh Start (RF-05) ─
    avaliarStreakCompassivo(progresso, hojeISO) {
      const p = progresso || _getProgresso() || {};
      const refHoje = hojeISO || _localDateISO();
      const hojeDate = new Date(refHoje + 'T12:00:00');
      const isFreshStart = hojeDate.getDay() === 1;

      const streak = Number(p.streak) || 0;
      const shieldsBase = Number.isFinite(p.streak_shields)
        ? Math.max(0, Math.min(2, p.streak_shields))
        : Math.min(2, Math.floor(streak / 5));

      const ultimoTs = Number(p.ultimo_estudo) || 0;
      const ultimoISO = p.ultimo_estudo_data || (ultimoTs ? _localDateISO(ultimoTs) : null);

      if (!ultimoISO) {
        return { status: 'new', streak: 0, shields: shieldsBase, freshStart: isFreshStart, previousStreak: 0 };
      }

      const diffDays = Math.round(
        (new Date(refHoje + 'T12:00:00').getTime() - new Date(ultimoISO + 'T12:00:00').getTime()) / 86400000
      );

      if (diffDays <= 1) {
        return { status: 'active', streak, shields: shieldsBase, freshStart: isFreshStart, previousStreak: streak };
      }

      if (diffDays === 2 && streak > 0 && shieldsBase > 0) {
        return {
          status: 'shield_used',
          streak,
          shields: shieldsBase - 1,
          freshStart: isFreshStart,
          previousStreak: streak
        };
      }

      if (diffDays >= 2 && (streak > 0 || Number(p.streak_broken_repairable) > 0)) {
        return {
          status: 'repair_available',
          streak: 0,
          shields: shieldsBase,
          freshStart: isFreshStart,
          previousStreak: Math.max(streak, Number(p.streak_broken_repairable) || 0)
        };
      }

      return { status: 'idle', streak: 0, shields: shieldsBase, freshStart: isFreshStart, previousStreak: 0 };
    },

    repararStreak() {
      const p = _getProgresso();
      if (!p) return false;
      const evalRes = this.avaliarStreakCompassivo(p);
      const restore = Math.max(1, evalRes.previousStreak || Number(p.streak_broken_repairable) || 1);
      p.streak = restore;
      p.streak_broken_repairable = 0;
      p.ultimo_estudo = Date.now();
      p.ultimo_estudo_data = _localDateISO();
      _salvarProgresso();
      if (typeof App !== 'undefined' && typeof App.atualizarStats === 'function') App.atualizarStats();
      this.iniciarDiaCorrido();
      return true;
    },

    // ── 4. Escudo Anti-Avalanche FSRS (RF-05) ────────────────
    classificarFilaAntiAvalanche(cardsList, flashcardData, agora = Date.now(), limiteDiario = 15) {
      const list = Array.isArray(cardsList) ? cardsList : [];
      const fd = flashcardData || {};
      const novas = [];
      const devidas = [];
      const futuras = [];

      const fsrsEngine = (typeof FSRS !== 'undefined' && typeof FSRS.retrievability === 'function')
        ? FSRS
        : null;

      for (const card of list) {
        const meta = fd[card.id];
        if (!meta || meta.state === 'new' || (!meta.lastReview && !meta.reps)) {
          novas.push(card);
          continue;
        }
        const nextRev = Number(meta.nextReview) || 0;
        if (nextRev <= agora) {
          const tDays = meta.lastReview ? Math.max(0, (agora - meta.lastReview) / 86400000) : 0;
          const s = Number.isFinite(meta.stability) && meta.stability > 0 ? meta.stability : 1;
          const r = fsrsEngine
            ? fsrsEngine.retrievability(tDays, s)
            : Math.pow(1 + (19 / 81) * tDays / s, -0.5);
          devidas.push({ card, retrievability: Number.isFinite(r) ? r : 0 });
        } else {
          futuras.push(card);
        }
      }

      // Ordena devidas por retrievability DECRESCENTE (vitórias rápidas primeiro)
      devidas.sort((a, b) => b.retrievability - a.retrievability);
      const devidasCards = devidas.map(x => x.card);

      const numLimit = Number(limiteDiario);
      const isUnlimited = limiteDiario === 0 || numLimit === 0;
      const safeLimit = isUnlimited ? Infinity : Math.max(1, numLimit || this.DEFAULT_DAILY_LIMIT);
      const avalancheAtiva = !isUnlimited && devidasCards.length > safeLimit;

      return {
        avalancheAtiva,
        totalDevidas: devidasCards.length,
        totalNovas: novas.length,
        novasPermitidas: avalancheAtiva ? 0 : Math.min(10, novas.length),
        filaHoje: avalancheAtiva ? devidasCards.slice(0, safeLimit) : devidasCards,
        backlog: avalancheAtiva ? devidasCards.slice(safeLimit) : [],
        novas,
        futuras
      };
    },

    // ── 5. Telemetria de Competência Real (RF-07) ────────────
    calcularCompetenciaReal(progresso, flashcardData, templosData, diario) {
      const fd = flashcardData || (typeof App !== 'undefined' && App.estado && App.estado.flashcardData) || {};
      const td = templosData || (typeof App !== 'undefined' && App.estado && App.estado.templosData) || {};
      const dObj = diario || (() => {
        try { return JSON.parse(_getStorage('it_diario') || '{}'); }
        catch (_) { return {}; }
      })();

      let memoriaLonga21d = 0;
      let emConsolidacao7d = 0;
      let totalRevisadas = 0;
      const dominadasIds = new Set();

      for (const id in fd) {
        const sm = fd[id];
        if (!sm) continue;
        const reps = Number(sm.reps || sm.repeticoes || 0);
        const s = Number(sm.stability || 0);
        if (reps > 0) totalRevisadas++;
        if (s >= 21 || Number(sm.interval || 0) >= 21) {
          memoriaLonga21d++;
          dominadasIds.add(id);
        } else if (s >= 7 || reps >= 3) {
          emConsolidacao7d++;
          dominadasIds.add(id);
        }
      }

      let a2Total = 0, a2Done = 0, b1Total = 0, b1Done = 0;
      for (const num in td) {
        const t = td[num];
        if (!t || !Array.isArray(t.palavras)) continue;
        const niv = String(t.nivel || '').toUpperCase();
        if (niv === 'A1' || niv === 'A2') {
          a2Total += t.palavras.length;
          a2Done += t.palavras.filter(w => dominadasIds.has(w.id)).length;
        } else if (niv === 'B1') {
          b1Total += t.palavras.length;
          b1Done += t.palavras.filter(w => dominadasIds.has(w.id)).length;
        }
      }

      let diasAtivosSemana = 0;
      const hoje = new Date();
      for (let i = 0; i < 7; i++) {
        const d = new Date(hoje);
        d.setDate(d.getDate() - i);
        const k = _localDateISO(d.getTime());
        const entry = dObj[k];
        const cards = typeof entry === 'number' ? entry : (entry && entry.cards) || 0;
        const xp = (entry && entry.xp) || 0;
        if (cards > 0 || xp > 0) diasAtivosSemana++;
      }

      const ancora = this.getAncora();
      return {
        memoriaLonga21d,
        emConsolidacao7d,
        totalRevisadas,
        diasAtivosSemana,
        coberturaA2Pct: a2Total > 0 ? Math.round((a2Done / a2Total) * 100) : 0,
        coberturaB1Pct: b1Total > 0 ? Math.round((b1Done / b1Total) * 100) : 0,
        metaMinutos: this.getMetaMinutos(),
        ancoraLabel: ancora ? this.formatAncoraPhrase(ancora) : ''
      };
    },

    renderCompetenciaCard() {
      const m = this.calcularCompetenciaReal();
      const lens = this.getLens();
      const starter = this.isStarterMode();
      const isIt = _isIt();
      return `
        <div class="profilo-card competencia-card" id="perfil-competencia-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;">
            <div class="profilo-card-titulo" style="margin:0;">
              ${isIt ? '🧠 Competenza Reale (oltre agli XP)' : '🧠 Competência Real (além de XP)'}
            </div>
            <div class="lens-pills" role="group" aria-label="${isIt ? 'Percorso di studio' : 'Lente de estudo'}">
              <button type="button" class="lens-pill ${lens === 'iniciante' ? 'ativa' : ''}" onclick="HabitEngine.setLens('iniciante');if(typeof Profilo!=='undefined')Profilo.renderizar();">A1–A2</button>
              <button type="button" class="lens-pill ${lens === 'intermediario' ? 'ativa' : ''}" onclick="HabitEngine.setLens('intermediario');if(typeof Profilo!=='undefined')Profilo.renderizar();">B1–B2</button>
              <button type="button" class="lens-pill ${lens === 'avancado' ? 'ativa' : ''}" onclick="HabitEngine.setLens('avancado');if(typeof Profilo!=='undefined')Profilo.renderizar();">C1–C2</button>
              <button type="button" class="lens-pill ${starter ? 'ativa' : ''}" onclick="HabitEngine.setStarterMode(${starter ? 'false' : 'true'});if(typeof Profilo!=='undefined')Profilo.renderizar();" title="Alternar Modo Primeiros Passos">🌱</button>
            </div>
          </div>
          <div class="competencia-metrics">
            <div class="comp-metric-box">
              <div class="comp-metric-val">${m.memoriaLonga21d}</div>
              <div class="comp-metric-lbl">${isIt ? 'Memoria lunga (≥21g)' : 'Memória longa (≥21 dias)'}</div>
            </div>
            <div class="comp-metric-box">
              <div class="comp-metric-val">${m.emConsolidacao7d}</div>
              <div class="comp-metric-lbl">${isIt ? 'In consolidamento (≥7g)' : 'Em consolidação (≥7 dias)'}</div>
            </div>
            <div class="comp-metric-box">
              <div class="comp-metric-val">${m.diasAtivosSemana}/7</div>
              <div class="comp-metric-lbl">${isIt ? 'Costanza settimanale' : 'Consistência na semana'}</div>
            </div>
            <div class="comp-metric-box">
              <div class="comp-metric-val">${m.coberturaA2Pct}%</div>
              <div class="comp-metric-lbl">${isIt ? 'Base A1–A2 appresa' : 'Base A1–A2 dominada'}</div>
            </div>
          </div>
        </div>
      `;
    },

    // ── 6. Ações do Hero "Hoje" (RF-01) ──────────────────────
    _coletarCartasDesbloqueadas() {
      const p = _getProgresso();
      const td = (typeof App !== 'undefined' && App.estado && App.estado.templosData) || {};
      const unlocked = (p && Array.isArray(p.templos_desbloqueados) && p.templos_desbloqueados.length)
        ? p.templos_desbloqueados
        : [1];
      const all = [];
      unlocked.forEach(num => {
        const d = td[num];
        if (d && Array.isArray(d.palavras)) {
          d.palavras.forEach(w => all.push({ ...w, templo_num: num }));
        }
      });
      return all;
    },

    iniciarSessaoHoje() {
      const lens = this.getLens();
      if (typeof App === 'undefined' || typeof App.navegar !== 'function') return;
      if (lens === 'iniciante') {
        App.navegar('flashcard');
        if (typeof Flashcards !== 'undefined' && typeof Flashcards.initRevisaoGeral === 'function') {
          Flashcards.initRevisaoGeral();
        }
      } else if (lens === 'intermediario') {
        const all = this._coletarCartasDesbloqueadas();
        const fd = (App.estado && App.estado.flashcardData) || {};
        const q = this.classificarFilaAntiAvalanche(all, fd);
        if (q.totalDevidas > 0 && typeof Flashcards !== 'undefined' && typeof Flashcards.initRevisaoGeral === 'function') {
          App.navegar('flashcard');
          Flashcards.initRevisaoGeral();
        } else {
          App.navegar('storie');
        }
      } else {
        App.navegar('grammatica');
      }
    },

    iniciarDiaCorrido() {
      if (typeof App === 'undefined' || typeof App.navegar !== 'function') return;
      App.navegar('flashcard');
      if (typeof Flashcards !== 'undefined' && typeof Flashcards.iniciarDiaCorrido === 'function') {
        Flashcards.iniciarDiaCorrido();
      } else if (typeof Flashcards !== 'undefined' && typeof Flashcards.init === 'function') {
        Flashcards.init(1);
      }
    },

    iniciarPreSono() {
      if (typeof App === 'undefined' || typeof App.navegar !== 'function') return;
      App.navegar('flashcard');
      if (typeof Flashcards !== 'undefined' && typeof Flashcards.iniciarRevisaoPreSono === 'function') {
        Flashcards.iniciarRevisaoPreSono();
      } else {
        this.iniciarDiaCorrido();
      }
    },

    // ── 7. Renderização do Hero Editorial "Hoje" (RF-01) ─────
    _renderWeekDots() {
      const diario = (() => {
        try { return JSON.parse(_getStorage('it_diario') || '{}'); }
        catch (_) { return {}; }
      })();
      const isIt = _isIt();
      const dayNames = isIt
        ? ['D', 'L', 'M', 'M', 'G', 'V', 'S']
        : ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
      const hoje = new Date();
      let ativos = 0;
      const dots = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(hoje);
        d.setDate(d.getDate() - i);
        const k = _localDateISO(d.getTime());
        const entry = diario[k];
        const cards = typeof entry === 'number' ? entry : (entry && entry.cards) || 0;
        const xp = (entry && entry.xp) || 0;
        const active = cards > 0 || xp > 0;
        if (active) ativos++;
        dots.push(`
          <div class="week-dot-wrap">
            <span class="week-dot ${active ? 'ativo' : ''} ${i === 0 ? 'hoje' : ''}" aria-label="${k}: ${active ? 'ativo' : 'pendente'}">${active ? '✓' : ''}</span>
            <span class="week-dot-lbl">${dayNames[d.getDay()]}</span>
          </div>
        `);
      }
      return `
        <div class="week-dots">
          ${dots.join('')}
          <span class="week-summary-pill">${ativos}/7 ${isIt ? 'giorni' : 'dias'}</span>
        </div>
      `;
    },

    renderTodayHero() {
      if (typeof document === 'undefined') return;
      const slot = document.getElementById('today-hero-slot');
      if (!slot) return;

      const isIt = _isIt();
      const lens = this.getLens();
      const metaMin = this.getMetaMinutos();
      const p = _getProgresso() || {};
      const fd = (typeof App !== 'undefined' && App.estado && App.estado.flashcardData) || {};
      const allCards = this._coletarCartasDesbloqueadas();
      const q = this.classificarFilaAntiAvalanche(allCards, fd, Date.now(), this.DEFAULT_DAILY_LIMIT);
      const streakEval = this.avaliarStreakCompassivo(p);
      const horaAtual = new Date().getHours();
      const ancora = this.getAncora();

      const starter = this.isStarterMode();
      const starterDay = this.getStarterDay();

      if (document.body && document.body.dataset) {
        document.body.dataset.lens = lens;
      }
      if (document.body && document.body.classList) {
        document.body.classList.toggle('starter-mode', starter);
      }

      const greetingByLens = isIt
        ? {
            iniciante: 'I tuoi prossimi 3 minuti',
            intermediario: 'Supera il plateau B1–B2',
            avancado: 'Affina la tua padronanza'
          }
        : {
            iniciante: 'Seus próximos 3 minutos',
            intermediario: 'Quebre o platô B1–B2',
            avancado: 'Afie sua fluência real'
          };

      const ctaLabel = isIt
        ? `Inizia la Sessione di Oggi (~${metaMin} min)`
        : `Começar Sessão de Hoje (~${metaMin} min)`;

      const quickLabel = isIt ? '⚡ Giornata Piena (2 min)' : '⚡ Dia Corrido (2 min)';
      const subText = ancora
        ? (isIt
            ? `Ancora di abitudine: ${this.formatAncoraPhrase(ancora)} (${ancora.hora})`
            : `Gatilho de hábito: ${this.formatAncoraPhrase(ancora)} (${ancora.hora})`)
        : (isIt
            ? 'Un passo chiaro al giorno batte ogni maratona.'
            : 'Um passo claro por dia vence qualquer maratona.');

      let alertHtml = '';
      if (streakEval.status === 'repair_available') {
        alertHtml += `
          <div class="habit-alert-banner repair">
            <span>${isIt
              ? `💚 Bentornato! Riprendi il tuo ritmo di ${streakEval.previousStreak} giorni con 2 minuti.`
              : `💚 Bom te ver de volta! Retome seu ritmo de ${streakEval.previousStreak} dias com 2 minutos.`}</span>
            <button type="button" class="habit-alert-btn" onclick="HabitEngine.repararStreak()">${isIt ? 'Riprendi ritmo' : 'Retomar ritmo'}</button>
          </div>`;
      } else if (streakEval.status === 'shield_used') {
        alertHtml += `
          <div class="habit-alert-banner repair">
            <span>${isIt
              ? `🛡️ Lo scudo ha protetto la tua serie di ${streakEval.streak} giorni!`
              : `🛡️ Escudo protegeu sua sequência de ${streakEval.streak} dias!`}</span>
          </div>`;
      } else if (streakEval.freshStart) {
        alertHtml += `
          <div class="habit-alert-banner">
            <span>${isIt
              ? '🌱 Nuova settimana, foglio bianco. Inizia leggero oggi.'
              : '🌱 Nova semana, folha em branco. Comece leve hoje.'}</span>
          </div>`;
      }

      if (q.avalancheAtiva) {
        alertHtml += `
          <div class="habit-alert-banner avalanche">
            <span>${isIt
              ? `🛡️ Scudo Anti-Valanga attivo: ${q.totalDevidas} ripassi divisi in ${q.filaHoje.length} per oggi.`
              : `🛡️ Escudo Anti-Avalanche ativo: ${q.totalDevidas} revisões divididas em ${q.filaHoje.length} para hoje (novos cards pausados).`}</span>
          </div>`;
      }

      if (horaAtual >= 19) {
        alertHtml += `
          <div class="habit-alert-banner">
            <span>${isIt
              ? '🌙 Consolidamento pre-sonno: ripassa le parole di oggi prima di dormire.'
              : '🌙 Consolidação pré-sono: revise leve as palavras de hoje antes de dormir.'}</span>
            <button type="button" class="habit-alert-btn" onclick="HabitEngine.iniciarPreSono()">${isIt ? 'Ripasso serale' : 'Revisão noturna'}</button>
          </div>`;
      }

      const memMeta = q.totalDevidas > 0
        ? (isIt ? `${q.filaHoje.length} oggi${q.avalancheAtiva ? ' (scudo)' : ''}` : `${q.filaHoje.length} hoje${q.avalancheAtiva ? ' (escudo)' : ''}`)
        : (isIt ? `${q.totalNovas} nuove pronte` : `${q.totalNovas} novas prontas`);

      if (starter) {
        const subStarter = ancora
          ? `Seu lembrete: ${this.formatAncoraPhrase(ancora)} (${ancora.hora})`
          : 'Um passinho de 3 minutos por dia, sem pressão e sem jargões.';
        slot.innerHTML = `
          <div class="today-hero today-hero-starter" id="today-hero-starter">
            <div class="today-hero-top">
              <div>
                <div class="starter-day-badge">🌱 Primeiros Passos · Dia ${starterDay} de 14</div>
                <h2 class="today-greeting">Ciao! Que bom te ver hoje</h2>
                <p class="today-sub">${subStarter}</p>
              </div>
              <button type="button" class="lens-pill" id="btn-toggle-complete-mode" onclick="HabitEngine.setStarterMode(false)">
                🧭 Modo Completo
              </button>
            </div>

            ${this._renderWeekDots()}

            <div class="today-cta-row">
              <button type="button" class="today-cta-primary" id="today-cta-starter" onclick="HabitEngine.iniciarSessaoPrimeirosPassos()">
                Começar meus 3 minutos →
              </button>
              <button type="button" class="today-cta-quick" id="today-cta-quick" onclick="HabitEngine.iniciarDiaCorrido()">
                ⚡ Revisão leve (2 min)
              </button>
            </div>

            ${alertHtml}

            <div class="starter-helper-row">
              <span>Quer explorar mais lições, histórias ou templos?</span>
              <button type="button" class="starter-expand-link" onclick="HabitEngine.setStarterMode(false)">Ver todos os 51 templos e módulos →</button>
            </div>
          </div>
        `;
        return;
      }

      const storiesCount = (typeof Storie !== 'undefined' && Storie.dados && Array.isArray(Storie.dados.storie) && Storie.dados.storie.length)
        ? Storie.dados.storie.length
        : 38;

      slot.innerHTML = `
        <div class="today-hero">
          <div class="today-hero-top">
            <div>
              <h2 class="today-greeting">${greetingByLens[lens]}</h2>
              <p class="today-sub">${subText}</p>
            </div>
            <div class="lens-pills" role="group" aria-label="${isIt ? 'Livello' : 'Lente de nível'}">
              <button type="button" class="lens-pill ${lens === 'iniciante' ? 'ativa' : ''}" onclick="HabitEngine.setLens('iniciante')">A1–A2</button>
              <button type="button" class="lens-pill ${lens === 'intermediario' ? 'ativa' : ''}" onclick="HabitEngine.setLens('intermediario')">B1–B2</button>
              <button type="button" class="lens-pill ${lens === 'avancado' ? 'ativa' : ''}" onclick="HabitEngine.setLens('avancado')">C1–C2</button>
              <button type="button" class="lens-pill" id="btn-toggle-starter-mode" onclick="HabitEngine.setStarterMode(true)" title="Ativar modo simples sem jargões">🌱</button>
            </div>
          </div>

          ${this._renderWeekDots()}

          <div class="today-cta-row">
            <button type="button" class="today-cta-primary" id="today-cta-primary" onclick="HabitEngine.iniciarSessaoHoje()">
              ${ctaLabel} →
            </button>
            <button type="button" class="today-cta-quick" id="today-cta-quick" onclick="HabitEngine.iniciarDiaCorrido()">
              ${quickLabel}
            </button>
          </div>

          ${alertHtml}

          <div class="today-bento">
            <button type="button" class="bento-tile" onclick="App.navegar('flashcard')">
              <span class="bento-tile-title">🃏 ${isIt ? 'Memoria (FSRS-5)' : 'Memória (FSRS-5)'}</span>
              <span class="bento-tile-meta">${memMeta}</span>
            </button>
            <button type="button" class="bento-tile fala" onclick="App.navegar('imitazione')">
              <span class="bento-tile-title">🗣️ ${isIt ? 'Pronuncia' : 'Fala'}</span>
              <span class="bento-tile-meta">${isIt ? 'Shadowing e ritmo' : '200 treinos fonéticos'}</span>
            </button>
            <button type="button" class="bento-tile leitura" onclick="App.navegar('storie')">
              <span class="bento-tile-title">📜 ${isIt ? 'Lettura i+1' : 'Leitura i+1'}</span>
              <span class="bento-tile-meta">${storiesCount} ${isIt ? 'storie' : 'histórias'}</span>
            </button>
            <button type="button" class="bento-tile estrutura" onclick="App.navegar('grammatica')">
              <span class="bento-tile-title">📚 ${isIt ? 'Grammatica NMA' : 'Gramática NMA'}</span>
              <span class="bento-tile-meta">${isIt ? '82 lezioni A1–C2' : '82 lições A1–C2'}</span>
            </button>
          </div>
        </div>
      `;
    }
  };

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('i18n:changed', () => {
      if (typeof HabitEngine.renderTodayHero === 'function') {
        HabitEngine.renderTodayHero();
      }
    });
  }

  return HabitEngine;
});
