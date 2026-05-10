import MovieCard from './MovieCard'
import type { MovieWithDetails } from '@/types'

interface MovieGridProps {
  movies: MovieWithDetails[]
}

export default function MovieGrid({ movies }: MovieGridProps) {
  if (movies.length === 0) {
    return <p className="text-gray-500 text-center py-16">Aucun film trouvé.</p>
  }
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
      {movies.map(m => <MovieCard key={m.id} movie={m} />)}
    </div>
  )
}
