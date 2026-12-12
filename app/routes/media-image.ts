import { imageResponse } from './media-image.shared.server'

export async function loader({ params }: { params: { id?: string } }) {
  return imageResponse(params.id)
}
