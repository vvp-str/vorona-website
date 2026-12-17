// Only fixed SQL fragments live here. Request values are always bound parameters.
export const collectionJson = `jsonb_build_object(
  'id', c.id::text, 'name', c.name,
  'manufacturer', jsonb_build_object('id', m.id::text, 'label', m.name),
  'cover', jsonb_build_object('id', c.cover_media_id::text, 'url', '/media/' || c.cover_media_id),
  'kinds', COALESCE((SELECT jsonb_agg(DISTINCT gk.kind) FROM wallpaper_groups gk WHERE gk.collection_id = c.id), '[]'::jsonb),
  'href', '/catalog/wallpapers?collection=' || c.id
)`

export function productJson(product: 'main_p' | 'p', wallpaper: 'main_wp' | 'wp') {
  return `jsonb_build_object(
    'id', ${product}.id::text, 'article', ${product}.article,
    'image', jsonb_build_object('id', ${wallpaper}.image_media_id::text, 'url', '/media/' || ${wallpaper}.image_media_id),
    'href', '/catalog/wallpapers/' || ${product}.id
  )`
}
