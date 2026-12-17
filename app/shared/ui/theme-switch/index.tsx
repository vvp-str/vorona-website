import { useEffect, useState } from 'react'
import './styles.css'
export default function ThemeSwitch() {
  const [light, setLight] = useState(false)
  useEffect(() => { setLight(document.documentElement.dataset.theme === 'light') }, [])
  function changeTheme() {
    const next = !light
    setLight(next)
    if (next) document.documentElement.dataset.theme = 'light'
    else delete document.documentElement.dataset.theme
    try { localStorage.setItem('vorona:theme', next ? 'light' : 'dark') } catch { /* Theme remains active for this page. */ }
  }
  return <button className="theme-switch" type="button" role="switch" aria-checked={light} onClick={changeTheme}>
    <span>Светлая тема</span><span className="theme-switch__track" aria-hidden="true"><span /></span>
  </button>
}
