import type { SearchQuery } from './types'

export const searchLimits = { maxLength: 200, maxTerms: 20 }

export function parseSearchQuery(params: URLSearchParams): SearchQuery {
  const values = params.getAll('q')
  const text = (values[0] ?? '').trim()
  if (values.length > 1 || text.length > searchLimits.maxLength || /\p{Cc}/u.test(text)) {
    throw new Response('Недопустимый поисковый запрос', { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
  const words = text.toLocaleLowerCase('ru').match(/[\p{L}\p{N}]+/gu) ?? []
  if (words.length > searchLimits.maxTerms) {
    throw new Response('В поисковом запросе слишком много слов', { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
  return { text, terms: [...new Set(words)] }
}
