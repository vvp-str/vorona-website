import { Link, useLocation } from 'react-router'
import DesignIcon from '../design-icon'
import './styles.css'

export default function FloatingNavigation({ searchOpen = false, onSearch, onHome }: {
  searchOpen?: boolean; onSearch(): void; onHome?(): void
}) {
  const { pathname } = useLocation()
  return <nav className="floating-navigation" aria-label={searchOpen ? 'Быстрая навигация поиска' : 'Быстрая навигация'}>
    <Link to="/" aria-label="На главную" aria-current={pathname === '/' ? 'page' : undefined} onClick={onHome}><DesignIcon name="home" /></Link>
    <button type="button" className="icon-button" aria-label={searchOpen ? 'Закрыть поиск' : 'Открыть поиск'} aria-pressed={searchOpen} onClick={onSearch}><DesignIcon name="search" /></button>
  </nav>
}
