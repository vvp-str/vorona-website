import { readCatalogReference } from '../../../../modules/wallpapers/catalog/reference.server'
export { readOnlyAction as action } from '../../../../infrastructure/http/read-only.server'

export async function loader() {
  return Response.json(await readCatalogReference(), { headers: { 'Cache-Control': 'no-store' } })
}
