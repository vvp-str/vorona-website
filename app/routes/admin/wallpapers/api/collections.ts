import { collectionInput } from '../../../../modules/wallpapers/input.server'
import { database } from '../../../../infrastructure/database.server'
import { requireStaff, requireStaffWrite } from '../../../../modules/access/staff.server'
import { createCollection } from '../../../../modules/wallpapers/collections.server'
import { dataError, jsonBody, privateHeaders } from '../../../../infrastructure/http/admin.server'

export async function loader({ request }: { request: Request }) {
  await requireStaff(request)
  const result = await database().query(
    `SELECT c.id, c.name, c.cover_media_id, c.manufacturer_id, m.name AS manufacturer_name
     FROM wallpaper_collections c JOIN manufacturers m ON m.id = c.manufacturer_id
     ORDER BY c.id DESC`
  )
  return Response.json({ collections: result.rows }, { headers: privateHeaders })
}

export async function action({ request }: { request: Request }) {
  if (request.method !== 'POST') throw new Response('Метод не поддерживается', { status: 405 })
  await requireStaffWrite(request)
  const input = collectionInput(await jsonBody(request))
  try {
    const id = await createCollection(input)
    return Response.json({ id }, { status: 201, headers: privateHeaders })
  } catch (error) {
    dataError(error)
  }
}
