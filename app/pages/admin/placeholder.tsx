import { Link, useLocation, useParams } from 'react-router'

export default function AdminPlaceholder() {
  const { pathname } = useLocation()
  const { type } = useParams()
  const titles: Record<string, string> = {
    '/admin': 'Выбор вида товаров',
    '/admin/wallpapers': 'Обои',
    '/admin/wallpapers/new': 'Создание коллекции',
    '/admin/wallpapers/list': 'Коллекции обоев',
  }
  const title = titles[pathname] ?? (type ? 'Раздел товаров' : 'Редактирование коллекции')
  const back = pathname === '/admin' ? null : pathname.startsWith('/admin/wallpapers/edit/')
    ? '/admin/wallpapers/list' : pathname === '/admin/wallpapers' || type
      ? '/admin' : '/admin/wallpapers'

  return (
    <main className="placeholder-container placeholder-container--admin">
      {back && <Link to={back}>← Назад</Link>}
      <h1>{title}</h1>
      <p>В разработке</p>
      {pathname === '/admin' && (
        <nav aria-label="Виды товаров">
          <Link to="/admin/wallpapers">Обои</Link>{' · '}
          <Link to="/admin/types/paints">Краски</Link>{' · '}
          <Link to="/admin/types/panels">Панели</Link>{' · '}
          <Link to="/admin/types/carpets">Ковры</Link>
        </nav>
      )}
      {pathname === '/admin/wallpapers' && (
        <nav aria-label="Действия с коллекциями">
          <Link to="/admin/wallpapers/new">Создать</Link>{' · '}
          <Link to="/admin/wallpapers/list">Редактировать</Link>
        </nav>
      )}
    </main>
  )
}
