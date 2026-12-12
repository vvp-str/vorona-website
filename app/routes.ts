import { index, route, type RouteConfig } from '@react-router/dev/routes'

export default [
  index('routes/home.tsx'),
  route('admin/login', 'routes/admin.login.ts'),
  route('admin/logout', 'routes/admin.logout.ts'),
  route('admin/session', 'routes/admin.session.ts'),
  route('admin/wallpapers/reference', 'routes/admin.wallpapers.reference.ts'),
  route('admin/wallpapers/collections', 'routes/admin.wallpapers.collections.ts'),
  route('admin/wallpapers/collections/:id', 'routes/admin.wallpapers.collection.ts'),
  route('admin/media', 'routes/admin.media.ts'),
  route('admin/media/:id', 'routes/admin.media-image.ts'),
  route('media/:id', 'routes/media-image.ts'),
] satisfies RouteConfig
