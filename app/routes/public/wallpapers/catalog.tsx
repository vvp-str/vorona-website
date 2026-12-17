export { default } from '../../../pages/wallpapers/catalog/index'
export { CatalogErrorBoundary as ErrorBoundary } from '../../../pages/wallpapers/catalog/index'

import { parseCatalogQuery } from '../../../modules/wallpapers/catalog/query'
import { readCatalog, readCollectionBanner } from '../../../modules/wallpapers/catalog/read.server'
import { readCatalogReference } from '../../../modules/wallpapers/catalog/reference.server'
export { readOnlyAction as action } from '../../../infrastructure/http/read-only.server'

export async function loader({ request }: { request: Request }) {
  const query = parseCatalogQuery(new URL(request.url).searchParams)
  const [catalog, reference] = await Promise.all([
    readCatalog(query), readCatalogReference(undefined, query.collectionId),
  ])
  const banner = query.collectionId ? await readCollectionBanner(query.collectionId) : []
  return { catalog, reference, banner }
}

export function meta() {
  return [{ title: 'Каталог обоев — Белая Ворона' }, { name: 'description', content: 'Коллекции обоев и панно. Подбор по узору, материалу, производителю и влагостойкости.' }]
}

export function headers() {
  return { 'Cache-Control': 'no-store' }
}
