import { collectionInput } from '../../../../modules/wallpapers/input.server'
import { requireStaff, requireStaffWrite } from '../../../../modules/access/staff.server'
import { deleteCollection, getCollection, updateCollection } from '../../../../modules/wallpapers/collections.server'
import { dataError, idParam, jsonBody, privateHeaders } from '../../../../infrastructure/http/admin.server'

type Args = { request: Request; params: { id?: string } }

export async function loader({ request, params }: Args) {
  await requireStaff(request)
  const collection = await getCollection(idParam(params.id))
  if (!collection) throw new Response('Коллекция не найдена', { status: 404 })
  return Response.json({ collection }, { headers: privateHeaders })
}

export async function action({ request, params }: Args) {
  if (!['PUT', 'DELETE'].includes(request.method)) {
    throw new Response('Метод не поддерживается', { status: 405 })
  }
  await requireStaffWrite(request)
  const id = idParam(params.id)
  try {
    if (request.method === 'DELETE') {
      await deleteCollection(id)
    } else {
      await updateCollection(id, collectionInput(await jsonBody(request)))
    }
    return Response.json({ ok: true }, { headers: privateHeaders })
  } catch (error) {
    dataError(error)
  }
}
