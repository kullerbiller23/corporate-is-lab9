import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { renderRoute } from '../test/render'
import Pagination from './Pagination'

test('пагинация заказов использует свой basePath и сохраняет фильтры', () => {
  renderRoute(<Pagination count={45} basePath="/orders" />, '/?status=new&page=2')

  expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('href', '/orders?status=new')
  expect(screen.getByRole('link', { name: '2' })).toHaveAttribute(
    'href',
    '/orders?status=new&page=2',
  )
  expect(screen.getByRole('link', { name: '2' })).toHaveAttribute('aria-current', 'page')
})
