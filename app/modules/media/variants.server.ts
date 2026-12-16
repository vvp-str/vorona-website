import { randomUUID } from 'node:crypto'
import { readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'

export const imageWidths = [80, 160, 320, 480, 768, 1600] as const

function variantPath(directory: string, key: string, width: number) {
  return resolve(directory, `${key}.${width}.webp`)
}

export async function imageVariant(directory: string, key: string, width: number) {
  const path = variantPath(directory, key, width)
  try {
    return await readFile(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  const bytes = await sharp(resolve(directory, key), { limitInputPixels: 40000000 })
    .rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, bytes, { flag: 'wx' })
    try {
      await rename(temporary, path)
    } catch (error) {
      if (!['EEXIST', 'EPERM'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error
      return await readFile(path)
    }
  } finally {
    await unlink(temporary).catch(() => {})
  }
  return bytes
}

export async function removeImageVariants(directory: string, key: string) {
  for (const width of imageWidths) {
    await unlink(variantPath(directory, key, width)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
    })
  }
}
