import { route } from '@react-router/dev/routes'

export const wallpaperPublicRoutes = [
  route('catalog/wallpapers', 'routes/public/wallpapers/catalog.tsx'),
  route('catalog/wallpapers/:id', 'routes/public/wallpapers/product.tsx'),
  route('api/catalog/wallpapers', 'routes/public/wallpapers/api/catalog.ts'),
  route('api/catalog/wallpapers/filters', 'routes/public/wallpapers/api/filters.ts'),
]
