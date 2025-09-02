import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions as sharedAuthOptions } from '@/lib/auth';
import { sql } from '@/lib/pg';

export async function GET() {
  try {
    const session = await getServerSession(sharedAuthOptions as any);
    const email = (session as any)?.user?.email as string | undefined;
    if (!email) return NextResponse.json({ ok: false, error: 'not_authenticated' }, { status: 401 });
    const rows = await sql`select id, email, name, image, created_at from users where email = ${email}`;
    return NextResponse.json({ ok: true, user: rows?.[0] || null });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: String(err?.message || err) }, { status: 500 });
  }
}


