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

  async function removeCollection(collection: Collection) {
    if (!window.confirm(`Удалить коллекцию «${collection.name}» и все её товары?`)) return
    try {
      const response = await fetch(`/admin/wallpapers/collections/${collection.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('delete failed')
      setCollections((previous) => previous?.filter((item) => item.id !== collection.id) ?? null)
    } catch {
      setListError('Не удалось удалить коллекцию.')
    }
  }


  return (
    <main className="admin-shell"><div className="admin-shell__content">
      <Link to="/admin/wallpapers">← Назад</Link><h1>Коллекции обоев</h1>
        <section>
          {listError && <p role="alert" className="admin-error">{listError}</p>}
          {!collections && !listError && <p>Загрузка…</p>}
          {collections?.length === 0 && <p>Коллекций пока нет. <Link to="/admin/wallpapers/new">Создать коллекцию</Link></p>}
          <div className="admin-collections">
            {collections?.map((collection) => (
              <article className="admin-collection" key={collection.id}>
                <Link to={`/admin/wallpapers/edit/${collection.id}`}>
                  <img src={`/admin/media/${collection.cover_media_id}`} alt="" />
                  <strong>{collection.name}</strong><span>{collection.manufacturer_name}</span>
                </Link>
                <button type="button" onClick={() => removeCollection(collection)}>Удалить</button>
              </article>
            ))}
          </div>
        </section>
    </div></main>
  )
}
