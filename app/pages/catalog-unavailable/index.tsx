import { Link, useParams } from 'react-router'
import Brand from '../../shared/ui/brand'
import { productLinks } from '../../shared/config/site'

export default function CatalogUnavailable() {
  const { type } = useParams()
  return <main className="public-page"><div className="public-container public-unavailable"><Brand /><h1>{productLinks.find((item) => item.code === type)?.label ?? 'Каталог'}</h1><p>Этот каталог находится в разработке.</p><Link className="public-button" to="/">На главную</Link></div></main>
}
