import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForPool = globalThis as unknown as { __pgPool?: Pool }

export const pool =
  globalForPool.__pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 8000 })

// A dropped idle connection must not take the server down.
if (pool.listenerCount('error') === 0) pool.on('error', (e) => console.error('Database connection lost', e))

if (process.env.NODE_ENV !== 'production') globalForPool.__pgPool = pool

export const db = drizzle(pool, { schema })

let ready: Promise<unknown> | null = null

/** Creates the tables the first time they are needed, so a new database works without a setup step. */
export function ensureSchema() {
  ready ??= pool
    .query(
      `create table if not exists cakes (
        id uuid primary key default gen_random_uuid(),
        slug text not null unique,
        owner_key_hash text not null,
        owner_name text not null,
        config jsonb not null,
        decor jsonb not null,
        photo text,
        photo_v integer not null default 0,
        created_at timestamptz not null default now()
      );
      create table if not exists candles (
        id uuid primary key default gen_random_uuid(),
        cake_id uuid not null,
        name text not null,
        design integer not null,
        audio text,
        is_owner boolean not null default false,
        created_at timestamptz not null default now()
      );
      create index if not exists candles_cake_id_idx on candles (cake_id);`,
    )
    .catch((e) => {
      ready = null // try again on the next request
      throw e
    })
  return ready
}
