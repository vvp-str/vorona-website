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
  const [open, setOpen] = useState(!group.id)
  const title = `Рисунок ${index + 1}`
  const mainProduct = group.products.find((item) => item.key === group.mainKey)


  return (
    <details className="collection-group" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span className="collection-group-title">{title}</span>
        {mainProduct?.imageMediaId && <img className="collection-group__thumbnail" src={`/admin/media/${mainProduct.imageMediaId}?width=80`} alt="Главный артикул" />}
        <button className="button-text button-danger collection-group-delete" type="button" disabled={disabled}
          onClick={(event) => { event.preventDefault(); event.stopPropagation(); if (window.confirm('Удалить группу и её артикулы?')) onDelete() }}>Удалить группу</button>
      </summary>
      <div className="collection-group__body">
        <div className="product-grid" aria-label={`Артикулы — ${title}`}>
          {group.products.map((item, productIndex) => (
            <article className="product-tile" key={item.key}>
              <label className="product-tile__main" title="Главный артикул группы">
                <input type="radio" name={`main-${group.key}`} checked={group.mainKey === item.key} disabled={disabled}
                  aria-label={`Главный артикул: ${item.article || productIndex + 1}`}
                  onChange={() => onChange((current) => ({ ...current, mainKey: item.key }))} />
              </label>
              <ImageUpload label={`Изображение артикула ${item.article || productIndex + 1}`} ids={item.imageMediaId ? [item.imageMediaId] : []} disabled={disabled}
                onUploading={onUploading} onChange={(ids) => onChange((current) => { const products = current.products.map((product) => product.key === item.key ? { ...product, imageMediaId: ids[0] ?? '' } : product); if (ids[0] && !products.some((product) => !product.id && !product.article.trim() && !product.imageMediaId)) products.push(newProduct()); return { ...current, products, mainKey: current.mainKey || (ids[0] ? item.key : '') } })} />
              <div className="product-tile__footer">
                <input aria-label={`Номер артикула ${productIndex + 1} — ${title}`} placeholder="Артикул" maxLength={200} required disabled={disabled} value={item.article}
                  onChange={(event) => { const article = event.target.value; onChange((current) => ({ ...current, products: current.products.map((product) => product.key === item.key ? { ...product, article } : product) })) }} />
                {(item.id || item.article.trim() || item.imageMediaId) && <button className="button-text button-danger" type="button" disabled={disabled}
                  onClick={() => { if (window.confirm('Удалить артикул?')) onChange((current) => ({ ...current, products: current.products.filter((product) => product.key !== item.key), mainKey: current.mainKey === item.key ? '' : current.mainKey })) }}>Удалить</button>}
              </div>
            </article>
          ))}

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
              <option value="" hidden></option>
              {reference.attributes.filter((attribute) => attribute.kind === kind).map((attribute) => <option value={attribute.id} key={attribute.id}>{attribute.label}</option>)}
            </select></label>
          ))}
        </section>
      </div>
    </details>
  )
}
