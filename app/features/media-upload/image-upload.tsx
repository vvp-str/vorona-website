import { useId, useRef, useState } from 'react'

type Props = {
  ids: string[]
  multiple?: boolean
  label: string
  disabled?: boolean
  onChange: (ids: string[]) => void
  onUploading: (delta: number) => void
}

export default function ImageUpload({ ids, multiple = false, label, disabled = false, onChange, onUploading }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const inFlight = useRef(false)
  const latest = useRef({ ids, onChange, onUploading })
  latest.current = { ids, onChange, onUploading }
  const slotId = useId()
  const errorId = `${slotId}-error`

  async function upload(files: FileList | File[]) {
    if (disabled || inFlight.current || !files.length) return
    const selected = Array.from(files).slice(0, multiple ? undefined : 1)
    inFlight.current = true
    setBusy(true)
    setError('')
    latest.current.onUploading(1)
    try {
      for (const file of selected) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
          throw new Error('Выберите PNG, JPEG или WebP размером до 10 МиБ.')
        }
        const response = await fetch('/admin/media', { method: 'POST', headers: { 'Content-Type': file.type }, body: file })
        if (!response.ok) throw new Error(response.status === 401 ? 'Сессия истекла. Войдите снова.' : 'Не удалось загрузить файл. Попробуйте ещё раз.')
        const image = await response.json() as { id: string }
        const current = latest.current
        current.onChange(multiple ? [...current.ids, image.id] : [image.id])
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить изображение.')
    } finally {
      inFlight.current = false
      setBusy(false)
      latest.current.onUploading(-1)
    }
  }

  function move(index: number, offset: number) {
    const next = [...ids]
    const target = index + offset
    if (target < 0 || target >= next.length) return
    const [image] = next.splice(index, 1)
    next.splice(target, 0, image)
    onChange(next)
  }

  return (
    <div className={`image-upload${multiple ? ' image-upload--multiple' : ''}`} aria-busy={busy}>
      <input ref={fileInput} className="visually-hidden" tabIndex={-1} aria-label={label} type="file" accept="image/png,image/jpeg,image/webp" multiple={multiple} disabled={disabled || busy}
        onChange={(event) => { if (event.target.files) void upload(event.target.files); event.target.value = '' }} />
      <div className="image-upload__slots">
        {ids.map((id, index) => (
          <div className="image-upload__image" key={id} draggable={multiple && !disabled && !busy}
            onDragStart={(event) => { event.stopPropagation(); event.dataTransfer.setData('application/x-vorona-interior', JSON.stringify({ slotId, index })) }}
            onDragOver={(event) => { if (multiple) event.preventDefault() }}
            onDrop={(event) => {
              if (event.dataTransfer.types.includes('application/x-vorona-product')) return
              event.preventDefault()
              event.stopPropagation()
              if (disabled || busy) return
              if (event.dataTransfer.files.length && !multiple) { void upload(event.dataTransfer.files); return }
              const raw = event.dataTransfer.getData('application/x-vorona-interior')
              if (!raw || !multiple) return
              try {
                const source = JSON.parse(raw) as { slotId: string; index: number }
                if (source.slotId !== slotId || source.index < 0 || source.index >= ids.length) return
                move(source.index, index - source.index)
              } catch { /* Ignore drops from other applications. */ }
            }}>
            <img src={`/admin/media/${id}`} alt={`${label} ${index + 1}`} draggable={false} />
            <div className="image-upload__actions">
              {!multiple && <button type="button" disabled={disabled || busy} onClick={() => fileInput.current?.click()}>Заменить</button>}
              <button type="button" disabled={disabled || busy} aria-label={`Удалить ${label.toLowerCase()} ${index + 1}`} onClick={() => onChange(ids.filter((_, position) => position !== index))}>Удалить</button>
              {multiple && <><button type="button" aria-label="Переместить изображение левее" disabled={disabled || busy || index === 0} onClick={() => move(index, -1)}>←</button><button type="button" aria-label="Переместить изображение правее" disabled={disabled || busy || index === ids.length - 1} onClick={() => move(index, 1)}>→</button></>}
            </div>
          </div>
        ))}
        {(multiple || !ids.length) && (
          <button type="button" className="image-upload__add" disabled={disabled || busy} aria-label={`Загрузить ${label.toLowerCase()}`} aria-describedby={error ? errorId : undefined}
            onClick={() => fileInput.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void upload(event.dataTransfer.files) }}>
            {busy ? <span>Загрузка…</span> : multiple ? <span className="image-upload__plus">+</span> : <span>Выбрать или перетащить изображение</span>}
          </button>
        )}
      </div>
      {busy && ids.length > 0 && <span className="image-upload__progress" role="status">Загрузка…</span>}
      {error && <p className="admin-error" role="alert" id={errorId}>{error}</p>}
    </div>
  )
}
