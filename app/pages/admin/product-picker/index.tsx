import { Link } from 'react-router'
import '../../../shared/styles/admin.css'

export default function ProductPicker() {
  return (
    <main className="admin-shell"><div className="admin-shell__content">
      <div className="admin-header admin-header--brand"><Link to="/" aria-label="Белая Ворона — главная"><img src="/images/brand-catalog.png" alt="" /></Link><Link to="/">Вернуться на главную</Link></div>
      <h1>Товарные виды</h1>
      <nav className="admin-tiles" aria-label="Виды товаров">
        <Link to="/admin/wallpapers">Обои</Link>
        <Link to="/admin/types/carpets">Ковры</Link>
        <Link to="/admin/types/paints">Краски</Link>
        <Link to="/admin/types/panels">Панели</Link>
        <Link to="/admin/types/mouldings">Лепнина</Link>
      </nav>
    </div></main>
  )
}
