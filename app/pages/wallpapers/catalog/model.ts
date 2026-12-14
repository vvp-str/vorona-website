import type { CatalogFilters, CatalogReference, CatalogResult } from '../../../modules/wallpapers/catalog/types'

export type CatalogPageData = { catalog: CatalogResult; reference: CatalogReference }
export const filterFields: { key: keyof CatalogFilters; label: string }[] = [
  { key: 'pattern', label: 'Узор' }, { key: 'material', label: 'Материал' },
  { key: 'manufacturer', label: 'Производитель' }, { key: 'waterResistance', label: 'Влагостойкость' },
  { key: 'wallpaperType', label: 'Тип обоев' },
]
export function filtersEqual(a: CatalogFilters, b: CatalogFilters) {
  return filterFields.every(({ key }) => [...a[key]].sort().join(',') === [...b[key]].sort().join(','))
}
export function removeFilters(params: URLSearchParams) {
  filterFields.forEach(({ key }) => params.delete(key))
  params.delete('page')
  return params
}
