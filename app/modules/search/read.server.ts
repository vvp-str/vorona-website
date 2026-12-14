import type { Pool } from 'pg'
import { database } from '../../infrastructure/database.server'
import { searchProviders } from './providers.server'
import type { SearchProvider, SearchQuery, SearchResolution, SearchResult } from './types'

export async function readSearch(
  query: SearchQuery, pool: Pool = database(), providers: readonly SearchProvider[] = searchProviders
): Promise<SearchResult> {
  if (!query.text) return { query: '', exactMatch: null, suggestions: [], message: null }
  const found = await pool.query<{ id: string; code: string }>(
    `SELECT p.id, t.code FROM products p JOIN product_types t ON t.id = p.product_type_id
     WHERE p.article = $1`, [query.text]
  )
  const registered = found.rows[0] && providers.find((provider) => provider.type.code === found.rows[0].code)
  const exactMatch = registered ? await registered.findProduct(found.rows[0].id, pool) : null
  const matches = await Promise.all(providers.map(async (provider) => ({
    type: provider.type, count: await provider.countMatches(query, pool), href: provider.catalogHref(query),
  })))
  const suggestions = matches.filter((match) => match.count > 0)
  return {
    query: query.text, exactMatch, suggestions,
    message: exactMatch || suggestions.length ? null : 'Товар не найден',
  }
}

export function resolveSearch(result: SearchResult): SearchResolution {
  if (!result.query) return { kind: 'empty' }
  if (result.exactMatch) return { kind: 'product', href: result.exactMatch.href, product: result.exactMatch }
  if (result.suggestions.length === 1) {
    return { kind: 'catalog', href: result.suggestions[0].href, suggestion: result.suggestions[0] }
  }
  if (result.suggestions.length > 1) return { kind: 'choose-catalog', suggestions: result.suggestions }
  return { kind: 'not-found', message: result.message ?? 'Товар не найден' }
}
