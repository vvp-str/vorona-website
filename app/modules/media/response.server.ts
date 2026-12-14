import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { database } from '../../infrastructure/database.server'
import { idParam } from '../../infrastructure/http/admin.server'

export async function imageResponse(idValue: string | undefined, allowStaged = false) {
  const id = idParam(idValue)
  const result = await database().query<{ storage_key: string; mime_type: string }>(
    `SELECT f.storage_key, f.mime_type FROM media_files f
     JOIN managed_media mm ON mm.media_id = f.id
     WHERE f.id = $1 AND mm.ready AND (mm.collection_id IS NOT NULL OR ($2 AND mm.expires_at > now()))`,
    [id, allowStaged]
  )
  const file = result.rows[0]
  if (!file || !/^[\da-f-]{36}\.(png|jpg|webp)$/.test(file.storage_key) ||
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.mime_type)) {
    throw new Response('Изображение не найдено', { status: 404 })
  }
  try {
    const bytes = await readFile(resolve(process.env.MEDIA_DIRECTORY || '.local-media', file.storage_key))
    return new Response(new Uint8Array(bytes), {
      headers: { 'Content-Type': file.mime_type, 'Content-Length': String(bytes.length),
        'X-Content-Type-Options': 'nosniff', 'Cache-Control': allowStaged ? 'no-store' : 'public, max-age=3600' },
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Response('Изображение не найдено', { status: 404 })
    }
    throw error
  }
}
