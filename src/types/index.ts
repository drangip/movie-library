export type MovieStatus = 'library' | 'wishlist'
export type SortOption = 'title-asc' | 'title-desc' | 'year-asc' | 'year-desc'

export interface UserMovie {
  id: string
  user_id: string
  tmdb_id: number
  status: MovieStatus
  rating: number | null
  added_at: string
}

export interface TMDBGenre {
  id: number
  name: string
}

export interface TMDBMovie {
  id: number
  title: string
  original_title: string
  overview: string
  poster_path: string | null
  release_date: string
  genres: TMDBGenre[]
  runtime: number | null
  credits?: {
    crew: { job: string; name: string }[]
  }
}

export interface TMDBSearchResult {
  id: number
  title: string
  poster_path: string | null
  release_date: string
  genre_ids: number[]
}

export interface MovieWithDetails extends UserMovie {
  tmdb: TMDBMovie
  director: string
}
