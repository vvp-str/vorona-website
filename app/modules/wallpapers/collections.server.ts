import type { Pool, PoolClient } from 'pg'
import { database } from '../../infrastructure/database.server'
import { claimCollectionImages, detachUnusedCollectionImages } from '../media/storage.server'

export type WallpaperGroupInput = {
  id?: string
  kind: 'wallpaper' | 'panel'
  description?: string
  patternId: string
  materialId: string
  waterResistanceId: string
  products: { id?: string; article: string; imageMediaId: string }[]
  mainArticle: string
  interiorMediaIds: string[]
}

export async function deleteCollection(id: string, pool: Pool = database()) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const collection = await client.query(
      'SELECT id FROM wallpaper_collections WHERE id = $1 FOR UPDATE', [id]
    )
    if (!collection.rowCount) throw new Error('Коллекция не найдена')
    const products = await client.query(
      `SELECT wp.product_id FROM wallpaper_products wp
       JOIN wallpaper_groups g ON g.id = wp.group_id WHERE g.collection_id = $1`, [id]
    )
    await client.query('DELETE FROM wallpaper_collections WHERE id = $1', [id])
    await client.query('DELETE FROM products WHERE id = ANY($1::bigint[])', [
      products.rows.map((row) => row.product_id),
    ])
    await detachUnusedCollectionImages(client, id, [])
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function updateCollection(id: string, input: WallpaperCollectionInput, pool: Pool = database()) {
  validateCollection(input)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const collection = await client.query(
      'SELECT id FROM wallpaper_collections WHERE id = $1 FOR UPDATE', [id]
    )
    if (!collection.rowCount) throw new Error('Коллекция не найдена')
    const existingGroups = await client.query('SELECT id FROM wallpaper_groups WHERE collection_id = $1', [id])
    const existingProducts = await client.query(
      `SELECT wp.product_id, wp.group_id FROM wallpaper_products wp
       JOIN wallpaper_groups g ON g.id = wp.group_id WHERE g.collection_id = $1`, [id]
    )
    const groupIds = new Set(existingGroups.rows.map((row) => row.id))
    const productGroups = new Map(existingProducts.rows.map((row) => [row.product_id, row.group_id]))
    const seenGroups = new Set<string>()
    const seenProducts = new Set<string>()
    for (const group of input.groups) {
      if (group.id) {
        if (!groupIds.has(group.id) || seenGroups.has(group.id)) {
          throw new Error('Группа не принадлежит коллекции или указана повторно')
        }
        seenGroups.add(group.id)
      }
      for (const product of group.products) {
        if (!product.id) continue
        if (!group.id || productGroups.get(product.id) !== group.id || seenProducts.has(product.id)) {
          throw new Error('Артикул не принадлежит группе или указан повторно')
        }
        seenProducts.add(product.id)
      }
    }
    const removedGroups = [...groupIds].filter((groupId) => !seenGroups.has(groupId))
    const removedProducts = [...productGroups.keys()].filter((productId) => !seenProducts.has(productId))
    await client.query('DELETE FROM wallpaper_groups WHERE id = ANY($1::bigint[])', [removedGroups])
    await client.query('DELETE FROM products WHERE id = ANY($1::bigint[])', [removedProducts])
    const type = await client.query("SELECT id FROM product_types WHERE code = 'wallpapers'")
    if (!type.rowCount) throw new Error('Тип обоев не найден')
    const images = collectionImageIds(input)
    await claimCollectionImages(client, id, images)
    await client.query(
      'UPDATE wallpaper_collections SET name = $2, manufacturer_id = $3, cover_media_id = $4 WHERE id = $1',
      [id, input.name.trim(), await resolveManufacturer(client, input), input.coverMediaId]
    )
    for (const group of input.groups) {
      const products: { id: string; article: string; imageMediaId: string }[] = []
      for (const item of group.products) {
        let productId = item.id
        if (productId) {
          await client.query('UPDATE products SET article = $2 WHERE id = $1', [productId, item.article])
        } else {
          const created = await client.query(
            'INSERT INTO products (product_type_id, article) VALUES ($1, $2) RETURNING id',
            [type.rows[0].id, item.article]
          )
          productId = created.rows[0].id
        }
        products.push({ id: productId!, article: item.article, imageMediaId: item.imageMediaId })
      }
      const main = products.find((product) => product.article === group.mainArticle)!
      const wallpaperTypeId = await resolveWallpaperType(client, group.kind)
      const values = [id, group.kind, group.description ?? null, group.patternId, group.materialId,
        group.waterResistanceId, wallpaperTypeId, main.id]
      let groupId = group.id
      if (groupId) {
        await client.query(
          `UPDATE wallpaper_groups SET collection_id=$1, kind=$2, description=$3, pattern_id=$4,
           material_id=$5, water_resistance_id=$6, wallpaper_type_id=$7, main_product_id=$8 WHERE id=$9`,
          [...values, groupId]
        )
        await client.query('DELETE FROM wallpaper_group_images WHERE group_id = $1', [groupId])
      } else {
        const created = await client.query(
          `INSERT INTO wallpaper_groups
           (collection_id, kind, description, pattern_id, material_id, water_resistance_id, wallpaper_type_id, main_product_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, values
        )
        groupId = created.rows[0].id
      }
      for (const [position, product] of products.entries()) {
        await client.query(
          `INSERT INTO wallpaper_products (product_id, group_id, image_media_id, position) VALUES ($1, $2, $3, $4)
           ON CONFLICT (product_id) DO UPDATE SET image_media_id = EXCLUDED.image_media_id, position = EXCLUDED.position`,
          [product.id, groupId, product.imageMediaId, position]
        )
      }
      for (const [position, mediaId] of group.interiorMediaIds.entries()) {
        await client.query('INSERT INTO wallpaper_group_images (group_id, media_id, position) VALUES ($1,$2,$3)',
          [groupId, mediaId, position])
      }
    }
    await detachUnusedCollectionImages(client, id, images)
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export type WallpaperCollectionInput = {
  name: string
  coverMediaId: string
  groups: WallpaperGroupInput[]
} & (
  | { manufacturerId: string; newManufacturerName?: never }
  | { manufacturerId?: never; newManufacturerName: string }
)

export async function listManufacturers(pool: Pool = database()) {
  const result = await pool.query<{ id: string; name: string }>(
    'SELECT id, name FROM manufacturers ORDER BY name, id'
  )
  return result.rows
}

async function resolveManufacturer(client: PoolClient, input: WallpaperCollectionInput) {
  if (input.manufacturerId) return input.manufacturerId
  const result = await client.query<{ id: string }>(
    'INSERT INTO manufacturers (name) VALUES ($1) RETURNING id',
    [input.newManufacturerName!.trim()]
  )
  return result.rows[0].id
}

async function resolveWallpaperType(client: PoolClient, kind: WallpaperGroupInput['kind']) {
  const result = await client.query<{ id: string }>(
    "SELECT id FROM wallpaper_attribute_values WHERE kind = 'wallpaper_type' AND label = $1",
    [kind === 'wallpaper' ? 'Обои' : 'Панно']
  )
  if (!result.rows[0]) throw new Error('Справочник типов обоев не заполнен')
  return result.rows[0].id
}

export async function getCollection(id: string, pool: Pool = database()) {
  const collection = await pool.query(
    `SELECT c.id, c.name, c.manufacturer_id, c.cover_media_id, m.name AS manufacturer_name
     FROM wallpaper_collections c
     JOIN manufacturers m ON m.id = c.manufacturer_id
     WHERE c.id = $1`,
    [id]
  )
  if (!collection.rowCount) return null
  const groups = await pool.query(
    `SELECT id, kind, description, pattern_id, material_id, water_resistance_id,
            wallpaper_type_id, main_product_id
     FROM wallpaper_groups WHERE collection_id = $1 ORDER BY id`,
    [id]
  )
  const products = await pool.query(
    `SELECT wp.group_id, p.id, p.article, wp.image_media_id
     FROM wallpaper_products wp JOIN products p ON p.id = wp.product_id
     JOIN wallpaper_groups g ON g.id = wp.group_id
     WHERE g.collection_id = $1 ORDER BY wp.position, p.id`,
    [id]
  )
  const images = await pool.query(
    `SELECT gi.group_id, gi.media_id, gi.position
     FROM wallpaper_group_images gi JOIN wallpaper_groups g ON g.id = gi.group_id
     WHERE g.collection_id = $1 ORDER BY gi.position`,
    [id]
  )
  return {
    ...collection.rows[0],
    groups: groups.rows.map((group) => ({
      ...group,
      products: products.rows.filter((product) => product.group_id === group.id),
      interiorImages: images.rows.filter((image) => image.group_id === group.id),
    })),
  }
}

function validateCollection(input: WallpaperCollectionInput) {
  if (!input.name.trim() || !input.coverMediaId || !input.groups.length ||
    Boolean(input.manufacturerId) === Boolean(input.newManufacturerName?.trim())) {
    throw new Error('Заполните название, производителя, обложку и хотя бы одну группу')
  }
  for (const group of input.groups) {
    if (!group.products.length || !group.patternId || !group.materialId ||
      !group.waterResistanceId ||
      group.products.some((product) => !product.article.trim() || !product.imageMediaId) ||
      group.products.filter((product) => product.article === group.mainArticle).length !== 1) {
      throw new Error('Заполните характеристики, артикулы и выберите главный артикул группы')
    }
  }
}

function collectionImageIds(input: WallpaperCollectionInput) {
  return [input.coverMediaId, ...input.groups.flatMap((group) => [
    ...group.products.map((product) => product.imageMediaId), ...group.interiorMediaIds,
  ])]
}

export async function createCollection(input: WallpaperCollectionInput, pool: Pool = database()) {
  validateCollection(input)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const type = await client.query(
      "INSERT INTO product_types (code, name) VALUES ('wallpapers', 'Обои') ON CONFLICT (code) DO UPDATE SET code = EXCLUDED.code RETURNING id"
    )
    const collection = await client.query(
      'INSERT INTO wallpaper_collections (name, manufacturer_id, cover_media_id) VALUES ($1, $2, $3) RETURNING id',
      [input.name.trim(), await resolveManufacturer(client, input), input.coverMediaId]
    )
    const collectionId: string = collection.rows[0].id
    await claimCollectionImages(client, collectionId, collectionImageIds(input))
    for (const group of input.groups) {
      const products: { id: string; article: string; imageMediaId: string }[] = []
      for (const item of group.products) {
        const product = await client.query(
          'INSERT INTO products (product_type_id, article) VALUES ($1, $2) RETURNING id',
          [type.rows[0].id, item.article]
        )
        products.push({ id: product.rows[0].id, article: item.article, imageMediaId: item.imageMediaId })
      }
      const main = products.find((product) => product.article === group.mainArticle)!
      const insertedGroup = await client.query(
        `INSERT INTO wallpaper_groups
          (collection_id, kind, description, pattern_id, material_id, water_resistance_id, wallpaper_type_id, main_product_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [collectionId, group.kind, group.description ?? null, group.patternId, group.materialId,
          group.waterResistanceId, await resolveWallpaperType(client, group.kind), main.id]
      )
      const groupId: string = insertedGroup.rows[0].id
      for (const [position, product] of products.entries()) {
        await client.query(
          'INSERT INTO wallpaper_products (product_id, group_id, image_media_id, position) VALUES ($1, $2, $3, $4)',
          [product.id, groupId, product.imageMediaId, position]
        )
      }
      for (const [position, mediaId] of group.interiorMediaIds.entries()) {
        await client.query(
          'INSERT INTO wallpaper_group_images (group_id, media_id, position) VALUES ($1, $2, $3)',
          [groupId, mediaId, position]
        )
      }
    }
    await client.query('COMMIT')
    return collectionId
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
