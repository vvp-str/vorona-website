import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, rename, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import {
  createCollection, deleteCollection, getCollection, listManufacturers, updateCollection,
} from '../../../app/modules/wallpapers/collections.server.ts'
import { cleanupImages, stageImage } from '../../../app/modules/media/storage.server.ts'

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL не задан')
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 })
const client = await pool.connect()
try {
  for (const name of ['001_initial.sql', '002_managed_media.sql', '005_wallpaper_product_order.sql', '006_wallpaper_reference_values.sql']) {
    const migration = await readFile(new URL(`../../../database/migrations/${name}`, import.meta.url), 'utf8')
    await client.query(migration.replaceAll('CREATE TABLE ', 'CREATE TEMP TABLE '))
  }
  const media = await client.query(
    `INSERT INTO media_files (storage_key, mime_type)
     SELECT key, 'image/png' FROM unnest(ARRAY['cover', 'a', 'b', 'neighbor-cover', 'neighbor-item', 'interior']) AS key
     RETURNING id`
  )
  const manufacturer = await client.query("INSERT INTO manufacturers (name) VALUES ('Тест') RETURNING id")
  const attributes = await client.query(
    "INSERT INTO wallpaper_attribute_values (kind, label) VALUES ('pattern', 'a'), ('material', 'b'), ('water_resistance', 'c'), ('wallpaper_type', 'd') RETURNING id"
  )
  const fixture = {
    name: 'Тестовая коллекция',
    manufacturerId: manufacturer.rows[0].id,
    coverMediaId: media.rows[0].id,
    groups: [{
      kind: 'wallpaper' as const,
      patternId: attributes.rows[0].id,
      materialId: attributes.rows[1].id,
      waterResistanceId: attributes.rows[2].id,
      wallpaperTypeId: attributes.rows[3].id,
      products: [
        { article: 'TEST-A', imageMediaId: media.rows[1].id },
        { article: 'TEST-B', imageMediaId: media.rows[2].id },
      ],
      mainArticle: 'TEST-A',
      interiorMediaIds: [],
    }],
  }
  // Keep the same connection: temporary tables exist only for this session.
  const testPool = {
    connect: async () => ({ query: client.query.bind(client), release: () => {} }),
    query: client.query.bind(client),
  } as unknown as pg.Pool
  const id = await createCollection(fixture, testPool)
  const saved = await getCollection(id, testPool)
  assert.equal(saved?.groups[0].products.length, 2)
  const group = saved!.groups[0]
  const updated = {
    ...fixture,
    groups: [{
      ...fixture.groups[0],
      id: group.id,
      description: 'Новое описание',
      mainArticle: 'TEST-B',
      products: fixture.groups[0].products.map((product, index) => ({
        ...product,
        id: group.products[index].id,
      })),
    }],
  }
  await updateCollection(id, updated, testPool)
  const afterUpdate = await getCollection(id, testPool)
  assert.equal(afterUpdate?.groups[0].description, 'Новое описание')
  assert.equal(afterUpdate?.groups[0].main_product_id, group.products[1].id)
  assert.deepEqual(afterUpdate?.groups[0].products.map((product: { id: string }) => product.id),
    group.products.map((product: { id: string }) => product.id))
  const { manufacturerId, ...withoutManufacturer } = fixture
  await assert.rejects(
    () => createCollection({ ...withoutManufacturer, newManufacturerName: 'Откат' }, testPool),
    { code: '23505' }
  )
  assert.deepEqual(await listManufacturers(testPool), [{ id: manufacturerId, name: 'Тест' }])
  const count = await client.query('SELECT count(*)::int AS count FROM wallpaper_collections')
  assert.equal(count.rows[0].count, 1)

  const neighborGroup = {
    ...fixture.groups[0],
    kind: 'panel' as const,
    products: [{ article: 'NEIGHBOR', imageMediaId: media.rows[4].id }],
    mainArticle: 'NEIGHBOR',
  }
  const neighborId = await createCollection({
    ...withoutManufacturer,
    newManufacturerName: '  Новый производитель  ',
    coverMediaId: media.rows[3].id,
    groups: [neighborGroup],
  }, testPool)
  const neighbor = await getCollection(neighborId, testPool)
  assert.equal(neighbor?.manufacturer_name, 'Новый производитель')
  assert.equal((await listManufacturers(testPool)).length, 2)

  await assert.rejects(() => createCollection({ ...fixture, groups: [] }, testPool), /хотя бы одну группу/)
  await assert.rejects(() => updateCollection(id, {
    ...updated,
    groups: [{ ...updated.groups[0], products: [] }],
  }, testPool), /главный артикул/)
  await assert.rejects(() => updateCollection(id, {
    ...updated,
    groups: [{ ...updated.groups[0], mainArticle: 'NEIGHBOR' }],
  }, testPool), /главный артикул/)
  await assert.rejects(() => updateCollection(id, {
    ...updated,
    groups: [{ ...updated.groups[0], id: neighbor?.groups[0].id }],
  }, testPool), /Группа не принадлежит/)
  await assert.rejects(() => updateCollection(id, {
    ...updated,
    groups: [{ ...updated.groups[0], materialId: fixture.groups[0].patternId }],
  }, testPool), { code: '23503' })
  assert.deepEqual(await getCollection(id, testPool), afterUpdate)

  const retainedGroup = {
    ...updated.groups[0],
    products: [updated.groups[0].products[1]],
    interiorMediaIds: [media.rows[5].id],
  }
  const addedGroup = {
    ...neighborGroup,
    products: [{ article: 'TEST-C', imageMediaId: media.rows[1].id }],
    mainArticle: 'TEST-C',
  }
  await updateCollection(id, { ...updated, groups: [retainedGroup, addedGroup] }, testPool)
  const expanded = await getCollection(id, testPool)
  assert.equal(expanded?.groups.length, 2)
  assert.equal(expanded?.groups[0].products[0].id, group.products[1].id)
  assert.equal(expanded?.groups[0].interiorImages[0].media_id, media.rows[5].id)
  assert.equal(expanded?.groups[1].products[0].article, 'TEST-C')
  await updateCollection(id, { ...updated, groups: [retainedGroup] }, testPool)
  assert.equal((await getCollection(id, testPool))?.groups.length, 1)
  const beforeDelete = await client.query('SELECT article FROM products ORDER BY article')
  assert.deepEqual(beforeDelete.rows, [{ article: 'NEIGHBOR' }, { article: 'TEST-B' }])

  await deleteCollection(id, testPool)
  assert.equal(await getCollection(id, testPool), null)
  const productsLeft = await client.query('SELECT article FROM products')
  assert.deepEqual(productsLeft.rows, [{ article: 'NEIGHBOR' }])
  assert.deepEqual(await getCollection(neighborId, testPool), neighbor)
  const neighborImages = await client.query(
    'SELECT id FROM media_files WHERE id = ANY($1::bigint[]) ORDER BY id',
    [[media.rows[3].id, media.rows[4].id]]
  )
  assert.equal(neighborImages.rowCount, 2)
  console.log('Проверены производители, коллекции, изменение групп и артикулов, валидация, откат и сохранность соседней коллекции')

  const directory = await mkdtemp(join(tmpdir(), 'vorona-media-'))
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aLuoAAAAASUVORK5CYII=', 'base64')
  await assert.rejects(() => stageImage(Buffer.from('<svg></svg>!'), testPool, directory), /PNG, JPEG и WebP/)
  const cover = await stageImage(png, testPool, directory)
  const item = await stageImage(png, testPool, directory)
  const expired = await stageImage(png, testPool, directory)
  const uploadFixture = {
    ...fixture,
    coverMediaId: cover.id,
    groups: [{
      ...fixture.groups[0],
      products: [{ article: 'UPLOADED', imageMediaId: item.id }],
      mainArticle: 'UPLOADED',
    }],
  }
  const uploadCollection = await createCollection(uploadFixture, testPool)
  await assert.rejects(
    () => createCollection({ ...uploadFixture, groups: [neighborGroup] }, testPool),
    /Изображение недоступно/
  )
  await client.query("UPDATE managed_media SET expires_at = now() - interval '1 minute' WHERE media_id = $1", [expired.id])
  assert.deepEqual(await cleanupImages(testPool, directory), { expired: 1, removed: 1, failed: 0 })
  assert.equal((await readdir(directory)).length, 2)

  const replacement = await stageImage(png, testPool, directory)
  const loaded = await getCollection(uploadCollection, testPool)
  await updateCollection(uploadCollection, {
    ...uploadFixture,
    coverMediaId: replacement.id,
    groups: [{
      ...uploadFixture.groups[0],
      id: loaded?.groups[0].id,
      products: [{ ...uploadFixture.groups[0].products[0], id: loaded?.groups[0].products[0].id }],
    }],
  }, testPool)
  const pending = await client.query('SELECT storage_key FROM media_delete_queue')
  const pendingPath = join(directory, pending.rows[0].storage_key)
  await rename(pendingPath, `${pendingPath}.backup`)
  await mkdir(pendingPath)
  assert.deepEqual(await cleanupImages(testPool, directory), { expired: 0, removed: 0, failed: 1 })
  await rmdir(pendingPath)
  await rename(`${pendingPath}.backup`, pendingPath)
  assert.deepEqual(await cleanupImages(testPool, directory), { expired: 0, removed: 1, failed: 0 })
  await deleteCollection(uploadCollection, testPool)
  assert.deepEqual(await cleanupImages(testPool, directory), { expired: 0, removed: 2, failed: 0 })
  assert.deepEqual(await readdir(directory), [])
  await rmdir(directory)
  console.log('Проверены загрузки, привязка файлов, замена обложки, просрочка и повтор очистки')
} finally {
  client.release()
  await pool.end()
}
