import { database } from '../../app/infrastructure/database.server.ts'
import { cleanupImages } from '../../app/modules/media/storage.server.ts'

const pool = database()
try {
  const { expired, removed, failed } = await cleanupImages(pool)
  console.log(`Просрочено: ${expired}. Удалено: ${removed}. Ожидают повтора: ${failed}.`)
  if (failed) process.exitCode = 1
} finally {
  await pool.end()
}
