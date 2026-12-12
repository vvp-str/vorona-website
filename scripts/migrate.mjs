import { readdir, readFile } from 'node:fs/promises'
import pg from 'pg'

if (!process.env.DATABASE_URL) throw new Error('Укажите DATABASE_URL в .env')
const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
try {
  await client.query('BEGIN')
  await client.query('SELECT pg_advisory_xact_lock(82734101)')
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())')
  const directory = new URL('../database/migrations/', import.meta.url)
  const migrations = (await readdir(directory))
    .filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name))
    .sort()
  for (const name of migrations) {
    const existing = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name])
    if (existing.rowCount) {
      console.log('Миграция уже применена:', name)
      continue
    }
    await client.query(await readFile(new URL(name, directory), 'utf8'))
    await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name])
    console.log('Миграция применена:', name)
  }
  await client.query('COMMIT')
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
