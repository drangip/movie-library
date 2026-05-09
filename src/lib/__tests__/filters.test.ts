import { filterAndSort } from '../filters'
import type { MovieWithDetails } from '@/types'

const make = (title: string, year: string, genre: string, director: string): MovieWithDetails => ({
  id: title,
  user_id: 'u1',
  tmdb_id: 1,
  status: 'library',
  rating: null,
  added_at: '',
  director,
  tmdb: {
    id: 1,
    title,
    original_title: title,
    overview: '',
    poster_path: null,
    release_date: `${year}-01-01`,
    genres: [{ id: 1, name: genre }],
    runtime: null,
  },
})

const inception = make('Inception', '2010', 'Science-Fiction', 'Christopher Nolan')
const parrain = make('Le Parrain', '1972', 'Drame', 'Francis Ford Coppola')
const alien = make('Alien', '1979', 'Science-Fiction', 'Ridley Scott')

const movies = [inception, parrain, alien]

describe('filterAndSort', () => {
  it('returns all movies when no filters applied', () => {
    expect(filterAndSort(movies, '', '', 'title-asc')).toHaveLength(3)
  })

  it('filters by genre', () => {
    const result = filterAndSort(movies, 'Science-Fiction', '', 'title-asc')
    expect(result).toHaveLength(2)
    expect(result.map(m => m.tmdb.title)).toEqual(['Alien', 'Inception'])
  })

  it('filters by director', () => {
    const result = filterAndSort(movies, '', 'Christopher Nolan', 'title-asc')
    expect(result).toHaveLength(1)
    expect(result[0].tmdb.title).toBe('Inception')
  })

  it('sorts title A→Z', () => {
    const result = filterAndSort(movies, '', '', 'title-asc')
    expect(result.map(m => m.tmdb.title)).toEqual(['Alien', 'Inception', 'Le Parrain'])
  })

  it('sorts title Z→A', () => {
    const result = filterAndSort(movies, '', '', 'title-desc')
    expect(result.map(m => m.tmdb.title)).toEqual(['Le Parrain', 'Inception', 'Alien'])
  })

  it('sorts year ascending', () => {
    const result = filterAndSort(movies, '', '', 'year-asc')
    expect(result.map(m => m.tmdb.title)).toEqual(['Le Parrain', 'Alien', 'Inception'])
  })

  it('sorts year descending', () => {
    const result = filterAndSort(movies, '', '', 'year-desc')
    expect(result.map(m => m.tmdb.title)).toEqual(['Inception', 'Alien', 'Le Parrain'])
  })

  it('combines genre filter and sort', () => {
    const result = filterAndSort(movies, 'Science-Fiction', '', 'year-desc')
    expect(result.map(m => m.tmdb.title)).toEqual(['Inception', 'Alien'])
  })
})
