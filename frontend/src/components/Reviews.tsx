import { useQuery } from '@tanstack/react-query'
import { reviewsQuery } from '../api/queries'
import ReviewForm from './ReviewForm'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' })

export default function Reviews({ slug }: { slug: string }) {
  const { data, isPending, isError } = useQuery(reviewsQuery(slug))

  return (
    <>
      <ReviewForm slug={slug} />
      {isPending ? (
        <p className="muted">Отзывы загружаются…</p>
      ) : isError ? (
        <p className="error">Не удалось загрузить отзывы</p>
      ) : data.length === 0 ? (
        <p className="muted">Отзывов пока нет.</p>
      ) : (
        <ul className="reviews">
          {data.map((review) => (
            <li key={review.id}>
              <b>{'★'.repeat(review.rating)}</b> {review.author},{' '}
              {dateFormat.format(new Date(review.created_at))}
              <p>{review.text}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
