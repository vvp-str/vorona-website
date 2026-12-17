import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import '../../../../shared/styles/admin.css'
type Collection = { id: string; name: string; manufacturer_name: string; cover_media_id: string }

export default function CollectionList() {
  const navigate = useNavigate()
  const [collections, setCollections] = useState<Collection[] | null>(null)
  const [listError, setListError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetch('/admin/wallpapers/collections', { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) { await navigate('/admin/sign-in'); return }
        if (!response.ok) throw new Error('load failed')
        const data = await response.json() as { collections: Collection[] }
        setCollections(data.collections)
      })
      .catch(() => { if (!controller.signal.aborted) setListError('Не удалось загрузить коллекции.') })
    return () => controller.abort()
  }, [navigate])

  return (
    <main className="admin-shell"><div className="admin-shell__content">
      <div className="admin-header admin-header--brand"><Link to="/" aria-label="Белая Ворона — главная"><img src="/images/brand-catalog.png" alt="" /></Link><Link to="/admin">Назад</Link></div><h1>Товарный вид: Обои</h1>
        <section>
          {listError && <p role="alert" className="admin-error">{listError}</p>}
          {!collections && !listError && <p>Загрузка…</p>}
          <div className="admin-collections">
            <Link className="admin-collection-create" to="/admin/wallpapers/new" aria-label="Создать коллекцию">+</Link>
            {collections?.map((collection) => (
              <article className="admin-collection" key={collection.id}>
                <Link to={`/admin/wallpapers/edit/${collection.id}`}>
                  <span className="admin-collection__image"><img src={`/admin/media/${collection.cover_media_id}`} alt="" /></span>
                  <strong>{collection.name}</strong><span>{collection.manufacturer_name}</span>
                </Link>
              </article>
            ))}
          </div>
        </section>
    </div></main>
  )
}
