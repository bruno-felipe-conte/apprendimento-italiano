// ============================================================
// onboarding.js — Onboarding Comportamental (B=MAP + Se–Então)
// Compatível com it-v2-e1 (mantém API legada)
// ============================================================

const Onboarding = {
  STORAGE_KEY: 'it_onboarding_done',
  slideAtual: 0,
  plano: {
    lens: 'iniciante',
    metaMinutos: 5,
    ancoraId: 'noite',
    ancoraHora: '21:30'
  },

  deveExibir() {
    try {
      return !localStorage.getItem(this.STORAGE_KEY);
    } catch (e) {
      return true;
    }
  },

  mostrar() {
    const modal = document.getElementById('onboarding-modal');
    if (modal) {
      modal.style.display = 'flex';
      this.slideAtual = 0;
      this.atualizarSlides();
    }
  },

  selecionarLente(lens, btn) {
    this.plano.lens = ['iniciante', 'intermediario', 'avancado'].includes(lens) ? lens : 'iniciante';
    if (btn && btn.parentElement) {
      btn.parentElement.querySelectorAll('.onb-choice-btn').forEach(b => b.classList.remove('selecionado'));
      btn.classList.add('selecionado');
    }
  },

  selecionarMeta(min, btn) {
    const m = Number(min);
    this.plano.metaMinutos = [2, 5, 10].includes(m) ? m : 5;
    if (btn && btn.parentElement) {
      btn.parentElement.querySelectorAll('.onb-choice-btn').forEach(b => b.classList.remove('selecionado'));
      btn.classList.add('selecionado');
    }
  },

  selecionarAncora(id, hora, btn) {
    this.plano.ancoraId = id || 'noite';
    this.plano.ancoraHora = (hora && /^\d{2}:\d{2}$/.test(hora)) ? hora : '21:30';
    const timeInput = typeof document !== 'undefined' ? document.getElementById('onb-ancora-hora') : null;
    if (timeInput) timeInput.value = this.plano.ancoraHora;
    if (btn && btn.parentElement) {
      btn.parentElement.querySelectorAll('.onb-choice-btn').forEach(b => b.classList.remove('selecionado'));
      btn.classList.add('selecionado');
    }
  },

  atualizarHoraCustom(val) {
    if (val && /^\d{2}:\d{2}$/.test(val)) {
      this.plano.ancoraHora = val;
    }
  },

  concluir() {
    try {
      localStorage.setItem(this.STORAGE_KEY, '1');
    } catch (e) {}
    const he = (typeof window !== 'undefined' && window.HabitEngine) || (typeof HabitEngine !== 'undefined' ? HabitEngine : null);
    if (he) {
      if (typeof he.setHabitPlan === 'function') he.setHabitPlan(this.plano);
      if (typeof he.setStarterMode === 'function') {
        he.setStarterMode(this.plano.lens === 'iniciante', { silent: true });
      }
      if (typeof he.renderTodayHero === 'function') he.renderTodayHero();
    }
    const modal = document.getElementById('onboarding-modal');
    if (modal) modal.style.display = 'none';
  },

  pularTudo() {
    this.concluir();
  },

  proximoSlide() {
    const slides = document.querySelectorAll('.onb-slide');
    if (this.slideAtual < slides.length - 1) {
      this.slideAtual++;
      this.atualizarSlides();
    } else {
      this.concluir();
    }
  },

  anteriorSlide() {
    if (this.slideAtual > 0) {
      this.slideAtual--;
      this.atualizarSlides();
    }
  },

  irParaSlide(index) {
    this.slideAtual = index;
    this.atualizarSlides();
  },

  atualizarSlides() {
    const slides = document.querySelectorAll('.onb-slide');
    const dots = document.querySelectorAll('.onb-dot');

    slides.forEach((slide, idx) => {
      slide.classList.toggle('active', idx === this.slideAtual);
    });

    dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === this.slideAtual);
    });

    const btnPrev = document.getElementById('onb-btn-prev');
    const btnNext = document.getElementById('onb-btn-next');

    if (btnPrev) {
      btnPrev.style.visibility = this.slideAtual === 0 ? 'hidden' : 'visible';
    }

    if (btnNext) {
      if (this.slideAtual === slides.length - 1) {
        btnNext.textContent = 'Iniziare! 🚀';
      } else {
        btnNext.textContent = 'Avanti →';
      }
    }
  }
};

// Exposição global segura para navegadores e testes
if (typeof window !== 'undefined') window.Onboarding = Onboarding;
if (typeof globalThis !== 'undefined') globalThis.Onboarding = Onboarding;
if (typeof module !== 'undefined' && module.exports) module.exports = Onboarding;
