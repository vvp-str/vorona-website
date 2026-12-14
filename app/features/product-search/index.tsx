import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import type { SearchResolution, SearchResult } from '../../modules/search/types'
import './styles.css'

export default function ProductSearch({ initialValue = '', onNavigate, autoFocus = false, onFocus, onQuery, onTextChange, variant = 'inline' }: {
  initialValue?: string; onNavigate?(): void; autoFocus?: boolean; onFocus?(): void; onQuery?(query: string): void; onTextChange?(query: string): void; variant?: 'inline' | 'screen'
}) {
  const [text, setText] = useState(initialValue)
  const [result, setResult] = useState<SearchResult | null>(null)
  const [message, setMessage] = useState('')
  const [active, setActive] = useState(false)
  const [pending, setPending] = useState(false)
  const submitRequest = useRef<AbortController | null>(null)
  const listId = useId()
  const navigate = useNavigate()
  useEffect(() => { setText(initialValue) }, [initialValue])
  useEffect(() => {
    setResult(null)
    setMessage('')
    submitRequest.current?.abort()
    setPending(false)
    const controller = new AbortController()
    if (!text.trim()) return () => controller.abort()
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?${new URLSearchParams({ q: text })}`, { signal: controller.signal })
        if (!response.ok) throw new Error('search failed')
        const data = await response.json() as SearchResult
        if (!controller.signal.aborted) setResult(data)
      } catch {
        if (!controller.signal.aborted) setMessage('Не удалось выполнить поиск. Попробуйте ещё раз.')
      }
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [text])
  useEffect(() => () => submitRequest.current?.abort(), [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!text.trim()) return
    onQuery?.(text.trim())
    submitRequest.current?.abort()
    const controller = new AbortController()
    submitRequest.current = controller
    setPending(true)
    setActive(true)
    setMessage('')
    try {
      const response = await fetch(`/api/search/resolve?${new URLSearchParams({ q: text })}`, { signal: controller.signal })
      if (!response.ok) throw new Error('search failed')
      const data = await response.json() as SearchResolution
      if (controller.signal.aborted) return
      if (data.kind === 'product' || data.kind === 'catalog') {
        onNavigate?.()
        setActive(false)
        await navigate(data.href)
      } else if (data.kind === 'not-found') {
        setResult(null)
        setMessage(data.message)
      } else if (data.kind === 'choose-catalog') {
        setResult({ query: text, exactMatch: null, suggestions: data.suggestions, message: null })
      }
    } catch {
      if (!controller.signal.aborted) setMessage('Не удалось выполнить поиск. Попробуйте ещё раз.')
    } finally { if (!controller.signal.aborted) setPending(false) }
  }
  return (
    <div className={`product-search product-search--${variant}`} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(false) }}>
      <form role="search" onSubmit={submit}>
        <input type="search" aria-label="Поиск по товарам" aria-describedby={active ? listId : undefined} placeholder="Поиск" value={text} maxLength={200} autoFocus={autoFocus}
          onChange={(event) => { setText(event.target.value); onTextChange?.(event.target.value) }} onFocus={() => { setActive(true); onFocus?.() }} onKeyDown={(event) => { if (event.key === 'Escape') setActive(false) }} />
        <button type="submit" hidden>Найти</button>
      </form>
      {active && (result || message || pending) && <div className="product-search__results" id={listId}>
        {pending && <p role="status">Поиск…</p>}
        {message && <p role="status">{message}</p>}
        {!message && result && <>
          {result.exactMatch && <Link onClick={() => { onQuery?.(text.trim()); onNavigate?.(); setActive(false) }} to={result.exactMatch.href}>Артикул: {result.exactMatch.article}</Link>}
          {result.suggestions.map((item) => <Link key={item.type.code} to={item.href} onClick={() => { onQuery?.(text.trim()); onNavigate?.(); setActive(false) }}><span>{item.type.name}</span><small>{item.count}</small></Link>)}
          {result.message && <p role="status">{result.message}</p>}
        </>}
      </div>}
    </div>
  )
}
