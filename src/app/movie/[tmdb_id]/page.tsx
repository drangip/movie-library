import { notFound, redirect } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import NavBar from '@/components/NavBar'
import RatingActions from './RatingActions'
import { createClient } from '@/lib/supabase/server'
import { getMovieDetailsFallback, getPosterUrl, getDirector } from '@/lib/tmdb'

interface Props {
  params: Promise<{ tmdb_id: string }>
}

export default async function MovieDetailPage({ params }: Props) {
  const { tmdb_id } = await params
  const tmdbId = parseInt(tmdb_id)
  if (isNaN(tmdbId)) notFound()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userMovie } = await supabase
    .from('user_movies')
    .select('*')
    .eq('tmdb_id', tmdbId)
    .eq('user_id', user.id)
    .single()

  if (!userMovie) notFound()

  const tmdb = await getMovieDetailsFallback(tmdbId)
  const director = getDirector(tmdb)
  const year = tmdb.release_date?.slice(0, 4) ?? ''
  const runtime = tmdb.runtime
    ? `${Math.floor(tmdb.runtime / 60)}h${(tmdb.runtime % 60).toString().padStart(2, '0')}`
    : null
  const genres = tmdb.genres.map(g => g.name).join(', ')
  const backHref = userMovie.status === 'library' ? '/library' : '/wishlist'

  return (
    <>
      <NavBar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link href={backHref} className="text-gray-400 hover:text-white text-sm mb-6 inline-block transition">
          ← Retour
        </Link>
        <div className="flex flex-col md:flex-row gap-8">
          <div className="flex-shrink-0">
            <Image
              src={getPosterUrl(tmdb.poster_path, 'w500')}
              alt={tmdb.title}
              width={240}
              height={360}
              className="rounded-xl object-cover shadow-2xl"
              unoptimized
            />
          </div>
          <div className="flex-1 space-y-4">
            <div>
              <h1 className="text-3xl font-bold text-white">{tmdb.title}</h1>
              {tmdb.original_title !== tmdb.title && (
                <p className="text-gray-400 text-sm mt-1">{tmdb.original_title}</p>
              )}
            </div>
            <p className="text-gray-400 text-sm">
              {[year, director, runtime].filter(Boolean).join(' · ')}
            </p>
            {genres && <p className="text-gray-500 text-sm">{genres}</p>}
            {tmdb.overview && (
              <p className="text-gray-300 text-sm leading-relaxed">{tmdb.overview}</p>
            )}
            <RatingActions userMovie={userMovie} />
          </div>
        </div>
      </div>
    </>
  )
}
