import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import type { SearchResolution, SearchResult } from '../../modules/search/types'
import { readRecentSearches, recentSearchesKey, searchShortcuts } from './model'
import DesignIcon from '../../shared/ui/design-icon'
import './styles.css'

export default function ProductSearch({ initialValue = '', onNavigate, autoFocus = false, onFocus, onQuery, onTextChange, variant = 'inline' }: {
  initialValue?: string; onNavigate?(): void; autoFocus?: boolean; onFocus?(): void; onQuery?(query: string): void; onTextChange?(query: string): void; variant?: 'inline' | 'screen'
}) {
  const [text, setText] = useState(initialValue)
  const [result, setResult] = useState<SearchResult | null>(null)
  const [message, setMessage] = useState('')
  const [active, setActive] = useState(false)
  const [pending, setPending] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const submitRequest = useRef<AbortController | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const navigate = useNavigate()
  useEffect(() => { setText(initialValue) }, [initialValue])
  useEffect(() => {
    setResult(null)
    setMessage('')
    setNotFound(false)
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
  function remember(query: string) {
    onQuery?.(query)
    if (variant !== 'inline') return
    try { localStorage.setItem(recentSearchesKey, JSON.stringify([query, ...readRecentSearches().filter((item) => item !== query)].slice(0, 6))) } catch { /* Search remains available without local storage. */ }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!text.trim()) return
    remember(text.trim())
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
        if (variant === 'screen' || window.innerWidth < 1200) setMessage(data.message)
        else setNotFound(true)
      } else if (data.kind === 'choose-catalog') {
        setResult({ query: text, exactMatch: null, suggestions: data.suggestions, message: null })
      }
    } catch {
      if (!controller.signal.aborted) setMessage('Не удалось выполнить поиск. Попробуйте ещё раз.')
    } finally { if (!controller.signal.aborted) setPending(false) }
  }
  return (
    <div className={`product-search product-search--${variant}${active ? ' product-search--active' : ''}`} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(false) }}>
      <form role="search" onSubmit={submit}>
        <input ref={inputRef} type="search" aria-label="Поиск по товарам" aria-describedby={active && (result || message || pending || notFound || (variant === 'inline' && text.trim())) ? listId : undefined} placeholder="Поиск" value={text} maxLength={200} autoFocus={autoFocus}
          onChange={(event) => { setText(event.target.value); onTextChange?.(event.target.value) }} onFocus={() => { setActive(true); onFocus?.() }} onKeyDown={(event) => { if (event.key === 'Escape') { setActive(false); event.currentTarget.blur() } }} />
        {text && <button className="product-search__clear" type="button" aria-label="Очистить поиск" onMouseDown={(event) => event.preventDefault()} onClick={() => { setText(''); onTextChange?.(''); setActive(true); inputRef.current?.focus() }}><DesignIcon name="search-clear" /></button>}
        <button type="submit" hidden>Найти</button>
      </form>
      {active && variant === 'inline' && !text.trim() && <div className="product-search__shortcuts"><h2>Часто ищут</h2><div className="product-search__shortcut-grid">{searchShortcuts.map((item) => <Link key={item.label} to={item.href || `/catalog/wallpapers?${new URLSearchParams({ q: item.query! })}`} onClick={() => { if (item.query) remember(item.query); setActive(false) }}><img src={`/images/search/${item.image}.png`} alt="" /><span>{item.label}</span></Link>)}</div></div>}
      {active && (result || message || pending || notFound || (variant === 'inline' && text.trim())) && <div className="product-search__results" id={listId}>
        {pending && <p role="status">Поиск…</p>}
        {message && <p role="status">{message}</p>}
        {!message && result && <>
          {result.exactMatch && <Link onClick={() => { remember(text.trim()); onNavigate?.(); setActive(false) }} to={result.exactMatch.href}><DesignIcon name="search" /><span>Артикул: {result.exactMatch.article}</span></Link>}
          {result.suggestions.map((item) => <Link key={item.type.code} to={item.href} onClick={() => { remember(text.trim()); onNavigate?.(); setActive(false) }}><DesignIcon name="search" /><span>{item.type.name}</span><small>{item.count}</small></Link>)}
          {result.message && <p className="product-search__no-results" role="status">{result.message}</p>}
        </>}
      </div>}
    </div>
  )
}
