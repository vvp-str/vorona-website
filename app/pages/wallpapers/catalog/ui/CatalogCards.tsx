import { Link } from 'react-router'
import type { CatalogCollection, CatalogResult } from '../../../../modules/wallpapers/catalog/types'
import DesignIcon from '../../../../shared/ui/design-icon'
import CatalogImage from './CatalogImage'

function CollectionCover({ collection, priority = false, inCatalog = false }: { collection: CatalogCollection; priority?: boolean; inCatalog?: boolean }) {
  const kind = collection.kinds.includes('wallpaper') && collection.kinds.includes('panel') ? 'Обои и панно' : collection.kinds.includes('panel') ? 'Панно' : collection.kinds.includes('wallpaper') ? 'Обои' : ''
  const content = <><CatalogImage src={collection.cover.url} alt="" priority={priority} /><span className="catalog-collection__type">{kind}</span><span className="catalog-collection__text"><span className="catalog-collection__name">{collection.name}</span><span>{collection.manufacturer.label}</span></span></>
  return <article className="catalog-card">{inCatalog ? <div className="catalog-card__image catalog-card__image--article catalog-collection catalog-collection--intro" aria-label={`Коллекция ${collection.name}`}>{content}</div> : <Link className="catalog-card__image catalog-collection" to={collection.href}>{content}</Link>}</article>
}

export default function CatalogCards({ catalog }: { catalog: CatalogResult }) {
  return <div className={`catalog-grid${catalog.view === 'collections' ? ' catalog-grid--collections' : ''}`}>{catalog.view === 'articles' ? <>{catalog.items.map((group, index) => (
    <article className="catalog-card" key={group.id}>
      <Link to={group.mainProduct.href} className="catalog-card__image catalog-card__image--article" aria-label={`Открыть артикул ${group.mainProduct.article}`}><CatalogImage src={group.mainProduct.image.url} alt={`${group.collection.manufacturer.label} — ${group.mainProduct.article}`} priority={index < 4} /></Link>
      <p className="catalog-card__kind">{group.attributes.wallpaperType.label}</p>
      <p className="catalog-card__manufacturer">{group.collection.manufacturer.label}</p>
      <div className="catalog-card__variants" aria-label="Варианты рисунка">
        {group.variants.map((variant) => <Link key={variant.id} to={variant.href} aria-label={`Открыть артикул ${variant.article}`}><CatalogImage src={variant.image.url} alt={variant.article} thumbnail /></Link>)}
        {group.variants.length === 0 && <span className="catalog-card__no-variants" title="Других вариантов нет" aria-label="Других вариантов нет"><DesignIcon name="no-variants" /></span>}
      </div>
    </article>
  ))}</> : catalog.items.map((collection, index) => <CollectionCover key={collection.id} collection={collection} priority={index < 3} />)}</div>
}
