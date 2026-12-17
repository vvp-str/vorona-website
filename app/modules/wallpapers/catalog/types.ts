import type { SearchQuery } from '../../search/types'

export type CatalogFilters = {
  pattern: string[]
  material: string[]
  manufacturer: string[]
  waterResistance: string[]
  wallpaperType: string[]
}

export type CatalogQuery = {
  view: 'articles' | 'collections'
  page: number
  limit: number
  collectionId: string | null
  filters: CatalogFilters
  search: SearchQuery
}

export type CatalogOption = { id: string; label: string }
export type CatalogImage = { id: string; url: string }
export type CatalogCollection = {
  id: string
  name: string
  cover: CatalogImage
  kinds: ('wallpaper' | 'panel')[]
  manufacturer: CatalogOption
  href: string
}
export type CatalogProduct = {
  id: string
  article: string
  image: CatalogImage
  href: string
}
export type CatalogGroup = {
  id: string
  kind: 'wallpaper' | 'panel'
  collection: CatalogCollection
  mainProduct: CatalogProduct
  variants: CatalogProduct[]
  attributes: {
    pattern: CatalogOption
    material: CatalogOption
    waterResistance: CatalogOption
    wallpaperType: CatalogOption
  }
}

export type CatalogPagination = {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

type CatalogBase = { query: CatalogQuery; pagination: CatalogPagination }
export type CatalogResult = CatalogBase & (
  | { view: 'articles'; items: CatalogGroup[]; collection: CatalogCollection | null }
  | { view: 'collections'; items: CatalogCollection[]; collection: null }
)

export type CatalogReference = { filters: { [K in keyof CatalogFilters]: CatalogOption[] } }
