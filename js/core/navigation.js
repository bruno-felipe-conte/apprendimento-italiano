// ============================================================
// js/core/navigation.js — Navigation & Sidebar Pin (ARC-02)
// ============================================================

const AppNavigation = {
  // ── Desktop Sidebar Pin / Unpin ───────────────────────────
  initSidebarPin() {
    if (typeof localStorage === 'undefined' || typeof document === 'undefined') return;
    const isPinned = localStorage.getItem('it_sidebar_pinned') === 'true';
    const sidebar = document.getElementById('app-sidebar');
    const pinBtn = document.getElementById('sidebar-pin-btn');
    const pinIcon = document.getElementById('sidebar-pin-icon');

    const svgUnpinned = `<svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="22"></line><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a1 1 0 0 0 0-2H8a1 1 0 0 0 0 2h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"></path></svg>`;
    const svgPinned = `<svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" stroke-width="2" fill="currentColor" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="22"></line><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a1 1 0 0 0 0-2H8a1 1 0 0 0 0 2h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"></path></svg>`;

    if (isPinned) {
      document.body.classList.add('sidebar-pinned');
      if (sidebar) sidebar.classList.add('pinned');
      if (pinBtn) {
        pinBtn.classList.add('ativo');
        pinBtn.title = 'Desafixar barra lateral';
        pinBtn.setAttribute('aria-label', 'Desafixar barra lateral');
      }
      if (pinIcon) pinIcon.innerHTML = svgPinned;
    } else {
      document.body.classList.remove('sidebar-pinned');
      if (sidebar) sidebar.classList.remove('pinned');
      if (pinBtn) {
        pinBtn.classList.remove('ativo');
        pinBtn.title = 'Fixar barra lateral';
        pinBtn.setAttribute('aria-label', 'Fixar barra lateral');
      }
      if (pinIcon) pinIcon.innerHTML = svgUnpinned;
    }
  },

  toggleSidebarPin(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    if (typeof document === 'undefined' || typeof localStorage === 'undefined') return;
    const isPinned = document.body.classList.contains('sidebar-pinned');
    const novoEstado = !isPinned;
    localStorage.setItem('it_sidebar_pinned', novoEstado ? 'true' : 'false');
    this.initSidebarPin();
  },

  // ── Mobile Explore Hub (5-tab thumb-zone navigation) ──────
  toggleExploreHub() {
    if (typeof document === 'undefined') return;
    const sheet = document.getElementById('mobile-explore-sheet');
    if (!sheet) return;
    const vaiAbrir = !sheet.classList.contains('aberto');
    sheet.classList.toggle('aberto', vaiAbrir);
    sheet.setAttribute('aria-hidden', vaiAbrir ? 'false' : 'true');
    const trigger = document.querySelector('#bottom-nav button[data-section="explore"]');
    if (trigger) trigger.setAttribute('aria-expanded', vaiAbrir ? 'true' : 'false');
  },

  fecharExploreHub() {
    if (typeof document === 'undefined') return;
    const sheet = document.getElementById('mobile-explore-sheet');
    if (!sheet) return;
    sheet.classList.remove('aberto');
    sheet.setAttribute('aria-hidden', 'true');
    const trigger = document.querySelector('#bottom-nav button[data-section="explore"]');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  },

  // ── Navigation (Preserves DOM & Filter state across tabs) ──
  navegar(secao) {
    // Aliases PT/IT/EN → seções canônicas italianas
    const aliases = {
      home: 'templi',
      hoje: 'templi',
      inicio: 'templi',
      templos: 'templi',
      temples: 'templi',
      perfil: 'profilo',
      profile: 'profilo',
      leituras: 'storie',
      historias: 'storie',
      stories: 'storie',
      gramatica: 'grammatica',
      grammar: 'grammatica',
      dialogos: 'dialoghi',
      dialogues: 'dialoghi',
      musicas: 'canzoni',
      songs: 'canzoni',
      pronuncia: 'imitazione',
      imitacao: 'imitazione',
      pronunciation: 'imitazione',
      vocabulario: 'vocabolario',
      vocab: 'vocabolario',
      flashcards: 'flashcard'
    };
    const key = String(secao || '').trim().toLowerCase();
    if (aliases[key]) secao = aliases[key];

    // Fecha o hub móvel ao navegar
    this.fecharExploreHub();

    const stateMod = (typeof window !== 'undefined' && window.AppState) || (typeof globalThis !== 'undefined' && globalThis.AppState) || (typeof AppState !== 'undefined' ? AppState : null);
    const estado = stateMod ? stateMod.estado : (typeof App !== 'undefined' && App.estado ? App.estado : null);

    const secaoAnterior = estado ? estado.secaoAtiva : '';

    if (estado) {
      estado.secaoAtiva = secao;
    }

    // Interrompe áudios, TTS e gravações de microfone ativas ao trocar de seção (F11)
    this.teardownAudio(secao);

    // Notifica plugins de mudança de seção
    const pluginMgr = (typeof window !== 'undefined' && window.AppPluginManager) || (typeof globalThis !== 'undefined' && globalThis.AppPluginManager);
    if (pluginMgr && typeof pluginMgr.notifySectionChange === 'function') {
      pluginMgr.notifySectionChange(secao, secaoAnterior);
    }

    // Registra telemetria de visualização de seção (EV-04)
    const analytics = (typeof window !== 'undefined' && window.AppAnalytics) || (typeof globalThis !== 'undefined' && globalThis.AppAnalytics);
    if (analytics && typeof analytics.page === 'function') {
      analytics.page(secao, { de: secaoAnterior });
    }

    if (typeof document !== 'undefined') {
      // Update tab buttons
      document.querySelectorAll('.nav-tab').forEach(btn => {
        btn.classList.toggle('ativa', btn.dataset.section === secao);
      });

      // Update bottom nav buttons
      document.querySelectorAll('#bottom-nav button').forEach(btn => {
        const isAtiva = btn.dataset.section === secao;
        btn.classList.toggle('ativa', isAtiva);
        if (isAtiva && typeof btn.scrollIntoView === 'function') {
          try {
            btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
          } catch (_) {}
        }
      });

      // Show/hide sections (usa View Transitions quando disponível)
      const _swapSections = () => {
        document.querySelectorAll('.section').forEach(sec => {
          sec.classList.toggle('active', sec.id === `sec-${secao}`);
        });
      };
      const ec = (typeof window !== 'undefined' && window.EditorialCraft) || (typeof EditorialCraft !== 'undefined' ? EditorialCraft : null);
      if (ec && typeof ec.transition === 'function') {
        ec.transition(_swapSections);
      } else {
        _swapSections();
      }
    }

    // Persist last section visited
    if (estado && estado.progresso) {
      estado.progresso.ultima_secao = secao;
      if (stateMod && typeof stateMod.salvarProgresso === 'function') {
        stateMod.salvarProgresso();
      } else if (typeof App !== 'undefined' && typeof App.salvarProgresso === 'function') {
        App.salvarProgresso();
      }
    }

    // Se houver plugin com rota registrada para a seção, despacha para ele
    if (pluginMgr && typeof pluginMgr.hasRoute === 'function' && pluginMgr.hasRoute(secao)) {
      pluginMgr.dispatchRoute(secao);
      return;
    }

    const _precisaRender = (containerId) => {
      if (typeof document === 'undefined') return false;
      const el = document.getElementById(containerId);
      if (!el) return true;
      return el.children.length === 0 || !!el.querySelector('.skeleton-box, .skeleton-card-media, .skeleton-card-templo, .skeleton-vocab-row');
    };

    // Lazy-render on first visit or when container only has skeleton (preserves active lessons & filters!)
    if (secao === 'dialoghi' && typeof Dialoghi !== 'undefined') {
      if (_precisaRender('dialoghi-container') && !Dialoghi.dialogoAtual) Dialoghi.renderizarSeletor();
    }
    if (secao === 'canzoni' && typeof Canzoni !== 'undefined') {
      if (_precisaRender('canzoni-container')) Canzoni.renderizarSeletor();
    }
    if (secao === 'imitazione' && typeof Imitazione !== 'undefined') {
      if (_precisaRender('imitazione-container')) Imitazione.renderizar();
    }
    if (secao === 'vocabolario' && typeof Vocab !== 'undefined') {
      if (_precisaRender('vocab-list')) Vocab.renderizar();
    }
    if (secao === 'quiz' && typeof Quiz !== 'undefined') {
      if (_precisaRender('quiz-templo-selector')) Quiz.renderizarSeletor();
    }
    if (secao === 'flashcard' && typeof Flashcards !== 'undefined') {
      Flashcards.atualizarSelectTemplo();
      if (typeof Flashcards.atualizarEbbinghaus === 'function') Flashcards.atualizarEbbinghaus();
    }
    if (secao === 'grammatica' && typeof Grammatica !== 'undefined') {
      if (_precisaRender('grammatica-container')) Grammatica.renderizarSeletor();
    }
    if (secao === 'storie' && typeof Storie !== 'undefined') {
      if (_precisaRender('storie-container')) Storie.renderizarSeletor();
    }
    if (secao === 'profilo' && typeof Profilo !== 'undefined') {
      Profilo.renderizar();
    }
  },

  // ── Centralized Audio, TTS & Recording Teardown (F11 / M2) ──
  teardownAudio(novaSecao) {
    // 1. Cancela qualquer síntese em voo do Web Speech API nativo e limpa âncoras de GC
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
      window._activeUtterance = null;
      window._activeVoiceUtterance = null;
      window._storyActiveUtterance = null;
      window._vocabActiveUtterance = null;
    }

    // 2. Interrompe o motor de voz (Web Audio buffers, TTS e worker neural)
    const ve = (typeof window !== 'undefined' && window.VoiceEngine) ||
               (typeof globalThis !== 'undefined' && globalThis.VoiceEngine) ||
               (typeof VoiceEngine !== 'undefined' ? VoiceEngine : null);
    if (ve && typeof ve.parar === 'function') {
      try { ve.parar(); } catch (_) {}
    }

    // 3. Interrompe leitura de capítulos/páginas de Storie
    if (novaSecao !== 'storie') {
      const st = (typeof window !== 'undefined' && window.Storie) ||
                 (typeof globalThis !== 'undefined' && globalThis.Storie) ||
                 (typeof Storie !== 'undefined' ? Storie : null);
      if (st && typeof st._pararAudioPagina === 'function') {
        try { st._pararAudioPagina(); } catch (_) {}
      }
    }

    // 4. Interrompe gravação de microfone e player no Dojo (Imitazione)
    if (novaSecao !== 'imitazione') {
      const im = (typeof window !== 'undefined' && window.Imitazione) ||
                 (typeof globalThis !== 'undefined' && globalThis.Imitazione) ||
                 (typeof Imitazione !== 'undefined' ? Imitazione : null);
      if (im) {
        if (typeof im.pararGravacao === 'function') {
          try { im.pararGravacao(); } catch (_) {}
        }
        if (im._userAudioPlayer) {
          try {
            im._userAudioPlayer.pause();
            im._userAudioPlayer.currentTime = 0;
          } catch (_) {}
        }
        if (im._mediaStream) {
          try {
            im._mediaStream.getTracks().forEach(t => t.stop());
            im._mediaStream = null;
          } catch (_) {}
        }
      }
    }

    // 5. Interrompe gravação de voz ativa em Flashcards
    if (novaSecao !== 'flashcard') {
      const fc = (typeof window !== 'undefined' && window.Flashcards) ||
                 (typeof globalThis !== 'undefined' && globalThis.Flashcards) ||
                 (typeof Flashcards !== 'undefined' ? Flashcards : null);
      if (fc && fc.gravando) {
        if (typeof fc.pararGravacao === 'function') {
          try { fc.pararGravacao(); } catch (_) {}
        } else if (fc._recognition) {
          try { fc._recognition.stop(); } catch (_) {}
          fc._recognition = null;
          fc.gravando = false;
          if (typeof fc._atualizarBotaoGravar === 'function') {
            fc._atualizarBotaoGravar(false);
          }
        }
      }
    }

    // 6. Interrompe reprodução e karaokê de músicas (Canzoni)
    if (novaSecao !== 'canzoni') {
      const cz = (typeof window !== 'undefined' && window.Canzoni) ||
                 (typeof globalThis !== 'undefined' && globalThis.Canzoni) ||
                 (typeof Canzoni !== 'undefined' ? Canzoni : null);
      if (cz && typeof cz.pararAudio === 'function') {
        try { cz.pararAudio(); } catch (_) {}
      }
    }

    // 6b. Desmonta DialoguePlayer sincronizado ao sair de Dialoghi
    if (novaSecao !== 'dialoghi') {
      const aui = (typeof window !== 'undefined' && window.AudioUI) || (typeof AudioUI !== 'undefined' ? AudioUI : null);
      if (aui && aui.DialoguePlayer && typeof aui.DialoguePlayer.unmount === 'function') {
        try { aui.DialoguePlayer.unmount(); } catch (_) {}
      }
    }

    // 7. Interrompe timers do Modo Sobrevivência (Flashcards Alta Tensão)
    if (novaSecao !== 'flashcard') {
      const fc = (typeof window !== 'undefined' && window.Flashcards) ||
                 (typeof globalThis !== 'undefined' && globalThis.Flashcards) ||
                 (typeof Flashcards !== 'undefined' ? Flashcards : null);
      if (fc && typeof fc.encerrarSobrevivencia === 'function') {
        try { fc.encerrarSobrevivencia(); } catch (_) {}
      }
    }
  }
};

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      AppNavigation.fecharExploreHub();
      const starterModal = document.getElementById('starter-session-modal');
      if (starterModal) starterModal.remove();
    }
  });
}

if (typeof globalThis !== 'undefined') {
  globalThis.AppNavigation = AppNavigation;
}
if (typeof window !== 'undefined') {
  window.AppNavigation = AppNavigation;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AppNavigation;
}
