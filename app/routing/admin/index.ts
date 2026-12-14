import { route } from '@react-router/dev/routes'
import { wallpaperAdminRoutes } from './wallpapers'

export const adminRoutes = [
  route('admin', 'routes/admin/index.tsx'),
  route('admin/types/:type', 'routes/admin/future-type.tsx'),
  route('admin/sign-in', 'routes/admin/access/sign-in.tsx'),
  route('admin/login', 'routes/admin/access/login.ts'),
  route('admin/logout', 'routes/admin/access/logout.ts'),
  route('admin/session', 'routes/admin/access/session.ts'),
  route('admin/media', 'routes/admin/media/upload.ts'),
  route('admin/media/:id', 'routes/admin/media/image.ts'),
  ...wallpaperAdminRoutes,
]
