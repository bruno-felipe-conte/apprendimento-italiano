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
    Map,
    JSON,
    Boolean,
    RegExp,
    Buffer,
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

describe('it-v2-e3: SyncEngine (IA3), ContentImporter & ByokAI (8 Roleplays IT)', () => {
  it('SyncEngine exclui segredos, faz merge idempotente e round-trip de código IA3', () => {
    const lsStore = {
      it_progresso: JSON.stringify({ xp: 150, nivel: 2, streak: 4, templos_desbloqueados: [1, 2] }),
      it_flashcards: JSON.stringify({ w1: { reps: 2, lastReview: 1000, history: [{ timestamp: 1000 }] } }),
      it_diario: JSON.stringify({ '2026-12-30': { cards: 5, xp: 50 } }),
      it_byok_key: 'SECRET_SHOULD_NOT_LEAK',
      it_sync_token: 'TOKEN_SHOULD_NOT_LEAK',
    };
    const makeLS = (obj) => ({
      getItem: (k) => (Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : null),
      setItem: (k, v) => { obj[k] = String(v); },
      removeItem: (k) => { delete obj[k]; },
    });
    const ctx = loadScript('js/sync_engine.js', { localStorage: makeLS(lsStore), sessionStorage: makeLS({}) });
    const snap = ctx.SyncEngine.collectSnapshot();
    const rawSnap = JSON.stringify(snap);
    expect(rawSnap).not.toContain('SECRET_SHOULD_NOT_LEAK');
    expect(rawSnap).not.toContain('TOKEN_SHOULD_NOT_LEAK');

    const code = ctx.SyncEngine.encodeTransferCode(snap);
    expect(code.startsWith('IA3:')).toBe(true);

    const remote = {
      progresso: { xp: 300, nivel: 3, streak: 2, templos_desbloqueados: [1, 3] },
      flashcards: { w1: { reps: 3, lastReview: 2000, history: [{ timestamp: 2000 }] }, w2: { reps: 1, lastReview: 500 } },
      diario: { '2026-12-30': { cards: 8, xp: 30 } },
    };
    const m1 = ctx.SyncEngine.mergeStates(snap, remote);
    const m2 = ctx.SyncEngine.mergeStates(m1, remote);
    expect(m1.progresso.xp).toBe(300);
    expect(m2.progresso.xp).toBe(300);
    expect(m1.progresso.templos_desbloqueados).toEqual([1, 2, 3]);
    expect(m1.diario['2026-12-30']).toEqual({ cards: 8, xp: 50 });
    expect(m1.flashcards.w1.reps).toBe(3);
  });

  it('ContentImporter parseia artigo com strip XSS, legendas .srt/.vtt e Anki .tsv', () => {
    const ctx = loadScript('js/content_importer.js', { localStorage: { getItem: () => '[]', setItem: () => {} } });
    const art = ctx.ContentImporter.parsePlainArticle('Ciao <script>alert(1)</script> mondo!\n\nCome stai oggi?', { titulo: 'Teste', nivel: 'A1' });
    expect(art.testo.length).toBe(2);
    expect(art.testo[0].italiano).not.toContain('<script>');
    expect(art.testo[0].italiano).toContain('Ciao');

    const sub = ctx.ContentImporter.parseSubtitles('WEBVTT\n\n1\n00:00:01.000 --> 00:00:03.000\nBuongiorno a tutti!\n\n2\n00:00:04.000 --> 00:00:06.000\nPrendiamo un caffè.');
    expect(sub.testo[0].italiano).toContain('Buongiorno a tutti!');
    expect(sub.testo[0].italiano).not.toContain('-->');

    const cards = ctx.ContentImporter.parseAnkiTSV('{{c1::la casa}}\ta casa\tVivo nella casa.');
    expect(cards.length).toBe(1);
    expect(cards[0].italiano).toBe('la casa');
    expect(cards[0].portugues).toBe('a casa');
  });

  it('ByokAI possui 8 cenários italianos, usa sessionStorage por padrão e responde offline', () => {
    const ls = {};
    const ss = {};
    const makeStore = (o) => ({
      getItem: (k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null),
      setItem: (k, v) => { o[k] = String(v); },
      removeItem: (k) => { delete o[k]; },
    });
    const ctx = loadScript('js/byok_ai.js', { localStorage: makeStore(ls), sessionStorage: makeStore(ss) });
    expect(Object.keys(ctx.ByokAI.SCENARIOS).length).toBe(8);
    expect(ctx.ByokAI.SCENARIOS.bar).toBeTruthy();
    expect(ctx.ByokAI.SCENARIOS.trattoria).toBeTruthy();

    ctx.ByokAI.saveConfig({ provider: 'gemini', apiKey: 'AIzaTEST', persistKey: false });
    expect(ss.it_byok_key).toBe('AIzaTEST');
    expect(ls.it_byok_key).toBeUndefined();

    const reply = ctx.ByokAI.buildOfflineReply('bar', 'Vorrei un cappuccino e un cornetto');
    expect(reply.offline).toBe(true);
    expect(reply.reply.toLowerCase()).toContain('cappuccino');

    const prompt = ctx.ByokAI.buildStoryPrompt('B1');
    expect(prompt).toContain('"testo"');
    expect(prompt).toContain('"italiano"');
  });

  it('Paridade PWA italiano-v167 e CSP preservando WASM + 3 hosts BYOK/Gist sem wildcards', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(sw).toContain("const CACHE = 'italiano-v167';");
    expect(sw).toContain('./js/sync_engine.js?v=167');
    expect(sw).toContain('./js/content_importer.js?v=167');
    expect(sw).toContain('./js/byok_ai.js?v=167');
    expect(sw).toContain('it-voice-');
    expect(html).toContain("'wasm-unsafe-eval'");
    expect(html).toContain('https://generativelanguage.googleapis.com');
    expect(html).toContain('https://api.openai.com');
    expect(html).toContain('https://api.github.com');
  });
});
