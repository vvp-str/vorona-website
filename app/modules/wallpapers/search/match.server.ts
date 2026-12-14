import type { SearchQuery } from '../../search/types'

export function wallpaperSearchValue(query: SearchQuery) {
  // Terms contain only letters/digits, so punctuation cannot become tsquery syntax.
  return query.terms.join(' | ')
}

// Fixed aliases g/c are shared by wallpaper catalog and suggestion queries.
export function wallpaperSearchPredicate(parameter: number) {
  return `to_tsvector('simple', concat_ws(' ', c.name, g.description,
    (SELECT name FROM manufacturers WHERE id = c.manufacturer_id),
    (SELECT string_agg(label, ' ') FROM wallpaper_attribute_values
     WHERE id IN (g.pattern_id, g.material_id, g.water_resistance_id, g.wallpaper_type_id))
  )) @@ to_tsquery('simple', $${parameter})`
}
