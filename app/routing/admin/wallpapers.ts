import { route } from '@react-router/dev/routes'

export const wallpaperAdminRoutes = [
  route('admin/wallpapers', 'routes/admin/wallpapers/actions.tsx'),
  route('admin/wallpapers/new', 'routes/admin/wallpapers/editor.tsx', { id: 'admin-wallpapers-new-screen' }),
  route('admin/wallpapers/list', 'routes/admin/wallpapers/list.tsx'),
  route('admin/wallpapers/edit/:id', 'routes/admin/wallpapers/editor.tsx', { id: 'admin-wallpapers-edit-screen' }),
  route('admin/wallpapers/reference', 'routes/admin/wallpapers/api/reference.ts'),
  route('admin/wallpapers/collections', 'routes/admin/wallpapers/api/collections.ts'),
  route('admin/wallpapers/collections/:id', 'routes/admin/wallpapers/api/collection.ts'),
]
