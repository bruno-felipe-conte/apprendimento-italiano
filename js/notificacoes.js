// ============================================================
// notificacoes.js — Lembretes de revisão via Push Notifications
// Agendamento local (sem servidor) — funciona offline via SW
// ============================================================

const Notificacoes = {
  STORAGE_KEY: 'it_notif_hora',  // hora preferida do lembrete (ex: "20:00")
  STORAGE_PERM: 'it_notif_perm', // 'granted' | 'denied' | 'pending'

  // ── Pede permissão ao usuário ────────────────────────────
  async pedirPermissao() {
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied')  return 'denied';

    const result = await Notification.requestPermission();
    try { localStorage.setItem(this.STORAGE_PERM, result); } catch(_) {}

    if (result === 'granted') {
      if (typeof App !== 'undefined') {
        App.notificar('🔔 Lembretes ativados!', 'sucesso');
      }
      this.agendarHoje();
    }
    return result;
  },

  // ── Verifica se notificações estão habilitadas ───────────
  habilitado() {
    return ('Notification' in window) && Notification.permission === 'granted';
  },

  // ── Agenda lembrete para a hora preferida hoje (ou amanhã) ──
  agendarHoje() {
    if (!this.habilitado()) return;
    if (!('serviceWorker' in navigator)) return;

    const horaStr = this.getHora(); // ex: "20:00"
    const [h, m]  = horaStr.split(':').map(Number);
    const agora   = new Date();
    const alvo    = new Date();
    alvo.setHours(h, m, 0, 0);

    // Se já passou da hora hoje, agenda para amanhã
    if (alvo <= agora) alvo.setDate(alvo.getDate() + 1);

    const delayMs = alvo.getTime() - agora.getTime();

    // Conta cartas vencidas para personalizar mensagem
    const { devidas, novas } = this._contarCartas();
    const total = devidas + novas;

    const it = typeof I18n !== 'undefined' && I18n.idioma === 'it';
    let corpo;
    if (total === 0) {
      corpo = it ? '✅ Nessuna carta in scadenza — ottimo lavoro oggi!' : '✅ Nenhuma carta vencida — ótimo trabalho hoje!';
    } else if (devidas > 0 && novas > 0) {
      corpo = it
        ? `📚 ${devidas} carta${devidas !== 1 ? 'e' : ''} da ripassare + ${novas} nuova${novas !== 1 ? 'e' : ''} che ti aspettano.`
        : `📚 ${devidas} carta${devidas !== 1 ? 's' : ''} em revisão + ${novas} nova${novas !== 1 ? 's' : ''} esperando você.`;
    } else if (devidas > 0) {
      corpo = it
        ? `⏰ ${devidas} carta${devidas !== 1 ? 'e' : ''} scaduta${devidas !== 1 ? 'e' : ''} — non perdere il ritmo!`
        : `⏰ ${devidas} carta${devidas !== 1 ? 's' : ''} vencida${devidas !== 1 ? 's' : ''} — não perca o ritmo!`;
    } else {
      corpo = it
        ? `🌱 ${novas} parola${novas !== 1 ? 'e' : ''} nuova${novas !== 1 ? 'e' : ''} pronta${novas !== 1 ? 'e' : ''} da imparare.`
        : `🌱 ${novas} palavra${novas !== 1 ? 's' : ''} nova${novas !== 1 ? 's' : ''} pronta${novas !== 1 ? 's' : ''} para aprender.`;
    }

    navigator.serviceWorker.ready.then(reg => {
      const payload = { type: 'AGENDAR_LEMBRETE', delayMs, titulo: '🇮🇹 Italiano Autentico', corpo, tag: 'italiano-revisao' };
      const sw = reg.active || reg.installing || reg.waiting;
      if (!sw) return;
      if (sw.state === 'activated') {
        sw.postMessage(payload);
      } else {
        sw.addEventListener('statechange', function handler() {
          if (this.state === 'activated') {
            this.postMessage(payload);
            this.removeEventListener('statechange', handler);
          }
        });
      }
    });
  },

  // ── Hora preferida para lembretes ──────────────────────
  getHora() {
    try { return localStorage.getItem(this.STORAGE_KEY) || '20:00'; } catch(_) { return '20:00'; }
  },

  setHora(hora) {
    try { localStorage.setItem(this.STORAGE_KEY, hora); } catch(_) {}
    this.agendarHoje();
    if (typeof App !== 'undefined') {
      const it = typeof I18n !== 'undefined' && I18n.idioma === 'it';
      App.notificar(it ? `🔔 Promemoria impostato per le ${hora}` : `🔔 Lembrete configurado para as ${hora}`, 'sucesso');
    }
  },

  // ── Conta cartas vencidas em todos os templos desbloqueados ─
  _contarCartas() {
    const p = typeof App !== 'undefined' ? App.estado.progresso : null;
    if (!p) return { devidas: 0, novas: 0 };
    const agora  = Date.now();
    let devidas  = 0, novas = 0;
    p.templos_desbloqueados.forEach(num => {
      const data = App.estado.templosData[num];
      if (!data || !data.palavras) return;
      data.palavras.forEach(pw => {
        const f = App.estado.flashcardData[pw.id];
        if (!f || f.state === 'new') { novas++; }
        else if ((f.nextReview || 0) <= agora) { devidas++; }
      });
    });
    return { devidas, novas };
  },

  // ── Gera arquivo .ics (RFC 5545) para iOS/Android ─────────
  gerarConteudoICS(horaStr) {
    const hora = (horaStr && /^\d{2}:\d{2}$/.test(horaStr)) ? horaStr : this.getHora();
    const [hh, mm] = hora.split(':');
    const agora = new Date();
    const dt = `${agora.getFullYear()}${String(agora.getMonth() + 1).padStart(2, '0')}${String(agora.getDate()).padStart(2, '0')}T${hh}${mm}00`;
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Italiano Autentico//Study Reminder//PT',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:italiano-autentico-daily-${hh}${mm}@local`,
      `DTSTAMP:${dt}`,
      `DTSTART:${dt}`,
      'DURATION:PT5M',
      'RRULE:FREQ=DAILY',
      'SUMMARY:🇮🇹 Italiano Autentico — 5 min de estudo',
      'DESCRIPTION:Hora da sua micro-sessão diária de italiano (offline-first).',
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Italiano Autentico — 5 min de estudo',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
  },

  baixarLembreteICS(horaStr) {
    if (typeof document === 'undefined' || typeof Blob === 'undefined') return null;
    const content = this.gerarConteudoICS(horaStr);
    try {
      const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'italiano-autentico-lembrete.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 1500);
      if (typeof App !== 'undefined' && typeof App.notificar === 'function') {
        App.notificar('📅 Lembrete .ics gerado! Abra para adicionar ao Calendário.', 'sucesso');
      }
    } catch (_) {}
    return content;
  },

  // ── Renderiza o card de configuração no Perfil ──────────
  renderizarCard() {
    const suporta = typeof window !== 'undefined' && ('Notification' in window);
    const perm    = suporta ? Notification.permission : 'unsupported';
    const hora    = this.getHora();
    const it      = typeof I18n !== 'undefined' && I18n.idioma === 'it';
    const icsBlock = `
      <div style="margin-top:0.75rem;padding-top:0.65rem;border-top:1px dashed rgba(0,0,0,0.12)">
        <button type="button" class="btn-secondario" style="width:100%;font-size:0.82rem" onclick="Notificacoes.baixarLembreteICS()">
          📅 ${it ? 'Salva nel Calendario (.ics — iOS/Android)' : 'Salvar no Calendário (.ics — iOS/Android)'}
        </button>
        <p class="notif-dica" style="margin-top:0.35rem;font-size:0.74rem;opacity:0.82">
          ${it
            ? 'Su iPhone/iPad Safari, usa il file .ics o aggiungi l’app alla Schermata Home (Condividi → Aggiungi a Home).'
            : 'No iPhone/iPad Safari, use o arquivo .ics acima (funciona sempre) e instale via Compartilhar → Adicionar à Tela de Início.'}
        </p>
      </div>`;

    if (!suporta) {
      return `<div class="notif-card" id="notif-ics-card">
        <div class="notif-titulo">🔔 ${it ? 'Promemoria di Studio' : 'Lembretes de Estudo'}</div>
        <div class="notif-status pendente">📱 ${it ? 'Modalità Calendario (.ics)' : 'Modo Calendário (.ics — iOS/Offline)'}</div>
        <div class="notif-hora-row">
          <label class="notif-hora-label">⏰ ${it ? 'Orario:' : 'Horário:'}</label>
          <input type="time" class="notif-hora-input" value="${hora}" onchange="Notificacoes.setHora(this.value)">
        </div>
        ${icsBlock}
      </div>`;
    }

    const { devidas, novas } = this._contarCartas();

    const cartasTexto = devidas + novas > 0
      ? `📚 ${devidas} ${it ? 'da ripassare' : 'em revisão'} · ${novas} ${it ? 'nuove oggi' : 'novas hoje'}`
      : `✅ ${it ? 'Nessuna carta in scadenza oggi' : 'Nenhuma carta pendente hoje'}`;

    if (perm === 'granted') {
      return `<div class="notif-card">
        <div class="notif-titulo">🔔 ${it ? 'Promemoria di Studio' : 'Lembretes de Estudo'}</div>
        <div class="notif-status ativo">✅ ${it ? 'Promemoria attivi' : 'Lembretes ativados'}</div>
        <div class="notif-cartas">${cartasTexto}</div>
        <div class="notif-hora-row">
          <label class="notif-hora-label">⏰ ${it ? 'Ricordami alle:' : 'Lembrar às:'}</label>
          <input type="time" class="notif-hora-input" value="${hora}" onchange="Notificacoes.setHora(this.value)">
        </div>
        ${icsBlock}
      </div>`;
    }
    if (perm === 'denied') {
      return `<div class="notif-card">
        <div class="notif-titulo">🔔 ${it ? 'Promemoria di Studio' : 'Lembretes de Estudo'}</div>
        <div class="notif-status negado">🚫 ${it ? 'Permesso negato nel browser' : 'Permissão negada no browser'}</div>
        <p class="notif-dica">${it ? 'Per attivare: Impostazioni browser → Notifiche → Consenti per questo sito.' : 'Para ativar: Configurações do browser → Notificações → Permitir para este site.'}</p>
        ${icsBlock}
      </div>`;
    }
    return `<div class="notif-card">
      <div class="notif-titulo">🔔 ${it ? 'Promemoria di Studio' : 'Lembretes de Estudo'}</div>
      <div class="notif-status pendente">💤 ${it ? 'Promemoria disattivati' : 'Lembretes desativados'}</div>
      <p class="notif-dica">${it ? "Attiva per ricevere un promemoria giornaliero all'orario che preferisci." : 'Ative para receber um lembrete diário na hora que preferir.'}</p>
      <button class="btn-primario" onclick="Notificacoes.pedirPermissao()" style="margin-top:0.5rem;width:100%">
        🔔 ${it ? 'Attiva Promemoria' : 'Ativar Lembretes'}
      </button>
      ${icsBlock}
    </div>`;
  },

  // ── Init: agenda lembrete se já tinha permissão ─────────
  init() {
    if (this.habilitado()) {
      // Re-agenda todo dia ao abrir o app
      this.agendarHoje();
    }
  },
};

if (typeof window !== 'undefined') window.Notificacoes = Notificacoes;
if (typeof globalThis !== 'undefined') globalThis.Notificacoes = Notificacoes;
if (typeof module !== 'undefined' && module.exports) module.exports = Notificacoes;
