import { NextRequest, NextResponse } from 'next/server'
import { getMovieDetailsFallback } from '@/lib/tmdb'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const numId = parseInt(id)
  if (isNaN(numId)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  try {
    const movie = await getMovieDetailsFallback(numId)
    return NextResponse.json(movie)
  } catch {
    return NextResponse.json({ error: 'Movie not found' }, { status: 404 })
  }
}
