import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import pg from 'pg'
import { createRequestHandler } from 'react-router'
import { createCollection, deleteCollection, getCollection, updateCollection } from '../../../app/modules/wallpapers/collections.server.ts'
import { parseCatalogQuery } from '../../../app/modules/wallpapers/catalog/query.ts'
import { readCatalog } from '../../../app/modules/wallpapers/catalog/read.server.ts'
import { parseSearchQuery } from '../../../app/modules/search/query.ts'
import { readSearch, resolveSearch } from '../../../app/modules/search/read.server.ts'
import { wallpaperSearchProvider } from '../../../app/modules/wallpapers/search/provider.server.ts'
import type { SearchProvider } from '../../../app/modules/search/types.ts'

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('DATABASE_URL не задан')
const schema = `vorona_search_test_${randomBytes(8).toString('hex')}`
const scopedUrl = new URL(databaseUrl)
scopedUrl.searchParams.set('options', `-csearch_path=${schema}`)
const admin = new pg.Pool({ connectionString: databaseUrl })
const pool = new pg.Pool({ connectionString: scopedUrl.toString() })
let created = false
try {
  await admin.query(`CREATE SCHEMA "${schema}"`)
  created = true
  const migrationDirectory = new URL('../../../database/migrations/', import.meta.url)
  for (const name of (await readdir(migrationDirectory)).filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort()) {
    await pool.query(await readFile(new URL(name, migrationDirectory), 'utf8'))
  }
  const query = (q: string) => parseSearchQuery(new URLSearchParams({ q }))
  const search = (q: string) => readSearch(query(q), pool)
  assert.deepEqual(resolveSearch(await search('')), { kind: 'empty' })
  assert.equal((await search('нетовар')).message, 'Товар не найден')
  const media = await pool.query<{ id: string }>(
    `INSERT INTO media_files (storage_key, mime_type)
     SELECT 'search-test-' || n, 'image/png' FROM generate_series(1, 6) n RETURNING id`
  )
  const manufacturers = await pool.query<{ id: string }>(
    "INSERT INTO manufacturers (name) VALUES ('МануфактураАльфа'), ('МануфактураБета') RETURNING id"
  )
  const attributes = await pool.query<{ id: string; kind: string; label: string }>(
    'SELECT id, kind, label FROM wallpaper_attribute_values ORDER BY id'
  )
  const value = (kind: string, index = 0) => attributes.rows.filter((row) => row.kind === kind)[index]
  const group = {
    kind: 'wallpaper' as const, description: 'Бирюзовый для экстерьера',
    patternId: value('pattern').id, materialId: value('material').id, waterResistanceId: value('water_resistance').id,
    mainArticle: 'EXACT-001/A',
    products: [{ article: 'EXACT-001/A', imageMediaId: media.rows[1].id }, { article: 'EXACT-001/B', imageMediaId: media.rows[2].id }],
    interiorMediaIds: [],
  }
  const input = {
    name: 'СевернаяКоллекция', manufacturerId: manufacturers.rows[0].id, coverMediaId: media.rows[0].id,
    groups: [group, {
      ...group, kind: 'panel' as const, description: 'Гранит', materialId: value('material', 1).id,
      mainArticle: 'EXACT-PANEL', products: [{ article: 'EXACT-PANEL', imageMediaId: media.rows[3].id }],
    }],
  }
  const firstId = await createCollection(input, pool)
  const secondId = await createCollection({
    name: 'ЮжнаяКоллекция', manufacturerId: manufacturers.rows[1].id, coverMediaId: media.rows[4].id,
    groups: [{ ...group, description: 'Пастельный', materialId: value('material', 1).id,
      mainArticle: 'SECOND-SKU', products: [{ article: 'SECOND-SKU', imageMediaId: media.rows[5].id }] }],
  }, pool)
  const saved = (await getCollection(firstId, pool))!
  const savedGroup = saved.groups.find((item) => item.kind === 'wallpaper')!
  const variant = savedGroup.products.find((item) => item.article === 'EXACT-001/B')!
  const exact = await search('EXACT-001/B')
  assert.equal(exact.exactMatch?.id, variant.id)
  assert.equal(exact.exactMatch?.href, `/catalog/wallpapers/${variant.id}`)
  assert.equal(resolveSearch(exact).kind, 'product')
  assert.equal((await search('  EXACT-001/B  ')).exactMatch?.id, variant.id)
  assert.equal((await search('EXACT-001/A')).exactMatch?.id, savedGroup.main_product_id)
  assert.equal((await search('EXACT')).message, 'Товар не найден')
  assert.equal((await search('EXACT-001')).message, 'Товар не найден')
  assert.equal((await search('exact-001/b')).exactMatch, null)
  assert.equal((await search('бирюзов')).suggestions.length, 0)
  assert.equal((await search('БИРЮЗОВЫЙ')).suggestions[0].count, 1)
  assert.equal((await search('бирюзовый гранит')).suggestions[0].count, 2)
  assert.equal((await search('бирюзовый пастельный')).suggestions[0].count, 2)
  assert.equal((await search('нетовар гранит')).suggestions[0].count, 1)
  assert.equal((await search('МануфактураАльфа')).suggestions[0].count, 2)
  assert.equal((await search('СевернаяКоллекция')).suggestions[0].count, 2)
  assert.equal((await search('Панно')).suggestions[0].count, 1)
  assert.equal((await search(value('material').label)).suggestions[0].count, 1)
  const texts = ['бирюзовый гранит', 'экстерьера', 'МануфактураБета', 'СевернаяКоллекция', value('pattern').label, value('water_resistance').label]
  for (const text of texts) {
    const result = await search(text)
    assert.equal(result.suggestions.length, 1)
    const url = new URL(result.suggestions[0].href, 'http://localhost:5173')
    assert.equal(url.pathname, '/catalog/wallpapers')
    const catalog = await readCatalog(parseCatalogQuery(url.searchParams), pool)
    assert.equal(catalog.pagination.total, result.suggestions[0].count, text)
    assert.equal(resolveSearch(result).kind, 'catalog')
  }
  const catalog = (parameters: Record<string, string>) => readCatalog(parseCatalogQuery(new URLSearchParams(parameters)), pool)
  assert.equal((await catalog({ q: 'бирюзовый гранит', material: value('material').id })).pagination.total, 1)
  assert.equal((await catalog({ q: 'бирюзовый пастельный', collection: firstId })).pagination.total, 1)
  assert.equal((await catalog({ q: 'бирюзовый пастельный', limit: '1', page: '2' })).items.length, 1)
  assert.equal((await catalog({ q: 'бирюзовый пастельный', view: 'collections' })).pagination.total, 2)
  assert.equal((await catalog({ q: 'бирюзовый гранит', view: 'collections' })).pagination.total, 1)
  const searchCollections = await catalog({ q: 'бирюзовый пастельный', view: 'collections' })
  if (searchCollections.view !== 'collections') throw new Error('Expected collection mode')
  const collectionLink = new URL(searchCollections.items[0].href, 'http://localhost:5173')
  assert.equal(collectionLink.searchParams.get('q'), 'бирюзовый пастельный')
  assert.equal((await readCatalog(parseCatalogQuery(collectionLink.searchParams), pool)).pagination.total, 1)
  assert.equal((await catalog({ q: '%%%', view: 'collections' })).pagination.total, 0)
  assert.equal((await catalog({ q: '%%%' })).pagination.total, 0)
  assert.equal((await search('% _ | & ! : *')).suggestions.length, 0)
  assert.equal((await search("'; DROP TABLE products; --")).suggestions.length, 0)
  assert.equal((await search('а'.repeat(200))).suggestions.length, 0)
  for (const invalid of ['а'.repeat(201), Array(21).fill('слово').join(' '), 'bad\u0000query']) {
    assert.throws(() => query(invalid), (error: unknown) => error instanceof Response && error.status === 400)
  }
  assert.throws(() => parseSearchQuery(new URLSearchParams('q=one&q=two')), (error: unknown) => error instanceof Response && error.status === 400)
  assert.deepEqual(query('ГРАНИТ гранит').terms, ['гранит'])

  // Future providers own their data; an unimplemented product type stays invisible.
  await pool.query("INSERT INTO product_types (code, name) VALUES ('paints', 'Краски')")
  await pool.query("INSERT INTO products (product_type_id, article) SELECT id, 'FUTURE-SKU' FROM product_types WHERE code = 'paints'")
  await pool.query("INSERT INTO products (product_type_id, article) SELECT id, 'ORPHAN-SKU' FROM product_types WHERE code = 'wallpapers'")
  assert.equal((await search('FUTURE-SKU')).exactMatch, null)
  assert.equal((await search('ORPHAN-SKU')).exactMatch, null)
  const fakeProvider: SearchProvider = {
    type: { code: 'paints', name: 'Краски' }, findProduct: async () => null,
    countMatches: async () => 3,
    catalogHref: (query) => `/catalog/paints?${new URLSearchParams({ q: query.text })}`,
  }
  const choices = await readSearch(query('экстерьера'), pool, [wallpaperSearchProvider, fakeProvider])
  assert.equal(resolveSearch(choices).kind, 'choose-catalog')
  assert.equal(choices.suggestions.length, 2)
  assert.equal(resolveSearch(await readSearch(query('EXACT-001/B'), pool, [wallpaperSearchProvider, fakeProvider])).kind, 'product')

  process.env.DATABASE_URL = scopedUrl.toString()
  const build = await import('../../../build/server/index.js')
  const handle = createRequestHandler(build)
  const request = (path: string, method = 'GET') => handle(new Request('http://localhost:5173' + path, { method }))
  const path = (base: string, text: string) => `${base}?${new URLSearchParams({ q: text })}`
  const response = await request(path('/api/search', 'бирюзовый гранит'))
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.equal(response.headers.get('Location'), null)
  assert.equal((await response.json()).suggestions[0].count, 2)
  const resolved = await (await request(path('/api/search/resolve', 'EXACT-001/B'))).json()
  assert.equal(resolved.kind, 'product')
  assert.equal(resolved.product.id, variant.id)
  assert.equal((await (await request('/api/search/resolve?q=нетовар')).json()).kind, 'not-found')
  assert.equal((await (await request('/api/search/resolve?q=')).json()).kind, 'empty')
  const catalogResult = await (await request(path('/api/search/resolve', 'гранит'))).json()
  assert.equal(catalogResult.kind, 'catalog')
  const destination = new URL(catalogResult.href, 'http://localhost:5173')
  const matching = await (await request('/api/catalog/wallpapers' + destination.search)).json()
  assert.equal(matching.pagination.total, catalogResult.suggestion.count)
  for (const endpoint of ['/api/search', '/api/search/resolve']) {
    assert.equal((await request(endpoint, 'POST')).status, 405)
    assert.equal((await request(endpoint, 'HEAD')).status, 200)
    assert.equal((await request(endpoint + '?q=one&q=two')).status, 400)
  }
  assert.equal((await request('/api/catalog/wallpapers?q=one&q=two')).status, 400)

  await updateCollection(firstId, {
    ...input, name: 'ОбновлённаяКоллекция', groups: [{
      ...group, id: savedGroup.id, description: 'Нефритовый', mainArticle: 'NEW-SKU',
      products: [{ id: variant.id, article: 'NEW-SKU', imageMediaId: media.rows[2].id }],
    }],
  }, pool)
  assert.equal((await search('бирюзовый')).suggestions.length, 0)
  assert.equal((await search('СевернаяКоллекция')).suggestions.length, 0)
  assert.equal((await search('EXACT-001/B')).exactMatch, null)
  assert.equal((await search('NEW-SKU')).exactMatch?.id, variant.id)
  assert.equal((await search('нефритовый')).suggestions[0].count, 1)
  const changed = await (await request('/api/search?q=нефритовый')).json()
  assert.equal(changed.suggestions[0].count, 1)
  await deleteCollection(firstId, pool)
  assert.equal((await search('NEW-SKU')).message, 'Товар не найден')
  assert.equal((await search('нефритовый')).suggestions.length, 0)
  await deleteCollection(secondId, pool)
  assert.equal((await (await request('/api/search?q=Пастельный')).json()).message, 'Товар не найден')
  console.log('Поиск: точный неглавный артикул, OR между словами, поля, границы слов, каталог/фильтры/порции, расширение провайдеров, API и актуальность проверены')
} finally {
  await pool.end()
  if (created) await admin.query(`DROP SCHEMA "${schema}" CASCADE`)
  await admin.end()
}
