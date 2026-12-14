import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import pg from 'pg'
import { createRequestHandler } from 'react-router'
import { setSharedStaffAccount } from '../../../app/modules/access/staff.server.ts'

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('DATABASE_URL не задан')
const schema = `vorona_test_${randomBytes(8).toString('hex')}`
const directory = await mkdtemp(resolve('.local-media-test-'))
const admin = new pg.Pool({ connectionString: databaseUrl })
const scopedUrl = new URL(databaseUrl)
scopedUrl.searchParams.set('options', `-csearch_path=${schema}`)
const pool = new pg.Pool({ connectionString: scopedUrl.toString() })
let created = false
try {
  await admin.query(`CREATE SCHEMA "${schema}"`)
  created = true
  for (const name of ['001_initial.sql', '002_managed_media.sql', '003_staff_access.sql', '004_shared_staff_account.sql', '005_wallpaper_product_order.sql', '006_wallpaper_reference_values.sql']) {
    await pool.query(await readFile(new URL(`../../../database/migrations/${name}`, import.meta.url), 'utf8'))
  }
  await setSharedStaffAccount('flow.test', 'isolated test password 123', pool)
  process.env.DATABASE_URL = scopedUrl.toString()
  process.env.MEDIA_DIRECTORY = directory
  process.env.ADMIN_ORIGIN = 'http://localhost:5173'
  const build = await import('../../../build/server/index.js')
  const handler = createRequestHandler(build)
  const origin = 'http://localhost:5173'
  let cookie = ''
  async function request(path: string, method = 'GET', body?: BodyInit, contentType?: string) {
    const headers: Record<string, string> = { Origin: origin }
    if (cookie) headers.Cookie = cookie
    if (contentType) headers['Content-Type'] = contentType
    return handler(new Request(origin + path, { method, headers, body }))
  }
  assert.equal((await request('/admin/wallpapers/collections')).status, 401)
  const login = await request('/admin/login', 'POST', JSON.stringify({ login: 'flow.test', password: 'isolated test password 123' }), 'application/json')
  assert.equal(login.status, 200)
  cookie = login.headers.get('set-cookie')!.split(';')[0]
  const ref = await (await request('/admin/wallpapers/reference')).json() as { attributes: { id: string; kind: string; label: string }[] }
  const value = (kind: string) => ref.attributes.find((entry) => entry.kind === kind)!.id
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aLuoAAAAASUVORK5CYII=', 'base64')
  const images: string[] = []
  for (let i = 0; i < 3; i++) {
    const upload = await request('/admin/media', 'POST', new Uint8Array(png), 'image/png')
    assert.equal(upload.status, 201)
    images.push((await upload.json() as { id: string }).id)
  }
  const group = { kind: 'panel', description: 'Проверка', patternId: value('pattern'), materialId: value('material'), waterResistanceId: value('water_resistance'), mainArticle: 'FLOW-A', products: [{ article: 'FLOW-A', imageMediaId: images[1] }, { article: 'FLOW-B', imageMediaId: images[2] }], interiorMediaIds: [] }
  const payload = { name: 'Проверка', newManufacturerName: 'Тестовый производитель', coverMediaId: images[0], groups: [group] }
  const create = await request('/admin/wallpapers/collections', 'POST', JSON.stringify(payload), 'application/json')
  assert.equal(create.status, 201)
  const { id } = await create.json() as { id: string }
  const read = await request(`/admin/wallpapers/collections/${id}`)
  const { collection } = await read.json()
  assert.equal(collection.groups[0].kind, 'panel')
  const type = ref.attributes.find((entry) => entry.id === collection.groups[0].wallpaper_type_id)
  assert.equal(type?.label, 'Панно')
  const products = collection.groups[0].products
  const update = { name: 'Обновлено', manufacturerId: collection.manufacturer_id, coverMediaId: images[0], groups: [{ ...group, id: collection.groups[0].id, mainArticle: 'FLOW-B', products: products.map((p: any) => ({ id: p.id, article: p.article, imageMediaId: p.image_media_id })).reverse() }] }
  assert.equal((await request(`/admin/wallpapers/collections/${id}`, 'PUT', JSON.stringify(update), 'application/json')).status, 200)
  const edited = await (await request(`/admin/wallpapers/collections/${id}`)).json()
  assert.deepEqual(edited.collection.groups[0].products.map((p: any) => p.article), ['FLOW-B', 'FLOW-A'])
  assert.equal((await request(`/admin/wallpapers/collections/${id}`, 'DELETE')).status, 200)
  assert.equal((await request(`/admin/wallpapers/collections/${id}`)).status, 404)
  const logout = await request('/admin/logout', 'POST')
  assert.equal(logout.status, 200)
  assert.equal((await request('/admin/session')).status, 401)
  console.log('Проверены вход, загрузка, создание, тип панно, редактирование, порядок, удаление и выход')
} finally {
  await pool.end()
  if (created) await admin.query(`DROP SCHEMA "${schema}" CASCADE`)
  await admin.end()
  await rm(directory, { recursive: true, force: true })
}
