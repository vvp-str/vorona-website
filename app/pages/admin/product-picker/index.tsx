import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import '../../../shared/styles/admin.css'

export default function ProductPicker() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  async function logout() {
    try {
      const response = await fetch('/admin/logout', { method: 'POST' })
      if (!response.ok) throw new Error('logout failed')
      await navigate('/admin/sign-in')
    } catch { setError('Не удалось выйти. Попробуйте ещё раз.') }
  }
  return (
    <main className="admin-shell"><div className="admin-shell__content">
      <div className="admin-header"><button className="admin-logout" onClick={logout}>Выйти</button></div>
      {error && <p role="alert" className="admin-error">{error}</p>}
      <nav className="admin-tiles" aria-label="Виды товаров">
        <Link to="/admin/wallpapers">Обои</Link>
        <Link to="/admin/types/paints">Краски</Link>
        <Link to="/admin/types/panels">Панели</Link>
        <Link to="/admin/types/carpets">Ковры</Link>
      </nav>
    </div></main>
  )
}
