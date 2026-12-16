import { useEffect, useRef, useState, type ReactNode } from 'react'
export default function ThumbnailStrip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)
  const [expanded, setExpanded] = useState(false)
  function update() {
    const node = ref.current
    if (node && !expanded) setOverflow(node.scrollWidth > node.clientWidth + 1)
  }
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(update)
    observer.observe(node)
    update()
    return () => observer.disconnect()
  }, [children, expanded])
  return <div className="product-strip">
    <div className={`product-swatches${expanded ? ' product-swatches--expanded' : ''}`} ref={ref}>{children}</div>
    {(overflow || expanded) && <button className="product-strip__more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Свернуть' : 'Увидеть всё'}</button>}
  </div>
}
