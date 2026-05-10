'use client'

interface StarRatingProps {
  value: number
  onChange: (rating: number) => void
  disabled?: boolean
}

export default function StarRating({ value, onChange, disabled = false }: StarRatingProps) {
  return (
    <div className="flex gap-0.5" aria-label="Note">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          data-filled={star <= value ? 'true' : 'false'}
          onClick={() => !disabled && onChange(star === value ? 0 : star)}
          className={`text-xl transition ${
            star <= value ? 'text-yellow-400' : 'text-gray-600'
          } ${disabled ? 'cursor-default' : 'hover:text-yellow-300 cursor-pointer'}`}
          aria-label={`${star} étoile${star > 1 ? 's' : ''}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}
