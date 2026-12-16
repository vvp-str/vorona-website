import { Link } from 'react-router'
import type { CatalogResult } from '../../../../modules/wallpapers/catalog/types'
import DesignIcon from '../../../../shared/ui/design-icon'
import CatalogImage from './CatalogImage'

export default function CatalogCards({ catalog }: { catalog: CatalogResult }) {
  return <div className="catalog-grid">{catalog.view === 'articles' ? catalog.items.map((group, index) => (
    <article className="catalog-card" key={group.id}>
      <Link to={group.mainProduct.href} className="catalog-card__image catalog-card__image--article" aria-label={`Открыть артикул ${group.mainProduct.article}`}><CatalogImage src={group.mainProduct.image.url} alt={`${group.collection.manufacturer.label} — ${group.mainProduct.article}`} priority={index < 4} /></Link>
      <p className="catalog-card__kind">{group.attributes.wallpaperType.label}</p>
      <p className="catalog-card__manufacturer">{group.collection.manufacturer.label}</p>
      <div className="catalog-card__variants" aria-label="Варианты рисунка">
        {group.variants.map((variant) => <Link key={variant.id} to={variant.href} aria-label={`Открыть артикул ${variant.article}`}><CatalogImage src={variant.image.url} alt={variant.article} thumbnail /></Link>)}
        {group.variants.length === 0 && <span className="catalog-card__no-variants" title="Других вариантов нет" aria-label="Других вариантов нет"><DesignIcon name="no-variants" /></span>}
      </div>
    </article>
  )) : catalog.items.map((collection, index) => <article className="catalog-card" key={collection.id}>
    <Link className="catalog-card__image" to={collection.href}><CatalogImage src={collection.cover.url} alt={collection.name} priority={index < 4} /></Link>
    <p className="catalog-card__kind">{collection.manufacturer.label}</p><p className="catalog-card__manufacturer"><Link to={collection.href}>{collection.name}</Link></p>
  </article>)}</div>
}
