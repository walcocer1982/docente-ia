import { NextResponse } from 'next/server';
import { getFullHistory } from '@/session/history';
import { getServerSession } from 'next-auth';
import { authOptions as sharedAuthOptions } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const planUrl = searchParams.get('planUrl') || '/courses/SSO001/lessons/lesson02.json';
    let userEmail: string | undefined;
    try {
      const sess = await getServerSession(sharedAuthOptions as any);
      userEmail = (sess as any)?.user?.email as string | undefined;
    } catch {}
    const sessionKey = userEmail ? `user:${userEmail}:${planUrl}` : (searchParams.get('sessionKey') || '');
    if (!sessionKey) return NextResponse.json({ items: [] });
    const items = await getFullHistory(sessionKey);
    return NextResponse.json({ items });
  } catch (err: any) {
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  }
}


