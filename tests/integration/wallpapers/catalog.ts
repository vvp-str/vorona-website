import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { createRequestHandler } from 'react-router'
import { createCollection, deleteCollection, getCollection, updateCollection } from '../../../app/modules/wallpapers/collections.server.ts'
import { parseCatalogQuery } from '../../../app/modules/wallpapers/catalog/query.ts'
import { readCatalog } from '../../../app/modules/wallpapers/catalog/read.server.ts'
import { readCatalogReference } from '../../../app/modules/wallpapers/catalog/reference.server.ts'
import { stageImage } from '../../../app/modules/media/storage.server.ts'

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('DATABASE_URL не задан')
const schema = `vorona_catalog_test_${randomBytes(8).toString('hex')}`
const scopedUrl = new URL(databaseUrl)
scopedUrl.searchParams.set('options', `-csearch_path=${schema}`)
const admin = new pg.Pool({ connectionString: databaseUrl })
const pool = new pg.Pool({ connectionString: scopedUrl.toString() })
const mediaDirectory = await mkdtemp(join(tmpdir(), 'vorona-catalog-test-'))
let created = false
try {
  await admin.query(`CREATE SCHEMA "${schema}"`)
  created = true
  const migrationDirectory = new URL('../../../database/migrations/', import.meta.url)
  for (const name of (await readdir(migrationDirectory)).filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort()) {
    await pool.query(await readFile(new URL(name, migrationDirectory), 'utf8'))
  }
  const query = (search = '') => parseCatalogQuery(new URLSearchParams(search))
  const list = (search = '') => readCatalog(query(search), pool)
  assert.equal((await list()).pagination.total, 0)
  assert.deepEqual((await list()).items, [])
  assert.equal((await list('view=collections')).pagination.totalPages, 0)
  assert.deepEqual((await readCatalogReference(pool)).filters.manufacturer, [])

  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aLuoAAAAASUVORK5CYII=', 'base64')
  const images: string[] = []
  for (let i = 0; i < 9; i++) images.push((await stageImage(png, pool, mediaDirectory)).id)
  const manufacturers = await pool.query<{ id: string }>(
    "INSERT INTO manufacturers (name) VALUES ('Первый производитель'), ('Второй производитель'), ('Не используется') RETURNING id"
  )
  const attributes = await pool.query<{ id: string; kind: string; label: string }>(
    'SELECT id, kind, label FROM wallpaper_attribute_values ORDER BY id'
  )
  const value = (kind: string, index = 0) => attributes.rows.filter((row) => row.kind === kind)[index].id
  const firstGroup = {
    kind: 'wallpaper' as const,
    description: 'Проверка каталога',
    patternId: value('pattern'), materialId: value('material'), waterResistanceId: value('water_resistance'),
    mainArticle: 'CAT-A',
    products: [{ article: 'CAT-B', imageMediaId: images[1] }, { article: 'CAT-A', imageMediaId: images[2] }, { article: 'CAT-C', imageMediaId: images[7] }],
    interiorMediaIds: [images[3]],
  }
  const panelGroup = {
    ...firstGroup, kind: 'panel' as const, patternId: value('pattern', 1), materialId: value('material', 1),
    mainArticle: 'CAT-PANEL', products: [{ article: 'CAT-PANEL', imageMediaId: images[4] }], interiorMediaIds: [],
  }
  const input = {
    name: 'Первая коллекция', manufacturerId: manufacturers.rows[0].id,
    coverMediaId: images[0], groups: [firstGroup, panelGroup],
  }
  const firstId = await createCollection(input, pool)
  const secondId = await createCollection({
    name: 'Вторая коллекция', manufacturerId: manufacturers.rows[1].id, coverMediaId: images[5],
    groups: [{ ...firstGroup, mainArticle: 'CAT-OTHER', products: [{ article: 'CAT-OTHER', imageMediaId: images[6] }], interiorMediaIds: [] }],
  }, pool)
  // Uploaded-but-unsaved files and unrelated product types must never become cards.
  await pool.query("INSERT INTO product_types (code, name) VALUES ('paints', 'Краски')")
  await pool.query("INSERT INTO products (product_type_id, article) SELECT id, 'PAINT-ONLY' FROM product_types WHERE code = 'paints'")
  const all = await list()
  assert.equal(all.view, 'articles')
  if (all.view !== 'articles') throw new Error('Expected article mode')
  assert.equal(all.items.length, 3)
  assert.equal(all.pagination.total, 3)
  const group = all.items.find((item) => item.mainProduct.article === 'CAT-A')!
  assert.deepEqual(group.variants.map((item) => item.article), ['CAT-B', 'CAT-C'])
  assert.equal(group.mainProduct.image.url, `/media/${images[2]}`)
  assert.equal(group.collection.cover.url, `/media/${images[0]}`)
  assert.equal(group.mainProduct.href, `/catalog/wallpapers/${group.mainProduct.id}`)
  const panel = all.items.find((item) => item.kind === 'panel')!
  assert.deepEqual(panel.variants, [])
  assert.equal(panel.attributes.wallpaperType.label, 'Панно')
  assert.equal((await list(`manufacturer=${manufacturers.rows[0].id}`)).pagination.total, 2)
  assert.equal((await list(`manufacturer=${manufacturers.rows[0].id}&manufacturer=${manufacturers.rows[1].id}`)).pagination.total, 3)
  assert.equal((await list(`pattern=${firstGroup.patternId}&pattern=${panelGroup.patternId}`)).pagination.total, 3)
  assert.equal((await list(`pattern=${firstGroup.patternId}&material=${panelGroup.materialId}`)).pagination.total, 0)
  assert.equal((await list(`material=${panelGroup.materialId}&waterResistance=${firstGroup.waterResistanceId}&wallpaperType=${panel.attributes.wallpaperType.id}`)).pagination.total, 1)
  assert.equal((await list('pattern=9223372036854775807')).pagination.total, 0)
  assert.equal((await list(`pattern=${value('material')}`)).pagination.total, 0)
  const firstPage = await list('limit=2')
  const nextPage = await list('limit=2&page=2')
  assert.equal(firstPage.items.length, 2)
  assert.equal(firstPage.pagination.hasNextPage, true)
  assert.equal(nextPage.items.length, 1)
  assert.equal(nextPage.pagination.hasPreviousPage, true)
  assert.equal(nextPage.pagination.hasNextPage, false)
  assert.equal(new Set([...firstPage.items, ...nextPage.items].map((item) => item.id)).size, 3)
  assert.deepEqual((await list('page=10000')).items, [])
  const collections = await list('view=collections&manufacturer=1&pattern=invalid&collection=invalid')
  assert.equal(collections.items.length, 2)
  assert.deepEqual(collections.items.map((item) => item.id), [secondId, firstId])
  assert.deepEqual(collections.query.filters.pattern, [])
  const selected = await list(`collection=${firstId}`)
  assert.equal(selected.collection?.name, input.name)
  assert.equal(selected.pagination.total, 2)
  assert.equal((await list(`collection=${firstId}&manufacturer=${manufacturers.rows[1].id}`)).pagination.total, 0)
  await assert.rejects(() => list('collection=9223372036854775807'), (error: unknown) => error instanceof Response && error.status === 404)

  const reference = await readCatalogReference(pool)
  const collectionReference = await readCatalogReference(pool, firstId)
  assert.deepEqual(collectionReference.filters.manufacturer.map((item) => item.id), [manufacturers.rows[0].id])
  assert.deepEqual(new Set(collectionReference.filters.pattern.map((item) => item.id)), new Set([firstGroup.patternId, panelGroup.patternId]))
  assert.equal(reference.filters.manufacturer.length, 2)
  assert.equal(reference.filters.pattern.length, 2)
  assert.equal(reference.filters.wallpaperType.length, 2)
  assert.equal(reference.filters.material.length, 2)
  assert.equal(reference.filters.waterResistance.length, 1)
  for (const invalid of ['page=0', 'page=1.5', 'limit=61', 'page=10001', 'view=unknown', 'view=articles&view=collections', 'collection=0', 'pattern=1 OR 1=1', 'material=-1', 'manufacturer=9223372036854775808', 'limit=2&limit=3', 'x=' + 'a'.repeat(8193), Array(21).fill('pattern=1').join('&')]) {
    assert.throws(() => query(invalid), (error: unknown) => error instanceof Response && error.status === 400, invalid)
  }
  assert.equal(query(`pattern=${firstGroup.patternId}&pattern=${firstGroup.patternId}`).filters.pattern.length, 1)

  // Read through the built public routes, without a staff cookie.
  process.env.DATABASE_URL = scopedUrl.toString()
  process.env.MEDIA_DIRECTORY = mediaDirectory
  const build = await import('../../../build/server/index.js')
  const handle = createRequestHandler(build)
  const request = (path: string, method = 'GET') => handle(new Request('http://localhost:5173' + path, { method }))
  const response = await request('/api/catalog/wallpapers?limit=1')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  const body = await response.json()
  assert.equal(body.items.length, 1)
  assert.equal(body.pagination.total, 3)
  assert.equal(JSON.stringify(body).includes('storage_key'), false)
  assert.equal(JSON.stringify(body).includes('/admin/'), false)
  assert.equal((await request('/api/catalog/wallpapers/filters')).status, 200)
  assert.equal((await request('/api/catalog/wallpapers?view=collections')).status, 200)
  assert.equal((await request(`/api/catalog/wallpapers?collection=${firstId}`)).status, 200)
  assert.equal((await request('/api/catalog/wallpapers?page=0')).status, 400)
  assert.equal((await request('/api/catalog/wallpapers?collection=9223372036854775807')).status, 404)
  const deniedWrite = await request('/api/catalog/wallpapers', 'POST')
  assert.equal(deniedWrite.status, 405)
  assert.equal(deniedWrite.headers.get('Allow'), 'GET, HEAD')
  assert.equal((await request('/api/catalog/wallpapers/filters', 'POST')).status, 405)
  assert.equal((await request('/api/catalog/wallpapers', 'HEAD')).status, 200)
  const filteredResponse = await request(`/api/catalog/wallpapers?manufacturer=${manufacturers.rows[0].id}&pattern=${firstGroup.patternId}`)
  assert.equal((await filteredResponse.json()).pagination.total, 1)
  const html = await request('/catalog/wallpapers')
  assert.equal(html.status, 200)
  assert.equal(html.headers.get('Cache-Control'), 'no-store')
  const markup = await html.text()
  assert.ok(markup.includes('Каталог обоев'))
  assert.ok(markup.includes('CAT-A'))
  assert.ok(!markup.includes('Страница находится в разработке.'))
  assert.equal((await request(`/media/${images[0]}`)).status, 200)
  assert.equal((await request(`/media/${images[8]}`)).status, 404)

  const saved = (await getCollection(firstId, pool))!
  const savedGroup = saved.groups.find((item) => item.kind === 'wallpaper')!
  await updateCollection(firstId, {
    ...input, name: 'Переименовано', groups: [{
      ...firstGroup, id: savedGroup.id, mainArticle: 'CAT-B',
      products: firstGroup.products.map((item) => ({ ...item, id: savedGroup.products.find((p) => p.article === item.article)!.id })).reverse(),
    }],
  }, pool)
  const updated = await (await request(`/api/catalog/wallpapers?collection=${firstId}`)).json()
  assert.equal(updated.collection.name, 'Переименовано')
  assert.equal(updated.items.length, 1)
  assert.equal(updated.items[0].mainProduct.article, 'CAT-B')
  assert.deepEqual(updated.items[0].variants.map((item: { article: string }) => item.article), ['CAT-C', 'CAT-A'])
  assert.equal((await readCatalogReference(pool)).filters.wallpaperType.length, 1)
  await deleteCollection(firstId, pool)
  assert.equal((await list()).pagination.total, 1)
  assert.equal((await request(`/api/catalog/wallpapers?collection=${firstId}`)).status, 404)
  await deleteCollection(secondId, pool)
  assert.equal((await list('view=collections')).pagination.total, 0)
  assert.deepEqual((await readCatalogReference(pool)).filters.manufacturer, [])
  console.log('Каталог: группы, варианты, коллекции, фильтры OR/AND, порции, валидация, публичные маршруты, изображения и актуальность после изменения/удаления проверены')
} finally {
  await pool.end()
  if (created) await admin.query(`DROP SCHEMA "${schema}" CASCADE`)
  await admin.end()
  await rm(mediaDirectory, { recursive: true, force: true })
}
