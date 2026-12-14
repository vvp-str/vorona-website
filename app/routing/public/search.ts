import { route } from '@react-router/dev/routes'

export const searchRoutes = [
  route('api/search', 'routes/public/search/suggestions.ts'),
  route('api/search/resolve', 'routes/public/search/resolve.ts'),
]
