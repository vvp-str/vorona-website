export const recentSearchesKey = 'vorona:recent-searches'

export const searchShortcuts = [
  { label: 'Обои loymina', query: 'Loymina', image: 'ornament', mobileImage: 'texture', mobileOrder: 0 },
  { label: 'Marburg', query: 'Marburg', image: 'landscape', mobileImage: 'flowers', mobileOrder: 1 },
  { label: 'Влагостойкие', query: 'Влагостойкие', image: 'feathers', mobileImage: 'ornament', mobileOrder: 4 },
  { label: 'Панно', query: 'Панно', image: 'flowers', mobileImage: 'stripes', mobileOrder: 5 },
  { label: 'Обои в стиле домаск', query: 'Дамаск', image: 'texture', mobileImage: 'feathers', mobileOrder: 2 },
  { label: 'Однотонные', query: 'Однотонные', image: 'stripes', mobileImage: 'landscape', mobileOrder: 3 },
  { label: 'Краски', href: '/catalog/paints', image: 'paint', mobileImage: 'paint', mobileOrder: 6 },
  { label: 'Панели', href: '/catalog/panels', image: 'panels', mobileImage: 'panels', mobileOrder: 7 },
]

export function readRecentSearches(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(recentSearchesKey) || '[]')
    return Array.isArray(stored) ? stored.filter((item): item is string => typeof item === 'string' && item.trim().length > 0 && item.length <= 200).slice(0, 6) : []
  } catch { return [] }
}
