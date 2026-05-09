import type { TMDBMovie, TMDBSearchResult } from '@/types'

const TMDB_BASE = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p'

export function getPosterUrl(
  path: string | null,
  size: 'w342' | 'w500' | 'original' = 'w342'
): string {
  if (!path) return '/placeholder-poster.png'
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}

export function getDirector(movie: TMDBMovie): string {
  return movie.credits?.crew.find(c => c.job === 'Director')?.name ?? ''
}

async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string> = {},
  lang = 'fr-FR'
): Promise<T> {
  const url = new URL(`${TMDB_BASE}${endpoint}`)
  url.searchParams.set('language', lang)
  for (const [key, val] of Object.entries(params)) {
    url.searchParams.set(key, val)
  }

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${process.env.TMDB_API_KEY}` },
    next: { revalidate: 3600 },
  })

  if (!res.ok) throw new Error(`TMDB error: ${res.status}`)
  return res.json()
}

export async function searchMovies(query: string): Promise<TMDBSearchResult[]> {
  const data = await tmdbFetch<{ results: TMDBSearchResult[] }>('/search/movie', { query })
  return data.results.slice(0, 10)
}

export async function getMovieDetails(id: number): Promise<TMDBMovie> {
  return tmdbFetch<TMDBMovie>(`/movie/${id}`, { append_to_response: 'credits' })
}

export async function getMovieDetailsFallback(id: number): Promise<TMDBMovie> {
  try {
    return await getMovieDetails(id)
  } catch {
    return tmdbFetch<TMDBMovie>(`/movie/${id}`, { append_to_response: 'credits' }, 'en-US')
  }
}
