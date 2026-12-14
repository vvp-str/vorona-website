import { parseSearchQuery } from '../../../modules/search/query'
import { readSearch, resolveSearch } from '../../../modules/search/read.server'
export { readOnlyAction as action } from '../../../infrastructure/http/read-only.server'

export async function loader({ request }: { request: Request }) {
  const result = resolveSearch(await readSearch(parseSearchQuery(new URL(request.url).searchParams)))
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
}
