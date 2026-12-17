import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { CatalogCollection, CatalogProduct } from '../../../../modules/wallpapers/catalog/types'
import CatalogImage from './CatalogImage'

export default function CollectionBanner({ products, collection }: { products: CatalogProduct[]; collection: CatalogCollection }) {
  const [offset, setOffset] = useState(0)
  useEffect(() => {
    setOffset(0)
    if (products.length <= 4 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setOffset((value) => value + 1), 3500)
    return () => window.clearInterval(timer)
  }, [products])
  if (!products.length) return null
  return <section className="collection-banner" aria-label={`Артикулы коллекции ${collection.name}`}>
    {Array.from({ length: Math.min(products.length, 4) }, (_, index) => {
      const visible = Math.min(products.length, 4)
      const advances = Math.floor((offset + visible - 1 - index) / visible)
      const product = products[(index + advances * visible) % products.length]
      return <Link className="collection-banner__item" key={index} to={product.href} aria-label={`Открыть артикул ${product.article}`}><CatalogImage key={product.id} src={product.image.url} alt="" priority /></Link>
    })}
    <div className="collection-banner__overlay" aria-hidden="true" />
    <div className="collection-banner__heading"><span>{collection.manufacturer.label}</span><strong>{collection.name}</strong></div>
    <div className="collection-banner__kind">{collection.kinds.includes('wallpaper') && collection.kinds.includes('panel') ? 'Обои и панно' : collection.kinds.includes('panel') ? 'Панно' : collection.kinds.includes('wallpaper') ? 'Обои' : ''}</div>
  </section>
}
