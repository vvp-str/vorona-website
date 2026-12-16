import { database } from '../../../infrastructure/database.server'

export async function readWallpaperProduct(id: string) {
  const result = await database().query(
    `SELECT p.id::text, p.article, wp.image_media_id::text, g.description,
      c.id::text AS collection_id, c.name AS collection_name, m.name AS manufacturer,
      pattern.label AS pattern, material.label AS material, resistance.label AS water_resistance,
      kind.label AS wallpaper_type,
      (SELECT coalesce(json_agg(json_build_object('id', v.product_id::text, 'article', vp.article,
        'imageId', v.image_media_id::text) ORDER BY v.position, v.product_id), '[]'::json)
       FROM wallpaper_products v JOIN products vp ON vp.id = v.product_id WHERE v.group_id = g.id) AS variants,
      (SELECT coalesce(json_agg(gi.media_id::text ORDER BY gi.position), '[]'::json)
       FROM wallpaper_group_images gi WHERE gi.group_id = g.id) AS interior_images
     FROM wallpaper_products wp JOIN products p ON p.id = wp.product_id
     JOIN wallpaper_groups g ON g.id = wp.group_id
     JOIN wallpaper_collections c ON c.id = g.collection_id
     JOIN manufacturers m ON m.id = c.manufacturer_id
     JOIN wallpaper_attribute_values pattern ON pattern.id = g.pattern_id
     JOIN wallpaper_attribute_values material ON material.id = g.material_id
     JOIN wallpaper_attribute_values resistance ON resistance.id = g.water_resistance_id
     JOIN wallpaper_attribute_values kind ON kind.id = g.wallpaper_type_id
     WHERE p.id = $1`, [id]
  )
  return result.rows[0] ?? null
}
