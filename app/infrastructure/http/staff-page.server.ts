import { redirect } from 'react-router'
import { requireStaff } from '../../modules/access/staff.server'

export async function staffPageLoader({ request }: { request: Request }) {
  try {
    await requireStaff(request)
    return new Response(null, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Response && error.status === 401) throw redirect('/admin/sign-in')
    throw error
  }
}
