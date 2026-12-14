import { useState } from 'react'
import { Link } from 'react-router'
import Brand from '../../shared/ui/brand'
import DesignIcon from '../../shared/ui/design-icon'
import SiteDialog from '../../shared/ui/dialog'
import ProductSearch from '../../features/product-search'
import SearchScreen from '../../features/product-search/ui/SearchScreen'
import { informationLinks, catalogLinks } from '../../shared/config/site'
import './styles.css'

export default function SiteHeader({ filtersOpen = false, onFilters, search = '', filterCount = 0 }: { filtersOpen?: boolean; onFilters(): void; search?: string; filterCount?: number }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  return <>
    <header className="catalog-header"><div className="public-container">
      <div className="catalog-header__top">
        <div className="catalog-header__brand"><Brand /></div>
        <div className="catalog-header__search"><ProductSearch initialValue={search} /></div>
        <button type="button" className="icon-button catalog-header__menu" aria-label="Открыть меню" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
          <DesignIcon name="menu" />
        </button>
        <Link to="/" className="catalog-header__home" aria-label="На главную"><DesignIcon name="home-round" /></Link>
      </div>
      <div className="catalog-header__navigation"><button className="icon-button catalog-header__filters" type="button" aria-label="Открыть фильтры" aria-expanded={filtersOpen} onClick={onFilters}><DesignIcon name="filters" />{filterCount > 0 && <span className="catalog-filter-count" aria-label={`Применено фильтров: ${filterCount}`}>{filterCount}</span>}</button><nav aria-label="Каталоги товаров">{catalogLinks.map((item) => <Link key={item.code} to={item.href} aria-current={item.code === 'wallpapers' ? 'page' : undefined}>{item.label}</Link>)}</nav></div>
    </div></header>
    <nav className="catalog-floating" aria-label="Быстрая навигация"><Link to="/" aria-label="На главную"><DesignIcon name="home" /></Link><button type="button" className="icon-button" aria-label="Открыть поиск" onClick={() => setSearchOpen(true)}><DesignIcon name="search" /></button></nav>
    <SiteDialog open={menuOpen} title="Разделы" onClose={() => setMenuOpen(false)} className="site-dialog--menu"><nav aria-label="Информация">{informationLinks.map((item) => <Link key={item.href} to={item.href} onClick={() => setMenuOpen(false)}>{item.label}</Link>)}</nav></SiteDialog>
    <SiteDialog open={searchOpen} title="Поиск" onClose={() => setSearchOpen(false)} className="site-dialog--search" heading={false} focusDialog><SearchScreen open={searchOpen} onClose={() => setSearchOpen(false)} /></SiteDialog>
  </>
}
