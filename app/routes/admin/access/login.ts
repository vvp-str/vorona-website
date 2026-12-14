import { requireStaffWriteOrigin, signInStaff } from '../../../modules/access/staff.server'
import { jsonBody, privateHeaders } from '../../../infrastructure/http/admin.server'

export async function action({ request }: { request: Request }) {
  requireStaffWriteOrigin(request)
  const body = await jsonBody(request, 4096)
  if (!body || typeof body !== 'object' || !('login' in body) || !('password' in body) ||
    typeof body.login !== 'string' || typeof body.password !== 'string') {
    throw new Response('Укажите логин и пароль', { status: 400 })
  }
  const cookie = await signInStaff(request, body.login, body.password)
  if (!cookie) throw new Response('Неверный логин или пароль', { status: 401, headers: privateHeaders })
  return Response.json({ ok: true }, { headers: { ...privateHeaders, 'Set-Cookie': cookie } })
}
