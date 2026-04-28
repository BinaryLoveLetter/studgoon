import { Pool } from 'pg';

let pool = null;

export function getPool() {
  if (!process.env.POSTGRES_URL) return null;
  if (!pool) pool = new Pool({ connectionString: process.env.POSTGRES_URL });
  return pool;
}

export async function initPostgresSchema() {
  const p = getPool();
  if (!p) return { ok: false, reason: 'POSTGRES_URL missing' };
  await p.query(`
    create table if not exists sg_projects (
      id text primary key,
      user_id text not null,
      payload jsonb not null,
      created_at bigint not null,
      updated_at bigint not null
    );
    create table if not exists sg_assets (
      id text primary key,
      project_id text not null,
      kind text not null,
      meta jsonb not null,
      created_at bigint not null
    );
  `);
  return { ok: true };
}
