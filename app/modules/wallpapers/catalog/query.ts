import type { CatalogFilters, CatalogQuery } from './types'
import { parseSearchQuery } from '../../search/query'

export const catalogDefaults = { page: 1, limit: 24, maxLimit: 60, maxPage: 10000, maxFilterValues: 20 }

const filterParameters: Record<keyof CatalogFilters, string> = {
  pattern: 'pattern',
  material: 'material',
  manufacturer: 'manufacturer',
  waterResistance: 'waterResistance',
  wallpaperType: 'wallpaperType',
}

function invalid(): never {
  throw new Response('Недопустимые параметры каталога', { status: 400, headers: { 'Cache-Control': 'no-store' } })
}

function single(params: URLSearchParams, name: string) {
  const values = params.getAll(name)
  if (values.length > 1) invalid()
  return values[0]
}

function integer(value: string | undefined, fallback: number, max: number) {
  if (value === undefined) return fallback
  if (!/^[1-9]\d{0,5}$/.test(value) || Number(value) > max) invalid()
  return Number(value)
}

function id(value: string) {
  if (!/^[1-9]\d{0,18}$/.test(value) || BigInt(value) > 9223372036854775807n) invalid()
  return value
}

export function parseCatalogQuery(params: URLSearchParams): CatalogQuery {
  if (params.toString().length > 8192) invalid()
  const view = single(params, 'view') ?? 'articles'
  if (view !== 'articles' && view !== 'collections') invalid()
  const filters = {} as CatalogFilters
  for (const [field, parameter] of Object.entries(filterParameters)) {
    const values = params.getAll(parameter)
    if (values.length > catalogDefaults.maxFilterValues) invalid()
    // Collection mode has no attribute filters, including when opening an old URL.
    filters[field as keyof CatalogFilters] = view === 'collections' ? [] : [...new Set(values.map(id))]
  }
  const collection = single(params, 'collection')
  return {
    view,
    page: integer(single(params, 'page'), catalogDefaults.page, catalogDefaults.maxPage),
    limit: integer(single(params, 'limit'), catalogDefaults.limit, catalogDefaults.maxLimit),
    collectionId: view === 'collections' || collection === undefined ? null : id(collection),
    filters,
    search: parseSearchQuery(params),
  }
}
