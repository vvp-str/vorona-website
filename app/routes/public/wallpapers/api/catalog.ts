import { parseCatalogQuery } from '../../../../modules/wallpapers/catalog/query'
import { readCatalog } from '../../../../modules/wallpapers/catalog/read.server'
export { readOnlyAction as action } from '../../../../infrastructure/http/read-only.server'

export async function loader({ request }: { request: Request }) {
  const result = await readCatalog(parseCatalogQuery(new URL(request.url).searchParams))
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
}
