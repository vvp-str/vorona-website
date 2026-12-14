import { database } from '../../../../infrastructure/database.server'
import { requireStaff } from '../../../../modules/access/staff.server'
import { listManufacturers } from '../../../../modules/wallpapers/collections.server'
import { privateHeaders } from '../../../../infrastructure/http/admin.server'

export async function loader({ request }: { request: Request }) {
  await requireStaff(request)
  const [manufacturers, attributes] = await Promise.all([
    listManufacturers(),
    database().query<{ id: string; kind: string; label: string }>(
      'SELECT id, kind, label FROM wallpaper_attribute_values ORDER BY kind, label, id'
    ),
  ])
  return Response.json({ manufacturers, attributes: attributes.rows }, { headers: privateHeaders })
}
