import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import type { Order } from '../api/client'
import ManagerActionDialog from './ManagerActionDialog'

const order: Order = {
  id: 12,
  status: 'new',
  status_display: 'Новый',
  full_name: 'Анна Смирнова',
  phone: '+79130000000',
  email: 'anna@example.com',
  delivery_method: 'pickup',
  address: '',
  comment: '',
  promo_code: null,
  subtotal: '1000.00',
  discount: '0.00',
  delivery_cost: '0.00',
  total: '1000.00',
  items: [],
  history: [],
  created_at: '2026-12-19T10:00:00Z',
  allowed_transitions: ['confirmed', 'cancelled'],
  can_cancel: false,
}

test('модальное окно получает фокус и закрывается Escape', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  render(
    <ManagerActionDialog
      order={order}
      status="confirmed"
      onClose={onClose}
      onConfirm={vi.fn()}
      isPending={false}
      error={null}
    />,
  )

  expect(screen.getByRole('dialog')).toBeInTheDocument()
  expect(screen.getByLabelText('Комментарий')).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalledOnce()
})

test('для отмены комментарий обязателен', async () => {
  const user = userEvent.setup()
  const onConfirm = vi.fn()
  render(
    <ManagerActionDialog
      order={order}
      status="cancelled"
      onClose={vi.fn()}
      onConfirm={onConfirm}
      isPending={false}
      error={null}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Применить' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Для отмены заказа укажите причину.')
  expect(onConfirm).not.toHaveBeenCalled()

  await user.type(screen.getByLabelText('Комментарий'), '  Нет товара  ')
  await user.click(screen.getByRole('button', { name: 'Применить' }))
  expect(onConfirm).toHaveBeenCalledWith('Нет товара')
})
