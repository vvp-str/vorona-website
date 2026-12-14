import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import '../../../shared/styles/admin.css'

export default function AdminSignIn() {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const response = await fetch('/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      })
      if (response.ok) await navigate('/admin')
      else if (response.status === 401) setError('Неверный логин или пароль')
      else if (response.status === 429) setError('Слишком много попыток входа. Попробуйте позже.')
      else setError('Не удалось войти. Попробуйте ещё раз.')
    } catch {
      setError('Не удалось связаться с сервером.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="admin-login">
      <form className="admin-login__form" onSubmit={submit}>
        <label>Логин<input value={login} onChange={(event) => setLogin(event.target.value)} autoComplete="username" required /></label>
        <label>Пароль<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
        {error && <p role="alert" className="admin-error">{error}</p>}
        <button type="submit" disabled={pending}>{pending ? 'Вход…' : 'Войти'}</button>
      </form>
    </main>
  )
}
