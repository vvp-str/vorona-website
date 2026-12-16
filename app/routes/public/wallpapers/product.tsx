export { default } from '../../../pages/wallpapers/product/index'
export { ProductErrorBoundary as ErrorBoundary } from '../../../pages/wallpapers/product/index'
import { idParam } from '../../../infrastructure/http/admin.server'
import { readWallpaperProduct } from '../../../modules/wallpapers/product/read.server'

export async function loader({ params }: { params: { id?: string } }) {
  let id: string
  try { id = idParam(params.id) } catch { throw new Response('Товар не найден', { status: 404 }) }
  const product = await readWallpaperProduct(id)
  if (!product) throw new Response('Товар не найден', { status: 404 })
  return Response.json(product, { headers: { 'Cache-Control': 'no-store' } })
}
