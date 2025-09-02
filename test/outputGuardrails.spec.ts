import { describe, it, expect } from 'vitest';
import { guardHintOutput, guardAskOutput } from '@/ai/outputGuardrails';

describe('OutputGuardrails', () => {
  it('guardHintOutput: asegura MICRO (≤8 palabras) y PISTA sin interrogantes', () => {
    const ctx: any = {
      hintWordLimit: 10,
      questionText: '¿Qué peligros observas en la imagen de soldadura?'
    };

    // Caso sin etiquetas y con interrogantes
    const out = guardHintOutput(ctx, { message: '¿Piensa en chispas y gases tóxicos?', followUp: '' });

    // MICRO
    expect(out.followUp.split(/\s+/).length).toBeLessThanOrEqual(8);
    // PISTA sin interrogantes y con límite aproximado
    expect(/[?¿]\s*$/.test(out.message)).toBe(false);
    expect(out.message.length).toBeGreaterThan(0);
  });

  it('guardHintOutput: fallback robusto cuando no hay contenido', () => {
    const ctx: any = { hintWordLimit: 12, questionText: '' };
    const out = guardHintOutput(ctx, { message: '', followUp: '' });
    expect(out.followUp.length).toBeGreaterThan(0);
    expect(out.message.length).toBeGreaterThan(0);
  });

  it('guardAskOutput: limita preámbulo y cierra con la pregunta exacta', () => {
    const ctx: any = {};
    const question = '¿Qué es un peligro y por qué es importante?';
    const msg = 'Vamos a enfocarnos en conceptos clave. Recuerda el objetivo del paso. Además, evita ejemplos extensos.';
    const out = guardAskOutput(ctx, msg, question);
    const parts = out.split(/\n\n+/);
    expect(parts[parts.length - 1]).toBe(question);
    // Preámbulo recortado a 1-2 frases
    if (parts.length > 1) {
      expect(parts[0].split(/(?<=[\.!?])\s+/).length).toBeLessThanOrEqual(2);
    }
  });
});

