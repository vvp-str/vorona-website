import { index, route } from '@react-router/dev/routes'

export const publicRoutes = [
  index('routes/public/home.tsx'),
  route('catalog/wallpapers', 'routes/public/wallpapers/catalog.tsx'),
  route('catalog/wallpapers/:id', 'routes/public/wallpapers/product.tsx'),
  route('contacts', 'routes/public/information.tsx', { id: 'contacts' }),
  route('masters', 'routes/public/information.tsx', { id: 'masters' }),
  route('cooperation', 'routes/public/information.tsx', { id: 'cooperation' }),
  route('works', 'routes/public/information.tsx', { id: 'works' }),
  route('media/:id', 'routes/public/media/image.ts'),
]
