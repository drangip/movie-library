import type { MovieWithDetails, SortOption } from '@/types'

export function filterAndSort(
  movies: MovieWithDetails[],
  genre: string,
  director: string,
  sort: SortOption
): MovieWithDetails[] {
  return movies
    .filter(m => !genre || m.tmdb.genres.some(g => g.name === genre))
    .filter(m => !director || m.director === director)
    .sort((a, b) => {
      switch (sort) {
        case 'title-asc':  return a.tmdb.title.localeCompare(b.tmdb.title, 'fr')
        case 'title-desc': return b.tmdb.title.localeCompare(a.tmdb.title, 'fr')
        case 'year-asc':   return a.tmdb.release_date.localeCompare(b.tmdb.release_date)
        case 'year-desc':  return b.tmdb.release_date.localeCompare(a.tmdb.release_date)
      }
    })
}
