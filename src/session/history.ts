import fs from 'fs/promises';
import path from 'path';
import { getCollection } from '@/lib/mongo';

function historyPath(sessionKey: string) {
  const dir = path.join(process.cwd(), '.data', 'history');
  const file = path.join(dir, `${sessionKey}.jsonl`);
  return { dir, file };
}

export async function appendHistory(sessionKey: string, record: unknown): Promise<void> {
  const mode = String(process.env.HISTORY_STORE || '').toLowerCase();
  const payload = { ts: Date.now(), ...((record as object) || {}), sessionKey } as any;
  if (mode === 'mongo') {
    try {
      await (await getCollection('history')).insertOne(payload);
      return;
    } catch {}
  }
  const { dir, file } = historyPath(sessionKey);
  try { await fs.mkdir(dir, { recursive: true }); } catch {}
  const line = JSON.stringify(payload) + '\n';
  await fs.appendFile(file, line, 'utf-8');
}

export async function clearHistory(sessionKey: string): Promise<void> {
  const { file } = historyPath(sessionKey);
  try { await fs.unlink(file); } catch {}
}

export async function getRecentHistory(sessionKey: string, limit: number = 6): Promise<string[]> {
  const mode = String(process.env.HISTORY_STORE || '').toLowerCase();
  if (mode === 'mongo') {
    try {
      const col = await getCollection<any>('history');
      const docs = await col
        .find({ sessionKey })
        .project({ message: 1, followUp: 1, content: 1, _id: 0 })
        .sort({ ts: -1 })
        .limit(limit)
        .toArray();
      const out: string[] = [];
      for (const rec of docs.reverse()) {
        if (typeof rec?.content === 'string') { out.push(rec.content); continue; }
        if (typeof rec?.message === 'string' || typeof rec?.followUp === 'string') {
          const combined = [rec.message, rec.followUp].filter(Boolean).join('\n\n');
          if (combined) out.push(combined);
        }
      }
      return out;
    } catch {
      return [];
    }
  }
  const { file } = historyPath(sessionKey);
  try {
    const raw = await fs.readFile(file, 'utf-8');
    const lines = raw.trim().split(/\n+/).filter(Boolean);
    const tail = lines.slice(-limit);
    const out: string[] = [];
    for (const ln of tail) {
      try {
        const rec: any = JSON.parse(ln);
        if (typeof rec?.content === 'string') { out.push(rec.content); continue; }
        if (typeof rec?.message === 'string' || typeof rec?.followUp === 'string') {
          const combined = [rec.message, rec.followUp].filter(Boolean).join('\n\n');
          if (combined) out.push(combined);
          continue;
        }
      } catch {}
    }
    return out;
  } catch {
    return [];
  }
}

export async function getFullHistory(sessionKey: string): Promise<Array<{ sender: 'ai'|'student'; content: string; ts: number }>> {
  const mode = String(process.env.HISTORY_STORE || '').toLowerCase();
  if (mode === 'mongo') {
    try {
      const col = await getCollection<any>('history');
      const docs = await col
        .find({ sessionKey })
        .project({ sender: 1, content: 1, ts: 1, _id: 0 })
        .sort({ ts: 1 })
        .toArray();
      return docs
        .map(d => ({ sender: (d?.sender === 'student' ? 'student' : 'ai') as any, content: String(d?.content || ''), ts: Number(d?.ts || 0) }))
        .filter(m => m.content);
    } catch {
      return [];
    }
  }
  // File mode: read all JSONL
  const { file } = historyPath(sessionKey);
  try {
    const raw = await fs.readFile(file, 'utf-8');
    const lines = raw.trim().split(/\n+/).filter(Boolean);
    const out: Array<{ sender: 'ai'|'student'; content: string; ts: number }> = [];
    for (const ln of lines) {
      try {
        const rec: any = JSON.parse(ln);
        const content = String(rec?.content || rec?.message || '')
          .trim();
        const sender = rec?.sender === 'student' ? 'student' : 'ai';
        if (content) out.push({ sender, content, ts: Number(rec?.ts || 0) });
      } catch {}
    }
    return out;
  } catch {
    return [];
  }
}


