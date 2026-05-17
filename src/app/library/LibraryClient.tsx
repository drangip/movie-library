'use client'

import { useState, useMemo } from 'react'
import SearchBar from '@/components/SearchBar'
import FilterBar from '@/components/FilterBar'
import MovieGrid from '@/components/MovieGrid'
import MovieList from '@/components/MovieList'
import { filterAndSort } from '@/lib/filters'
import type { MovieWithDetails, SortOption } from '@/types'

interface LibraryClientProps {
  movies: MovieWithDetails[]
  wishlistCount: number
}

export default function LibraryClient({ movies, wishlistCount }: LibraryClientProps) {
  const [genre, setGenre] = useState('')
  const [director, setDirector] = useState('')
  const [sort, setSort] = useState<SortOption>('title-asc')
  const [view, setView] = useState<'grid' | 'list'>('grid')

  const genres = useMemo(() => {
    const all = movies.flatMap(m => m.tmdb.genres.map(g => g.name))
    return [...new Set(all)].sort()
  }, [movies])

  const directors = useMemo(() => {
    const all = movies.map(m => m.director).filter(Boolean)
    return [...new Set(all)].sort()
  }, [movies])

  const filtered = useMemo(
    () => filterAndSort(movies, genre, director, sort),
    [movies, genre, director, sort]
  )

  const existingIds = movies.map(m => m.tmdb_id)

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      <SearchBar existingTmdbIds={existingIds} />
      <FilterBar
        activeStatus="library"
        counts={{ library: filtered.length, wishlist: wishlistCount }}
        genres={genres}
        directors={directors}
        genre={genre}
        director={director}
        sort={sort}
        view={view}
        onGenreChange={setGenre}
        onDirectorChange={setDirector}
        onSortChange={setSort}
        onViewChange={setView}
      />
      {view === 'grid' ? <MovieGrid movies={filtered} /> : <MovieList movies={filtered} />}
    </div>
  )
}
