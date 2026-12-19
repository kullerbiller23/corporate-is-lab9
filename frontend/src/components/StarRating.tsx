import { useRef, type KeyboardEvent } from 'react'

const STARS = [1, 2, 3, 4, 5] as const

export default function StarRating({
  value,
  onChange,
  disabled = false,
}: {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const activeIndex = value >= 1 ? value - 1 : 0

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, star: number) {
    let next: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = star === 5 ? 1 : star + 1
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = star === 1 ? 5 : star - 1
    if (event.key === 'Home') next = 1
    if (event.key === 'End') next = 5
    if (next === null || disabled) return
    event.preventDefault()
    onChange(next)
    refs.current[next - 1]?.focus()
  }

  return (
    <div className="stars" role="radiogroup" aria-label="Оценка">
      {STARS.map((star) => (
        <button
          key={star}
          ref={(element) => {
            refs.current[star - 1] = element
          }}
          type="button"
          role="radio"
          aria-label={`${star} из 5`}
          aria-checked={value === star}
          tabIndex={star - 1 === activeIndex ? 0 : -1}
          disabled={disabled}
          className={star <= value ? 'star active' : 'star'}
          onClick={() => onChange(star)}
          onKeyDown={(event) => handleKeyDown(event, star)}
        >
          {star <= value ? '★' : '☆'}
        </button>
      ))}
    </div>
  )
}
