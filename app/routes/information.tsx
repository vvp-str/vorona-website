import { useLocation } from 'react-router'

const titles: Record<string, string> = {
  '/contacts': 'Контакты',
  '/masters': 'Наши мастера',
  '/cooperation': 'Сотрудничество',
  '/works': 'Работы',
}

export default function InformationPage() {
  const { pathname } = useLocation()
  return (
    <main className="placeholder-container">
      <h1>{titles[pathname] ?? 'Информация'}</h1>
      <p>Страница находится в разработке.</p>
      <a href="/">На главную</a>
    </main>
  )
}
