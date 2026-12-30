// =============================================================================
// js/ui_primitives.js — Primitivas UI offline-first (it-v2-e4 / RF-16)
// Circular Progress, Annotation Text / Correction Diff & Toggle Tooltip
// Zero dependências externas • UMD (Browser + CommonJS)
// =============================================================================

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') root.UIPrimitives = api;
  if (typeof window !== 'undefined') window.UIPrimitives = api;
  if (typeof globalThis !== 'undefined') globalThis.UIPrimitives = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VALID_ANNOT_TYPES = new Set(['underline', 'circle', 'box', 'strike']);
  const VALID_ANNOT_COLORS = new Set(['accent', 'success', 'danger', 'gold']);
  const VALID_TONES = new Set(['auto', 'green', 'yellow', 'red', 'rosso']);

  function _escape(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function _hashSeed(str) {
    const s = String(str || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h >>> 0);
  }

  function renderCircularProgress(opts = {}) {
    const size = Math.max(20, Number(opts.size) || 48);
    const strokeWidth = Math.max(2, Math.min(size / 4, Number(opts.strokeWidth) || 4.5));
    const safeMax = Number(opts.max) > 0 ? Number(opts.max) : 100;
    const rawVal = Number(opts.value);
    const clamped = Math.max(0, Math.min(safeMax, Number.isFinite(rawVal) ? rawVal : 0));
    const ratio = clamped / safeMax;
    const pct = Math.round(ratio * 100);

    let tone = VALID_TONES.has(opts.tone) ? opts.tone : 'auto';
    if (tone === 'auto') {
      tone = pct >= 95 ? 'green' : pct >= 80 ? 'yellow' : 'red';
    }

    const r = (size - strokeWidth) / 2;
    const cx = size / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - ratio);
    const valNow = Math.round(clamped * 10) / 10;
    const labelText = opts.label !== null && opts.label !== undefined ? String(opts.label) : `${pct}%`;
    const sublabelText = opts.sublabel ? String(opts.sublabel) : '';
    const ariaLabel = opts.ariaLabel ? String(opts.ariaLabel) : `Progresso: ${pct}%`;

    return `<span class="ui-cp ui-cp-${tone}" role="progressbar" aria-valuenow="${valNow}" aria-valuemin="0" aria-valuemax="${safeMax}" aria-label="${_escape(ariaLabel)}" style="--cp-size:${size}px;">`
      + `<svg class="ui-cp-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">`
      + `<circle class="ui-cp-track" cx="${cx}" cy="${cx}" r="${r.toFixed(2)}" stroke-width="${strokeWidth}"></circle>`
      + `<circle class="ui-cp-bar" cx="${cx}" cy="${cx}" r="${r.toFixed(2)}" stroke-width="${strokeWidth}" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>`
      + `</svg>`
      + `<span class="ui-cp-center" aria-hidden="true">`
      + `<span class="ui-cp-label">${_escape(labelText)}</span>`
      + (sublabelText ? `<span class="ui-cp-sublabel">${_escape(sublabelText)}</span>` : '')
      + `</span></span>`;
  }

  function _buildAnnotationPath(type, seed) {
    const wobble = ((seed % 5) - 2) * 0.45;
    if (type === 'strike') {
      return `M 1 ${(16 + wobble).toFixed(1)} Q 50 ${(14.5 - wobble).toFixed(1)} 99 ${(15.5 + wobble * 0.6).toFixed(1)}`;
    }
    if (type === 'circle') {
      return 'M 8 15 C 6 4, 92 2, 95 16 C 97 29, 10 31, 6 17 C 5 11, 14 7, 22 6';
    }
    if (type === 'box') {
      const d = wobble.toFixed(1);
      return `M 2 ${3 + Number(d)} L 98 2 L ${98 + Number(d) * 0.5} 29 L 2 ${29 - Number(d)} Z`;
    }
    return `M 1 6.5 Q 50 ${(5 + wobble * 0.8).toFixed(1)} 99 ${(6.2 - wobble * 0.5).toFixed(1)}`;
  }

  function renderAnnotation(text, opts = {}) {
    const safeText = String(text == null ? '' : text);
    const type = VALID_ANNOT_TYPES.has(opts.type) ? opts.type : 'underline';
    const color = VALID_ANNOT_COLORS.has(opts.color) ? opts.color : 'accent';
    const tag = type === 'strike' ? 's' : 'mark';
    const viewBox = type === 'underline' ? '0 0 100 10' : '0 0 100 32';
    const pathD = _buildAnnotationPath(type, _hashSeed(`${type}:${safeText}`));

    return `<${tag} class="ui-annot ui-annot-${type} ui-annot-${color}">${_escape(safeText)}`
      + `<svg class="ui-annot-svg" viewBox="${viewBox}" preserveAspectRatio="none" aria-hidden="true">`
      + `<path d="${pathD}" fill="none" stroke="currentColor" stroke-width="${type === 'underline' ? '2.4' : '2.1'}" stroke-linecap="round"></path>`
      + `</svg></${tag}>`;
  }

  function renderCorrectionDiff(typed, expected) {
    const t = String(typed == null ? '' : typed).trim();
    const e = String(expected == null ? '' : expected).trim();
    return `<span class="ui-annot-diff">${renderAnnotation(t, { type: 'strike', color: 'danger' })}<span class="ui-annot-arrow" aria-hidden="true"> → </span>${renderAnnotation(e, { type: 'underline', color: 'success' })}</span>`;
  }

  const ToggleTooltip = {
    _anchor: null,
    _el: null,
    _escBound: false,

    computePosition(anchorRect, popSize, vw = 1280, vh = 800, pad = 8) {
      const aw = Number(anchorRect?.width || 0);
      const ah = Number(anchorRect?.height || 0);
      const ax = Number(anchorRect?.left || 0);
      const ay = Number(anchorRect?.top || 0);
      const pw = Math.min(Number(popSize?.width || 240), vw - pad * 2);
      const ph = Number(popSize?.height || 90);
      let left = ax + aw / 2 - pw / 2;
      left = Math.max(pad, Math.min(left, vw - pw - pad));
      let top = ay - ph - 8;
      if (top < pad) top = ay + ah + 8;
      top = Math.max(pad, Math.min(top, vh - ph - pad));
      return { left: Math.round(left), top: Math.round(top), width: Math.round(pw) };
    },

    open(anchorEl, contentHtml) {
      if (typeof document === 'undefined' || !anchorEl) return;
      this.close();
      this._anchor = anchorEl;
      anchorEl.setAttribute('aria-expanded', 'true');
      const pop = document.createElement('div');
      pop.id = 'ui-toggle-tooltip';
      pop.className = 'ui-toggle-tooltip';
      pop.setAttribute('role', 'tooltip');
      pop.innerHTML = contentHtml;
      document.body.appendChild(pop);
      this._el = pop;
      const rect = anchorEl.getBoundingClientRect();
      const pos = this.computePosition(rect, { width: pop.offsetWidth || 240, height: pop.offsetHeight || 88 }, window.innerWidth, window.innerHeight);
      pop.style.left = `${pos.left}px`;
      pop.style.top = `${pos.top}px`;
      pop.style.maxWidth = `${pos.width}px`;
      if (!this._escBound) {
        this._escBound = true;
        document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') ToggleTooltip.close(); });
      }
    },

    close() {
      if (this._anchor) {
        try { this._anchor.setAttribute('aria-expanded', 'false'); } catch (_) {}
        this._anchor = null;
      }
      if (this._el) {
        this._el.remove();
        this._el = null;
      }
    },

    inspectWord(anchorEl, word, translation = '') {
      const wEsc = String(word || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const html = `<div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem"><strong>${_escape(word)}</strong><button type="button" class="ui-tt-audio" onclick="if(typeof App!=='undefined'&&App.pronunciar)App.pronunciar('${wEsc}')">🔊</button></div>`
        + (translation ? `<div style="margin-top:0.2rem;font-size:0.8rem;opacity:0.9">${_escape(translation)}</div>` : '');
      this.open(anchorEl, html);
    }
  };

  return { renderCircularProgress, renderAnnotation, renderCorrectionDiff, ToggleTooltip };
});
