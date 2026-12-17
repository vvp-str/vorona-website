import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useBlocker, useParams } from 'react-router'
import ImageUpload from '../../../../features/media-upload/image-upload'
import GroupEditor from './ui/group-editor'
import { editableGroups, newGroup, type Group, type Reference, type SavedCollection } from './model'
import './styles.css'

export default function CollectionForm() {
  const { id } = useParams()
  const [reference, setReference] = useState<Reference | null>(null)
  const [name, setName] = useState('')
  const [manufacturerId, setManufacturerId] = useState('')
  const [newManufacturerName, setNewManufacturerName] = useState('')
  const [cover, setCover] = useState<string[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploads, setUploads] = useState(0)
  const [ready, setReady] = useState(false)
  const savedNavigation = useRef(false)
  const changeUploads = useCallback((delta: number) => setUploads((count) => count + delta), [])
  const hasChanges = dirty || uploads > 0
  const blocker = useBlocker(hasChanges)

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Есть несохранённые изменения. Покинуть страницу?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (hasChanges && !savedNavigation.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasChanges])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('/admin/wallpapers/reference', { signal: controller.signal })
        if (!response.ok) throw new Error('Не удалось загрузить справочники. Войдите снова или обновите страницу.')
        const values = await response.json() as Reference
        if (id) {
          const detail = await fetch(`/admin/wallpapers/collections/${id}`, { signal: controller.signal })
          if (!detail.ok) throw new Error(detail.status === 404 ? 'Коллекция не найдена.' : 'Не удалось загрузить коллекцию.')
          const { collection } = await detail.json() as { collection: SavedCollection }
          setName(collection.name)
          setManufacturerId(collection.manufacturer_id)
          setCover([collection.cover_media_id])
          setGroups(editableGroups(collection))
        } else {
          setGroups([])
        }
        setReference(values)
        setReady(true)
        if (id && sessionStorage.getItem('vorona-collection-saved') === id) {
          sessionStorage.removeItem('vorona-collection-saved')
          setNotice('Коллекция сохранена')
        }
      } catch (reason) {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Не удалось загрузить данные.')
      }
    }
    void load()
    return () => controller.abort()
  }, [id])

  function update(key: string, change: (current: Group) => Group) {
    setDirty(true)
    setNotice('')
    setGroups((previous) => previous.map((item) => item.key === key ? change(item) : item))
  }

  function validationMessage() {
    if (!name.trim()) return 'Укажите название коллекции.'
    if (!manufacturerId || (manufacturerId === 'new' && !newManufacturerName.trim())) return 'Выберите производителя или введите название нового.'
    if (!cover.length) return 'Загрузите обложку коллекции.'
    if (!groups.length) return 'Добавьте хотя бы одну группу обоев или панно.'
    const articles = new Set<string>()
    for (const [index, group] of groups.entries()) {
      const number = groups.slice(0, index + 1).filter((item) => item.kind === group.kind).length
      const label = `${group.kind === 'wallpaper' ? 'Обои' : 'Панно'} · группа ${number}`
      if (!group.patternId || !group.materialId || !group.waterResistanceId) return `${label}: выберите узор, материал и влагостойкость. Если группа не нужна, удалите её.`
      const products = group.products.filter((item) => item.id || item.article.trim() || item.imageMediaId)
      if (!products.length || products.some((item) => !item.article.trim() || !item.imageMediaId)) return `${label}: укажите артикул и загрузите его изображение.`
      if (!group.products.some((item) => item.key === group.mainKey)) return `${label}: выберите главный артикул кружком в углу карточки.`
      for (const item of products) {
        if (articles.has(item.article)) return `Артикул ${item.article} указан несколько раз.`
        articles.add(item.article)
      }
    }
    return ''
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (saving || uploads) return
    setError('')
    setNotice('')
    const invalid = validationMessage()
    if (invalid) { setError(invalid); return }
    const payload = {
      name,
      coverMediaId: cover[0],
      ...(manufacturerId === 'new' ? { newManufacturerName } : { manufacturerId }),
      groups: groups.map((group) => ({
        id: group.id, kind: group.kind, description: group.description,
        patternId: group.patternId, materialId: group.materialId, waterResistanceId: group.waterResistanceId,
        mainArticle: group.products.find((item) => item.key === group.mainKey)!.article,
        products: group.products.filter((item) => item.id || item.article.trim() || item.imageMediaId).map(({ id: productId, article, imageMediaId }) => ({ id: productId, article, imageMediaId })),
        interiorMediaIds: group.interiorMediaIds,
      })),
    }
    setSaving(true)
    try {
      const response = await fetch(id ? `/admin/wallpapers/collections/${id}` : '/admin/wallpapers/collections', {
        method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      })
      if (!response.ok) {
        if (response.status === 401) throw new Error('Сессия истекла. Войдите снова.')
        if (response.status === 403) throw new Error('Откройте админку через localhost:5173.')
        if (response.status === 400) throw new Error('Проверьте характеристики и уникальность артикулов.')
        throw new Error('Ошибка сервера при сохранении.')
      }
      const result = await response.json() as { id?: string }
      const savedId = id ?? result.id
      if (!savedId) throw new Error('Сервер не вернул идентификатор коллекции.')
      savedNavigation.current = true
      setDirty(false)
      sessionStorage.setItem('vorona-collection-saved', savedId)
      window.location.assign(`/admin/wallpapers/edit/${savedId}`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось сохранить коллекцию.')
      setSaving(false)
    }
  }

  async function removeCollection() {
    if (!id || !window.confirm(`Удалить коллекцию «${name}» и все её товары?`)) return
    setSaving(true)
    try {
      const response = await fetch(`/admin/wallpapers/collections/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Не удалось удалить коллекцию.')
      savedNavigation.current = true
      window.location.assign('/admin/wallpapers')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось удалить коллекцию.')
      setSaving(false)
    }
  }

  if (!reference || !ready) return (
    <main className="admin-shell"><div className="admin-shell__content">
      <Link to={id ? '/admin/wallpapers/list' : '/admin/wallpapers'}>← Назад</Link>
      <p role={error ? 'alert' : 'status'}>{error || 'Загрузка…'}</p>
    </div></main>
  )

  return (
    <main className="admin-shell"><div className="admin-shell__content">
      <Link className="admin-back" to={id ? '/admin/wallpapers/list' : '/admin/wallpapers'}>← Назад</Link>
      <header className="collection-heading">
        <div><span className="collection-eyebrow">АДМИН-ПАНЕЛЬ / ОБОИ</span><h1>{id ? 'Редактирование коллекции' : 'Новая коллекция'}</h1><p>Обои и панно · Управление коллекцией</p></div>
        {id ? <button className="collection-delete" type="button" disabled={saving} onClick={removeCollection}>Удалить коллекцию</button> : <span className="collection-status">Не сохранено</span>}
      </header>
      <form className="collection-form" onSubmit={save} noValidate onChange={() => { setDirty(true); setNotice('') }}>
        <section className="collection-overview">
          <div className="collection-overview__grid">
            <div className="collection-overview__fields">
              <div className="section-heading"><h2>О коллекции</h2><p>Основная информация и обложка</p></div>
              <label>Название коллекции<input required disabled={saving} maxLength={300} value={name} onChange={(event) => setName(event.target.value)} /></label>
              <label>Производитель<select required disabled={saving} value={manufacturerId} onChange={(event) => setManufacturerId(event.target.value)}>
                <option value="" hidden></option>
                {reference.manufacturers.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                <option value="new">Добавить производителя</option>
              </select></label>
              {manufacturerId === 'new' && <label>Новый производитель<input required disabled={saving} maxLength={200} value={newManufacturerName} onChange={(event) => setNewManufacturerName(event.target.value)} /></label>}
            </div>
            <div className="collection-cover"><span className="field-label">Обложка коллекции</span>
              <ImageUpload label="Обложка коллекции" ids={cover} disabled={saving} onUploading={changeUploads} onChange={(ids) => { setCover(ids); setDirty(true) }} />
            </div>
          </div>
        </section>
        <div className="section-heading collection-groups-heading"><h2>Группы товаров</h2><p>Объедините артикулы с одинаковым рисунком</p></div>
        <div className="collection-columns">
          {(['wallpaper', 'panel'] as const).map((kind) => (
            <section key={kind}>
              <h2 className="collection-column-title">{kind === 'wallpaper' ? 'Обои' : 'Панно'}<span>Групп: {groups.filter((item) => item.kind === kind).length}</span></h2>
              {groups.filter((item) => item.kind === kind).map((item, index) => (
                <GroupEditor key={item.key} group={item} index={index} reference={reference} disabled={saving || uploads > 0} onUploading={changeUploads}
                  onChange={(change) => update(item.key, change)} onDelete={() => { setGroups((previous) => previous.filter((group) => group.key !== item.key)); setDirty(true) }} />
              ))}
              <button className="add-group" type="button" disabled={saving || uploads > 0} onClick={() => { setGroups((previous) => [...previous, newGroup(kind)]); setDirty(true) }}>+ Добавить группу {kind === 'wallpaper' ? 'обоев' : 'панно'}</button>
            </section>
          ))}
        </div>
        <div className="collection-footer">
          {error && <p role="alert" className="admin-error">{error}</p>}
          {notice && <p role="status" className="admin-success">{notice}</p>}
          <button className="save-collection" type="submit" disabled={saving || uploads > 0}>{saving ? 'Сохранение…' : uploads > 0 ? 'Загрузка изображений…' : 'Сохранить коллекцию'}</button>
        </div>
      </form>
    </div></main>
  )
}
