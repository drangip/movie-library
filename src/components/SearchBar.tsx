'use client'

import { useState, useRef, useCallback } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { getPosterUrl } from '@/lib/tmdb'
import type { TMDBSearchResult, MovieStatus } from '@/types'

interface SearchBarProps {
  existingTmdbIds: number[]
}

export default function SearchBar({ existingTmdbIds }: SearchBarProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<TMDBSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState<number | null>(null)
  const [addError, setAddError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const search = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (q.trim().length < 2) { setResults([]); setOpen(false); return }
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      setResults(data.results ?? [])
      setOpen(true)
      setLoading(false)
    }, 300)
  }, [])

  async function addMovie(tmdbId: number, status: MovieStatus) {
    setAdding(tmdbId)
    setAddError(null)
    const res = await fetch('/api/movies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tmdb_id: tmdbId, status }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setAddError(data.error ?? `Erreur ${res.status}`)
      setAdding(null)
      return
    }
    setAdding(null)
    setQuery('')
    setOpen(false)
    router.refresh()
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
          <input
            type="text"
            value={query}
            onChange={e => { setQuery(e.target.value); search(e.target.value) }}
            onFocus={() => results.length > 0 && setOpen(true)}
            placeholder="Rechercher un film à ajouter..."
            className="w-full bg-gray-800 text-white rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-600 placeholder-gray-500"
          />
          {loading && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm animate-pulse">...</span>
          )}
        </div>
      </div>

      {addError && (
        <p className="text-red-400 text-xs mt-1 px-1">{addError}</p>
      )}

      {open && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-gray-900 border border-gray-700 rounded-xl shadow-xl z-50 max-h-96 overflow-y-auto">
          {results.map(movie => {
            const already = existingTmdbIds.includes(movie.id)
            const year = movie.release_date?.slice(0, 4) ?? ''
            return (
              <div key={movie.id} className="flex items-center gap-3 p-3 hover:bg-gray-800 transition">
                <Image
                  src={getPosterUrl(movie.poster_path, 'w342')}
                  alt={movie.title}
                  width={32}
                  height={48}
                  className="rounded object-cover flex-shrink-0"
                  unoptimized
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{movie.title}</p>
                  <p className="text-gray-400 text-xs">{year}</p>
                </div>
                {already ? (
                  <span className="text-gray-500 text-xs">Déjà ajouté</span>
                ) : (
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => addMovie(movie.id, 'library')}
                      disabled={adding === movie.id}
                      className="bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1 rounded transition disabled:opacity-50"
                    >
                      + Bibliothèque
                    </button>
                    <button
                      onClick={() => addMovie(movie.id, 'wishlist')}
                      disabled={adding === movie.id}
                      className="bg-gray-700 hover:bg-gray-600 text-white text-xs px-2 py-1 rounded transition disabled:opacity-50"
                    >
                      ♡ Souhaits
                    </button>
                  </div>
                )}
              </div>
            )
          })}
          <button
            onClick={() => setOpen(false)}
            className="w-full text-gray-500 text-xs py-2 hover:text-gray-300 transition"
          >
            Fermer
          </button>
        </div>
      )}
    </div>
  )
}
