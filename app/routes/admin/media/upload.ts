import { requireStaffWrite } from '../../../modules/access/staff.server'
import { stageImage } from '../../../modules/media/storage.server'
import { boundedBytes, dataError, privateHeaders } from '../../../infrastructure/http/admin.server'

export async function action({ request }: { request: Request }) {
  if (request.method !== 'POST') throw new Response('Метод не поддерживается', { status: 405 })
  await requireStaffWrite(request)
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(request.headers.get('Content-Type') ?? '')) {
    throw new Response('Поддерживаются только PNG, JPEG и WebP', { status: 415 })
  }
  try {
    const image = await stageImage(await boundedBytes(request, 10 * 1024 * 1024))
    return Response.json(image, { status: 201, headers: privateHeaders })
  } catch (error) {
    dataError(error)
  }
}
