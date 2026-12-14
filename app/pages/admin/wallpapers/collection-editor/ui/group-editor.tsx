import { useState } from 'react'
import ImageUpload from '../../../../../features/media-upload/image-upload'
import { newProduct, type Group, type Reference } from '../model'

const attributes = [
  ['patternId', 'pattern', 'Узор'],
  ['materialId', 'material', 'Материал'],
  ['waterResistanceId', 'water_resistance', 'Влагостойкость'],
] as const

type Props = {
  group: Group
  index: number
  reference: Reference
  disabled: boolean
  onChange: (change: (current: Group) => Group) => void
  onDelete: () => void
  onUploading: (delta: number) => void
}

export default function GroupEditor({ group, index, reference, disabled, onChange, onDelete, onUploading }: Props) {
  const [open, setOpen] = useState(true)
  const title = `${group.kind === 'wallpaper' ? 'Обои' : 'Панно'} · группа ${index + 1}`
  const mainArticle = group.products.find((item) => item.key === group.mainKey)?.article

  function moveProduct(source: number, target: number) {
    onChange((current) => {
      if (source < 0 || target < 0 || source >= current.products.length || target >= current.products.length) return current
      const products = [...current.products]
      const [item] = products.splice(source, 1)
      products.splice(target, 0, item)
      return { ...current, products }
    })
  }

  return (
    <details className="collection-group" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span className="collection-group-title">{title}{!open && mainArticle && <small>{mainArticle}</small>}</span>
        <span className="collection-group-count">Артикулов: {group.products.length}</span>
        <button className="button-text button-danger collection-group-delete" type="button" disabled={disabled}
          onClick={(event) => { event.preventDefault(); event.stopPropagation(); if (window.confirm('Удалить группу и её артикулы?')) onDelete() }}>Удалить группу</button>
      </summary>
      <div className="collection-group__body">
        <div className="product-grid" aria-label={`Артикулы — ${title}`}>
          {group.products.map((item, productIndex) => (
            <article className="product-tile" key={item.key}
              onDragOver={(event) => { if (event.dataTransfer.types.includes('application/x-vorona-product')) event.preventDefault() }}
              onDrop={(event) => {
                const raw = event.dataTransfer.getData('application/x-vorona-product')
                if (!raw || disabled) return
                event.preventDefault()
                try {
                  const source = JSON.parse(raw) as { groupKey: string; productIndex: number }
                  if (source.groupKey === group.key) moveProduct(source.productIndex, productIndex)
                } catch { /* Ignore drops from other applications. */ }
              }}>
              <label className="product-tile__main" title="Главный артикул группы">
                <input type="radio" name={`main-${group.key}`} checked={group.mainKey === item.key} disabled={disabled}
                  aria-label={`Главный артикул: ${item.article || productIndex + 1}`}
                  onChange={() => onChange((current) => ({ ...current, mainKey: item.key }))} />
              </label>
              <button type="button" className="product-tile__drag" title="Перетащите для изменения порядка. Alt + стрелка — с клавиатуры."
                aria-label={`Изменить порядок артикула ${item.article || productIndex + 1}`} draggable={!disabled} disabled={disabled}
                onDragStart={(event) => { event.dataTransfer.setData('application/x-vorona-product', JSON.stringify({ groupKey: group.key, productIndex })); event.dataTransfer.effectAllowed = 'move' }}
                onKeyDown={(event) => {
                  if (!event.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
                  event.preventDefault()
                  const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[event.key] ?? 0
                  moveProduct(productIndex, productIndex + offset)
                }}>↔</button>
              <ImageUpload label={`Изображение артикула ${item.article || productIndex + 1}`} ids={item.imageMediaId ? [item.imageMediaId] : []} disabled={disabled}
                onUploading={onUploading} onChange={(ids) => onChange((current) => ({ ...current, products: current.products.map((product) => product.key === item.key ? { ...product, imageMediaId: ids[0] ?? '' } : product) }))} />
              <div className="product-tile__footer">
                <input aria-label={`Номер артикула ${productIndex + 1} — ${title}`} placeholder="Номер артикула" maxLength={200} required disabled={disabled} value={item.article}
                  onChange={(event) => { const article = event.target.value; onChange((current) => ({ ...current, products: current.products.map((product) => product.key === item.key ? { ...product, article } : product) })) }} />
                <button className="button-text button-danger" type="button" disabled={disabled}
                  onClick={() => { if (window.confirm('Удалить артикул?')) onChange((current) => ({ ...current, products: current.products.filter((product) => product.key !== item.key), mainKey: current.mainKey === item.key ? '' : current.mainKey })) }}>Удалить артикул</button>
              </div>
            </article>
          ))}
          <button type="button" className="product-add-tile" aria-label={`Добавить артикул — ${title}`} disabled={disabled}
            onClick={() => onChange((current) => ({ ...current, products: [...current.products, newProduct()] }))}>+</button>
        </div>
        <section className="collection-interiors">
          <h3>Интерьерные изображения группы</h3>
          <ImageUpload multiple label={`Интерьерное изображение — ${title}`} ids={group.interiorMediaIds} disabled={disabled} onUploading={onUploading}
            onChange={(ids) => onChange((current) => ({ ...current, interiorMediaIds: ids }))} />
        </section>
        <section className="group-attributes">
          <h3>Характеристики группы</h3>
          <label>Описание<textarea maxLength={10000} disabled={disabled} value={group.description}
            onChange={(event) => { const description = event.target.value; onChange((current) => ({ ...current, description })) }} /></label>
          {attributes.map(([field, kind, label]) => (
            <label key={field}>{label}<select required disabled={disabled} value={group[field]}
              onChange={(event) => { const value = event.target.value; onChange((current) => ({ ...current, [field]: value })) }}>
              <option value="">Выберите значение</option>
              {reference.attributes.filter((attribute) => attribute.kind === kind).map((attribute) => <option value={attribute.id} key={attribute.id}>{attribute.label}</option>)}
            </select></label>
          ))}
        </section>
      </div>
    </details>
  )
}
