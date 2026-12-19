import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { api, toApiError } from '../api/client'
import { productQuery, reviewsQuery } from '../api/queries'
import { meQuery } from '../auth/session'
import { applyServerErrors } from '../lib/serverErrors'
import StarRating from './StarRating'

const schema = z.object({
  rating: z.number().int().min(1, 'Поставьте оценку от 1 до 5').max(5),
  text: z.string().trim().min(1, 'Напишите текст отзыва'),
})
type ReviewFormValues = z.infer<typeof schema>

export default function ReviewForm({ slug }: { slug: string }) {
  const { data: me } = useQuery(meQuery())
  const queryClient = useQueryClient()
  const [sent, setSent] = useState(false)
  const {
    control,
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { rating: 0, text: '' },
  })

  if (!me) return null

  async function onSubmit(values: ReviewFormValues) {
    setSent(false)
    const { error, response } = await api.POST('/api/catalog/products/{slug}/reviews/', {
      params: { path: { slug } },
      body: values,
    })
    if (error) {
      applyServerErrors(toApiError(response, error), setError, ['rating', 'text'])
      return
    }
    reset({ rating: 0, text: '' })
    setSent(true)
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: reviewsQuery(slug).queryKey }),
      queryClient.invalidateQueries({ queryKey: productQuery(slug).queryKey }),
    ])
  }

  return (
    <>
      {errors.root && (
        <p className="error" role="alert">
          {errors.root.message}
        </p>
      )}
      <form className="form review-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <h3>Оставить отзыв</h3>
        {sent && (
          <p className="success" role="status">
            Спасибо за отзыв!
          </p>
        )}
        <Controller
          control={control}
          name="rating"
          render={({ field }) => (
            <StarRating
              value={field.value}
              onChange={field.onChange}
              disabled={isSubmitting}
            />
          )}
        />
        {errors.rating && <p className="error">{errors.rating.message}</p>}
        <label>
          Текст отзыва
          <textarea rows={3} {...register('text')} />
        </label>
        {errors.text && <p className="error">{errors.text.message}</p>}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Отправка…' : 'Отправить отзыв'}
        </button>
      </form>
    </>
  )
}
