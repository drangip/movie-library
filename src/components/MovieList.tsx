import MovieRow from './MovieRow'
import type { MovieWithDetails } from '@/types'

interface MovieListProps {
  movies: MovieWithDetails[]
}

export default function MovieList({ movies }: MovieListProps) {
  if (movies.length === 0) {
    return <p className="text-gray-500 text-center py-16">Aucun film trouvé.</p>
  }
  return (
    <div className="flex flex-col gap-2">
      {movies.map(m => <MovieRow key={m.id} movie={m} />)}
    </div>
  )
}
