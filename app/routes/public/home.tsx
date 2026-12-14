import App from '../../pages/home/index'

export function meta() {
  return [{ title: 'ВОРОНА — сайт проекта' }, { name: 'description', content: 'Сайт проекта ВОРОНА' }]
}

export default function Home() {
  return <App />
}
