import { redirect } from 'next/navigation'
import NavBar from '@/components/NavBar'
import LibraryClient from './LibraryClient'
import { createClient } from '@/lib/supabase/server'
import { getMovieDetailsFallback, getDirector } from '@/lib/tmdb'
import type { MovieWithDetails } from '@/types'

export default async function LibraryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: userMovies }, { count: wishlistCount }] = await Promise.all([
    supabase
      .from('user_movies')
      .select('*')
      .eq('status', 'library')
      .order('added_at', { ascending: false }),
    supabase
      .from('user_movies')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'wishlist'),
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
      <LibraryClient movies={movies} wishlistCount={wishlistCount ?? 0} />
    </>
  )
}
