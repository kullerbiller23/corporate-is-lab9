import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, test } from 'vitest'
import { tokens } from '../auth/tokens'
import { renderRoute } from '../test/render'
import { server } from '../test/server'
import ReviewForm from './ReviewForm'

const me = {
  id: 1,
  username: 'buyer',
  email: 'buyer@example.com',
  first_name: '',
  last_name: '',
  is_manager: false,
}

beforeEach(() => {
  localStorage.clear()
  tokens.save({ access: 'test-token', refresh: 'test-refresh' })
})

function handlerMe() {
  return http.get('*/api/auth/me/', () => HttpResponse.json(me))
}

test('вошедший покупатель выбирает оценку с клавиатуры и отправляет отзыв', async () => {
  const user = userEvent.setup()
  let posted: unknown = null
  server.use(
    handlerMe(),
    http.post('*/api/catalog/products/bk-001/reviews/', async ({ request }) => {
      posted = await request.json()
      return HttpResponse.json(
        {
          id: 10,
          author: 'buyer',
          rating: 5,
          text: 'Отличный учебник',
          created_at: '2026-12-19T10:00:00Z',
        },
        { status: 201 },
      )
    }),
  )
  renderRoute(<ReviewForm slug="bk-001" />)

  expect(await screen.findByRole('heading', { name: 'Оставить отзыв' })).toBeInTheDocument()
  const firstStar = screen.getByRole('radio', { name: '1 из 5' })
  firstStar.focus()
  await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
  expect(screen.getByRole('radio', { name: '5 из 5' })).toHaveAttribute('aria-checked', 'true')
  expect(screen.getByRole('radio', { name: '5 из 5' })).toHaveFocus()

  await user.type(screen.getByLabelText('Текст отзыва'), 'Отличный учебник')
  await user.click(screen.getByRole('button', { name: 'Отправить отзыв' }))

  await waitFor(() => expect(posted).toEqual({ rating: 5, text: 'Отличный учебник' }))
  expect(await screen.findByText('Спасибо за отзыв!')).toBeInTheDocument()
})

test('ответ 400 списком показывается над формой', async () => {
  const user = userEvent.setup()
  server.use(
    handlerMe(),
    http.post('*/api/catalog/products/bk-001/reviews/', () =>
      HttpResponse.json(['Вы уже оставили отзыв на этот товар.'], { status: 400 }),
    ),
  )
  renderRoute(<ReviewForm slug="bk-001" />)

  await user.click(await screen.findByRole('radio', { name: '5 из 5' }))
  await user.type(screen.getByLabelText('Текст отзыва'), 'Повторный отзыв')
  await user.click(screen.getByRole('button', { name: 'Отправить отзыв' }))

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('Вы уже оставили отзыв на этот товар.')
  expect(alert.nextElementSibling).toContainElement(
    screen.getByRole('heading', { name: 'Оставить отзыв' }),
  )
})
