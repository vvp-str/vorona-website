import type { Pool } from 'pg'
import { database } from '../../../infrastructure/database.server'
import type { CatalogReference } from './types'

export async function readCatalogReference(pool: Pool = database(), collectionId: string | null = null): Promise<CatalogReference> {
  const result = await pool.query<{
    field: keyof CatalogReference['filters']; id: string; label: string
  }>(
    `SELECT DISTINCT used.field, v.id, v.label
     FROM wallpaper_groups g
     CROSS JOIN LATERAL (VALUES
       ('pattern', g.pattern_id), ('material', g.material_id),
       ('waterResistance', g.water_resistance_id), ('wallpaperType', g.wallpaper_type_id)
     ) AS used(field, id)
     JOIN wallpaper_attribute_values v ON v.id = used.id
     WHERE ($1::bigint IS NULL OR g.collection_id = $1::bigint)
     UNION
     SELECT 'manufacturer', m.id, m.name FROM manufacturers m
     JOIN wallpaper_collections c ON c.manufacturer_id = m.id
     WHERE ($1::bigint IS NULL OR c.id = $1::bigint)
       AND EXISTS (SELECT 1 FROM wallpaper_groups g WHERE g.collection_id = c.id)
     ORDER BY label, id`, [collectionId]
  )
  const filters: CatalogReference['filters'] = {
    pattern: [], material: [], manufacturer: [], waterResistance: [], wallpaperType: [],
  }
  for (const { field, id, label } of result.rows) filters[field].push({ id, label })
  return { filters }
}
