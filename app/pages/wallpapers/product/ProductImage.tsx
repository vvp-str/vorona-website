import { useEffect, useRef, useState } from 'react'

export default function ProductImage({ id, alt, width = 160 }: { id: string; alt: string; width?: number }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => { setState(ref.current?.complete && ref.current.naturalWidth ? 'loaded' : 'loading') }, [id])
  return <span className={`product-image product-image--${state}`}>
    <img ref={ref} src={`/media/${id}?width=${width}`} alt={alt} onLoad={() => setState('loaded')} onError={() => setState('error')} />
    {state === 'error' && <span className="product-image__error">Изображение недоступно</span>}
  </span>
}
