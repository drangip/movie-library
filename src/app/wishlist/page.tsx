import { redirect } from 'next/navigation'
import NavBar from '@/components/NavBar'
import WishlistClient from './WishlistClient'
import { createClient } from '@/lib/supabase/server'
import { getMovieDetailsFallback, getDirector } from '@/lib/tmdb'
import type { MovieWithDetails } from '@/types'

export default async function WishlistPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: userMovies }, { count: libraryCount }] = await Promise.all([
    supabase
      .from('user_movies')
      .select('*')
      .eq('status', 'wishlist')
      .order('added_at', { ascending: false }),
    supabase
      .from('user_movies')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'library'),
  ])

  const movies: MovieWithDetails[] = await Promise.all(
    (userMovies ?? []).map(async um => {
      const tmdb = await getMovieDetailsFallback(um.tmdb_id)
      return { ...um, tmdb, director: getDirector(tmdb) }
    })
  )

  return (
    <>
      <NavBar />
      <WishlistClient movies={movies} libraryCount={libraryCount ?? 0} />
    </>
  )
}
