import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderRoute } from '../test/render'
import { server } from '../test/server'
import OrdersPage from './OrdersPage'

test('кабинет читает номер страницы из адреса и показывает пагинацию', async () => {
  let requestedPage: string | null = null
  server.use(
    http.get('*/api/orders/', ({ request }) => {
      requestedPage = new URL(request.url).searchParams.get('page')
      return HttpResponse.json({
        count: 45,
        next: null,
        previous: null,
        results: [
          {
            id: 7,
            created_at: '2026-12-19T10:00:00Z',
            status_display: 'Новый',
            total: '1000.00',
          },
        ],
      })
    }),
  )

  renderRoute(<OrdersPage />, '/?page=2')

  expect(await screen.findByRole('link', { name: 'Заказ №7' })).toBeInTheDocument()
  expect(requestedPage).toBe('2')
  expect(screen.getByRole('link', { name: '2' })).toHaveAttribute('href', '/orders?page=2')
})
