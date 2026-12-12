import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import type { Pool } from 'pg'
import { database } from '../../infrastructure/database.server'

const sessionSeconds = 8 * 60 * 60
const dummySalt = Buffer.alloc(16)
const dummyHash = Buffer.alloc(32)

function derivePassword(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, { N: 2 ** 17, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
}

function normalizeLogin(login: string) {
  return login.trim().toLowerCase()
}

function validLogin(login: string) {
  return /^[a-z0-9][a-z0-9._@+-]{2,79}$/.test(login)
}

export async function setSharedStaffAccount(login: string, password: string, pool: Pool = database()) {
  const normalized = normalizeLogin(login)
  if (!validLogin(normalized) || password.length < 15 || password.length > 128) {
    throw new Error('Проверьте логин и длину пароля (от 15 до 128 символов)')
  }
  const salt = randomBytes(16)
  const hash = await derivePassword(password, salt)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await client.query<{ id: string }>(
      `INSERT INTO staff_accounts (login, password_salt, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT ((true)) DO UPDATE SET login = EXCLUDED.login,
         password_salt = EXCLUDED.password_salt, password_hash = EXCLUDED.password_hash,
         enabled = true, attempts = 0, attempt_window = now()
       RETURNING id`,
      [normalized, salt, hash]
    )
    const { id } = result.rows[0]
    await client.query('DELETE FROM staff_sessions WHERE staff_id = $1', [id])
    await client.query('COMMIT')
    return id
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

function tokenHash(token: string) {
  return createHash('sha256').update(token).digest()
}

function accessOrigin() {
  if (!process.env.ADMIN_ORIGIN) throw new Error('ADMIN_ORIGIN не задан')
  const url = new URL(process.env.ADMIN_ORIGIN)
  if (url.protocol === 'https:') return { origin: url.origin, secure: true }
  if (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    return { origin: url.origin, secure: false }
  }
  throw new Error('Для админ-панели требуется HTTPS, кроме локальной разработки')
}

export function requireStaffWriteOrigin(request: Request) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    throw new Response('Метод не поддерживается', { status: 405 })
  }
  if (request.headers.get('Origin') !== accessOrigin().origin) {
    throw new Response('Источник запроса не разрешён', { status: 403 })
  }
}

function sessionCookie(value: string, maxAge: number) {
  const { secure } = accessOrigin()
  const name = secure ? '__Host-vorona_staff' : 'vorona_staff'
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`
}

function sessionToken(request: Request) {
  const { secure } = accessOrigin()
  const prefix = secure ? '__Host-vorona_staff=' : 'vorona_staff='
  const cookies = (request.headers.get('Cookie') ?? '').split(';').map((part) => part.trim())
  const matches = cookies.filter((part) => part.startsWith(prefix))
  const token = matches[0]?.slice(prefix.length)
  return matches.length === 1 && token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null
}

export async function signInStaff(request: Request, login: string, password: string, pool: Pool = database()) {
  requireStaffWriteOrigin(request)
  const normalized = normalizeLogin(login)
  if (!validLogin(normalized) || !password.length || password.length > 128) return null

  const budget = await pool.query(
    `INSERT INTO staff_login_budget (attempts, attempt_window) VALUES (1, now())
     ON CONFLICT (singleton) DO UPDATE SET
       attempts = CASE WHEN staff_login_budget.attempt_window <= now() - interval '1 minute'
                       THEN 1 ELSE staff_login_budget.attempts + 1 END,
       attempt_window = CASE WHEN staff_login_budget.attempt_window <= now() - interval '1 minute'
                             THEN now() ELSE staff_login_budget.attempt_window END
     WHERE staff_login_budget.attempt_window <= now() - interval '1 minute'
       OR staff_login_budget.attempts < 30 RETURNING singleton`
  )
  if (!budget.rowCount) throw new Response('Слишком много попыток входа', { status: 429 })

  const attempt = await pool.query<{ id: string; password_salt: Buffer; password_hash: Buffer }>(
    `UPDATE staff_accounts SET
       attempts = CASE WHEN attempt_window <= now() - interval '15 minutes' THEN 1 ELSE attempts + 1 END,
       attempt_window = CASE WHEN attempt_window <= now() - interval '15 minutes' THEN now() ELSE attempt_window END
     WHERE login = $1 AND enabled AND (attempts < 8 OR attempt_window <= now() - interval '15 minutes')
     RETURNING id, password_salt, password_hash`, [normalized]
  )
  const account = attempt.rows[0]
  const candidate = await derivePassword(password, account?.password_salt ?? dummySalt)
  if (!timingSafeEqual(candidate, account?.password_hash ?? dummyHash) || !account) return null

  const token = randomBytes(32).toString('base64url')
  const previous = sessionToken(request)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const active = await client.query(
      'UPDATE staff_accounts SET attempts = 0 WHERE id = $1 AND enabled AND password_hash = $2 RETURNING id',
      [account.id, account.password_hash]
    )
    if (!active.rowCount) {
      await client.query('ROLLBACK')
      return null
    }
    if (previous) await client.query('DELETE FROM staff_sessions WHERE token_hash = $1', [tokenHash(previous)])
    await client.query('DELETE FROM staff_sessions WHERE expires_at <= now()')
    await client.query(
      `INSERT INTO staff_sessions (staff_id, token_hash, expires_at)
       VALUES ($1, $2, now() + $3 * interval '1 second')`, [account.id, tokenHash(token), sessionSeconds]
    )
    await client.query('COMMIT')
    return sessionCookie(token, sessionSeconds)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function requireStaff(request: Request, pool: Pool = database()) {
  const token = sessionToken(request)
  if (token) {
    const result = await pool.query<{ id: string; login: string }>(
      `SELECT a.id, a.login FROM staff_sessions s JOIN staff_accounts a ON a.id = s.staff_id
       WHERE s.token_hash = $1 AND s.expires_at > now() AND a.enabled`, [tokenHash(token)]
    )
    if (result.rows[0]) return result.rows[0]
  }
  throw new Response('Требуется вход сотрудника', { status: 401 })
}

export async function requireStaffWrite(request: Request, pool: Pool = database()) {
  requireStaffWriteOrigin(request)
  return requireStaff(request, pool)
}

export async function signOutStaff(request: Request, pool: Pool = database()) {
  requireStaffWriteOrigin(request)
  const token = sessionToken(request)
  if (token) await pool.query('DELETE FROM staff_sessions WHERE token_hash = $1', [tokenHash(token)])
  return sessionCookie('', 0)
}
