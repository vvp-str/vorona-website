import pg from 'pg'

let pool: pg.Pool | undefined

export function database() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL не задан')
  return pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL })
}
