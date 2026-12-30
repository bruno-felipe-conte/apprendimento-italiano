import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(process.cwd());

function loadScript(relPath, sandbox = {}) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const ctx = vm.createContext({
    console,
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    JSON,
    Boolean,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    setTimeout: () => 0,
    ...sandbox,
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(code, ctx, { filename: relPath });
  return ctx;
}

describe('it-v2-e2: EditorialCraft, Grammatica, Storie i+1, Imitazione IT, SRS Avançado & .ics', () => {
  it('EditorialCraft executa transition síncrona e alterna Modo Foco', () => {
    const classes = new Set();
    const body = {
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        contains: (c) => classes.has(c),
      },
      appendChild: () => {},
    };
    const ctx = loadScript('js/editorial_craft.js', {
      document: {
        body,
        getElementById: () => null,
        createElement: () => ({ id: '', className: '', innerHTML: '', setAttribute: () => {} }),
        addEventListener: () => {},
      },
    });
    let ran = false;
    ctx.EditorialCraft.transition(() => { ran = true; });
    expect(ran).toBe(true);
    expect(ctx.EditorialCraft.toggleFocusMode(true)).toBe(true);
    expect(ctx.EditorialCraft.isFocusMode()).toBe(true);
    expect(ctx.EditorialCraft.exitFocusMode()).toBe(false);
  });

  it('Grammatica._renderTabelaVisual converte Markdown em <table> e escapa XSS', () => {
    const ctx = loadScript('js/grammar.js', {
      I18n: { t: (k) => k, idioma: 'pt' },
      App: { escapeHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') },
    });
    const md = '| Forma | Uso |\n|---|---|\n| sono | <script>alert(1)</script> |';
    const html = ctx.Grammatica._renderTabelaVisual(md);
    expect(html).toContain('<table class="gram-md-table">');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('Storie.extrairChaves lê palavras reais de data/storie.json e minarFrase salva em it_vocab_custom', () => {
    const store = {};
    const ctx = loadScript('js/storie.js', {
      localStorage: {
        getItem: (k) => store[k] || null,
        setItem: (k, v) => { store[k] = String(v); },
      },
      I18n: { idioma: 'pt' },
      App: { estado: { vocabCache: [] }, notificar: () => {} },
    });
    const storieJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/storie.json'), 'utf8'));
    const first = ctx.Storie._normalizar(storieJson.storie[0]);
    const chaves = ctx.Storie.extrairChaves(first, 5);
    expect(chaves.length).toBeGreaterThanOrEqual(3);
    expect(chaves[0].parola.length).toBeGreaterThan(0);

    const card = ctx.Storie.minarFrase("C'era una volta una bambina.", 'Era uma vez uma menina.', 'bambina');
    expect(card._mined).toBe(true);
    const saved = JSON.parse(store.it_vocab_custom);
    expect(saved.length).toBe(1);
    expect(saved[0].italiano).toBe('bambina');
  });

  it('Imitazione.PHONETIC_DRILLS contém 4 grupos fonéticos italianos para brasileiros', () => {
    const ctx = loadScript('js/imitazione.js', {});
    const ids = ctx.Imitazione.PHONETIC_DRILLS.map((d) => d.id);
    expect(ids).toEqual(['doppie', 'gl_gn', 'sc_c_g', 'r_vogais']);
  });

  it('Notificacoes gera .ics RFC 5545 válido e renderiza fallback sem Notification API', () => {
    const ctx = loadScript('js/notificacoes.js', {
      localStorage: { getItem: () => '21:30', setItem: () => {} },
      I18n: { idioma: 'pt' },
    });
    const ics = ctx.Notificacoes.gerarConteudoICS('21:30');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('Italiano Autentico');
    expect(ics).toContain('BEGIN:VALARM');
    const card = ctx.Notificacoes.renderizarCard();
    expect(card).toContain('.ics');
  });

  it('Paridade PWA italiano-v166 e preset avançado SRS em Flashcards', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const fc = fs.readFileSync(path.join(ROOT, 'js/flashcards.js'), 'utf8');
    expect(sw).toContain("const CACHE = 'italiano-v166';");
    expect(sw).toContain('./css/editorial_craft.css?v=166');
    expect(sw).toContain('./js/editorial_craft.js?v=166');
    expect(html).toContain('id="fc-adv-details"');
    expect(html).toContain('baixarLembreteICS');
    expect(fc).toContain('it_fsrs_adv');
    expect(fc).toContain('it_fsrs_revlog');
    expect(fc).toContain('getAdvancedSettings()');
  });
});
