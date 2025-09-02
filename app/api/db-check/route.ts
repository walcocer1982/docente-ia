import { NextResponse } from 'next/server';
import { sql } from '@/lib/pg';

export async function GET() {
  try {
    const rows = await sql`select 1 as ok`;
    return NextResponse.json({ ok: true, rows });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: String(err?.message || err) }, { status: 500 });
  }
}


