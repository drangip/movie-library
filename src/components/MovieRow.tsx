import Image from 'next/image'
import Link from 'next/link'
import { getPosterUrl } from '@/lib/tmdb'
import type { MovieWithDetails } from '@/types'

interface MovieRowProps {
  movie: MovieWithDetails
}

export default function MovieRow({ movie }: MovieRowProps) {
  const year = movie.tmdb.release_date?.slice(0, 4) ?? ''
  const genres = movie.tmdb.genres.map(g => g.name).join(', ')
  return (
    <Link
      href={`/movie/${movie.tmdb_id}`}
      className="flex items-center gap-4 bg-gray-900 rounded-lg p-3 hover:bg-gray-800 transition"
    >
      <Image
        src={getPosterUrl(movie.tmdb.poster_path, 'w342')}
        alt={movie.tmdb.title}
        width={36}
        height={54}
        className="rounded object-cover flex-shrink-0"
        unoptimized
      />
      <div className="flex-1 min-w-0">
        <p className="text-white font-medium truncate">{movie.tmdb.title}</p>
        <p className="text-gray-400 text-sm truncate">
          {year}{movie.director ? ` · ${movie.director}` : ''}{genres ? ` · ${genres}` : ''}
        </p>
      </div>
      <div className="flex-shrink-0 text-right">
        {movie.rating !== null && movie.rating > 0 ? (
          <span className="text-yellow-400 text-sm">
            {'★'.repeat(movie.rating)}{'☆'.repeat(5 - movie.rating)}
          </span>
        ) : (
          <span className="text-gray-600 text-sm">—</span>
        )}
      </div>
    </Link>
  )
}
