// ============================================================
// profilo.js — Student profile + weekly report
// ============================================================

const Profilo = {

  // ── Render full profile page ───────────────────────────────
  renderizar() {
    const container = document.getElementById('profilo-container');
    if (!container) return;

    const p  = App.estado.progresso  || {};
    const fd = App.estado.flashcardData || {};

    // ── Compute stats ──────────────────────────────────────
    let totalRevisoes = 0, totalAgain = 0, totalHard = 0, totalGood = 0, totalEasy = 0;
    let totalDominadas = 0, totalDificeis = 0, tempoEstimadoMin = 0;
    const categorias = {};

    for (const id in fd) {
      const sm = fd[id];
      const reps = sm.reps || sm.repeticoes || 0;
      totalRevisoes += reps;
      totalAgain += sm.erros || 0;
      // Approximate good/easy from reps (no exact breakdown stored)
      if ((sm.reps >= 3) || (sm.repeticoes >= 3) || (sm.stability > 7)) totalDominadas++;
      if ((sm.erros || 0) >= 3) totalDificeis++;
      // Category from vocab cache
      const palavra = (App.estado.vocabCache || []).find(w => w.id === id);
      if (palavra && palavra.categoria) {
        categorias[palavra.categoria] = (categorias[palavra.categoria] || 0) + reps;
      }
    }
    // ~8s per card average
    tempoEstimadoMin = Math.round(totalRevisoes * 8 / 60);

    // Use stored data_inicio; fall back to ultimo_estudo (approximate).
    // Never fall back to Date.now() — that would show today for old saves.
    const dataInicio = (p.data_inicio || p.ultimo_estudo)
      ? new Date(p.data_inicio || p.ultimo_estudo).toLocaleDateString('pt-BR')
      : '—';

    // Sort categories by usage
    const topCats = Object.entries(categorias)
      .sort((a,b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat, n]) => `${cat} (${n})`).join(', ') || '—';

    // ── Weekly report data ─────────────────────────────────
    const semana = this._dadosSemana();

    // ── Quiz history stats ─────────────────────────────────
    let quizAcuracia = '—';
    try {
      const hist = JSON.parse(localStorage.getItem('it_quiz_historico') || '[]');
      if (hist.length > 0) {
        const media = hist.reduce((s, h) => s + (h.pontuacao || 0), 0) / hist.length;
        quizAcuracia = Math.round(media) + '%';
      }
    } catch(e) {}

    // ── Build HTML ─────────────────────────────────────────
    const currentSpeed = (p.audio_rate !== undefined) ? p.audio_rate : 0.85;

    container.innerHTML = `
      <!-- Stats grid -->
      <div class="profilo-grid">

        ${(typeof HabitEngine !== 'undefined' && typeof HabitEngine.renderCompetenciaCard === 'function') ? HabitEngine.renderCompetenciaCard() : ''}
        ${(typeof ByokAI !== 'undefined' && typeof ByokAI.renderProfileCard === 'function') ? ByokAI.renderProfileCard() : ''}
        ${(typeof SyncEngine !== 'undefined' && typeof SyncEngine.renderProfileCard === 'function') ? SyncEngine.renderProfileCard() : ''}

        <!-- General stats -->
        <div class="profilo-card">
          <div class="profilo-card-titulo">${I18n.t('prof_stats_gerais')}</div>
          ${this._row(I18n.t('prof_nivel_atual'), `${p.nivel || 1}`)}
          ${this._row(I18n.t('prof_xp_total'), `${(p.xp || 0).toLocaleString()} XP`)}
          ${this._row(I18n.t('prof_streak_atual'), `${p.streak || 0} 🔥 ${I18n.t('hm_dias')}`)}
          ${this._row(I18n.t('prof_fc_revisadas'), `${totalRevisoes.toLocaleString()}`)}
          ${this._row(I18n.t('prof_palavras_dom'), `${totalDominadas}`)}
          ${this._row(I18n.t('prof_palavras_dif'), totalDificeis > 0 ? `<span style="color:#C0392B">⚠️ ${totalDificeis}</span>` : '0')}
          ${this._row(I18n.t('prof_tempo_est'), `${tempoEstimadoMin} min`)}
          ${this._row(I18n.t('prof_templos_desb'), `${(p.templos_desbloqueados||[]).length} / 51`)}
          ${this._row(I18n.t('prof_acc_quiz'), quizAcuracia)}
        </div>

        <!-- Weekly report -->
        <div class="profilo-card">
          <div class="profilo-card-titulo">${I18n.t('prof_esta_semana')}</div>
          ${this._renderGrafico(semana)}
          ${this._row(I18n.t('prof_tot_sessoes'), `${semana.totalSessoes}`)}
          ${this._row(I18n.t('prof_cards_est'), `${semana.totalCards}`)}
          ${this._row(I18n.t('prof_xp_ganho'), `${semana.totalXP} XP`)}
          ${this._row(I18n.t('prof_dias_ativos'), `${semana.giorniAttivi} / 7`)}
        </div>

        <!-- Configuração de Áudio & Voz Italiana -->
        <div class="profilo-card">
          <div class="profilo-card-titulo">${I18n.t('prof_velocidade_audio') || '🎧 Configuração de Áudio & Voz'}</div>
          
          <div style="margin-bottom: 1rem;">
            <label for="select-voz-italiana" style="font-size: 0.85rem; font-weight: 700; color: var(--cor-inchiostro); display: block; margin-bottom: 0.35rem;">
              🗣️ Voz Italiana (Sintetizador)
            </label>
            <select id="select-voz-italiana" aria-label="Voz Italiana (Sintetizador)" onchange="Profilo.salvarVozItaliana(this.value)" style="width: 100%; padding: 0.55rem 0.8rem; border-radius: 8px; border: 1.5px solid #dcd3c5; font-family: inherit; font-size: 0.9rem; background: var(--cor-pergamena, #fbf7ee); color: var(--cor-inchiostro);">
              ${Profilo.renderizarOpcoesVozes ? Profilo.renderizarOpcoesVozes() : '<option value="">Padrão do Sistema</option>'}
            </select>
            <button type="button" class="btn-secondario" onclick="if(typeof AudioUI!=='undefined'&&AudioUI.VoiceSelector)AudioUI.VoiceSelector.open()" style="margin-top:0.45rem;width:100%;font-size:0.82rem">
              🎛️ Explorar e Testar Vozes (IT / Neural)
            </button>
            <div style="font-size: 0.75rem; color: #7f6e5d; margin-top: 0.3rem;">
              ✨ Vozes <em>Natural/Online/Neural</em> proporcionam pronúncia autêntica humana.
            </div>

            <!-- Banner Voz Neural Offline WebAssembly -->
            <div id="card-voz-neural-status" style="margin-top:0.75rem;padding:0.75rem;border-radius:8px;background:rgba(212,168,67,0.12);border:1px solid rgba(212,168,67,0.3)">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.35rem">
                <span style="font-size:0.82rem;font-weight:700;color:#5c3a18">🎙️ Voz Neural Offline (WASM)</span>
                <span id="badge-voz-neural" style="font-size:0.7rem;font-weight:700;padding:0.15rem 0.45rem;border-radius:999px;background:${(typeof VoiceEngine !== 'undefined' && VoiceEngine.statusVozNeural().instalada) ? '#1E7E44' : '#5A4535'};color:#fff">
                  ${(typeof VoiceEngine !== 'undefined' && VoiceEngine.statusVozNeural().instalada) ? 'Ativa' : 'Disponível'}
                </span>
              </div>
              <div style="font-size:0.75rem;color:#7a6245;line-height:1.4;margin-bottom:0.5rem">
                Sintetiza áudios com qualidade neural direto no seu aparelho, sem servidores e sem internet.
              </div>
              <div id="progresso-voz-neural-wrap" style="display:none;margin-bottom:0.5rem">
                <div style="height:6px;width:100%;background:#e0d6c4;border-radius:3px;overflow:hidden">
                  <div id="barra-voz-neural" style="height:100%;width:0%;background:#2A9D8F;transition:width 0.2s"></div>
                </div>
                <div id="texto-progresso-voz" style="font-size:0.7rem;color:#666;text-align:right;margin-top:2px">0%</div>
              </div>
              <div style="display:flex;gap:0.4rem;flex-wrap:wrap">
                <button type="button" id="btn-gerenciar-voz-neural" class="btn-secondario" onclick="Profilo.gerenciarVozNeural()" style="font-size:0.76rem;padding:0.3rem 0.6rem">
                  ${(typeof VoiceEngine !== 'undefined' && VoiceEngine.statusVozNeural().instalada) ? '🔄 Reinstalar Voz' : '⬇️ Baixar Pacote (~28 MB)'}
                </button>
                <button type="button" class="btn-secondario" onclick="Profilo.limparCacheAudio()" style="font-size:0.76rem;padding:0.3rem 0.6rem">
                  🗑️ Limpar Cache Áudio
                </button>
              </div>
            </div>
          </div>

          <label for="audio-speed-slider" style="font-size: 0.85rem; font-weight: 700; color: var(--cor-inchiostro); display: block; margin-bottom: 0.2rem;">
            ⚡ Velocidade de Reprodução
          </label>
          <div style="display:flex; align-items:center; gap:10px; margin-top:5px;">
            <span style="font-size:1.5rem" aria-hidden="true">🐢</span>
            <input type="range" id="audio-speed-slider" aria-label="Velocidade de Reprodução do Áudio" min="0.5" max="1.5" step="0.05" value="${currentSpeed}" 
                   onchange="Profilo.salvarAudioSpeed(this.value)" oninput="document.getElementById('audio-speed-display').textContent = this.value + 'x'" style="flex:1;">
            <span style="font-size:1.5rem" aria-hidden="true">🐇</span>
          </div>
          <div style="text-align:center; margin-top:5px; font-weight:bold; color: #9B2335;" id="audio-speed-display">${currentSpeed}x</div>
          
          <button class="btn-secondario" onclick="App.pronunciar('Buongiorno! Questo è un test della voce italiana.')" style="margin-top:12px; width:100%;">
            ${I18n.t('prof_testar_audio') || '🔊 Testar Áudio'}
          </button>
        </div>

        <!-- Categories -->
        <div class="profilo-card">
          <div class="profilo-card-titulo">${I18n.t('prof_cats_est')}</div>
          <div style="font-size:0.87rem;color:#666;line-height:1.8;">${topCats}</div>
        </div>

        <!-- O Espelho / Diagnóstico de Vocabulário -->
        <div class="profilo-card" id="profilo-card-espelho">
          <div class="profilo-card-titulo">🔬 O Espelho • Nível CEFR & Vocabulário Real</div>
          ${(() => {
            const diag = (typeof AppState !== 'undefined' && AppState.estado?.progresso?.vocab_diagnostico);
            if (diag && diag.confiavel && diag.estimativa_passiva) {
              return `
                <div style="display:flex;align-items:center;gap:1.25rem;margin:0.75rem 0;">
                  <div style="font-size:1.8rem;font-weight:900;color:#FFF;background:linear-gradient(135deg, #9B2335, #7B1B2A);width:60px;height:60px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(155,35,53,0.3);flex-shrink:0;">
                    ${diag.nivel_cefr || 'A1'}
                  </div>
                  <div>
                    <div style="font-weight:700;font-size:1.05rem;color:var(--cor-inchiostro, #2C1810);">
                      ${diag.estimativa_passiva.toLocaleString()} palavras reconhecidas
                    </div>
                    <div style="font-size:0.82rem;color:#666;margin-top:2px;">
                      Produção ativa: ~${diag.estimativa_ativa.toLocaleString()} lemas • ${Math.round((diag.estimativa_passiva / 3000) * 100)}% da autonomia (Laufer 95%)
                    </div>
                  </div>
                </div>
                <button type="button" class="btn-secondario" style="width:100%;font-size:0.85rem;margin-top:0.5rem;" onclick="VocabDiagnostic.iniciar()">
                  🔄 Refazer Diagnóstico Lexical (&lt; 3 min)
                </button>
              `;
            } else {
              return `
                <p style="font-size:0.85rem;color:#666;margin:0.5rem 0 0.75rem 0;line-height:1.5;">
                  Você ainda não mediu seu vocabulário objetivo. Faça o teste adaptativo de 3 minutos para descobrir seu nível (A1→C2) e distância até a fluência autônoma!
                </p>
                <button type="button" class="btn-primario" style="width:100%;font-size:0.88rem;" onclick="VocabDiagnostic.iniciar()">
                  ⚡ Fazer Diagnóstico Rápido (&lt; 3 min)
                </button>
              `;
            }
          })()}
        </div>

                <!-- Conquistas -->
        <div class="profilo-card">
          <div class="profilo-card-titulo">${I18n.t('prof_traguardi')}</div>
          ${typeof Conquistas !== 'undefined' ? Conquistas.renderizarPainelCompleto() : ''}
        </div>

        <!-- Lembretes push — só renderiza se o módulo estiver carregado e a API disponível -->
        ${(typeof Notificacoes !== 'undefined')
          ? `<div class="profilo-card" style="margin-top:0">${Notificacoes.renderizarCard()}</div>`
          : ''}

        <div class="profilo-card" style="margin-top:1.5rem">
          <div class="profilo-card-titulo">${I18n.t('prof_gestao_dati')}</div>
          <p style="font-size:0.85rem; color:#666; margin-bottom:1rem;">${I18n.t('prof_backup_desc')}</p>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button class="btn-secondario" onclick="Profilo.exportarDados()">${I18n.t('prof_exp_backup')}</button>
            <button class="btn-secondario" onclick="document.getElementById('backup-input').click()">${I18n.t('prof_imp_backup')}</button>
            <button style="margin-left:auto; background:#C0392B; color:white; border:none; padding:0.4rem 1rem; border-radius:12px; cursor:pointer; font-weight:700;" onclick="Profilo.resetProgresso()">${I18n.t('prof_azzera')}</button>
          </div>
          <!-- Tour & Diagnóstico -->
          <div style="border-top:1px solid #f0e8d8;padding-top:0.8rem;margin-top:0.8rem;display:flex;flex-direction:column;gap:0.4rem">
            <button class="btn-secondario" style="width:100%;font-size:0.85rem" onclick="App.navegar('templi');setTimeout(()=>Tour.reiniciar(),200)">
              🗺️ Ver tour introdutório novamente
            </button>
            <button class="btn-secondario" style="width:100%;font-size:0.85rem" onclick="App.abrirHealthCheck()">
              🩺 Diagnóstico PWA (Health Check)
            </button>
          </div>
          <!-- Conteúdo Criado por Mim -->
          <div style="border-top:1px solid #f0e8d8;padding-top:0.8rem;margin-top:0.8rem">
            <div style="font-size:0.78rem;font-weight:700;color:#9B2335;margin-bottom:0.3rem">${I18n.t('prof_conteudo_criado')}</div>
            <div style="font-size:0.75rem;color:var(--cor-inchiostro-claro,#5A4535);margin-bottom:0.5rem">
              ${I18n.idioma==='it'
                ? 'Canzoni, dialoghi, storie, imitazioni e vocabolario aggiunti manualmente o via IA.'
                : 'Músicas, diálogos, histórias, imitações e vocabulário adicionados manualmente ou via IA.'}
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
              <button class="btn-secondario" onclick="Profilo.exportarConteudoCustom()" style="font-size:0.82rem">
                ⬇️ ${I18n.idioma==='it' ? 'Esporta Contenuto' : 'Exportar Conteúdo'}
              </button>
              <button class="btn-secondario" onclick="document.getElementById('custom-input').click()" style="font-size:0.82rem">
                ⬆️ ${I18n.idioma==='it' ? 'Importa Contenuto' : 'Importar Conteúdo'}
              </button>
            </div>
          </div>
        </div>

      </div>`;

    // Render conquistas badges
    if (typeof Conquistas !== 'undefined') {
      Conquistas.renderizarPainel('profilo-conquistas');
    }
    this.atualizarSelectVozes();
  },

  // ── Salvar Audio Speed ────────────────────────────────────
  salvarAudioSpeed(valor) {
    try { localStorage.setItem('it_audio_speed', valor); } catch (_) {}
    if (typeof App === 'undefined') return;
    const p = App.estado.progresso;
    if (!p) return;
    p.audio_rate = parseFloat(valor);
    App.salvarProgresso();
    if (typeof App.atualizarAudioSpeedUI === 'function') App.atualizarAudioSpeedUI();
    const display = document.getElementById('audio-speed-display');
    if (display) display.textContent = valor + 'x';
  },

  // ── Build last-7-days chart data ──────────────────────────
  _dadosSemana() {
    const diario = (() => {
      try { return JSON.parse(localStorage.getItem('it_diario') || '{}'); }
      catch(e) { return {}; }
    })();

    const hoje = new Date();
    const dias = [];
    let totalCards = 0, totalSessoes = 0, totalXP = 0, giorniAttivi = 0;

    for (let i = 6; i >= 0; i--) {
      const d = new Date(hoje);
      d.setDate(d.getDate() - i);
      const key = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      // _lerEntrada handles both legacy number format and new {cards,xp} format
      const entry = (typeof Calor !== 'undefined')
        ? Calor._lerEntrada(diario[key])
        : { cards: (typeof diario[key] === 'number' ? diario[key] : (diario[key] || {}).cards || 0), xp: (diario[key] || {}).xp || 0 };
      const cards   = entry.cards;
      const xpDia   = entry.xp;
      const sessoes = cards > 0 ? 1 : 0;
      dias.push({ dia: d.toLocaleDateString('pt-BR', { weekday:'short' }).slice(0,3), cards, xp: xpDia, sessoes });
      totalCards   += cards;
      totalSessoes += sessoes;
      totalXP      += xpDia;
      if (cards > 0) giorniAttivi++;
    }

    // Add quiz XP from it_quiz_historico (not stored in diário)
    try {
      const hist = JSON.parse(localStorage.getItem('it_quiz_historico') || '[]');
      const semanaAtras = Date.now() - 7 * 86400000;
      totalXP += hist.filter(h => h.data >= semanaAtras).reduce((s, h) => s + (h.xp_ganho || 0), 0);
    } catch(e) {}

    return { dias, totalCards, totalSessoes, totalXP, giorniAttivi };
  },

  // ── Render bar chart ──────────────────────────────────────
  _renderGrafico(semana) {
    const max = Math.max(1, ...semana.dias.map(d => d.cards));
    const bars = semana.dias.map(d => {
      const h = Math.round((d.cards / max) * 68);
      return `
        <div class="chart-bar-wrap">
          <div class="chart-val">${d.cards || ''}</div>
          <div class="chart-bar" style="height:${h}px"></div>
          <div class="chart-day">${d.dia}</div>
        </div>`;
    }).join('');
    return `<div class="relatorio-chart">${bars}</div>`;
  },

  // ── Seletor de Vozes Italianas (VoiceEngine) ───────────
  renderizarOpcoesVozes() {
    const selecionada = localStorage.getItem('it_voz_preferida') || 'auto';
    const autoOpcao = `<option value="auto" ${(selecionada === 'auto' || selecionada === 'wasm_neural') ? 'selected' : ''}>⭐ Melhor Voz Humana do Dispositivo (Recomendado)</option>`;

    if (typeof VoiceEngine === 'undefined') {
      return autoOpcao + '<option value="">Padrão do Sistema</option>';
    }

    const vozes = VoiceEngine.obterMelhoresVozesItalianas();
    if (!vozes.length) {
      return autoOpcao + '<option value="">Padrão do Navegador (it-IT)</option>';
    }

    const opcoesNativas = vozes.map(v => {
      const isSel = (v.name === selecionada) ? 'selected' : '';
      let badge = '';
      const nomeLower = v.name.toLowerCase();
      if (nomeLower.includes('natural') || nomeLower.includes('online') || nomeLower.includes('neural')) {
        badge = ' ✨ Neural';
      } else if (nomeLower.includes('premium') || nomeLower.includes('enhanced')) {
        badge = ' 💎 Premium';
      } else if (nomeLower.includes('google')) {
        badge = ' 🌐 Google';
      }
      return `<option value="${v.name}" ${isSel}>${v.name}${badge} (${v.lang})</option>`;
    }).join('');

    return autoOpcao + opcoesNativas;
  },

  gerenciarVozNeural() {
    if (typeof VoiceEngine === 'undefined') return;

    const wrapProgresso = document.getElementById('progresso-voz-neural-wrap');
    const barra = document.getElementById('barra-voz-neural');
    const textoProgresso = document.getElementById('texto-progresso-voz');
    const badge = document.getElementById('badge-voz-neural');
    const btnAcao = document.getElementById('btn-gerenciar-voz-neural');

    if (wrapProgresso) wrapProgresso.style.display = 'block';
    if (barra) barra.style.width = '0%';
    if (textoProgresso) textoProgresso.textContent = 'Iniciando download...';
    if (btnAcao) btnAcao.disabled = true;

    const jaInstalada = VoiceEngine.statusVozNeural().instalada;

    VoiceEngine.baixarVozNeural(
      (percent) => {
        if (barra) barra.style.width = percent + '%';
        if (textoProgresso) textoProgresso.textContent = percent + '% baixado';
      },
      () => {
        if (wrapProgresso) wrapProgresso.style.display = 'none';
        if (btnAcao) {
          btnAcao.disabled = false;
          btnAcao.textContent = '🔄 Reinstalar Voz';
        }
        if (badge) {
          badge.textContent = 'Ativa';
          badge.style.background = '#2A9D8F';
        }
        localStorage.setItem('it_voz_preferida', 'wasm_neural');
        this.atualizarSelectVozes();
        if (typeof App !== 'undefined') {
          App.notificar('🎙️ Voz Neural instalada e pronta!', 'sucesso');
          App.pronunciar('Benvenuto! La voce neurale è attiva e pronta per la lettura.');
        }
      },
      (err) => {
        if (wrapProgresso) wrapProgresso.style.display = 'none';
        if (btnAcao) btnAcao.disabled = false;
        if (typeof App !== 'undefined') {
          App.notificar('❌ Erro no download da voz neural: ' + err, 'erro');
        }
      },
      jaInstalada
    );
  },

  async limparCacheAudio() {
    if (typeof AudioCache === 'undefined') return;
    const stats = await AudioCache.estatisticas();
    if (stats.itens === 0) {
      if (typeof App !== 'undefined') App.notificar('ℹ️ O cache de áudio já está vazio.', 'info');
      return;
    }
    const mb = (stats.bytes / (1024 * 1024)).toFixed(1);
    if (!confirm(`Deseja limpar ${stats.itens} arquivos de áudio em cache (~${mb} MB)?`)) return;

    await AudioCache.limpar();
    if (typeof App !== 'undefined') {
      App.notificar(`🧹 ${stats.itens} áudios removidos do cache local!`, 'sucesso');
    }
  },

  atualizarSelectVozes() {
    const sel = document.getElementById('select-voz-italiana');
    if (!sel || typeof this.renderizarOpcoesVozes !== 'function') return;

    const html = this.renderizarOpcoesVozes();
    if (html && html !== sel.innerHTML) {
      const valorAntes = sel.value;
      sel.innerHTML = html;
      if (valorAntes && sel.querySelector(`option[value="${valorAntes}"]`)) {
        sel.value = valorAntes;
      }
    }
  },

  salvarVozItaliana(nome) {
    if (nome) {
      localStorage.setItem('it_voz_preferida', nome);
      if (nome === 'wasm_neural') {
        localStorage.setItem('it_usar_voz_neural', 'true');
      } else {
        localStorage.setItem('it_usar_voz_neural', 'false');
      }
      if (typeof VoiceEngine !== 'undefined') {
        VoiceEngine._cacheVozes = null;
      }
      if (typeof App !== 'undefined') {
        App._vozItaliana = null;
        App._vozItalianaResolvida = false;
        App.notificar('🗣️ Voz italiana atualizada!', 'sucesso');
        App.pronunciar('Ottimo! Questa voce è pronta.');
      }
    }
  },



  _safeParseStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null || raw === undefined || raw === '') return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.warn(`[Profilo] Chave '${key}' corrompida no localStorage, usando fallback:`, err);
      return fallback;
    }
  },

  _validarPayloadBackup(backup) {
    if (!backup || typeof backup !== 'object' || Array.isArray(backup)) {
      throw new Error('Arquivo de backup inválido (conteúdo não é um objeto JSON)');
    }
    if (!backup.versao || typeof backup.versao !== 'number' || backup.versao < 1) {
      throw new Error('Versão de backup ausente ou inválida');
    }
    if (!backup.progresso || typeof backup.progresso !== 'object' || Array.isArray(backup.progresso)) {
      throw new Error('Dados de progresso ausentes ou corrompidos no backup');
    }
    // Verifica subcampos vitais
    if (typeof backup.progresso.nivel !== 'number' || backup.progresso.nivel < 1) {
      throw new Error('Campo "nivel" inválido no progresso do backup');
    }
    if (typeof backup.progresso.xp !== 'number' || backup.progresso.xp < 0) {
      throw new Error('Campo "xp" inválido no progresso do backup');
    }
    if (!Array.isArray(backup.progresso.templos_desbloqueados) || backup.progresso.templos_desbloqueados.length === 0) {
      throw new Error('Campo "templos_desbloqueados" inválido no backup (deve ser lista com ao menos 1 templo)');
    }

    if (backup.flashcards && (typeof backup.flashcards !== 'object' || Array.isArray(backup.flashcards))) {
      throw new Error('Coleção de flashcards malformada no backup');
    }
    if (backup.diario && (typeof backup.diario !== 'object' || Array.isArray(backup.diario))) {
      throw new Error('Registro de diário malformado no backup');
    }
    if (backup.quiz_historico && !Array.isArray(backup.quiz_historico)) {
      throw new Error('Histórico de quiz malformado no backup (deve ser lista)');
    }
    if (backup.storie_lidas && !Array.isArray(backup.storie_lidas)) {
      throw new Error('Histórico de histórias lidas malformado no backup');
    }
    return true;
  },

  _sanitizarBookmarks(bookmarksObj) {
    if (!bookmarksObj || typeof bookmarksObj !== 'object' || Array.isArray(bookmarksObj)) {
      return Object.create(null);
    }
    const clean = Object.create(null);
    const BM_REGEX = /^it_book_bm_[a-zA-Z0-9_-]+$/;
    let count = 0;
    const MAX_BOOKMARKS = 100;

    for (const [k, v] of Object.entries(bookmarksObj)) {
      if (count >= MAX_BOOKMARKS) break;
      if (typeof k === 'string' && k.length <= 64 && BM_REGEX.test(k)) {
        if (typeof v === 'string' || typeof v === 'number') {
          clean[k] = String(v).slice(0, 1024);
          count++;
        }
      }
    }
    return clean;
  },

  // ── Exportar backup ───────────────────────────────────────
  exportarDados() {
    try {
      // Coleta todos os marcadores de página de livros válidos
      const bookmarks = {};
      const BM_REGEX = /^it_book_bm_[a-zA-Z0-9_-]+$/;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && BM_REGEX.test(k)) {
          bookmarks[k] = localStorage.getItem(k);
        }
      }

      const backup = {
        versao: 4,
        data: new Date().toISOString(),
        progresso:              this._safeParseStorage('it_progresso', null),
        flashcards:             this._safeParseStorage('it_flashcards', {}),
        diario:                 this._safeParseStorage('it_diario', {}),
        quiz_historico:         this._safeParseStorage('it_quiz_historico', []),
        storie_lidas:           this._safeParseStorage('it_storie_lidas', []),
        onboarding:             localStorage.getItem('it_onboarding_done'),
        tema:                   localStorage.getItem('it_tema'),
        idioma:                 localStorage.getItem('it_idioma') || 'pt',
        som:                    localStorage.getItem('it_som'),
        sidebar_pinned:         localStorage.getItem('it_sidebar_pinned'),
        audio_speed:            localStorage.getItem('it_audio_speed') || '0.85',
        voz_preferida:          localStorage.getItem('it_voz_preferida') || null,
        usar_voz_neural:        localStorage.getItem('it_usar_voz_neural'),
        voz_neural_instalada:   localStorage.getItem('it_voz_neural_instalada'),
        imersao_usada:          localStorage.getItem('it_imersao_usada'),
        palavra_dia:            localStorage.getItem('it_palavra_dia'),
        tour_done:              localStorage.getItem('it_tour_done'),
        ultimo_aviso_backup:    localStorage.getItem('it_ultimo_aviso_backup'),
        bookmarks:              bookmarks,
        // conteúdo customizado
        canzoni_custom:         this._safeParseStorage('it_canzoni_custom', []),
        dialoghi_custom:        this._safeParseStorage('it_dialoghi_custom', []),
        storie_custom:          this._safeParseStorage('it_storie_custom', []),
        imitazioni_custom:      this._safeParseStorage('it_imitazioni_custom', []),
        vocab_custom:           this._safeParseStorage('it_vocab_custom', []),
        // preferências de ocultação
        canzoni_ocultas:        this._safeParseStorage('it_canzoni_ocultas', []),
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `italiano_backup_${new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      App.notificar('notif_backup_exp', 'sucesso');
    } catch (err) {
      console.error('[Profilo.exportarDados] Falha na exportação:', err);
      App.notificar('Erro ao gerar exportação: ' + err.message, 'erro');
    }
  },

  // ── Importar backup ───────────────────────────────────────
  importarDados(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const backup = JSON.parse(e.target.result);
        this._validarPayloadBackup(backup);

        if (!confirm(I18n.t('prof_confirm_importar'))) return;

        // Sanitiza dados de progresso e flashcards via AppState
        const progressoSanitizado = (typeof AppState !== 'undefined' && AppState._sanitizeProgresso)
          ? AppState._sanitizeProgresso(backup.progresso)
          : backup.progresso;

        const flashcardsSanitizados = (backup.flashcards && typeof AppState !== 'undefined' && AppState._sanitizeFlashcards)
          ? AppState._sanitizeFlashcards(backup.flashcards)
          : (backup.flashcards || {});

        const bookmarksSanitizados = this._sanitizarBookmarks(backup.bookmarks);

        // Mapeia todas as operações pretendidas
        const operacoes = new Map();
        operacoes.set('it_progresso', JSON.stringify(progressoSanitizado));
        operacoes.set('it_flashcards', JSON.stringify(flashcardsSanitizados));
        if (backup.diario) operacoes.set('it_diario', JSON.stringify(backup.diario));
        if (backup.quiz_historico) operacoes.set('it_quiz_historico', JSON.stringify(backup.quiz_historico));
        if (backup.storie_lidas) operacoes.set('it_storie_lidas', JSON.stringify(backup.storie_lidas));

        if (backup.onboarding != null) operacoes.set('it_onboarding_done', String(backup.onboarding));
        if (backup.tema != null) operacoes.set('it_tema', String(backup.tema));
        if (backup.idioma != null) operacoes.set('it_idioma', String(backup.idioma));
        if (backup.som !== undefined && backup.som !== null) operacoes.set('it_som', String(backup.som));
        if (backup.sidebar_pinned !== undefined && backup.sidebar_pinned !== null) operacoes.set('it_sidebar_pinned', String(backup.sidebar_pinned));
        if (backup.audio_speed != null) operacoes.set('it_audio_speed', String(backup.audio_speed));
        if (backup.voz_preferida != null) operacoes.set('it_voz_preferida', String(backup.voz_preferida));
        if (backup.usar_voz_neural !== undefined && backup.usar_voz_neural !== null) operacoes.set('it_usar_voz_neural', String(backup.usar_voz_neural));
        if (backup.voz_neural_instalada !== undefined && backup.voz_neural_instalada !== null) operacoes.set('it_voz_neural_instalada', String(backup.voz_neural_instalada));
        if (backup.imersao_usada !== undefined && backup.imersao_usada !== null) operacoes.set('it_imersao_usada', String(backup.imersao_usada));
        if (backup.palavra_dia !== undefined && backup.palavra_dia !== null) operacoes.set('it_palavra_dia', String(backup.palavra_dia));
        if (backup.tour_done !== undefined && backup.tour_done !== null) operacoes.set('it_tour_done', String(backup.tour_done));
        if (backup.ultimo_aviso_backup !== undefined && backup.ultimo_aviso_backup !== null) operacoes.set('it_ultimo_aviso_backup', String(backup.ultimo_aviso_backup));

        for (const [k, v] of Object.entries(bookmarksSanitizados)) {
          operacoes.set(k, v);
        }

        // Sanitização de coleções custom
        if (Array.isArray(backup.canzoni_custom) && typeof Canzoni !== 'undefined' && Canzoni._sanitizarCanzone) {
          operacoes.set('it_canzoni_custom', JSON.stringify(backup.canzoni_custom.map(Canzoni._sanitizarCanzone).filter(Boolean)));
        } else if (Array.isArray(backup.canzoni_custom)) {
          operacoes.set('it_canzoni_custom', JSON.stringify(backup.canzoni_custom));
        }

        if (Array.isArray(backup.dialoghi_custom) && typeof Dialoghi !== 'undefined' && Dialoghi._sanitizarDialogo) {
          operacoes.set('it_dialoghi_custom', JSON.stringify(backup.dialoghi_custom.map(Dialoghi._sanitizarDialogo).filter(Boolean)));
        } else if (Array.isArray(backup.dialoghi_custom)) {
          operacoes.set('it_dialoghi_custom', JSON.stringify(backup.dialoghi_custom));
        }

        if (Array.isArray(backup.storie_custom) && typeof Storie !== 'undefined' && Storie._sanitizarStoria) {
          operacoes.set('it_storie_custom', JSON.stringify(backup.storie_custom.map(Storie._sanitizarStoria).filter(Boolean)));
        } else if (Array.isArray(backup.storie_custom)) {
          operacoes.set('it_storie_custom', JSON.stringify(backup.storie_custom));
        }

        if (Array.isArray(backup.imitazioni_custom)) operacoes.set('it_imitazioni_custom', JSON.stringify(backup.imitazioni_custom));
        if (Array.isArray(backup.vocab_custom)) operacoes.set('it_vocab_custom', JSON.stringify(backup.vocab_custom));
        if (Array.isArray(backup.canzoni_ocultas)) operacoes.set('it_canzoni_ocultas', JSON.stringify(backup.canzoni_ocultas));

        // SNAPSHOT DE SEGURANÇA
        const snapshot = new Map();
        for (const key of operacoes.keys()) {
          snapshot.set(key, localStorage.getItem(key));
        }

        // FASE 1: GRAVAÇÃO EM STAGING (it_stage_*)
        const stagingKeysEscritas = [];
        try {
          for (const [key, val] of operacoes.entries()) {
            const stagingKey = `it_stage_${key}`;
            localStorage.setItem(stagingKey, val);
            stagingKeysEscritas.push(stagingKey);
          }
        } catch (errStaging) {
          stagingKeysEscritas.forEach(k => { try { localStorage.removeItem(k); } catch (_) {} });
          throw new Error(`Falha no armazenamento durante preparação do backup: ${errStaging.message || 'Cota excedida'}. Nenhum dado foi alterado.`);
        }

        // FASE 2: COMMIT TRANSACIONAL PARA AS CHAVES OFICIAIS
        try {
          for (const [key] of operacoes.entries()) {
            const stagingKey = `it_stage_${key}`;
            const stagingVal = localStorage.getItem(stagingKey);
            localStorage.setItem(key, stagingVal);
            localStorage.removeItem(stagingKey);
          }
        } catch (errCommit) {
          // ROLLBACK TOTAL DO SNAPSHOT
          console.error('[Profilo.importarDados] Erro durante commit, executando rollback completo:', errCommit);
          for (const [snapKey, snapVal] of snapshot.entries()) {
            try {
              if (snapVal === null) localStorage.removeItem(snapKey);
              else localStorage.setItem(snapKey, snapVal);
            } catch (_) {}
          }
          stagingKeysEscritas.forEach(k => { try { localStorage.removeItem(k); } catch (_) {} });
          throw new Error(`Erro ao aplicar dados do backup. Estado anterior restaurado com sucesso: ${errCommit.message}`);
        }

        App.notificar('notif_backup_imp', 'sucesso');
        setTimeout(() => location.reload(), 1200);
      } catch(err) {
        App.notificar(I18n.t('notif_arquivo_inv') + err.message, 'erro');
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // reset input
  },

  // ── Reset total de progresso ──────────────────────────────
  resetProgresso() {
    if (!confirm(I18n.t('prof_confirm_apagar1'))) return;
    if (!confirm(I18n.t('prof_confirm_apagar2'))) return;
    
    // Remove chaves fixas do app
    const chavesFixas = [
      'it_progresso', 'it_flashcards', 'it_diario', 'it_onboarding_done', 'it_palavra_dia',
      'it_quiz_historico', 'it_storie_lidas', 'it_tour_done', 'it_audio_speed', 'it_voz_preferida',
      'it_canzoni_custom', 'it_dialoghi_custom', 'it_storie_custom', 'it_imitazioni_custom',
      'it_vocab_custom', 'it_canzoni_ocultas', 'it_som', 'it_sidebar_pinned', 'it_usar_voz_neural',
      'it_ultimo_aviso_backup'
    ];
    chavesFixas.forEach(k => localStorage.removeItem(k));

    // Remove dinâmicos: marcadores de páginas de histórias (it_book_bm_*) e caches SWR (it_swr_*)
    const chavesParaRemover = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('it_book_bm_') || k.startsWith('it_swr_'))) {
        chavesParaRemover.push(k);
      }
    }
    chavesParaRemover.forEach(k => localStorage.removeItem(k));

    App.notificar('notif_prog_reset', 'alerta');
    setTimeout(() => location.reload(), 1200);
  },

  // ── Exportar/Importar Apenas Conteúdo Custom ──────────────
  exportarConteudoCustom() {
    const canzoni    = JSON.parse(localStorage.getItem('it_canzoni_custom')    || '[]');
    const dialoghi   = JSON.parse(localStorage.getItem('it_dialoghi_custom')   || '[]');
    const storie     = JSON.parse(localStorage.getItem('it_storie_custom')     || '[]');
    const imitazioni = JSON.parse(localStorage.getItem('it_imitazioni_custom') || '[]');
    const vocab      = JSON.parse(localStorage.getItem('it_vocab_custom')      || '[]');
    const backup = {
      versao: 2,
      tipo: 'conteudo_custom',
      data: new Date().toISOString(),
      canzoni, dialoghi, storie, imitazioni, vocab
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `italiano_conteudo_${new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    const total = canzoni.length + dialoghi.length + storie.length + imitazioni.length + vocab.length;
    App.notificar(`✅ ${total} item(ns) exportado(s)`, 'sucesso');
  },

  importarConteudoCustom(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const backup = JSON.parse(e.target.result);
        if (backup.tipo !== 'conteudo_custom') throw new Error('Arquivo inválido (deve ser conteúdo custom)');

        // Contagens para confirmação
        const nc = backup.canzoni?.length||0, nd = backup.dialoghi?.length||0,
              ns = backup.storie?.length||0,  ni = backup.imitazioni?.length||0,
              nv = backup.vocab?.length||0;
        if (!confirm(`Importar conteúdo?\n• ${nc} músicas\n• ${nd} diálogos\n• ${ns} histórias\n• ${ni} imitações\n• ${nv} palavras de vocab`)) return;

        // Merge por chave (não sobrescreve itens existentes)
        const _merge = (lsKey, novos) => {
          if (!novos?.length) return;
          const exist = JSON.parse(localStorage.getItem(lsKey) || '[]');
          const ids = new Set(exist.map(x => x.id));
          localStorage.setItem(lsKey, JSON.stringify([...exist, ...novos.filter(x => !ids.has(x.id))]));
        };
        _merge('it_canzoni_custom',    backup.canzoni);
        _merge('it_dialoghi_custom',   backup.dialoghi);
        _merge('it_storie_custom',     backup.storie);
        _merge('it_imitazioni_custom', backup.imitazioni);
        _merge('it_vocab_custom',      backup.vocab);

        App.notificar(`✅ Conteúdo importado com sucesso!`, 'sucesso');
        setTimeout(() => location.reload(), 1200);
      } catch(err) {
        App.notificar(I18n.t('notif_arquivo_inv') + err.message, 'erro');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  },

  // ── Helper: stat row ──────────────────────────────────────
  _row(label, val) {
    return `<div class="profilo-stat-row">
      <span class="profilo-stat-label">${label}</span>
      <span class="profilo-stat-val">${val}</span>
    </div>`;
  }
};


// Garante que o select de vozes seja atualizado quando o navegador carregar a lista de vozes
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const _sincronizarVozes = () => {
    if (typeof Profilo !== 'undefined' && typeof Profilo.atualizarSelectVozes === 'function') {
      Profilo.atualizarSelectVozes();
    }
  };

  window.speechSynthesis.addEventListener('voiceschanged', _sincronizarVozes, { once: true });
  window.addEventListener('beforeunload', () => {
    try { window.speechSynthesis.removeEventListener('voiceschanged', _sincronizarVozes); } catch (_) {}
  });

  // Retries proativos para navegadores cujo handshake assíncrono atrasa ou não dispara voiceschanged
  [200, 600, 1500, 3000].forEach(delay => {
    setTimeout(() => {
      if (typeof VoiceEngine !== 'undefined') {
        VoiceEngine.obterMelhoresVozesItalianas();
      }
      _sincronizarVozes();
    }, delay);
  });
}



// Exposição global segura para navegadores e testes
if (typeof window !== 'undefined') window.Profilo = Profilo;
if (typeof globalThis !== 'undefined') globalThis.Profilo = Profilo;
if (typeof module !== 'undefined' && module.exports) module.exports = Profilo;
