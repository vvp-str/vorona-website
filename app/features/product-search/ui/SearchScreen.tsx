import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import type { SearchResolution } from '../../../modules/search/types'
import ProductSearch from '..'
import DesignIcon from '../../../shared/ui/design-icon'
import { readRecentSearches, recentSearchesKey, searchShortcuts } from '../model'
import './search-screen.css'

export default function SearchScreen({ open, onClose }: { open: boolean; onClose(): void }) {
  const [focused, setFocused] = useState(false)
  const [text, setText] = useState('')
  const [recent, setRecent] = useState<string[]>([])
  const [version, setVersion] = useState(0)
  const [focusInput, setFocusInput] = useState(false)
  const repeatRequest = useRef<AbortController | null>(null)
  const navigate = useNavigate()
  useEffect(() => {
    if (!open) { repeatRequest.current?.abort(); return }
    setFocused(false)
    setText('')
    setFocusInput(false)
    setRecent(readRecentSearches())
    setVersion((value) => value + 1)
  }, [open])
  useEffect(() => () => repeatRequest.current?.abort(), [])
  function remember(query: string) {
    const next = [query, ...recent.filter((item) => item !== query)].slice(0, 6)
    setRecent(next)
    try { localStorage.setItem(recentSearchesKey, JSON.stringify(next)) } catch { /* Search works when local storage is unavailable. */ }
  }
  function cancel() {
    setFocused(false)
    setText('')
    setFocusInput(false)
    setVersion((value) => value + 1)
  }
  async function repeat(query: string, event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    remember(query)
    repeatRequest.current?.abort()
    const request = new AbortController()
    repeatRequest.current = request
    try {
      const response = await fetch(`/api/search/resolve?${new URLSearchParams({ q: query })}`, { signal: request.signal })
      if (!response.ok) throw new Error('search failed')
      const result = await response.json() as SearchResolution
      if (request.signal.aborted) return
      if (result.kind === 'product' || result.kind === 'catalog') {
        onClose()
        await navigate(result.href)
        return
      }
    } catch { /* Retry through the search field if the request could not be resolved. */ }
    if (request.signal.aborted) return
    setText(query)
    setFocusInput(true)
    setVersion((value) => value + 1)
  }
  return <section className={`search-screen${focused ? ' search-screen--focused' : ''}`}>
    <div className="search-screen__top">
      <ProductSearch key={version} initialValue={text} autoFocus={focusInput} variant="screen" onFocus={() => setFocused(true)} onTextChange={setText} onQuery={remember} onNavigate={onClose} />
      {focused && <button className="search-screen__cancel" type="button" onClick={cancel}>Отмена</button>}
    </div>
    {focused ? <section className="search-screen__recent" aria-label="Последние запросы">
      {!text.trim() && <><h2>Последние запросы</h2><ul>{recent.map((query) => <li key={query}><Link to={`/catalog/wallpapers?${new URLSearchParams({ q: query })}`} onClick={(event) => { void repeat(query, event) }}>{query}</Link></li>)}</ul></>}
    </section> : <section className="search-screen__suggestions" aria-label="Часто ищут">
      <h2>Часто ищут</h2>
      <div className="search-screen__tiles">{searchShortcuts.map((item) => <Link className="search-screen__tile" key={item.label} style={{ '--mobile-order': item.mobileOrder } as CSSProperties} to={item.href || `/catalog/wallpapers?${new URLSearchParams({ q: item.query! })}`} onClick={() => { if (item.query) remember(item.query); onClose() }}>
        <picture><source media="(max-width: 599px)" srcSet={`/images/search/${item.mobileImage}.png`} /><img src={`/images/search/${item.image}.png`} alt="" /></picture><span>{item.label}</span>
      </Link>)}</div>
    </section>}
    <nav className="search-screen__floating" aria-label="Быстрая навигация поиска"><Link to="/" aria-label="На главную" onClick={onClose}><DesignIcon name="home" /></Link><button type="button" className="icon-button" aria-label="Закрыть поиск" onClick={onClose}><DesignIcon name="search" /></button></nav>
  </section>
}
