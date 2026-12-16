import { Link } from 'react-router'
import ProductSearch from '../../features/product-search'
import { informationLinks, productLinks } from '../../shared/config/site'
import './home.css'

export default function HomePage() {
  return (
    <main className="public-page home-page">
      <h1 className="sr-only">Белая Ворона — материалы для интерьера и экстерьера</h1>
      <div className="public-container">
        <header className="home-introduction">
          <div className="home-brand"><Link to="/" className="home-brand__logo" aria-label="Белая Ворона — главная"><img src="/images/brand-catalog.png" alt="" width="840" height="124" /></Link><p>Материалы и товары для интерьера и экстерьера</p></div>
          <p className="home-welcome">Добро пожаловать в наш салон-магазин интерьерных решений! У нас вы найдёте всё для создания стильного и уютного пространства: обои, краски, декоративные покрытия, штукатурки, плинтусы, карнизы и многое другое. Мы поможем подобрать материалы, которые гармонично дополнят ваш интерьер и воплотят ваши идеи в жизнь.</p>
        </header>
        <section className="home-search" aria-label="Поиск и информация"><ProductSearch /><nav className="home-information" aria-label="Информация">{informationLinks.map((item) => <Link key={item.href} to={item.href}>{item.label}</Link>)}</nav></section>
        <nav className="home-categories" aria-label="Каталоги товаров">{productLinks.map((item) => <Link className={`home-category home-category--${item.code}`} key={item.code} to={item.href}><img src={item.image} alt="" /><span>{item.label}</span></Link>)}</nav>
        <div className="home-banner"><img src="/images/home/banner.png" alt="Интерьер с декоративными обоями и настольной лампой" /></div>
      </div>
    </main>
  )
}
