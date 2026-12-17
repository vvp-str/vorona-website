import MenuIcon from './icons/MenuIcon'
import FiltersIcon from './icons/FiltersIcon'
import HomeIcon from './icons/HomeIcon'
import SearchIcon from './icons/SearchIcon'
import CloseIcon from './icons/CloseIcon'
import ChevronIcon from './icons/ChevronIcon'
import NoVariantsIcon from './icons/NoVariantsIcon'
import SearchClearIcon from './icons/SearchClearIcon'

const icons = {
  menu: MenuIcon, filters: FiltersIcon, 'filters-plain': FiltersIcon, close: CloseIcon, 'search-clear': SearchClearIcon, chevron: ChevronIcon,
  home: HomeIcon, search: SearchIcon, 'no-variants': NoVariantsIcon,
  'menu-round': MenuIcon, 'menu-square': MenuIcon, 'home-round': HomeIcon,
}

export default function DesignIcon({ name }: { name: keyof typeof icons }) {
  if (name === 'home-round') return <span className="design-icon design-icon--home-round" aria-hidden="true"><HomeIcon compact /></span>
  const Icon = icons[name]
  return <span className={`design-icon design-icon--${name}`} aria-hidden="true"><Icon /></span>
}
