import { requireStaff } from '../modules/access/staff.server'
import { imageResponse } from './media-image.shared.server'

export async function loader({ request, params }: { request: Request; params: { id?: string } }) {
  await requireStaff(request)
  return imageResponse(params.id, true)
}
