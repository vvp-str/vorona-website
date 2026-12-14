export function readOnlyAction() {
  return new Response('Разрешено только чтение', {
    status: 405,
    headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' },
  })
}
