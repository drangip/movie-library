import Image from 'next/image'
import Link from 'next/link'
import { getPosterUrl } from '@/lib/tmdb'
import type { MovieWithDetails } from '@/types'

interface MovieCardProps {
  movie: MovieWithDetails
}

export default function MovieCard({ movie }: MovieCardProps) {
  const year = movie.tmdb.release_date?.slice(0, 4) ?? ''
  return (
    <Link href={`/movie/${movie.tmdb_id}`} className="group block">
      <div className="bg-gray-900 rounded-lg overflow-hidden hover:ring-2 hover:ring-red-600 transition">
        <div className="relative aspect-[2/3]">
          <Image
            src={getPosterUrl(movie.tmdb.poster_path)}
            alt={movie.tmdb.title}
            fill
            className="object-cover"
            unoptimized
          />
          {movie.rating !== null && movie.rating > 0 && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1">
              <span className="text-yellow-400 text-xs">
                {'★'.repeat(movie.rating)}{'☆'.repeat(5 - movie.rating)}
              </span>
            </div>
          )}
        </div>
        <div className="p-2">
          <p className="text-white text-xs font-medium truncate">{movie.tmdb.title}</p>
          <p className="text-gray-500 text-xs">{year}</p>
        </div>
      </div>
    </Link>
  )
}
