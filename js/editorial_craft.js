// ============================================================
// js/editorial_craft.js — View Transitions API + Modo Foco
// Adaptado para Italiano Autentico (it-v2-e2 / RF-11)
// API pública única: window.EditorialCraft (UMD / CommonJS)
// ============================================================

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.EditorialCraft = api;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.EditorialCraft = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  let _escBound = false;

  function _prefersReducedMotion() {
    try {
      return typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_) {
      return false;
    }
  }

  function _ensureFocusExitBar() {
    if (typeof document === 'undefined' || !document.body) return null;
    let bar = document.getElementById('focus-exit-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'focus-exit-bar';
      bar.className = 'focus-exit-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Controles do Modo Foco');
      const isIt = typeof I18n !== 'undefined' && I18n.idioma === 'it';
      bar.innerHTML = `
        <span class="focus-exit-label">🎯 ${isIt ? 'Modalità Focus' : 'Modo Foco'}</span>
        <button type="button" class="focus-exit-btn" onclick="EditorialCraft.exitFocusMode()">✕ ${isIt ? 'Esci dal Focus' : 'Sair do Modo Foco'}</button>
      `;
      document.body.appendChild(bar);
    }
    return bar;
  }

  function _bindEscOnce() {
    if (_escBound || typeof document === 'undefined' || !document.addEventListener) return;
    _escBound = true;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body && document.body.classList && document.body.classList.contains('focus-mode')) {
        EditorialCraft.exitFocusMode();
      }
    });
  }

  const EditorialCraft = {
    transition(domUpdateFn) {
      if (typeof domUpdateFn !== 'function') return;
      const canTransition =
        typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function' &&
        !_prefersReducedMotion();

      if (!canTransition) {
        domUpdateFn();
        return;
      }

      try {
        document.startViewTransition(() => {
          domUpdateFn();
        });
      } catch (_) {
        domUpdateFn();
      }
    },

    isFocusMode() {
      return Boolean(
        typeof document !== 'undefined' &&
        document.body &&
        document.body.classList &&
        document.body.classList.contains('focus-mode')
      );
    },

    toggleFocusMode(force) {
      if (typeof document === 'undefined' || !document.body || !document.body.classList) return false;
      _ensureFocusExitBar();
      _bindEscOnce();
      const next = typeof force === 'boolean' ? force : !this.isFocusMode();
      if (next) document.body.classList.add('focus-mode');
      else document.body.classList.remove('focus-mode');
      return next;
    },

    exitFocusMode() {
      return this.toggleFocusMode(false);
    }
  };

  return EditorialCraft;
});
