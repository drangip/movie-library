import { getPosterUrl, searchMovies, getMovieDetails, getDirector } from '../tmdb'
import type { TMDBMovie } from '@/types'

global.fetch = jest.fn()

const mockFetch = (body: unknown, ok = true) => {
  ;(fetch as jest.Mock).mockResolvedValueOnce({
    ok,
    status: ok ? 200 : 401,
    json: async () => body,
  })
}

beforeEach(() => jest.clearAllMocks())

describe('getPosterUrl', () => {
  it('returns placeholder for null path', () => {
    expect(getPosterUrl(null)).toBe('/placeholder-poster.png')
  })

  it('builds w342 URL by default', () => {
    expect(getPosterUrl('/abc.jpg')).toBe('https://image.tmdb.org/t/p/w342/abc.jpg')
  })

  it('accepts custom size', () => {
    expect(getPosterUrl('/abc.jpg', 'w500')).toBe('https://image.tmdb.org/t/p/w500/abc.jpg')
  })
})

describe('searchMovies', () => {
  it('returns up to 10 results', async () => {
    const results = Array.from({ length: 15 }, (_, i) => ({
      id: i, title: `Movie ${i}`, poster_path: null, release_date: '2020-01-01', genre_ids: [],
    }))
    mockFetch({ results })
    const out = await searchMovies('test')
    expect(out).toHaveLength(10)
  })

  it('throws on TMDB API error', async () => {
    mockFetch({}, false)
    await expect(searchMovies('test')).rejects.toThrow('TMDB error: 401')
  })
})

describe('getMovieDetails', () => {
  it('returns movie with credits', async () => {
    const movie: TMDBMovie = {
      id: 27205,
      title: 'Inception',
      original_title: 'Inception',
      overview: 'A thief...',
      poster_path: '/poster.jpg',
      release_date: '2010-07-16',
      genres: [{ id: 878, name: 'Science-Fiction' }],
      runtime: 148,
      credits: { crew: [{ job: 'Director', name: 'Christopher Nolan' }] },
    }
    mockFetch(movie)
    const result = await getMovieDetails(27205)
    expect(result.title).toBe('Inception')
    expect(result.credits?.crew[0].name).toBe('Christopher Nolan')
  })
})

describe('getDirector', () => {
  it('extracts director from crew', () => {
    const movie = {
      credits: {
        crew: [
          { job: 'Producer', name: 'Emma Thomas' },
          { job: 'Director', name: 'Christopher Nolan' },
        ],
      },
    } as TMDBMovie
    expect(getDirector(movie)).toBe('Christopher Nolan')
  })

  it('returns empty string when no director found', () => {
    expect(getDirector({ credits: { crew: [] } } as unknown as TMDBMovie)).toBe('')
  })

  it('returns empty string when credits missing', () => {
    expect(getDirector({} as TMDBMovie)).toBe('')
  })
})
