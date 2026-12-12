import type { WallpaperCollectionInput } from '../modules/wallpapers/collections.server'

export const privateHeaders = { 'Cache-Control': 'no-store' }

export function idParam(value: string | undefined) {
  if (!value || !/^[1-9]\d{0,18}$/.test(value) || BigInt(value) > 9223372036854775807n) {
    throw new Response('Недопустимый идентификатор', { status: 400 })
  }
  return value
}

export async function boundedBytes(request: Request, limit: number) {
  if (Number(request.headers.get('Content-Length')) > limit) {
    throw new Response('Запрос слишком большой', { status: 413 })
  }
  const reader = request.body?.getReader()
  if (!reader) throw new Response('Тело запроса отсутствует', { status: 400 })
  const chunks: Uint8Array[] = []
  let length = 0
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      length += value.byteLength
      if (length > limit) {
        await reader.cancel()
        throw new Response('Запрос слишком большой', { status: 413 })
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks, length)
}

export async function jsonBody(request: Request, limit = 1024 * 1024): Promise<unknown> {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    throw new Response('Ожидается JSON', { status: 415 })
  }
  try {
    return JSON.parse((await boundedBytes(request, limit)).toString('utf8'))
  } catch (error) {
    if (error instanceof Response) throw error
    throw new Response('Некорректный JSON', { status: 400 })
  }
}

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
        wallpaperTypeId: id(group.wallpaperTypeId),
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

export function dataError(error: unknown): never {
  if (error instanceof Response) throw error
  if (error instanceof Error && (error.message.includes('не найдена') || error.message.includes('не принадлежит'))) {
    throw new Response(error.message, { status: 404 })
  }
  if (error instanceof Error && (
    error.message.startsWith('Заполните') || error.message.startsWith('Изображение недоступно') ||
    error.message.startsWith('Недопустим') || error.message.startsWith('Поддерживаются') ||
    error.message.startsWith('Размер изображения')
  )) throw new Response(error.message, { status: 400 })
  if (record(error) && ['23502', '23503', '23505', '23514', '22P02', '22003'].includes(String(error.code))) {
    throw new Response('Данные нарушают ограничения справочника или уникальности', { status: 400 })
  }
  throw error
}
