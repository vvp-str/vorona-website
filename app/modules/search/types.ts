import type { Pool } from 'pg'

export type SearchQuery = { text: string; terms: string[] }
export type SearchType = { code: string; name: string }
export type SearchProduct = { id: string; article: string; type: SearchType; href: string }
export type SearchSuggestion = { type: SearchType; count: number; href: string }
export type SearchResult = {
  query: string
  exactMatch: SearchProduct | null
  suggestions: SearchSuggestion[]
  message: string | null
}
export type SearchResolution =
  | { kind: 'product'; href: string; product: SearchProduct }
  | { kind: 'catalog'; href: string; suggestion: SearchSuggestion }
  | { kind: 'choose-catalog'; suggestions: SearchSuggestion[] }
  | { kind: 'not-found'; message: string }
  | { kind: 'empty' }

// Providers own their product model and URL construction; the coordinator does not.
export type SearchProvider = {
  type: SearchType
  findProduct(id: string, pool: Pool): Promise<SearchProduct | null>
  countMatches(query: SearchQuery, pool: Pool): Promise<number>
  catalogHref(query: SearchQuery): string
}
