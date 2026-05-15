'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import StarRating from '@/components/StarRating'
import type { UserMovie, MovieStatus } from '@/types'

interface RatingActionsProps {
  userMovie: UserMovie
}

export default function RatingActions({ userMovie }: RatingActionsProps) {
  const router = useRouter()
  const [rating, setRating] = useState(userMovie.rating ?? 0)
  const [loading, setLoading] = useState(false)

  async function updateRating(newRating: number) {
    setRating(newRating)
    await fetch(`/api/movies/${userMovie.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: newRating === 0 ? null : newRating }),
    })
  }

  async function moveStatus(status: MovieStatus) {
    setLoading(true)
    await fetch(`/api/movies/${userMovie.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    router.push(status === 'library' ? '/library' : '/wishlist')
    router.refresh()
  }

  async function deleteMovie() {
    setLoading(true)
    await fetch(`/api/movies/${userMovie.id}`, { method: 'DELETE' })
    router.push(userMovie.status === 'library' ? '/library' : '/wishlist')
    router.refresh()
  }

  const targetStatus: MovieStatus = userMovie.status === 'library' ? 'wishlist' : 'library'
  const targetLabel = userMovie.status === 'library' ? 'Déplacer vers Souhaits' : 'Déplacer vers Bibliothèque'

  return (
    <div className="space-y-4">
      <div>
        <p className="text-gray-400 text-sm mb-2">Ma note</p>
        <StarRating value={rating} onChange={updateRating} />
      </div>
      <div className="flex gap-3">
        <button
          onClick={() => moveStatus(targetStatus)}
          disabled={loading}
          className="bg-gray-700 hover:bg-gray-600 text-white text-sm px-4 py-2 rounded-lg transition disabled:opacity-50"
        >
          ↔ {targetLabel}
        </button>
        <button
          onClick={deleteMovie}
          disabled={loading}
          className="bg-red-900 hover:bg-red-800 text-white text-sm px-4 py-2 rounded-lg transition disabled:opacity-50"
        >
          ✕ Supprimer
        </button>
      </div>
    </div>
  )
}
