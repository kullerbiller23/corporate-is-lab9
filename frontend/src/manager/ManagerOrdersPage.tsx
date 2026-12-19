import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, toApiError, type Order, type OrderStatus } from '../api/client'
import { ordersQuery } from '../api/orders'
import Pagination from '../components/Pagination'
import { formatDate, formatPrice } from '../lib/format'
import { statusLabels, transitionLabels } from '../lib/statuses'
import ManagerActionDialog from './ManagerActionDialog'

const statuses = Object.keys(statusLabels) as OrderStatus[]

function isStatus(value: string | null): value is OrderStatus {
  return value !== null && (statuses as string[]).includes(value)
}

function OrderRow({ order }: { order: Order }) {
  const queryClient = useQueryClient()
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const [pendingStatus, setPendingStatus] = useState<OrderStatus | null>(null)
  const change = useMutation({
    mutationFn: async ({ status, comment }: { status: OrderStatus; comment: string }) => {
      const { data, error, response } = await api.POST('/api/orders/{id}/status/', {
        params: { path: { id: order.id } },
        body: { status, comment },
      })
      if (error) throw toApiError(response, error)
      return data
    },
    onSuccess: () => {
      closeDialog()
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })

  function closeDialog() {
    setPendingStatus(null)
    triggerRef.current?.focus()
  }

  return (
    <>
      <tr>
        <td>
          <Link to={`/orders/${order.id}`}>№{order.id}</Link>
        </td>
        <td>{formatDate(order.created_at)}</td>
        <td>{order.full_name}</td>
        <td>{formatPrice(order.total)}</td>
        <td>{order.status_display}</td>
        <td className="actions">
          {order.allowed_transitions.map((status) => (
            <button
              key={status}
              type="button"
              className={status === 'cancelled' ? 'secondary' : undefined}
              disabled={change.isPending}
              onClick={(event) => {
                triggerRef.current = event.currentTarget
                change.reset()
                setPendingStatus(status)
              }}
            >
              {transitionLabels[status]}
            </button>
          ))}
          {change.error && !pendingStatus && (
            <span className="error">{change.error.message}</span>
          )}
        </td>
      </tr>
      {pendingStatus && (
        <tr>
          <td colSpan={6}>
            <ManagerActionDialog
              order={order}
              status={pendingStatus}
              onClose={closeDialog}
              onConfirm={(comment) => change.mutate({ status: pendingStatus, comment })}
              isPending={change.isPending}
              error={change.error}
            />
          </td>
        </tr>
      )}
    </>
  )
}

export default function ManagerOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const statusParam = searchParams.get('status')
  const status = isStatus(statusParam) ? statusParam : undefined
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const { data, isPending, isError, error, isPlaceholderData } = useQuery(
    ordersQuery({ status, page }),
  )

  return (
    <section className="details">
      <h1>Заказы магазина</h1>
      <label>
        Статус{' '}
        <select
          value={status ?? ''}
          onChange={(e) => setSearchParams(e.target.value ? { status: e.target.value } : {})}
        >
          <option value="">Все</option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {statusLabels[value]}
            </option>
          ))}
        </select>
      </label>
      {isPending ? (
        <p className="muted">Загрузка…</p>
      ) : isError ? (
        <p className="error">{error.message}</p>
      ) : data.results.length === 0 ? (
        <p className="muted">Заказов нет.</p>
      ) : (
        <>
          <table className={isPlaceholderData ? 'table stale' : 'table'}>
            <tbody>
              {data.results.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </tbody>
          </table>
          <Pagination count={data.count} basePath="/manager/orders" />
        </>
      )}
    </section>
  )
}
