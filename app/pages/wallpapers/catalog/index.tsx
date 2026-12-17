import { useEffect, useState } from 'react'
import { Link, isRouteErrorResponse, useLoaderData, useNavigation, useRouteError, useSearchParams } from 'react-router'
import SiteHeader from '../../../widgets/site-header'
import SiteDialog from '../../../shared/ui/dialog'
import Brand from '../../../shared/ui/brand'
import type { CatalogFilters } from '../../../modules/wallpapers/catalog/types'
import { filterFields, removeFilters, type CatalogPageData } from './model'
import FilterPanel from './ui/FilterPanel'
import CatalogCards from './ui/CatalogCards'
import CollectionBanner from './ui/CollectionBanner'
import './styles.css'

export default function WallpaperCatalog() {
  const { catalog, reference, banner } = useLoaderData<CatalogPageData>()
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [wide, setWide] = useState(false)
  const [draft, setDraft] = useState<CatalogFilters>(catalog.query.filters)
  const navigation = useNavigation()
  const pending = navigation.state !== 'idle'
  const filterCount = filterFields.reduce((count, { key }) => count + catalog.query.filters[key].length, 0)
  const queryKey = params.toString()
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1200px)')
    setWide(media.matches)
    const change = () => setWide(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => { setDraft(catalog.query.filters) }, [queryKey, catalog.query.filters])
  function closeFilters() { setDraft(catalog.query.filters); setFiltersOpen(false) }
  function changeView(view: 'articles' | 'collections') {
    const next = removeFilters(new URLSearchParams(params))
    next.delete('collection')
    if (view === 'collections') next.set('view', view)
    else next.delete('view')
    setParams(next, { preventScrollReset: true })
  }
  function writeFilters(filters: CatalogFilters) {
    const next = removeFilters(new URLSearchParams(params))
    filterFields.forEach(({ key }) => filters[key].forEach((id) => next.append(key, id)))
    setParams(next, { preventScrollReset: true })
  }
  function changeFilters(filters: CatalogFilters) {
    setDraft(filters)
    if (wide) writeFilters(filters)
  }
  function apply() {
    writeFilters(draft)
    if (!wide) setFiltersOpen(false)
  }
  function reset() {
    setDraft({ pattern: [], material: [], manufacturer: [], waterResistance: [], wallpaperType: [] })
    setParams(removeFilters(new URLSearchParams(params)), { preventScrollReset: true })
  }
  function page(number: number) {
    const next = new URLSearchParams(params)
    next.set('page', String(number))
    setParams(next)
  }
  const active = filterCount > 0
  const selected = filterFields.some(({ key }) => draft[key].length > 0)
  const panel = <FilterPanel view={catalog.view} filters={draft} reference={reference} active={selected || active} onView={changeView} onChange={changeFilters} onReset={reset} showActions={wide} />
  return <main className={`public-page catalog-page${filtersOpen && wide ? ' catalog-page--filters-open' : ''}`}>
    <h1 className="sr-only">Каталог обоев</h1>
    <SiteHeader filtersOpen={filtersOpen} filterCount={filterCount} onFilters={() => filtersOpen ? closeFilters() : setFiltersOpen(true)} search={catalog.query.search.text} hideNavigationOnScroll />
    <div className="public-container catalog-content">
      <div className="catalog-layout">
        {wide && <aside className="catalog-sidebar" aria-hidden={!filtersOpen} inert={!filtersOpen}><div className="catalog-sidebar__inner">{panel}</div></aside>}
        <section className="catalog-results" aria-label="Товары каталога" aria-busy={pending}>
          <nav className="catalog-breadcrumbs" aria-label="Навигация по страницам"><Link to="/">Главная</Link><span aria-hidden="true">—</span>{catalog.view === 'collections' || catalog.collection ? <Link to="/catalog/wallpapers">Обои</Link> : <span aria-current="page">Обои</span>}{(catalog.view === 'collections' || catalog.collection) && <><span aria-hidden="true">—</span>{catalog.collection ? <Link to="/catalog/wallpapers?view=collections">Коллекции</Link> : <span aria-current="page">Коллекции</span>}</>}{catalog.collection && <><span aria-hidden="true">—</span><span aria-current="page">Коллекция {catalog.collection.name}</span></>}</nav>
          {catalog.view === 'articles' && catalog.collection && <CollectionBanner products={banner} collection={catalog.collection} />}
          {pending && <p className="catalog-loading" role="status">Загрузка…</p>}
          {catalog.items.length > 0 ? <CatalogCards catalog={catalog} /> : <div className="catalog-empty"><p>Товары не найдены</p>{queryKey && <Link className="public-button" to="/catalog/wallpapers">Показать все обои</Link>}</div>}
          {catalog.pagination.totalPages > 1 && <nav className="catalog-pagination" aria-label="Страницы каталога"><button className="public-button" type="button" disabled={!catalog.pagination.hasPreviousPage || pending} onClick={() => page(catalog.pagination.page - 1)}>Назад</button><span>Страница {catalog.pagination.page} из {catalog.pagination.totalPages}</span><button className="public-button" type="button" disabled={!catalog.pagination.hasNextPage || pending} onClick={() => page(catalog.pagination.page + 1)}>Далее</button></nav>}
        </section>
      </div>
    </div>
    <SiteDialog open={filtersOpen && !wide} title="Фильтры" onClose={closeFilters} className="site-dialog--filters"
      headingAction={<button type="button" disabled={!selected && !active} onClick={reset}>Сбросить</button>}
      footer={<button className="public-button" type="button" disabled={pending} onClick={apply}>Показать</button>}>{panel}</SiteDialog>
  </main>
}

export function CatalogErrorBoundary() {
  const error = useRouteError()
  return <main className="public-page"><div className="public-container public-unavailable"><Brand /><h1>{isRouteErrorResponse(error) && error.status === 404 ? 'Коллекция не найдена' : 'Не удалось открыть каталог'}</h1><p>Попробуйте открыть каталог заново.</p><Link className="public-button" to="/catalog/wallpapers">Открыть каталог</Link></div></main>
}
