import { Link } from 'react-router'
import '../../../shared/styles/admin.css'

export default function FutureType() {
  return (
    <main className="admin-shell"><div className="admin-shell__content">
      <Link to="/admin">← Назад</Link>
      <h1>Раздел товаров</h1><p>В разработке</p>
    </div></main>
  )
}
