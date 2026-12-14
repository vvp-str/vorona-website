import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import pg from 'pg'
import {
  requireStaff, requireStaffWrite, setSharedStaffAccount, signInStaff, signOutStaff,
} from '../../../app/modules/access/staff.server.ts'

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL не задан')
const origin = 'https://vorona.test'
process.env.ADMIN_ORIGIN = origin
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 })
const client = await pool.connect()
try {
  const migration = await readFile(new URL('../../../database/migrations/003_staff_access.sql', import.meta.url), 'utf8')
  await client.query(migration.replaceAll('CREATE TABLE ', 'CREATE TEMP TABLE '))
  await client.query(await readFile(new URL('../../../database/migrations/004_shared_staff_account.sql', import.meta.url), 'utf8'))
  const testPool = {
    connect: async () => ({ query: client.query.bind(client), release: () => {} }),
    query: client.query.bind(client),
  } as unknown as pg.Pool
  const password = 'Test-only password for PostgreSQL fixture'
  const staffId = await setSharedStaffAccount(' Staff.Test ', password, testPool)
  const post = (cookie = '', source = origin) => new Request(origin, {
    method: 'POST', headers: { Cookie: cookie, Origin: source },
  })
  const status = (expected: number) => (error: unknown) =>
    error instanceof Response && error.status === expected

  await assert.rejects(() => requireStaffWrite(post(), testPool), status(401))
  assert.equal(await signInStaff(post(), 'staff.test', 'wrong password', testPool), null)
  const first = await signInStaff(post(), 'STAFF.TEST', password, testPool)
  assert.ok(first)
  assert.match(first, /^__Host-vorona_staff=/)
  assert.match(first, /HttpOnly; SameSite=Strict; Max-Age=28800; Secure$/)
  const firstCookie = first.split(';')[0]
  assert.deepEqual(await requireStaffWrite(post(firstCookie), testPool), { id: staffId, login: 'staff.test' })
  await assert.rejects(() => requireStaffWrite(post(firstCookie, 'https://other.test'), testPool), status(403))
  await assert.rejects(() => requireStaffWrite(new Request(origin), testPool), status(405))

  const second = await signInStaff(post(firstCookie), 'staff.test', password, testPool)
  assert.ok(second && second !== first)
  await assert.rejects(() => requireStaff(post(firstCookie), testPool), status(401))
  const secondCookie = second.split(';')[0]
  assert.match(await signOutStaff(post(secondCookie), testPool), /Max-Age=0/)
  await assert.rejects(() => requireStaff(post(secondCookie), testPool), status(401))

  const third = await signInStaff(post(), 'staff.test', password, testPool)
  assert.ok(third)
  const thirdCookie = third.split(';')[0]
  await client.query('UPDATE staff_accounts SET enabled = false')
  await assert.rejects(() => requireStaff(post(thirdCookie), testPool), status(401))
  await client.query('UPDATE staff_accounts SET enabled = true, attempts = 8, attempt_window = now()')
  assert.equal(await signInStaff(post(), 'staff.test', password, testPool), null)
  await client.query("UPDATE staff_accounts SET attempt_window = now() - interval '16 minutes'")
  assert.ok(await signInStaff(post(), 'staff.test', password, testPool))
  await client.query("UPDATE staff_sessions SET expires_at = now() - interval '1 second'")
  await assert.rejects(() => requireStaff(post(thirdCookie), testPool), status(401))
  await client.query('UPDATE staff_login_budget SET attempts = 30, attempt_window = now()')
  await assert.rejects(() => signInStaff(post(), 'staff.test', password, testPool), status(429))
  await client.query('UPDATE staff_login_budget SET attempts = 0')
  const current = await signInStaff(post(), 'staff.test', password, testPool)
  assert.ok(current)
  const otherBrowser = await signInStaff(post(), 'staff.test', password, testPool)
  assert.ok(otherBrowser && current !== otherBrowser)
  const cookies = [current, otherBrowser].map((cookie) => cookie.split(';')[0])
  for (const cookie of cookies) assert.equal((await requireStaff(post(cookie), testPool)).id, staffId)
  const newPassword = 'Test-only replacement password'
  assert.equal(await setSharedStaffAccount('new-admin', newPassword, testPool), staffId)
  for (const cookie of cookies) await assert.rejects(() => requireStaff(post(cookie), testPool), status(401))
  assert.equal(await signInStaff(post(), 'staff.test', password, testPool), null)
  assert.equal(await signInStaff(post(), 'new-admin', password, testPool), null)
  assert.ok(await signInStaff(post(), 'new-admin', newPassword, testPool))
  assert.equal((await client.query('SELECT id FROM staff_accounts')).rowCount, 1)
  console.log('Проверены общий вход из двух браузеров, смена логина и пароля, отзыв сессий и защита запросов')
} finally {
  client.release()
  await pool.end()
}
