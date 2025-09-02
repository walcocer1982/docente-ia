import { NextResponse } from 'next/server';
import { sql } from '@/lib/pg';

const statements = `
create table if not exists users (
  id bigserial primary key,
  email text unique not null,
  name text,
  image text,
  created_at timestamptz default now()
);

create table if not exists sessions (
  id bigserial primary key,
  user_email text not null references users(email),
  plan_url text not null,
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_email, plan_url)
);
create index if not exists idx_sessions_user_email on sessions(user_email);

create table if not exists messages (
  id bigserial primary key,
  session_id bigint not null references sessions(id) on delete cascade,
  sender text not null check (sender in ('ai','student')),
  content text not null,
  ts timestamptz not null default now()
);
create index if not exists idx_messages_session_ts on messages(session_id, ts);

create table if not exists assessments (
  id bigserial primary key,
  session_id bigint not null references sessions(id) on delete cascade,
  step_code text,
  level text,
  score int,
  hints_used int,
  matched jsonb,
  missing jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_assessments_session_created on assessments(session_id, created_at desc);

create table if not exists session_metrics (
  id bigserial primary key,
  session_id bigint not null references sessions(id) on delete cascade,
  budget_cents_left int,
  escalations_used int,
  adaptive_mode boolean,
  ts timestamptz not null default now()
);
create index if not exists idx_session_metrics_session_ts on session_metrics(session_id, ts);
`;

export async function POST() {
  try {
    const parts = statements
      .split(/;\s*\n/g)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    for (const stmt of parts) {
      // Ejecutar cada sentencia individual en modo 'unsafe'
      await (sql as any).unsafe(stmt);
    }
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: String(err?.message || err) }, { status: 500 });
  }
}


