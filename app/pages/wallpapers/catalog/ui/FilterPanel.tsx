import { useState, type CSSProperties } from 'react'
import type { CatalogFilters, CatalogReference } from '../../../../modules/wallpapers/catalog/types'
import DesignIcon from '../../../../shared/ui/design-icon'
import { filterFields } from '../model'

export default function FilterPanel({ view, filters, reference, dirty, active, pending, onView, onChange, onApply, onReset, showActions = true }: {
  view: 'articles' | 'collections'; filters: CatalogFilters; reference: CatalogReference
  dirty: boolean; active: boolean; pending: boolean
  onView(view: 'articles' | 'collections'): void
  onChange(filters: CatalogFilters): void
  onApply(): void
  onReset(): void
  showActions?: boolean
}) {
  const [expanded, setExpanded] = useState<string | null>('view')
  const toggle = (key: string) => setExpanded((current) => current === key ? null : key)
  return <section className="catalog-filters" aria-label="Параметры каталога">
    <details className="catalog-filter" open={expanded === 'view'}><summary onClick={(event) => { event.preventDefault(); toggle('view') }}>Вид<DesignIcon name="chevron" /></summary><div className="catalog-filter__options">
      <label><input type="radio" name="catalog-view" checked={view === 'articles'} onChange={() => onView('articles')} />Артикулы</label>
      <label><input type="radio" name="catalog-view" checked={view === 'collections'} onChange={() => onView('collections')} />Коллекции</label>
    </div></details>
    {view === 'articles' && filterFields.map(({ key, label }, index) => <details className="catalog-filter" key={key} open={expanded === key} style={{ '--filter-index': index + 1 } as CSSProperties}>
      <summary onClick={(event) => { event.preventDefault(); toggle(key) }}>{label}<DesignIcon name="chevron" /></summary><div className="catalog-filter__options">
        {reference.filters[key].length === 0 && <p className="catalog-filter__empty">Нет доступных значений</p>}
        {reference.filters[key].map((option, index) => <label key={option.id} style={{ '--option-index': Math.min(index, 8) } as CSSProperties}><input type="checkbox" checked={filters[key].includes(option.id)} onChange={(event) => onChange({ ...filters, [key]: event.target.checked ? [...filters[key], option.id] : filters[key].filter((id) => id !== option.id) })} />{option.label}</label>)}
      </div>
    </details>)}
    {showActions && (dirty || active) && <div className="catalog-filter-actions">
      {dirty && <button className="public-button public-button--dark" type="button" disabled={pending} onClick={onApply}>Применить</button>}
      {active && <button className="public-button" type="button" disabled={pending} onClick={onReset}>Сбросить</button>}
    </div>}
  </section>
}
