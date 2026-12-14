export const informationLinks = [
  { label: 'Работы', href: '/works' },
  { label: 'Сотрудничество', href: '/cooperation' },
  { label: 'Мастера', href: '/masters' },
  { label: 'Контакты', href: '/contacts' },
]

export const productLinks = [
  { label: 'Панели', code: 'panels', href: '/catalog/panels', image: '/images/home/panels.png' },
  { label: 'Плинтуса', code: 'plinths', href: '/catalog/plinths', image: '/images/home/plinths.png' },
  { label: 'Панно', code: 'panno', href: '/catalog/wallpapers?q=Панно', image: '/images/home/panno.png' },
  { label: 'Краски', code: 'paints', href: '/catalog/paints', image: '/images/home/paints.png' },
  { label: 'Обои', code: 'wallpapers', href: '/catalog/wallpapers', image: '/images/home/wallpapers.png' },
  { label: 'Ковры', code: 'carpets', href: '/catalog/carpets', image: '/images/home/carpets.png' },
]

export const catalogLinks = ['panels', 'plinths', 'carpets', 'paints', 'wallpapers']
  .flatMap((code) => productLinks.filter((item) => item.code === code))
