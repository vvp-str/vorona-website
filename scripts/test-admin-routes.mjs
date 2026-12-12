import assert from 'node:assert/strict'
import { createRequestHandler } from 'react-router'
import * as build from '../build/server/index.js'

const handle = createRequestHandler(build)
const base = 'http://localhost:5173'

async function check(path, expected, init) {
  const response = await handle(new Request(base + path, init))
  assert.equal(response.status, expected, `${init?.method ?? 'GET'} ${path}`)
}

await check('/admin/session', 401)
await check('/admin/wallpapers/reference', 401)
await check('/admin/wallpapers/collections', 401)
await check('/admin/wallpapers/collections/1', 401)
await check('/admin/media/1', 401)
await check('/admin/wallpapers/collections', 403, { method: 'POST' })
await check('/admin/wallpapers/collections', 401, {
  method: 'POST', headers: { Origin: base }, body: '{}',
})
await check('/admin/media', 401, {
  method: 'POST', headers: { Origin: base, 'Content-Type': 'image/png' }, body: 'not an image',
})
await check('/admin/login', 403, { method: 'POST', body: '{}' })
await check('/admin/login', 400, {
  method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: '{}',
})
await check('/media/0', 400)
console.log('Маршруты админ-панели: защита и проверка запросов работают')
