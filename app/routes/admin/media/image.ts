import { requireStaff } from '../../../modules/access/staff.server'
import { imageResponse } from '../../../modules/media/response.server'

export async function loader({ request, params }: { request: Request; params: { id?: string } }) {
  await requireStaff(request)
  return imageResponse(params.id, true)
}
