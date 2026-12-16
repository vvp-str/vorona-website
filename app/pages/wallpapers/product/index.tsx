import { useEffect, useRef, useState } from 'react'
import { Link, isRouteErrorResponse, useLoaderData, useRouteError } from 'react-router'
import SiteHeader from '../../../widgets/site-header'
import SiteDialog from '../../../shared/ui/dialog'
import ThumbnailStrip from './ThumbnailStrip'
import ProductImage from './ProductImage'
import './styles.css'

type Product = { id: string; article: string; image_media_id: string; collection_id: string; collection_name: string; manufacturer: string; pattern: string; material: string; water_resistance: string; wallpaper_type: string; description: string | null; variants: { id: string; article: string; imageId: string }[]; interior_images: string[] }

export default function WallpaperProduct() {
  const product = useLoaderData<Product>()
  const [selected, setSelected] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const start = useRef(0)
  const swiped = useRef(false)
  const fullscreenTouchMoved = useRef(false)
  const gesture = useRef<{ x: number; y: number; distance: number; zoom: number; offsetX: number; offsetY: number } | null>(null)
  const images = [product.image_media_id, ...product.interior_images]
  useEffect(() => { setSelected(0); setZoom(1); window.scrollTo(0, 0) }, [product.id])
  function move(direction: number) {
    if (selected === 0 || product.interior_images.length < 2) return
    setSelected((value) => 1 + (value - 1 + direction + product.interior_images.length) % product.interior_images.length)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }
  function touchStart(event: React.TouchEvent) {
    fullscreenTouchMoved.current = false
    const first = event.touches[0]
    const second = event.touches[1]
    gesture.current = { x: first.clientX, y: first.clientY, distance: second ? Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) : 0, zoom, offsetX: offset.x, offsetY: offset.y }
  }
  function touchMove(event: React.TouchEvent) {
    const initial = gesture.current
    if (!initial) return
    const first = event.touches[0]
    const second = event.touches[1]
    if (second || Math.abs(first.clientX - initial.x) > 10 || Math.abs(first.clientY - initial.y) > 10) fullscreenTouchMoved.current = true
    if (second && initial.distance) setZoom(Math.max(1, Math.min(4, initial.zoom * Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) / initial.distance)))
    else if (zoom > 1) setOffset({ x: initial.offsetX + first.clientX - initial.x, y: initial.offsetY + first.clientY - initial.y })
  }
  function touchEnd(event: React.TouchEvent) {
    const initial = gesture.current
    if (!initial || event.touches.length) return
    if (zoom === 1 && selected > 0 && product.interior_images.length > 1) {
      const delta = event.changedTouches[0].clientX - initial.x
      if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1)
    }
    gesture.current = null
  }
  const photo = <ProductImage id={images[selected]} width={1600} alt={selected ? 'Обои в интерьере' : `Артикул ${product.article}`} />
  function interior() { return <ThumbnailStrip>{product.interior_images.map((id, index) => <button key={`${id}-${index}`} type="button" onClick={() => setSelected(index + 1)} aria-label={`Интерьер ${index + 1}`} aria-pressed={selected === index + 1}><ProductImage id={id} alt="" /></button>)}</ThumbnailStrip> }
  return <main className="public-page catalog-page product-page">
    <SiteHeader onFilters={() => {}} filtersDisabled />
    <div className="public-container product-content">
      <nav className="product-breadcrumbs"><Link to="/">Главная</Link> — <Link to="/catalog/wallpapers">Обои</Link> — {product.article}</nav>
      <div className="product-layout">
        <div className="product-gallery">
          <div className="product-gallery__row"><div className="product-photo" onTouchStart={(e) => { start.current = e.touches[0].clientX; swiped.current = false }} onTouchEnd={(e) => { const delta = e.changedTouches[0].clientX - start.current; if (Math.abs(delta) > 50 && selected > 0 && product.interior_images.length > 1) { swiped.current = true; move(delta < 0 ? 1 : -1) } }}>
            <button type="button" className="product-photo__open" onClick={() => { if (!swiped.current) setFullscreen(true); swiped.current = false }} aria-label="Открыть изображение на весь экран">{photo}</button>
            {selected > 0 && product.interior_images.length > 1 && <><button className="product-photo__arrow product-photo__arrow--left" onClick={() => move(-1)} aria-label="Предыдущее изображение">‹</button><button className="product-photo__arrow product-photo__arrow--right" onClick={() => move(1)} aria-label="Следующее изображение">›</button></>}
          </div></div>
          <p className="product-note">Цвета обоев на фото могут не совпадать с реальными в связи с особенностью цветопередачи монитора.</p>
        </div>
        <div className="product-details">
          <div className="product-identity"><Link className="product-collection" to={`/catalog/wallpapers?collection=${product.collection_id}`}>Коллекция: {product.collection_name}</Link>
          <h1>{product.article}</h1><p className="product-collection">{product.wallpaper_type}</p></div>
          <div className="product-colors"><h2>Цветовые решения</h2><ThumbnailStrip>{product.variants.map((variant) => <Link key={variant.id} to={`/catalog/wallpapers/${variant.id}`} aria-label={`Артикул ${variant.article}`} aria-current={variant.id === product.id ? 'page' : undefined} onClick={(event) => { if (variant.id === product.id && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); setSelected(0); setZoom(1); setOffset({ x: 0, y: 0 }) } }}><ProductImage id={variant.imageId} alt="" /></Link>)}</ThumbnailStrip></div>
          {images.length > 1 && <div className="product-details__interior"><h2>Рисунок в интерьере</h2>{interior()}</div>}
          <details open><summary>Технические характеристики</summary><dl>{[['Производитель', product.manufacturer], ['Вид', product.wallpaper_type], ['Материал', product.material], ['Влагостойкость', product.water_resistance], ['Узор', product.pattern]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details>
          {product.description && <p className="product-description">{product.description}</p>}
        </div>
      </div>
    </div>
    <SiteDialog open={fullscreen} title="Просмотр изображения" onClose={() => setFullscreen(false)} heading={false} focusDialog className="site-dialog--product-image"><div className="product-fullscreen"><button className="product-fullscreen__close" aria-label="Закрыть просмотр" onClick={() => setFullscreen(false)}>×</button><div className="product-fullscreen__viewport" onClick={(event) => { if (event.target === event.currentTarget && !fullscreenTouchMoved.current) setFullscreen(false); fullscreenTouchMoved.current = false }} onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={touchEnd} onPointerDown={(event) => { if (event.pointerType === 'mouse' && zoom > 1) { fullscreenTouchMoved.current = false; event.currentTarget.setPointerCapture(event.pointerId); gesture.current = { x: event.clientX, y: event.clientY, distance: 0, zoom, offsetX: offset.x, offsetY: offset.y } } }} onPointerMove={(event) => { const initial = gesture.current; if (event.pointerType === 'mouse' && initial && event.buttons) { if (Math.abs(event.clientX - initial.x) > 10 || Math.abs(event.clientY - initial.y) > 10) fullscreenTouchMoved.current = true; setOffset({ x: initial.offsetX + event.clientX - initial.x, y: initial.offsetY + event.clientY - initial.y }) } }} onPointerUp={(event) => { if (event.pointerType === 'mouse') gesture.current = null }}><div className="product-fullscreen__image" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}>{photo}</div></div><div className="product-fullscreen__controls"><button aria-label="Уменьшить" onClick={() => { setZoom(Math.max(1, zoom - .5)); setOffset({ x: 0, y: 0 }) }}>−</button><button aria-label="Увеличить" onClick={() => setZoom(Math.min(4, zoom + .5))}>+</button>{selected > 0 && product.interior_images.length > 1 && <><button aria-label="Предыдущее изображение" onClick={() => move(-1)}>‹</button><button aria-label="Следующее изображение" onClick={() => move(1)}>›</button></>}</div></div></SiteDialog>
  </main>
}

export function ProductErrorBoundary() {
  const error = useRouteError()
  const missing = isRouteErrorResponse(error) && error.status === 404
  return <main className="public-page"><div className="public-container public-unavailable"><h1>{missing ? 'Товар не найден' : 'Не удалось открыть товар'}</h1><Link className="public-button" to="/catalog/wallpapers">Перейти в каталог обоев</Link></div></main>
}
