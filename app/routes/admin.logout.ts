import { signOutStaff } from '../modules/access/staff.server'
import { privateHeaders } from './admin.shared.server'

export async function action({ request }: { request: Request }) {
  const cookie = await signOutStaff(request)
  return Response.json({ ok: true }, { headers: { ...privateHeaders, 'Set-Cookie': cookie } })
}
