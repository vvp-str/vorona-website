import { imageResponse } from '../../../modules/media/response.server'

export async function loader({ request, params }: { request: Request; params: { id?: string } }) {
  return imageResponse(params.id, false, new URL(request.url).searchParams.get('width'))
}
