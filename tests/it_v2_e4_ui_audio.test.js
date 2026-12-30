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
    setTimeout: () => 0,
    clearTimeout: () => {},
    ...sandbox,
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(code, ctx, { filename: relPath });
  return ctx;
}

describe('it-v2-e4: UIPrimitives & AudioUI (Italiano)', () => {
  it('UIPrimitives renderiza CircularProgress, CorrectionDiff com escape XSS e clamped Tooltip', () => {
    const ctx = loadScript('js/ui_primitives.js');
    const cp = ctx.UIPrimitives.renderCircularProgress({ value: 96, max: 100, size: 48 });
    expect(cp).toContain('role="progressbar"');
    expect(cp).toContain('ui-cp-green');
    expect(cp).toContain('96%');

    const diff = ctx.UIPrimitives.renderCorrectionDiff('<script>x</script>', 'ciao');
    expect(diff).toContain('ui-annot-diff');
    expect(diff).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(diff).not.toContain('<script>');
    expect(diff).toContain('ui-annot-svg');

    const pos = ctx.UIPrimitives.ToggleTooltip.computePosition(
      { left: 370, top: 4, width: 30, height: 20 },
      { width: 240, height: 80 },
      390,
      844
    );
    expect(pos.left).toBeGreaterThanOrEqual(8);
    expect(pos.left + pos.width).toBeLessThanOrEqual(382);
    expect(pos.top).toBeGreaterThanOrEqual(8);
  });

  it('AudioUI classifica vozes italianas (IT/CH/Neural Piper), filtra e renderiza DialoguePlayer', () => {
    const ctx = loadScript('js/audio_ui.js');
    const vIt = ctx.AudioUI.classifyVoice({ name: 'Google italiano', lang: 'it-IT' });
    const vCh = ctx.AudioUI.classifyVoice({ name: 'Swiss Italian', lang: 'it-CH' });
    const vNeural = ctx.AudioUI.classifyVoice({ name: 'Piper Riccardo (WASM)', lang: 'it-IT', isNeuralWasm: true });

    expect(vIt.accent).toBe('IT');
    expect(vIt.tier).toBe('Google');
    expect(vCh.accent).toBe('CH');
    expect(vNeural.accent).toBe('NEURAL');
    expect(vNeural.tier).toBe('Neural');

    const filtered = ctx.AudioUI.filterVoices([vIt, vCh, vNeural], { accent: 'IT', query: 'google' });
    expect(filtered.length).toBe(1);

    const bar = ctx.AudioUI.DialoguePlayer.renderBarHTML(6);
    expect(bar).toContain('id="dial-audio-player"');
    expect(bar).toContain('1 / 6');
    expect(ctx.AudioUI.DialoguePlayer.SPEEDS).toEqual([0.75, 0.85, 1.0, 1.15]);
  });

  it('Paridade PWA italiano-v168 e Dialoghi monta DialoguePlayer apenas em leitura', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const dial = fs.readFileSync(path.join(ROOT, 'js/dialoghi.js'), 'utf8');
    expect(sw).toContain("const CACHE = 'italiano-v168';");
    expect(sw).toContain('./js/ui_primitives.js?v=168');
    expect(sw).toContain('./js/audio_ui.js?v=168');
    expect(sw).toContain('it-voice-');
    expect(html).toContain('js/ui_primitives.js?v=168');
    expect(html).toContain('js/audio_ui.js?v=168');
    expect(dial).toContain('if (leituraTurns && typeof AudioUI !== \'undefined\'');
  });
});
