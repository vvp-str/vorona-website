import { requireStaff } from '../../../modules/access/staff.server'
import { privateHeaders } from '../../../infrastructure/http/admin.server'

export async function loader({ request }: { request: Request }) {
  const { login } = await requireStaff(request)
  return Response.json({ login }, { headers: privateHeaders })
}
