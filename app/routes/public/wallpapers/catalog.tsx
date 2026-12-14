export { default } from '../../../pages/wallpapers/catalog/index'
export { CatalogErrorBoundary as ErrorBoundary } from '../../../pages/wallpapers/catalog/index'

import { parseCatalogQuery } from '../../../modules/wallpapers/catalog/query'
import { readCatalog } from '../../../modules/wallpapers/catalog/read.server'
import { readCatalogReference } from '../../../modules/wallpapers/catalog/reference.server'
export { readOnlyAction as action } from '../../../infrastructure/http/read-only.server'

export async function loader({ request }: { request: Request }) {
  const [catalog, reference] = await Promise.all([
    readCatalog(parseCatalogQuery(new URL(request.url).searchParams)), readCatalogReference(),
  ])
  return { catalog, reference }
}

export function meta() {
  return [{ title: 'Каталог обоев — Белая Ворона' }, { name: 'description', content: 'Коллекции обоев и панно. Подбор по узору, материалу, производителю и влагостойкости.' }]
}

export function headers() {
  return { 'Cache-Control': 'no-store' }
}
