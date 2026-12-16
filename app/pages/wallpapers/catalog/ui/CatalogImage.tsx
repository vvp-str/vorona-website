import { useEffect, useRef, useState } from 'react'

export default function CatalogImage({ src, alt, thumbnail = false, priority = false }: {
  src: string; alt: string; thumbnail?: boolean; priority?: boolean
}) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const image = useRef<HTMLImageElement>(null)
  const widths = thumbnail ? [80, 160] : [320, 480, 768]
  useEffect(() => {
    setState(image.current?.complete && image.current.naturalWidth > 0 ? 'loaded' : 'loading')
  }, [src])
  return <span className={`catalog-image catalog-image--${state}`}>
    <img ref={image} src={`${src}?width=${widths[0]}`}
      srcSet={widths.map((width) => `${src}?width=${width} ${width}w`).join(', ')}
      sizes={thumbnail ? '(max-width: 599px) 32px, 52px' : '(max-width: 599px) 50vw, (max-width: 1199px) 33vw, 400px'}
      alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async"
      onLoad={() => setState('loaded')} onError={() => setState('error')} />
    {state === 'error' && <span className="catalog-image__error">Изображение недоступно</span>}
  </span>
}
