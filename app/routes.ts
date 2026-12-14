import type { RouteConfig } from '@react-router/dev/routes'
import { publicRoutes } from './routing/public'
import { adminRoutes } from './routing/admin'

export default [...publicRoutes, ...adminRoutes] satisfies RouteConfig
