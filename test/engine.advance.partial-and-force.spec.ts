import { describe, expect, it, vi } from 'vitest';

// Mocks para evitar dependencias externas (LLM/embeddings)
vi.mock('@/ai/orchestrator', () => ({
  runDocenteLLM: async (ctx: any) => {
    const action = ctx?.action;
    if (action === 'ask') {
      return { message: `PREGUNTA: ${ctx.questionText}`, followUp: ctx.questionText };
    }
    if (action === 'hint') {
      return { message: 'Pista breve alineada al objetivo.', followUp: '¿Una micro‑pregunta?' };
    }
    if (action === 'ask_options') {
      const items = (ctx?.optionItems || []).slice(0, 2);
      const labeled = items.map((s: string, i: number) => `${String.fromCharCode(65 + i)}) ${s}`);
      return { message: `Elige una opción: ${labeled.join(' | ')}` };
    }
    if (action === 'feedback') {
      return { message: 'FB: refuerzo/guía breve.' };
    }
    if (action === 'advance') {
      return { message: 'Puente breve al siguiente foco.' };
    }
    if (action === 'explain') {
      return { message: 'Explicación breve del contenido.' };
    }
    if (action === 'end') {
      return { message: 'Cierre de la sesión.' };
    }
    return { message: '' };
  }
}));

vi.mock('@/engine/semvec', () => ({
  buildAskIndex: async () => ({ centroid: [1], texts: [] }),
  semanticScore: async () => ({ cos: 0, best: null })
}));

// Mock de evaluación semántica utilizado por la ruta
vi.mock('@/engine/eval', () => ({
  evaluateSemanticOnly: async (user: string) => {
    const u = String(user || '').toLowerCase();
    if (/^correcta/.test(u) || /\bok\b/.test(u)) {
      return { kind: 'ACCEPT', reason: 'STUB', matched: ['ok'], missing: [], sem: { cos: 0.9, best: { text: 'ok', cos: 0.9 } } } as any;
    }
    if (/^parcial/.test(u)) {
      return { kind: 'PARTIAL', reason: 'STUB', matched: ['pi'], missing: ['radio'], sem: { cos: 0.6, best: { text: 'pi', cos: 0.6 } } } as any;
    }
    return { kind: 'HINT', reason: 'STUB', matched: [], missing: ['señal'], sem: { cos: 0.1, best: null } } as any;
  }
}));

async function getPOST() {
  const mod = await import('../app/api/engine/turn/route');
  return (mod as any).POST as (req: Request) => Promise<Response>;
}

async function turn(body: any) {
  const req = new Request('http://localhost/api/engine/turn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const POST = await getPOST();
  const res = await POST(req as any);
  return await (res as any).json();
}

describe('engine advance: PARTIAL y force-advance por no-se', () => {
  const planUrl = '/courses/SSO001/lessons/lesson02.json';

  it('PARTIAL → registra assessment y avanza a la siguiente ASK', async () => {
    const sessionKey = 'it-advance-partial-01';

    // Inicia sesión y obtiene primera pregunta (Saludo)
    const r0 = await turn({ sessionKey, planUrl, reset: true, userInput: '' });
    expect((r0.followUp || '').length).toBeGreaterThan(0);

    // Aceptar rápido la primera ASK para pasar a M2 (Conexión)
    await turn({ sessionKey, planUrl, userInput: 'correcta ok ok' });

    // Debe estar en M2-Q01 ahora
    const pre = await turn({ sessionKey, planUrl, userInput: '' });
    const q1 = pre.followUp || '';
    expect(q1.toLowerCase()).toContain('qué elementos de seguridad');

    // Responder con PARTIAL
    const r1 = await turn({ sessionKey, planUrl, userInput: 'parcial radio pi' });

    // Assessment debe reflejar PARTIAL y los "missing" del stub
    expect(r1.assessment?.level).toBe('R1');
    expect(Array.isArray(r1.assessment?.missing)).toBe(true);
    expect(r1.assessment?.missing).toContain('radio');

    // Debe avanzar a la siguiente ASK del mismo momento (M2-Q02)
    const fu = r1.followUp || '';
    expect(fu.toLowerCase()).toContain('qué podría pasar si no se siguen');
  });

  it('force-advance por no sé en CONEXIÓN (no en SALUDO)', async () => {
    const sessionKey = 'it-advance-force-01';

    // Inicia sesión en Saludo
    const s0 = await turn({ sessionKey, planUrl, reset: true, userInput: '' });
    const saludoQ = s0.followUp || '';
    expect(saludoQ.toLowerCase()).toContain('qué esperas aprender');

    // Dos "no se" en SALUDO no deben forzar avance a otra ASK
    const s1 = await turn({ sessionKey, planUrl, userInput: 'no se' });
    const s2 = await turn({ sessionKey, planUrl, userInput: 'no se' });
    expect((s2.followUp || '').toLowerCase()).toContain('qué esperas aprender');

    // Aceptar la metacognitiva para pasar a CONEXIÓN
    await turn({ sessionKey, planUrl, userInput: 'correcta ok ok' });

    // En CONEXIÓN (M2-Q01): 3er "no se" debe forzar avance a M2-Q02 (threshold=3)
    await turn({ sessionKey, planUrl, userInput: 'no se' });
    await turn({ sessionKey, planUrl, userInput: 'no se' });
    const c3 = await turn({ sessionKey, planUrl, userInput: 'no se' });

    // followUp debe cambiar a la siguiente pregunta del mismo momento
    const fu = c3.followUp || '';
    expect(fu.toLowerCase()).toContain('qué podría pasar si no se siguen');
  });
});

