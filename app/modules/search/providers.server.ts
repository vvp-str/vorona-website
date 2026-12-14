import type { SearchProvider } from './types'
import { wallpaperSearchProvider } from '../wallpapers/search/provider.server'

// Register a future type here only after its own public catalog/search is implemented.
export const searchProviders: readonly SearchProvider[] = [wallpaperSearchProvider]
