import { requireStaff } from '../modules/access/staff.server'
import { privateHeaders } from './admin.shared.server'

export async function loader({ request }: { request: Request }) {
  const { login } = await requireStaff(request)
  return Response.json({ login }, { headers: privateHeaders })
}
