// =============================================================================
// js/byok_ai.js — Camada Híbrida Opcional BYOK (8 Roleplays IT & Gerador i+1)
// Etapa it-v2-e3 | 100% opcional, fallback offline completo, chave sessionStorage
// =============================================================================

const ByokAI = {
  STORAGE_CONFIG_KEY: 'it_byok_config',
  STORAGE_SECRET_KEY: 'it_byok_key',

  PROVIDERS: {
    gemini: {
      id: 'gemini',
      label: 'Google Gemini (Flash)',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      placeholder: 'AIza...'
    },
    openai: {
      id: 'openai',
      label: 'OpenAI (GPT-4o mini)',
      endpoint: 'https://api.openai.com/v1/chat/completions',
      placeholder: 'sk-...'
    }
  },

  SCENARIOS: {
    aeroporto: {
      id: 'aeroporto',
      icone: '✈️',
      titulo: 'Aeroporto di Fiumicino',
      persona: 'Agente di Check-In',
      contexto_pt: 'Você está despachando sua mala no Aeroporto de Fiumicino em Roma.',
      falaInicial: 'Buongiorno! Posso vedere il Suo passaporto e la carta d’imbarco, per favore?',
      sugestoes: [
        'Buongiorno! Ecco il mio passaporto. Ho una valigia da imbarcare.',
        'Vorrei un posto vicino al finestrino, per favore.',
        'A che ora inizia l’imbarco?'
      ],
      branches: [
        { match: ['finestrino', 'posto', 'corridoio'], reply: 'Perfetto, Le assegno il posto 12A vicino al finestrino! Ha bagagli da stiva?', feedbackPt: 'Ótimo uso de "Vorrei un posto vicino al finestrino"!' },
        { match: ['valigia', 'bagaglio', 'imbarc'], reply: 'Grazie, la metta sulla bilancia. Ecco la Sua carta d’imbarco: gate E4!', feedbackPt: 'Muito natural usar "valigia da imbarcare" no aeroporto.' }
      ],
      followUps: ['Grazie! L’imbarco inizia tra 40 minuti al gate E4. Buon viaggio!']
    },
    bar: {
      id: 'bar',
      icone: '☕',
      titulo: 'Al Bar Italiano',
      persona: 'Barista',
      contexto_pt: 'Você entra em um bar clássico em Florença para pedir café da manhã.',
      falaInicial: 'Ciao! Buongiorno, cosa ti preparo stamattina?',
      sugestoes: [
        'Ciao! Un cappuccino e un cornetto alla crema, per favore.',
        'Vorrei un caffè macchiato e un bicchiere d’acqua.',
        'Quanto viene tutto?'
      ],
      branches: [
        { match: ['cornetto', 'cappuccino', 'brioche'], reply: 'Subito! Il cappuccino lo preferisci caldo o tiepido?', feedbackPt: 'Clássico italiano! Note: antes das 11h é o horário típico do cappuccino.' },
        { match: ['quanto', 'conto', 'pag'], reply: 'Sono 3 euro e 20. Puoi pagare alla cassa!', feedbackPt: 'Muito natural usar "Quanto viene?" em bares.' }
      ],
      followUps: ['Ecco a te, buona giornata!']
    },
    trattoria: {
      id: 'trattoria',
      icone: '🍝',
      titulo: 'Trattoria Romana',
      persona: 'Cameriere',
      contexto_pt: 'Você sentou em uma trattoria em Trastevere para jantar.',
      falaInicial: 'Buonasera! Benvenuti. Avete già scelto o vi porto prima dell’acqua?',
      sugestoes: [
        'Una bottiglia d’acqua frizzante, per favore. Cosa ci consiglia?',
        'Per primo vorrei una carbonara, e per secondo un’insalata.',
        'Ci potrebbe portare il conto, per favore?'
      ],
      branches: [
        { match: ['consigl', 'piatto', 'tipic'], reply: 'Stasera la nostra cacio e pepe è spettacolare, oppure la carbonara classica!', feedbackPt: 'Ótima pergunta: "Cosa ci consiglia?" sempre abre ótimas conversas.' },
        { match: ['conto', 'pag'], reply: 'Certo, arrivo subito con il conto. Com’è andata la cena?', feedbackPt: 'Perfeito! "Ci potrebbe portare il conto?" é educado e natural.' }
      ],
      followUps: ['Ottima scelta! Arriva tutto tra pochi minuti. Buon appetito!']
    },
    colloquio: {
      id: 'colloquio',
      icone: '💼',
      titulo: 'Colloquio di Lavoro',
      persona: 'Responsabile HR',
      contexto_pt: 'Primeira pergunta de uma entrevista para trabalhar em uma empresa italiana.',
      falaInicial: 'Grazie per essere qui oggi! Mi parli un po’ di Lei e della Sua esperienza.',
      sugestoes: [
        'Ho tre anni di esperienza nello sviluppo di prodotti digitali.',
        'Mi piace lavorare in team e risolvere problemi concreti.',
        'Sono molto motivato per questa opportunità in Italia.'
      ],
      branches: [
        { match: ['esperienza', 'anni', 'lavor'], reply: 'Molto interessante! Qual è il progetto di cui va più fiero?', feedbackPt: 'Boa postura formal com "Lei" e "Ho X anni di esperienza".' }
      ],
      followUps: ['Ottimo! Ha qualche domanda per noi sul team o sui prossimi passi?']
    },
    treno: {
      id: 'treno',
      icone: '🚆',
      titulo: 'Stazione Termini',
      persona: 'Bigliettaio',
      contexto_pt: 'Você precisa comprar um bilhete de trem de Roma para Milão.',
      falaInicial: 'Buongiorno! In cosa posso aiutarLa?',
      sugestoes: [
        'Vorrei un biglietto per Milano, solo andata.',
        'Da quale binario parte il prossimo treno?',
        'C’è uno sconto se prenoto andata e ritorno?'
      ],
      branches: [
        { match: ['binario', 'parte', 'orario'], reply: 'Il prossimo Frecciarossa parte dal binario 8 alle 14:30!', feedbackPt: 'Vocabulário essencial de viagem: "binario" = plataforma.' }
      ],
      followUps: ['Ecco il biglietto, buon viaggio! Non dimentichi di convalidarlo se è un regionale.']
    },
    riunione: {
      id: 'riunione',
      icone: '💻',
      titulo: 'Riunione di Lavoro',
      persona: 'Project Manager',
      contexto_pt: 'Alinhamento semanal com colegas italianos em projeto remoto.',
      falaInicial: 'Ciao a tutti! Come procede il lavoro questa settimana? Ci sono blocchi?',
      sugestoes: [
        'Ho finito la parte principale; oggi controllo gli ultimi dettagli.',
        'Sono bloccato in attesa della revisione di Marco.',
        'Possiamo fare una breve chiamata dopo pranzo?'
      ],
      branches: [
        { match: ['blocc', 'attesa', 'revis'], reply: 'Grazie per averlo segnalato subito! Sento Marco appena finiamo la riunione.', feedbackPt: 'Excelente! "Segnalare subito" é muito profissional.' }
      ],
      followUps: ['Perfetto, allora ci aggiorniamo domani mattina!']
    },
    negozio: {
      id: 'negozio',
      icone: '🛍️',
      titulo: 'In Boutique a Milano',
      persona: 'Commessa',
      contexto_pt: 'Você quer experimentar uma jaqueta e perguntar sobre outro tamanho.',
      falaInicial: 'Buongiorno! Se ha bisogno di una mano mi dica pure.',
      sugestoes: [
        'Grazie! Posso provare questa giacca in taglia media?',
        'Ce l’avete anche in nero o in blu scuro?',
        'Dove sono i camerini?'
      ],
      branches: [
        { match: ['taglia', 'provar', 'camerin'], reply: 'Certamente! I camerini sono in fondo a destra. Le porto subito la M.', feedbackPt: '"Posso provare...?" e "camerini" resolvem qualquer compra na Itália!' }
      ],
      followUps: ['Le sta benissimo! Vuole vederla anche in un altro colore?']
    },
    medico: {
      id: 'medico',
      icone: '🏥',
      titulo: 'In Farmacia',
      persona: 'Farmacista',
      contexto_pt: 'Você está viajando e precisa de algo leve para dor de cabeça.',
      falaInicial: 'Buongiorno, mi dica! Come posso aiutarLa?',
      sugestoes: [
        'Buongiorno, ho un leggero mal di testa da stamattina.',
        'Ha qualcosa senza ricetta per la gola?',
        'Quante compresse devo prendere al giorno?'
      ],
      branches: [
        { match: ['mal di testa', 'gola', 'febbr'], reply: 'Capisco. Le consiglio queste compresse dopo i pasti, con molta acqua.', feedbackPt: 'Estrutura útil: "Ho mal di testa / mal di gola" (sem artigo).' }
      ],
      followUps: ['Si riposi e beva molta acqua. Se non passa, senta un medico. Buona guarigione!']
    }
  },

  _chat: [],
  _scenarioId: 'bar',

  _ls() { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (_) { return null; } },
  _ss() { try { return typeof sessionStorage !== 'undefined' ? sessionStorage : null; } catch (_) { return null; } },
  _esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  getConfig() {
    const ls = this._ls();
    try {
      const cfg = JSON.parse((ls && ls.getItem(this.STORAGE_CONFIG_KEY)) || '{}');
      return { provider: cfg.provider === 'openai' ? 'openai' : 'gemini', persistKey: cfg.persistKey === true };
    } catch (_) {
      return { provider: 'gemini', persistKey: false };
    }
  },

  getKey() {
    const ss = this._ss();
    const ls = this._ls();
    try { return (ss && ss.getItem(this.STORAGE_SECRET_KEY)) || (ls && ls.getItem(this.STORAGE_SECRET_KEY)) || ''; }
    catch (_) { return ''; }
  },

  isConfigured() { return Boolean(this.getKey()); },

  saveConfig({ provider, apiKey, persistKey } = {}) {
    const ls = this._ls();
    const ss = this._ss();
    const prov = provider === 'openai' ? 'openai' : 'gemini';
    const persist = persistKey === true;
    const key = (typeof apiKey === 'string' && apiKey.trim()) ? apiKey.trim() : this.getKey();
    if (ls) { try { ls.setItem(this.STORAGE_CONFIG_KEY, JSON.stringify({ provider: prov, persistKey: persist })); } catch (_) {} }
    if (ss) { try { ss.removeItem(this.STORAGE_SECRET_KEY); } catch (_) {} }
    if (ls) { try { ls.removeItem(this.STORAGE_SECRET_KEY); } catch (_) {} }
    if (key) {
      const target = persist ? ls : ss;
      if (target) { try { target.setItem(this.STORAGE_SECRET_KEY, key); } catch (_) {} }
    }
    return { provider: prov, persistKey: persist, hasKey: Boolean(key) };
  },

  clearKey() {
    const ss = this._ss();
    const ls = this._ls();
    if (ss) { try { ss.removeItem(this.STORAGE_SECRET_KEY); } catch (_) {} }
    if (ls) {
      try {
        ls.removeItem(this.STORAGE_SECRET_KEY);
        ls.removeItem(this.STORAGE_CONFIG_KEY);
      } catch (_) {}
    }
    return true;
  },

  buildOfflineReply(scenarioId, userText) {
    const sc = this.SCENARIOS[scenarioId] || this.SCENARIOS.bar;
    const norm = String(userText || '').toLowerCase();
    for (const b of (sc.branches || [])) {
      if (b.match.some(m => norm.includes(m))) {
        return { reply: b.reply, feedbackPt: b.feedbackPt, offline: true };
      }
    }
    return {
      reply: (sc.followUps && sc.followUps[0]) || 'Perfetto! Continua pure così.',
      feedbackPt: 'Boa tentativa! Experimente usar uma das expressões sugeridas abaixo.',
      offline: true
    };
  },

  getDifficultWords(limit = 5) {
    const fd = (typeof App !== 'undefined' && App.estado && App.estado.flashcardData) || {};
    const vc = (typeof App !== 'undefined' && App.estado && Array.isArray(App.estado.vocabCache)) ? App.estado.vocabCache : [];
    const ids = Object.keys(fd)
      .filter(id => (fd[id]?.erros || 0) > 0 || (fd[id]?.lapses || 0) > 0)
      .sort((a, b) => (fd[b]?.erros || 0) - (fd[a]?.erros || 0))
      .slice(0, limit);
    const words = ids.map(id => vc.find(w => w.id === id)?.italiano).filter(Boolean);
    return words.length ? words : ['tempo', 'caffè', 'strada', 'ricordo', 'viaggio'];
  },

  buildStoryPrompt(nivel = 'B1') {
    const words = this.getDifficultWords(5);
    return `Crie uma história curta em italiano autêntico (nível ${nivel}) usando obrigatoriamente as palavras: ${words.join(', ')}.\nRetorne APENAS JSON no formato compatível com o app:\n{\n  "titulo": "...",\n  "titulo_pt": "...",\n  "nivel": "${nivel}",\n  "testo": [{ "italiano": "...", "portugues": "...", "parole": [{ "parola": "...", "traduzione": "..." }] }]\n}`;
  },

  // ── Modais ────────────────────────────────────────────────
  openRoleplayModal(scenarioId) {
    if (typeof document === 'undefined') return;
    if (scenarioId && this.SCENARIOS[scenarioId]) this._scenarioId = scenarioId;
    const sc = this.SCENARIOS[this._scenarioId];
    this._chat = [{ role: 'npc', text: sc.falaInicial, feedbackPt: sc.contexto_pt }];
    let host = document.getElementById('byok-roleplay-modal');
    if (!host) {
      host = document.createElement('div');
      host.id = 'byok-roleplay-modal';
      host.className = 'byok-modal-overlay';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.addEventListener('click', (e) => { if (e.target === host) host.remove(); });
      document.body.appendChild(host);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') document.getElementById('byok-roleplay-modal')?.remove();
      });
    }
    this._renderRoleplay();
  },

  _renderRoleplay() {
    const host = document.getElementById('byok-roleplay-modal');
    if (!host) return;
    const sc = this.SCENARIOS[this._scenarioId];
    const configured = this.isConfigured();
    host.innerHTML = `
      <div class="byok-modal-box">
        <div class="byok-modal-header">
          <div>
            <h3 class="byok-modal-title">🎭 Roleplay Italiano</h3>
            <span class="byok-status-pill ${configured ? 'ativa' : ''}">${configured ? '✨ BYOK Ativo' : '📴 Modo Prática Offline — não é IA conversacional'}</span>
          </div>
          <button type="button" class="byok-modal-close" aria-label="Fechar" onclick="document.getElementById('byok-roleplay-modal')?.remove()">×</button>
        </div>
        <div class="byok-scenarios-grid">
          ${Object.values(this.SCENARIOS).map(s => `
            <button type="button" class="byok-scenario-btn ${s.id === sc.id ? 'ativo' : ''}" onclick="ByokAI.openRoleplayModal('${s.id}')">
              <span>${s.icone}</span>
              <span>${this._esc(s.titulo)}</span>
            </button>`).join('')}
        </div>
        <div class="byok-chat-log" id="byok-chat-log">
          ${this._chat.map(m => {
            const safeTxt = m.text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            return `
              <div class="byok-msg ${m.role}">
                <div class="byok-msg-meta">
                  <span>${m.role === 'npc' ? this._esc(sc.persona) : 'Você'}</span>
                  ${m.role === 'npc' ? `<button type="button" class="byok-speak-btn" onclick="if(typeof App!=='undefined'&&App.pronunciar)App.pronunciar('${safeTxt}')">🔊</button>` : ''}
                </div>
                <div>${this._esc(m.text)}</div>
                ${m.feedbackPt ? `<div class="byok-msg-feedback">💡 ${this._esc(m.feedbackPt)}</div>` : ''}
              </div>`;
          }).join('')}
        </div>
        <div class="byok-quick-replies">
          ${sc.sugestoes.map(sug => {
            const safe = sug.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            return `<button type="button" class="byok-chip" onclick="ByokAI.sendRoleplayMessage('${safe}')">${this._esc(sug)}</button>`;
          }).join('')}
        </div>
        <div style="display:flex;gap:0.45rem">
          <input id="byok-rp-input" type="text" class="byok-input" placeholder="Responda em italiano..." onkeydown="if(event.key==='Enter')ByokAI.sendRoleplayMessage()">
          <button type="button" class="btn-primario" onclick="ByokAI.sendRoleplayMessage()">Enviar</button>
        </div>
      </div>`;
  },

  sendRoleplayMessage(preset) {
    const input = typeof document !== 'undefined' ? document.getElementById('byok-rp-input') : null;
    const text = String(preset != null ? preset : (input ? input.value : '')).trim();
    if (!text) return null;
    this._chat.push({ role: 'user', text });
    const resp = this.buildOfflineReply(this._scenarioId, text);
    this._chat.push({ role: 'npc', text: resp.reply, feedbackPt: resp.feedbackPt });
    if (input) input.value = '';
    this._renderRoleplay();
    return resp;
  },

  openStoryGeneratorModal(nivel = 'B1') {
    if (typeof document === 'undefined') return;
    const words = this.getDifficultWords(5);
    const prompt = this.buildStoryPrompt(nivel);
    let host = document.getElementById('byok-gen-modal');
    if (!host) {
      host = document.createElement('div');
      host.id = 'byok-gen-modal';
      host.className = 'byok-modal-overlay';
      host.setAttribute('role', 'dialog');
      host.setAttribute('aria-modal', 'true');
      host.addEventListener('click', (e) => { if (e.target === host) host.remove(); });
      document.body.appendChild(host);
    }
    host.innerHTML = `
      <div class="byok-modal-box">
        <div class="byok-modal-header">
          <h3 class="byok-modal-title">✨ Gerador de Histórias i+1</h3>
          <button type="button" class="byok-modal-close" aria-label="Fechar" onclick="document.getElementById('byok-gen-modal')?.remove()">×</button>
        </div>
        <p class="byok-desc">Focado nas suas palavras prioritárias para reforço contextual em italiano:</p>
        <div class="byok-words-chips">${words.map(w => `<span class="byok-word-pill">${this._esc(w)}</span>`).join('')}</div>
        <pre class="byok-prompt-pre" id="byok-gen-prompt">${this._esc(prompt)}</pre>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" class="btn-primario" onclick="if(navigator.clipboard)navigator.clipboard.writeText(document.getElementById('byok-gen-prompt').textContent);if(typeof App!=='undefined'&&App.notificar)App.notificar('📋 Prompt copiado!','sucesso');">📋 Copiar Prompt</button>
          <button type="button" class="btn-secondario" onclick="document.getElementById('byok-gen-modal')?.remove();if(typeof IAImport!=='undefined')IAImport.abrir('storia');">Abrir Importador IA</button>
        </div>
      </div>`;
  },

  _saveConfigUI() {
    if (typeof document === 'undefined') return;
    const prov = document.getElementById('byok-provider-select')?.value || 'gemini';
    const key = document.getElementById('byok-key-input')?.value || '';
    const persist = Boolean(document.getElementById('byok-persist-check')?.checked);
    this.saveConfig({ provider: prov, apiKey: key, persistKey: persist });
    if (typeof Profilo !== 'undefined' && typeof Profilo.renderizar === 'function') Profilo.renderizar();
  },

  renderProfileCard() {
    const cfg = this.getConfig();
    const active = this.isConfigured();
    return `
      <div class="profilo-card byok-card" id="byok-profile-card">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem">
          <div class="profilo-card-titulo" style="margin:0">🎭 Roleplay &amp; IA Opcional (BYOK)</div>
          <span class="byok-status-pill ${active ? 'ativa' : ''}">${active ? '✨ Chave ativa localmente' : '📴 Offline (padrão)'}</span>
        </div>
        <div class="byok-privacy-badge">🔒 Sua chave nunca entra em backups ou servidores próprios (sessionStorage padrão).</div>
        <p class="byok-desc">Pratique 8 cenários italianos reais (Bar, Trattoria, Aeroporto, Entrevista, Farmácia...) 100% offline ou conecte opcionalmente sua própria chave Gemini/OpenAI.</p>
        <div class="byok-actions-row">
          <button type="button" class="btn-primario" onclick="ByokAI.openRoleplayModal()">🎭 Abrir Roleplay</button>
          <button type="button" class="btn-secondario" onclick="ByokAI.openStoryGeneratorModal()">✨ Gerador i+1</button>
        </div>
        <details class="byok-details">
          <summary><span>⚙️ Configurar chave opcional (Gemini / OpenAI)</span><span>▾</span></summary>
          <div class="byok-form">
            <label class="byok-field-label" for="byok-provider-select">Provedor</label>
            <select id="byok-provider-select" class="byok-select">
              <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini (Flash)</option>
              <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI (GPT-4o mini)</option>
            </select>
            <label class="byok-field-label" for="byok-key-input">Chave de API (apenas no seu aparelho)</label>
            <input type="password" id="byok-key-input" class="byok-input" autocomplete="off" placeholder="${cfg.provider === 'openai' ? 'sk-...' : 'AIza...'}">
            <label class="byok-checkbox-row">
              <input type="checkbox" id="byok-persist-check" ${cfg.persistKey ? 'checked' : ''}>
              <span>Manter chave salva neste navegador (padrão: desmarcado / apaga ao fechar a aba).</span>
            </label>
            <div style="display:flex;gap:0.45rem;flex-wrap:wrap">
              <button type="button" class="btn-primario" onclick="ByokAI._saveConfigUI()">Salvar chave</button>
              <button type="button" class="btn-secondario" onclick="ByokAI.clearKey();if(typeof Profilo!=='undefined')Profilo.renderizar();">Apagar chave</button>
            </div>
          </div>
        </details>
      </div>
    `;
  }
};

if (typeof window !== 'undefined') window.ByokAI = ByokAI;
if (typeof globalThis !== 'undefined') globalThis.ByokAI = ByokAI;
if (typeof module !== 'undefined' && module.exports) module.exports = ByokAI;
