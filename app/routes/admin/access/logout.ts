import { signOutStaff } from '../../../modules/access/staff.server'
import { privateHeaders } from '../../../infrastructure/http/admin.server'

export async function action({ request }: { request: Request }) {
  const cookie = await signOutStaff(request)
  return Response.json({ ok: true }, { headers: { ...privateHeaders, 'Set-Cookie': cookie } })
}
