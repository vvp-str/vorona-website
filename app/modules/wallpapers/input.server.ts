import type { WallpaperCollectionInput } from './collections.server'
import { idParam } from '../../infrastructure/http/admin.server'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function string(value: unknown, max = 500) {
  if (typeof value !== 'string' || value.length > max) throw new Response('Некорректные данные', { status: 400 })
  return value
}

function id(value: unknown) {
  return idParam(string(value, 19))
}

export function collectionInput(value: unknown): WallpaperCollectionInput {
  if (!record(value) || !Array.isArray(value.groups) || value.groups.length > 200) {
    throw new Response('Некорректная коллекция', { status: 400 })
  }
  const manufacturer = value.manufacturerId !== undefined
    ? { manufacturerId: id(value.manufacturerId) }
    : { newManufacturerName: string(value.newManufacturerName, 200) }
  return {
    name: string(value.name, 300),
    coverMediaId: id(value.coverMediaId),
    ...manufacturer,
    groups: value.groups.map((group: unknown) => {
      if (!record(group) || !['wallpaper', 'panel'].includes(String(group.kind)) ||
        !Array.isArray(group.products) || group.products.length > 200 ||
        !Array.isArray(group.interiorMediaIds) || group.interiorMediaIds.length > 100) {
        throw new Response('Некорректная группа', { status: 400 })
      }
      return {
        ...(group.id === undefined ? {} : { id: id(group.id) }),
        kind: group.kind as 'wallpaper' | 'panel',
        description: group.description === undefined ? '' : string(group.description, 10000),
        patternId: id(group.patternId),
        materialId: id(group.materialId),
        waterResistanceId: id(group.waterResistanceId),
        mainArticle: string(group.mainArticle, 200),
        interiorMediaIds: group.interiorMediaIds.map(id),
        products: group.products.map((product: unknown) => {
          if (!record(product)) throw new Response('Некорректный артикул', { status: 400 })
          return {
            ...(product.id === undefined ? {} : { id: id(product.id) }),
            article: string(product.article, 200),
            imageMediaId: id(product.imageMediaId),
          }
        }),
      }
    }),
  } as WallpaperCollectionInput
}
