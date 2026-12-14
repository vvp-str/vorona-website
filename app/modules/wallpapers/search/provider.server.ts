import type { SearchProduct, SearchProvider } from '../../search/types'
import { wallpaperSearchPredicate, wallpaperSearchValue } from './match.server'

const type = { code: 'wallpapers', name: 'Обои' }

export const wallpaperSearchProvider: SearchProvider = {
  type,
  async findProduct(id, pool) {
    const result = await pool.query<{ id: string; article: string }>(
      `SELECT p.id, p.article FROM products p
       JOIN wallpaper_products wp ON wp.product_id = p.id
       JOIN wallpaper_groups g ON g.id = wp.group_id
       JOIN wallpaper_collections c ON c.id = g.collection_id
       JOIN product_types t ON t.id = p.product_type_id AND t.code = 'wallpapers'
       WHERE p.id = $1`, [id]
    )
    const product = result.rows[0]
    return product ? { ...product, type, href: `/catalog/wallpapers/${product.id}` } satisfies SearchProduct : null
  },
  async countMatches(query, pool) {
    if (!query.terms.length) return 0
    const result = await pool.query<{ count: number }>(
      `SELECT count(*)::integer AS count FROM wallpaper_groups g
       JOIN wallpaper_collections c ON c.id = g.collection_id
       WHERE ${wallpaperSearchPredicate(1)}`, [wallpaperSearchValue(query)]
    )
    return result.rows[0].count
  },
  catalogHref(query) {
    return `/catalog/wallpapers?${new URLSearchParams({ q: query.text })}`
  },
}
