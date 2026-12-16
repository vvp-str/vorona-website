import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Pool, PoolClient } from 'pg'
import { database } from '../../infrastructure/database.server'
import { imageVariant, imageWidths, removeImageVariants } from './variants.server'

const maxImageBytes = 10 * 1024 * 1024

function storedPath(key: string, directory: string) {
  if (!/^[\da-f-]{36}\.(png|jpg|webp)$/.test(key)) throw new Error('Недопустимый ключ изображения')
  return resolve(directory, key)
}

function imageFormat(bytes: Buffer) {
  if (bytes.length > maxImageBytes || bytes.length < 12) {
    throw new Error('Размер изображения должен быть не больше 10 МиБ')
  }
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return { extension: 'png', mimeType: 'image/png' }
  }
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) {
    return { extension: 'jpg', mimeType: 'image/jpeg' }
  }
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') {
    return { extension: 'webp', mimeType: 'image/webp' }
  }
  throw new Error('Поддерживаются только PNG, JPEG и WebP')
}

export async function stageImage(
  bytes: Buffer, pool: Pool = database(), directory = process.env.MEDIA_DIRECTORY || '.local-media'
) {
  const { extension, mimeType } = imageFormat(bytes)
  const key = `${randomUUID()}.${extension}`
  const client = await pool.connect()
  try {
    const staged = await client.query<{ media_id: string }>(
      `WITH file AS (
         INSERT INTO media_files (storage_key, mime_type) VALUES ($1, $2) RETURNING id
       )
       INSERT INTO managed_media (media_id) SELECT id FROM file RETURNING media_id`,
      [key, mimeType]
    )
    const id = staged.rows[0].media_id
    await client.query('BEGIN')
    const entry = await client.query(
      'SELECT media_id FROM managed_media WHERE media_id = $1 AND expires_at > now() FOR UPDATE', [id]
    )
    if (!entry.rowCount) throw new Error('Срок загрузки истёк')
    await mkdir(directory, { recursive: true })
    await writeFile(storedPath(key, directory), bytes, { flag: 'wx' })
    for (const width of imageWidths) {
      try {
        await imageVariant(directory, key, width)
      } catch {
        break
      }
    }
    await client.query('UPDATE managed_media SET ready = true WHERE media_id = $1', [id])
    await client.query('COMMIT')
    return { id, mimeType }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

async function queueRemoval(client: PoolClient, ids: string[]) {
  if (!ids.length) return
  await client.query(
    `WITH removed AS (
       DELETE FROM media_files WHERE id = ANY($1::bigint[]) RETURNING storage_key
     )
     INSERT INTO media_delete_queue (storage_key) SELECT storage_key FROM removed`, [ids]
  )
}

export async function claimCollectionImages(client: PoolClient, collectionId: string, ids: string[]) {
  const entries = await client.query<{
    media_id: string; collection_id: string | null; ready: boolean; valid: boolean
  }>(
    `SELECT media_id, collection_id, ready, expires_at > now() AS valid
     FROM managed_media WHERE media_id = ANY($1::bigint[]) ORDER BY media_id FOR UPDATE`, [ids]
  )
  for (const entry of entries.rows) {
    if (entry.collection_id === collectionId) continue
    if (entry.collection_id !== null || !entry.ready || !entry.valid) {
      throw new Error('Изображение недоступно для этой коллекции')
    }
    await client.query(
      'UPDATE managed_media SET collection_id = $1 WHERE media_id = $2', [collectionId, entry.media_id]
    )
  }
}

export async function detachUnusedCollectionImages(client: PoolClient, collectionId: string, retainedIds: string[]) {
  const removed = await client.query<{ media_id: string }>(
    `SELECT media_id FROM managed_media WHERE collection_id = $1
      AND NOT (media_id = ANY($2::bigint[])) ORDER BY media_id FOR UPDATE`,
    [collectionId, retainedIds]
  )
  await queueRemoval(client, removed.rows.map(({ media_id }) => media_id))
}

export async function cleanupImages(pool: Pool = database(), directory = process.env.MEDIA_DIRECTORY || '.local-media') {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const expired = await client.query<{ media_id: string }>(
      `SELECT media_id FROM managed_media WHERE collection_id IS NULL AND expires_at <= now()
       ORDER BY media_id LIMIT 100 FOR UPDATE SKIP LOCKED`
    )
    await queueRemoval(client, expired.rows.map(({ media_id }) => media_id))
    await client.query('COMMIT')
    const queued = await client.query<{ storage_key: string }>(
      'SELECT storage_key FROM media_delete_queue ORDER BY queued_at LIMIT 100'
    )
    let failed = 0
    for (const { storage_key: key } of queued.rows) {
      try {
        await removeImageVariants(directory, key)
        await unlink(storedPath(key, directory))
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          await client.query('UPDATE media_delete_queue SET queued_at = now() WHERE storage_key = $1', [key])
          failed++
          continue
        }
      }
      await client.query('DELETE FROM media_delete_queue WHERE storage_key = $1', [key])
    }
    return { expired: expired.rowCount ?? 0, removed: queued.rows.length - failed, failed }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
