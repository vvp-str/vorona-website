import type { Pool } from 'pg'
import { database } from '../../../infrastructure/database.server'
import { collectionJson, productJson } from './sql.server'
import type { CatalogCollection, CatalogGroup, CatalogQuery, CatalogResult } from './types'
import { wallpaperSearchPredicate, wallpaperSearchValue } from '../search/match.server'

function pagination(query: CatalogQuery, total: number) {
  const totalPages = Math.ceil(total / query.limit)
  return {
    page: query.page, limit: query.limit, total, totalPages,
    hasNextPage: query.page < totalPages,
    hasPreviousPage: total > 0 && query.page > 1,
  }
}

function collectionLink(collection: CatalogCollection, query: CatalogQuery): CatalogCollection {
  return query.search.text ? {
    ...collection, href: `${collection.href}&${new URLSearchParams({ q: query.search.text })}`,
  } : collection
}

async function readGroups(query: CatalogQuery, pool: Pool): Promise<CatalogResult> {
  const values: (string | string[] | number | null)[] = [query.collectionId]
  const conditions = ['($1::bigint IS NULL OR c.id = $1::bigint)']
  if (query.search.text) {
    if (query.search.terms.length) {
      values.push(wallpaperSearchValue(query.search))
      conditions.push(wallpaperSearchPredicate(values.length))
    } else {
      conditions.push('FALSE')
    }
  }
  const columns = {
    pattern: 'g.pattern_id', material: 'g.material_id', manufacturer: 'c.manufacturer_id',
    waterResistance: 'g.water_resistance_id', wallpaperType: 'g.wallpaper_type_id',
  } as const
  for (const field of Object.keys(columns) as (keyof typeof columns)[]) {
    if (!query.filters[field].length) continue
    values.push(query.filters[field])
    conditions.push(`${columns[field]} = ANY($${values.length}::bigint[])`)
  }
  values.push(query.limit, (query.page - 1) * query.limit)
  const result = await pool.query<{
    total: number; items: CatalogGroup[]; collection: CatalogCollection | null
  }>(
    `WITH matching AS (
       SELECT g.id FROM wallpaper_groups g
       JOIN wallpaper_collections c ON c.id = g.collection_id
       WHERE ${conditions.join(' AND ')}
     ), paged AS (
       SELECT id FROM matching ORDER BY id DESC LIMIT $${values.length - 1} OFFSET $${values.length}
     ), cards AS (
       SELECT g.id, jsonb_build_object(
         'id', g.id::text, 'kind', g.kind, 'collection', ${collectionJson},
         'mainProduct', ${productJson('main_p', 'main_wp')},
         'variants', COALESCE((
           SELECT jsonb_agg(${productJson('p', 'wp')} ORDER BY wp.position, p.id)
           FROM wallpaper_products wp JOIN products p ON p.id = wp.product_id
           WHERE wp.group_id = g.id AND wp.product_id <> g.main_product_id
         ), '[]'::jsonb),
         'attributes', jsonb_build_object(
           'pattern', jsonb_build_object('id', pattern.id::text, 'label', pattern.label),
           'material', jsonb_build_object('id', material.id::text, 'label', material.label),
           'waterResistance', jsonb_build_object('id', resistance.id::text, 'label', resistance.label),
           'wallpaperType', jsonb_build_object('id', type.id::text, 'label', type.label)
         )
       ) AS card
       FROM paged JOIN wallpaper_groups g ON g.id = paged.id
       JOIN wallpaper_collections c ON c.id = g.collection_id
       JOIN manufacturers m ON m.id = c.manufacturer_id
       JOIN wallpaper_products main_wp ON main_wp.product_id = g.main_product_id AND main_wp.group_id = g.id
       JOIN products main_p ON main_p.id = main_wp.product_id
       JOIN wallpaper_attribute_values pattern ON pattern.id = g.pattern_id
       JOIN wallpaper_attribute_values material ON material.id = g.material_id
       JOIN wallpaper_attribute_values resistance ON resistance.id = g.water_resistance_id
       JOIN wallpaper_attribute_values type ON type.id = g.wallpaper_type_id
     )
     SELECT (SELECT count(*)::integer FROM matching) AS total,
       COALESCE((SELECT jsonb_agg(card ORDER BY id DESC) FROM cards), '[]'::jsonb) AS items,
       (SELECT ${collectionJson} FROM wallpaper_collections c
        JOIN manufacturers m ON m.id = c.manufacturer_id WHERE c.id = $1::bigint) AS collection`,
    values
  )
  const { total, items, collection } = result.rows[0]
  if (query.collectionId && !collection) {
    throw new Response('Коллекция не найдена', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }
  return {
    view: 'articles', query, pagination: pagination(query, total),
    items: items.map((item) => ({ ...item, collection: collectionLink(item.collection, query) })),
    collection: collection ? collectionLink(collection, query) : null,
  }
}

export async function readCatalog(query: CatalogQuery, pool: Pool = database()): Promise<CatalogResult> {
  if (query.view === 'articles') return readGroups(query, pool)
  const search = query.search.text
    ? query.search.terms.length ? wallpaperSearchPredicate(3) : 'FALSE'
    : 'TRUE'
  const result = await pool.query<{ total: number; items: CatalogCollection[] }>(
    `WITH matching AS (
       SELECT c.id FROM wallpaper_collections c WHERE EXISTS (
         SELECT 1 FROM wallpaper_groups g WHERE g.collection_id = c.id AND (${search})
       )
     ), paged AS (
       SELECT id FROM matching ORDER BY id DESC LIMIT $1 OFFSET $2
     )
     SELECT (SELECT count(*)::integer FROM matching) AS total,
       COALESCE((SELECT jsonb_agg(${collectionJson} ORDER BY c.id DESC)
         FROM paged JOIN wallpaper_collections c ON c.id = paged.id
         JOIN manufacturers m ON m.id = c.manufacturer_id), '[]'::jsonb) AS items`,
    query.search.text && query.search.terms.length
      ? [query.limit, (query.page - 1) * query.limit, wallpaperSearchValue(query.search)]
      : [query.limit, (query.page - 1) * query.limit]
  )
  const { total, items } = result.rows[0]
  return {
    view: 'collections', query, pagination: pagination(query, total),
    items: items.map((item) => collectionLink(item, query)), collection: null,
  }
}

// Banner uses products from the whole collection, independently of pagination and filters.
export async function readCollectionBanner(collectionId: string, pool: Pool = database()) {
  const result = await pool.query<{ id: string; article: string; image: { id: string; url: string }; href: string }>(
    `SELECT p.id::text, p.article, jsonb_build_object('id', wp.image_media_id::text, 'url', '/media/' || wp.image_media_id) AS image,
      '/catalog/wallpapers/' || p.id AS href
     FROM wallpaper_groups g JOIN wallpaper_products wp ON wp.group_id = g.id
     JOIN products p ON p.id = wp.product_id
     WHERE g.collection_id = $1::bigint ORDER BY g.id DESC, wp.position, p.id LIMIT 40`, [collectionId]
  )
  return result.rows
}
