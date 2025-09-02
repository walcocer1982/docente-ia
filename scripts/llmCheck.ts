import { config } from 'dotenv';
config({ path: '.env.local' });

import OpenAI from 'openai';

async function main() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error('NO_OPENAI_API_KEY in .env.local');
    process.exit(1);
  }
  const project = process.env.OPENAI_PROJECT;
  const organization = process.env.OPENAI_ORG;
  const client = new OpenAI({ apiKey, ...(project ? { project } : {}), ...(organization ? { organization } : {}) } as any);
  const model = process.env.CHEAP_MODEL || 'gpt-4o-mini';

  const system = 'Eres un verificador. Responde solo la palabra OK.';
  const user = 'Di OK si recibiste este mensaje.';

  try {
    const r: any = await client.responses.create({
      model,
      input: [
        { role: 'system', content: [{ type: 'input_text', text: system }] },
        { role: 'user', content: [{ type: 'input_text', text: user }] },
      ],
      temperature: 0,
    });
    const out = String(r?.output_text || '').trim();
    console.log(JSON.stringify({ kind: 'responses', ok: out.toUpperCase().includes('OK'), text: out }));
    return;
  } catch (err) {
    console.error('responses.error:', (err as any)?.message || err);
  }

  try {
    const chat: any = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature: 0,
    } as any);
    const out = String(chat?.choices?.[0]?.message?.content || '').trim();
    console.log(JSON.stringify({ kind: 'chat', ok: out.toUpperCase().includes('OK'), text: out }));
  } catch (err) {
    console.error('chat.error:', (err as any)?.message || err);
    process.exit(1);
  }
}

main().catch((e) => { console.error('fatal:', e); process.exit(1); });


