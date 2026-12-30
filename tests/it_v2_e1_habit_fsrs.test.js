import { describe, it, expect, beforeEach } from 'vitest';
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

describe('it-v2-e1: HabitEngine, Primeiros Passos, FSRS-5 & Mobile-First', () => {
  let store;
  let progresso;

  beforeEach(() => {
    store = {};
    progresso = {
      nivel: 1,
      xp: 0,
      streak: 3,
      templos_desbloqueados: [1],
      ultimo_estudo: Date.now(),
    };
  });

  function makeStorage() {
    return {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    };
  }

  it('HabitEngine usa chaves it_* e alterna 3 lentes adaptativas', () => {
    const ctx = loadScript('js/habit_engine.js', {
      localStorage: makeStorage(),
      App: { estado: { progresso, flashcardData: {}, templosData: {} }, salvarProgresso: () => {}, notificar: () => {} },
    });
    const HE = ctx.HabitEngine;
    expect(HE).toBeTruthy();
    expect(HE.getLens()).toBe('iniciante');
    HE.setLens('intermediario', { silent: true });
    expect(HE.getLens()).toBe('intermediario');
    expect(store.it_perfil_lente).toBe('intermediario');
    expect(progresso.perfil_lente).toBe('intermediario');
  });

  it('STARTER_DAYS está adaptado para italiano autêntico', () => {
    const ctx = loadScript('js/habit_engine.js', {
      localStorage: makeStorage(),
      App: { estado: { progresso, flashcardData: {}, templosData: {} }, salvarProgresso: () => {} },
    });
    const HE = ctx.HabitEngine;
    expect(HE.STARTER_DAYS.length).toBeGreaterThanOrEqual(5);
    expect(HE.STARTER_DAYS[0].words[0][0]).toBe('ciao');
    expect(HE.isStarterMode()).toBe(true);
    HE.setStarterMode(false, { silent: true });
    expect(HE.isStarterMode()).toBe(false);
    expect(store.it_starter_mode).toBe('false');
  });

  it('setHabitPlan grava lente, meta em minutos, XP e âncora Se–Então', () => {
    const ctx = loadScript('js/habit_engine.js', {
      localStorage: makeStorage(),
      App: { estado: { progresso, flashcardData: {}, templosData: {} }, salvarProgresso: () => {}, atualizarStats: () => {} },
    });
    const plan = ctx.HabitEngine.setHabitPlan({
      lens: 'avancado',
      metaMinutos: 10,
      ancoraId: 'cafe',
      ancoraHora: '07:45',
    });
    expect(plan.lens).toBe('avancado');
    expect(plan.metaMinutos).toBe(10);
    expect(progresso.meta_diaria).toBe(200);
    expect(store.it_notif_hora).toBe('07:45');
  });

  it('avaliarStreakCompassivo e classificarFilaAntiAvalanche funcionam', () => {
    const ctx = loadScript('js/habit_engine.js', {
      localStorage: makeStorage(),
      App: { estado: { progresso, flashcardData: {}, templosData: {} }, salvarProgresso: () => {} },
    });
    const HE = ctx.HabitEngine;
    const repair = HE.avaliarStreakCompassivo(
      { streak: 6, streak_shields: 0, ultimo_estudo_data: '2026-12-20' },
      '2026-12-25'
    );
    expect(repair.status).toBe('repair_available');
    expect(repair.previousStreak).toBe(6);

    const shield = HE.avaliarStreakCompassivo(
      { streak: 5, streak_shields: 1, ultimo_estudo_data: '2026-12-23' },
      '2026-12-25'
    );
    expect(shield.status).toBe('shield_used');

    const now = Date.now();
    const cards = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}` }));
    const fd = {};
    cards.forEach((c) => {
      fd[c.id] = { state: 'review', reps: 2, stability: 3, lastReview: now - 5 * 86400000, nextReview: now - 86400000 };
    });
    const q = HE.classificarFilaAntiAvalanche(cards, fd, now, 15);
    expect(q.avalancheAtiva).toBe(true);
    expect(q.filaHoje.length).toBe(15);
    expect(q.backlog.length).toBe(5);
    expect(q.novasPermitidas).toBe(0);
  });

  it('FSRS-5 sameDayStability e iniciarComPalavrasCustom estão ativos em js/flashcards.js', () => {
    const code = fs.readFileSync(path.join(ROOT, 'js/flashcards.js'), 'utf8');
    expect(code).toContain('sameDayStability(');
    expect(code).toContain('0.51655');
    expect(code).toContain('iniciarComPalavrasCustom(');
    expect(code).toContain('iniciarDiaCorrido()');
    expect(code).toContain('iniciarRevisaoPreSono()');
  });

  it('index.html, sw.js e navigation.js mantêm paridade PWA e preservam it-voice-* / WASM', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const nav = fs.readFileSync(path.join(ROOT, 'js/core/navigation.js'), 'utf8');

    expect(html).toContain('css/habit_engine.css?v=164');
    expect(html).toContain('js/habit_engine.js?v=164');
    expect(html).toContain('id="today-hero-slot"');
    expect(html).toContain('id="mobile-explore-sheet"');
    expect(html).toContain('Templi: 1/51');
    expect(html).toContain("'wasm-unsafe-eval'");

    expect(sw).toContain("const CACHE = 'italiano-v165';");
    expect(sw).toContain('./css/habit_engine.css?v=164');
    expect(sw).toContain('./js/habit_engine.js?v=164');
    expect(sw).toContain('./js/production.js?v=165');
    expect(sw).toContain("it-voice-");
    expect(html).toContain('type="module" src="js/production.js?v=165"');

    expect(nav).toContain('toggleExploreHub()');
    expect(nav).toContain('fecharExploreHub()');
    expect(nav).toContain("perfil: 'profilo'");
    expect(nav).toContain("leituras: 'storie'");
  });
});
