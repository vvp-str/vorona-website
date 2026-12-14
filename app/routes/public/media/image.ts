import { imageResponse } from '../../../modules/media/response.server'

export async function loader({ params }: { params: { id?: string } }) {
  return imageResponse(params.id)
}
