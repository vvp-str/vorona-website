import { Link } from 'react-router'
import '../../../../shared/styles/admin.css'

export default function WallpaperActions() {
  return (
    <main className="admin-shell"><div className="admin-shell__content">
      <Link to="/admin">← Назад</Link><h1>Обои</h1>
      <nav className="admin-actions" aria-label="Действия с коллекциями">
        <Link to="/admin/wallpapers/new">Создать</Link>
        <Link to="/admin/wallpapers/list">Редактировать</Link>
      </nav>
    </div></main>
  )
}
