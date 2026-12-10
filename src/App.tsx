function App() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="ВОРОНА — главная">
          ВОРОНА<span className="wordmark-dot">.</span>
        </a>
        <span className="header-note">Стартовый экран</span>
      </header>

      <section className="hero" id="home" aria-labelledby="hero-title">
        <p className="eyebrow"><span /> Новый проект</p>
        <h1 id="hero-title">Здесь начинается<br />сайт <span>ВОРОНА</span></h1>
        <p className="hero-copy">
          Основа уже готова. Следующий шаг — перенести сюда твой стартовый экран из Figma.
        </p>
        <a className="hero-link" href="mailto:hello@example.com">
          Связаться <span aria-hidden="true">↗</span>
        </a>
        <div className="hero-orbit orbit-one" aria-hidden="true" />
        <div className="hero-orbit orbit-two" aria-hidden="true" />
        <div className="hero-mark" aria-hidden="true">В</div>
      </section>

      <footer className="site-footer">
        <span>ВОРОНА © {new Date().getFullYear()}</span>
        <span>Сайт в разработке</span>
      </footer>
    </main>
  )
}

export default App
