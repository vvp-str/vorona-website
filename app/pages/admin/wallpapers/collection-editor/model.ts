export type Product = { id?: string; article: string; imageMediaId: string; key: string }
export type Group = {
  id?: string
  key: string
  kind: 'wallpaper' | 'panel'
  description: string
  patternId: string
  materialId: string
  waterResistanceId: string
  mainKey: string
  products: Product[]
  interiorMediaIds: string[]
}
export type Reference = {
  manufacturers: { id: string; name: string }[]
  attributes: { id: string; kind: string; label: string }[]
}
export type SavedCollection = {
  name: string
  manufacturer_id: string
  cover_media_id: string
  groups: {
    id: string
    kind: Group['kind']
    description: string | null
    pattern_id: string
    material_id: string
    water_resistance_id: string
    main_product_id: string
    products: { id: string; article: string; image_media_id: string }[]
    interiorImages: { media_id: string }[]
  }[]
}

export const newProduct = (): Product => ({ key: crypto.randomUUID(), article: '', imageMediaId: '' })
export const newGroup = (kind: Group['kind']): Group => ({
  key: crypto.randomUUID(), kind, description: '', patternId: '', materialId: '',
  waterResistanceId: '', mainKey: '', products: [newProduct()], interiorMediaIds: [],
})

export function editableGroups(collection: SavedCollection): Group[] {
  return collection.groups.map((group) => {
    const products = group.products.map((item) => ({
      id: item.id, key: crypto.randomUUID(), article: item.article, imageMediaId: item.image_media_id,
    }))
    return {
      id: group.id, key: crypto.randomUUID(), kind: group.kind, description: group.description ?? '',
      patternId: group.pattern_id, materialId: group.material_id, waterResistanceId: group.water_resistance_id,
      products: [...products, newProduct()], mainKey: products.find((item) => item.id === group.main_product_id)?.key ?? '',
      interiorMediaIds: group.interiorImages.map((item) => item.media_id),
    }
  })
}
