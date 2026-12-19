import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Order, OrderStatus } from '../api/client'
import { formatPrice } from '../lib/format'
import { transitionLabels } from '../lib/statuses'

type Props = {
  order: Order
  status: OrderStatus
  onClose: () => void
  onConfirm: (comment: string) => void
  isPending: boolean
  error: Error | null
}

export default function ManagerActionDialog({
  order,
  status,
  onClose,
  onConfirm,
  isPending,
  error,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [comment, setComment] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onClose])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'cancelled' && !comment.trim()) {
      setLocalError('Для отмены заказа укажите причину.')
      return
    }
    onConfirm(comment.trim())
  }

  return (
    <div className="modal-backdrop">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-action-title"
      >
        <h2 id="manager-action-title">
          {transitionLabels[status]} заказ №{order.id}?
        </h2>
        <p className="muted">
          {order.full_name} · {formatPrice(order.total)}
        </p>
        <form className="form" onSubmit={submit} noValidate>
          <label>
            Комментарий
            <textarea
              ref={textareaRef}
              rows={3}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          {status === 'cancelled' && <p className="muted">Для отмены нужна причина.</p>}
          {(localError || error) && (
            <p className="error" role="alert">
              {localError ?? error?.message}
            </p>
          )}
          <div className="modal-actions">
            <button type="submit" disabled={isPending}>
              {isPending ? 'Сохраняем…' : 'Применить'}
            </button>
            <button type="button" className="secondary" onClick={onClose}>
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
