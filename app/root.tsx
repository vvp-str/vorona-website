import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router'
import './shared/styles/tokens.css'
import './shared/styles/base.css'
import './shared/styles/layout.css'
import './shared/styles/public.css'

export default function Root() {
  return (
    <html lang="ru" data-theme="light">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body><Outlet /><ScrollRestoration /><Scripts /></body>
    </html>
  )
}
