'use client'

import Link from 'next/link'
import type { SortOption, MovieStatus } from '@/types'

interface FilterBarProps {
  activeStatus: MovieStatus
  counts: { library: number; wishlist: number }
  genres: string[]
  directors: string[]
  genre: string
  director: string
  sort: SortOption
  view: 'grid' | 'list'
  onGenreChange: (g: string) => void
  onDirectorChange: (d: string) => void
  onSortChange: (s: SortOption) => void
  onViewChange: (v: 'grid' | 'list') => void
}

export default function FilterBar({
  activeStatus,
  counts,
  genres,
  directors,
  genre,
  director,
  sort,
  view,
  onGenreChange,
  onDirectorChange,
  onSortChange,
  onViewChange,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href="/library"
        className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
          activeStatus === 'library'
            ? 'bg-red-600 text-white'
            : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
        }`}
      >
        Bibliothèque
        <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
          activeStatus === 'library' ? 'bg-red-500' : 'bg-gray-700 text-gray-400'
        }`}>
          {counts.library}
        </span>
      </Link>
      <Link
        href="/wishlist"
        className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
          activeStatus === 'wishlist'
            ? 'bg-red-600 text-white'
            : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
        }`}
      >
        Souhaits
        <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
          activeStatus === 'wishlist' ? 'bg-red-500' : 'bg-gray-700 text-gray-400'
        }`}>
          {counts.wishlist}
        </span>
      </Link>

      <div className="w-px h-5 bg-gray-700 mx-1" />

      <select
        value={genre}
        onChange={e => onGenreChange(e.target.value)}
        className="bg-gray-800 text-gray-300 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-red-600"
      >
        <option value="">Genre</option>
        {genres.map(g => <option key={g} value={g}>{g}</option>)}
      </select>

      <select
        value={director}
        onChange={e => onDirectorChange(e.target.value)}
        className="bg-gray-800 text-gray-300 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-red-600"
      >
        <option value="">Réalisateur</option>
        {directors.map(d => <option key={d} value={d}>{d}</option>)}
      </select>

      <select
        value={sort}
        onChange={e => onSortChange(e.target.value as SortOption)}
        className="bg-gray-800 text-gray-300 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-red-600"
      >
        <option value="title-asc">Titre A→Z</option>
        <option value="title-desc">Titre Z→A</option>
        <option value="year-desc">Année récente</option>
        <option value="year-asc">Année ancienne</option>
      </select>

      <div className="ml-auto">
        <button
          onClick={() => onViewChange(view === 'grid' ? 'list' : 'grid')}
          className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded-lg text-lg transition"
          title={view === 'grid' ? 'Passer en liste' : 'Passer en grille'}
        >
          {view === 'grid' ? '☰' : '⊞'}
        </button>
      </div>
    </div>
  )
}
