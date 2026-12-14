import { index, route } from '@react-router/dev/routes'
import { wallpaperPublicRoutes } from './wallpapers'
import { searchRoutes } from './search'

export const publicRoutes = [
  index('routes/public/home.tsx'),
  ...wallpaperPublicRoutes,
  route('catalog/:type', 'routes/public/catalog-unavailable.tsx'),
  ...searchRoutes,
  route('contacts', 'routes/public/information.tsx', { id: 'contacts' }),
  route('masters', 'routes/public/information.tsx', { id: 'masters' }),
  route('cooperation', 'routes/public/information.tsx', { id: 'cooperation' }),
  route('works', 'routes/public/information.tsx', { id: 'works' }),
  route('media/:id', 'routes/public/media/image.ts'),
]
