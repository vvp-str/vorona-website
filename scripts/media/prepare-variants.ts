import { database } from '../../app/infrastructure/database.server'
import { imageVariant, imageWidths } from '../../app/modules/media/variants.server'

const pool = database()
const directory = process.env.MEDIA_DIRECTORY || '.local-media'
try {
  const result = await pool.query<{ storage_key: string }>(
    'SELECT f.storage_key FROM media_files f JOIN managed_media m ON m.media_id = f.id WHERE m.ready'
  )
  let processed = 0
  let failed = 0
  for (const { storage_key: key } of result.rows) {
    if (!/^[\da-f-]{36}\.(png|jpg|webp)$/.test(key)) continue
    try {
      for (const width of imageWidths) await imageVariant(directory, key, width)
      processed++
    } catch {
      failed++
    }
  }
  console.log(`Подготовлено изображений: ${processed}, не удалось обработать: ${failed}`)
  if (failed) process.exitCode = 1
} finally {
  await pool.end()
}
