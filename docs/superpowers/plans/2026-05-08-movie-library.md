# Ma Cinéthèque — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal movie library web app with TMDB search, Supabase auth + storage, star ratings, and filterable grid/list views.

**Architecture:** Next.js App Router with Server Components for data fetching (Supabase + TMDB enrichment done server-side), Client Components for interactivity (filters, view toggle, ratings, search). Supabase stores only `tmdb_id` + `rating` + `status` per user. Movie metadata is fetched from TMDB at render time and cached by Next.js fetch caching (1 hour TTL).

**Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase (`@supabase/ssr`), TMDB API (Bearer token), Jest + React Testing Library

---

## File Map

```
src/
├── app/
│   ├── layout.tsx                    # Root layout (font, global CSS)
│   ├── page.tsx                      # Redirect → /library
│   ├── login/page.tsx                # Login form
│   ├── register/page.tsx             # Register form
│   ├── library/
│   │   ├── page.tsx                  # Server: fetch Supabase + enrich with TMDB
│   │   └── LibraryClient.tsx         # Client: filter, sort, view toggle
│   ├── wishlist/
│   │   ├── page.tsx                  # Server: same pattern, status=wishlist
│   │   └── WishlistClient.tsx        # Client: same as LibraryClient
│   └── movie/[tmdb_id]/
│       └── page.tsx                  # Server: movie detail
│   └── api/
│       ├── tmdb/search/route.ts      # GET ?q=... → TMDB search proxy
│       ├── tmdb/movie/[id]/route.ts  # GET → TMDB movie detail proxy
│       └── movies/
│           ├── route.ts              # POST {tmdb_id, status} → add to collection
│           └── [id]/route.ts         # PATCH {rating?,status?}, DELETE
├── components/
│   ├── NavBar.tsx
│   ├── StarRating.tsx
│   ├── SearchBar.tsx                 # Input + results dropdown
│   ├── FilterBar.tsx                 # Tabs + filters + view toggle
│   ├── MovieCard.tsx                 # Grid card
│   ├── MovieRow.tsx                  # List row
│   ├── MovieGrid.tsx                 # Grid layout wrapper
│   └── MovieList.tsx                 # List layout wrapper
├── lib/
│   ├── supabase/
│   │   ├── client.ts                 # Browser Supabase client
│   │   └── server.ts                 # Server Supabase client (async cookies)
│   ├── tmdb.ts                       # TMDB fetch functions
│   └── filters.ts                    # Pure filter+sort logic (testable)
└── types/index.ts                    # Shared TypeScript types
middleware.ts                         # Auth protection + session refresh
supabase/migrations/001_initial.sql   # Schema + RLS
.env.local.example
jest.config.ts
jest.setup.ts
src/lib/__tests__/tmdb.test.ts
src/lib/__tests__/filters.test.ts
src/components/__tests__/StarRating.test.tsx
```

---

## Task 1: Project Initialization

**Files:**
- Create: `package.json` and all scaffold files via `create-next-app`
- Create: `jest.config.ts`, `jest.setup.ts`

- [ ] **Step 1: Scaffold the Next.js project**

```bash
npx create-next-app@latest . \
  --typescript \
  --tailwind \
  --app \
  --src-dir \
  --import-alias "@/*" \
  --no-eslint
```

When prompted for "Would you like to use Turbopack?", choose **No**.

- [ ] **Step 2: Install dependencies**

```bash
npm install @supabase/supabase-js @supabase/ssr
npm install -D jest @testing-library/react @testing-library/jest-dom @testing-library/user-event jest-environment-jsdom @types/jest
```

- [ ] **Step 3: Create `jest.config.ts`**

```typescript
import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterFramework: ['<rootDir>/jest.setup.ts'],
}

export default createJestConfig(config)
```

- [ ] **Step 4: Create `jest.setup.ts`**

```typescript
import '@testing-library/jest-dom'
```

- [ ] **Step 5: Add test script to `package.json`**

In `package.json`, add inside `"scripts"`:
```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 6: Verify tests run**

```bash
npm test -- --passWithNoTests
```

Expected: passes with 0 test suites.

- [ ] **Step 7: Commit**

```bash
git init
git add .
git commit -m "feat: scaffold Next.js project with Supabase and Jest"
```

---

## Task 2: TypeScript Types & Filter Utility

**Files:**
- Create: `src/types/index.ts`
- Create: `src/lib/filters.ts`
- Create: `src/lib/__tests__/filters.test.ts`

- [ ] **Step 1: Write the failing filter tests**

Create `src/lib/__tests__/filters.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests — expect failure**

```bash
npm test filters
```

Expected: FAIL — `Cannot find module '../filters'`

- [ ] **Step 3: Create `src/types/index.ts`**

```typescript
export type MovieStatus = 'library' | 'wishlist'
export type SortOption = 'title-asc' | 'title-desc' | 'year-asc' | 'year-desc'

export interface UserMovie {
  id: string
  user_id: string
  tmdb_id: number
  status: MovieStatus
  rating: number | null
  added_at: string
}

export interface TMDBGenre {
  id: number
  name: string
}

export interface TMDBMovie {
  id: number
  title: string
  original_title: string
  overview: string
  poster_path: string | null
  release_date: string
  genres: TMDBGenre[]
  runtime: number | null
  credits?: {
    crew: { job: string; name: string }[]
  }
}

export interface TMDBSearchResult {
  id: number
  title: string
  poster_path: string | null
  release_date: string
  genre_ids: number[]
}

export interface MovieWithDetails extends UserMovie {
  tmdb: TMDBMovie
  director: string
}
```

- [ ] **Step 4: Create `src/lib/filters.ts`**

```typescript
import type { MovieWithDetails, SortOption } from '@/types'

export function filterAndSort(
  movies: MovieWithDetails[],
  genre: string,
  director: string,
  sort: SortOption
): MovieWithDetails[] {
  return movies
    .filter(m => !genre || m.tmdb.genres.some(g => g.name === genre))
    .filter(m => !director || m.director === director)
    .sort((a, b) => {
      switch (sort) {
        case 'title-asc':  return a.tmdb.title.localeCompare(b.tmdb.title, 'fr')
        case 'title-desc': return b.tmdb.title.localeCompare(a.tmdb.title, 'fr')
        case 'year-asc':   return a.tmdb.release_date.localeCompare(b.tmdb.release_date)
        case 'year-desc':  return b.tmdb.release_date.localeCompare(a.tmdb.release_date)
      }
    })
}
```

- [ ] **Step 5: Run tests — expect pass**

```bash
npm test filters
```

Expected: PASS — 8 tests

- [ ] **Step 6: Commit**

```bash
git add src/types/index.ts src/lib/filters.ts src/lib/__tests__/filters.test.ts
git commit -m "feat: add TypeScript types and filter utility with tests"
```

---

## Task 3: Database Schema

**Files:**
- Create: `supabase/migrations/001_initial.sql`
- Create: `.env.local.example`

- [ ] **Step 1: Create `.env.local.example`**

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
TMDB_API_KEY=your-tmdb-bearer-token
```

Copy to `.env.local` and fill in your actual values from:
- Supabase: Settings → API
- TMDB: [https://www.themoviedb.org/settings/api](https://www.themoviedb.org/settings/api) — use the **API Read Access Token** (Bearer)

- [ ] **Step 2: Create `supabase/migrations/001_initial.sql`**

```sql
create type movie_status as enum ('library', 'wishlist');

create table user_movies (
  id        uuid        primary key default gen_random_uuid(),
  user_id   uuid        references auth.users(id) on delete cascade not null,
  tmdb_id   integer     not null,
  status    movie_status not null,
  rating    integer     check (rating >= 0 and rating <= 5),
  added_at  timestamptz default now() not null,
  unique (user_id, tmdb_id)
);

alter table user_movies enable row level security;

create policy "Users manage their own movies"
  on user_movies for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

- [ ] **Step 3: Run the migration in Supabase**

In the Supabase dashboard → SQL Editor → paste the migration and click Run.

Expected: "Success. No rows returned."

Verify in Table Editor: `user_movies` table exists with the correct columns.

- [ ] **Step 4: Commit**

```bash
git add supabase/ .env.local.example
git commit -m "feat: add database schema with RLS"
```

---

## Task 4: Supabase Clients & Auth Middleware

**Files:**
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `middleware.ts`

- [ ] **Step 1: Create `src/lib/supabase/client.ts`**

```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

- [ ] **Step 2: Create `src/lib/supabase/server.ts`**

```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
```

- [ ] **Step 3: Create `middleware.ts`**

```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl
  const isPublic = pathname.startsWith('/login') || pathname.startsWith('/register')

  if (!user && !isPublic) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user && isPublic) {
    return NextResponse.redirect(new URL('/library', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
}
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/supabase/ middleware.ts
git commit -m "feat: add Supabase clients and auth middleware"
```

---

## Task 5: TMDB Client

**Files:**
- Create: `src/lib/tmdb.ts`
- Create: `src/lib/__tests__/tmdb.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/lib/__tests__/tmdb.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests — expect failure**

```bash
npm test tmdb
```

Expected: FAIL — `Cannot find module '../tmdb'`

- [ ] **Step 3: Create `src/lib/tmdb.ts`**

```typescript
import type { TMDBMovie, TMDBSearchResult } from '@/types'

const TMDB_BASE = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p'

export function getPosterUrl(
  path: string | null,
  size: 'w342' | 'w500' | 'original' = 'w342'
): string {
  if (!path) return '/placeholder-poster.png'
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}

export function getDirector(movie: TMDBMovie): string {
  return movie.credits?.crew.find(c => c.job === 'Director')?.name ?? ''
}

async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string> = {},
  lang = 'fr-FR'
): Promise<T> {
  const url = new URL(`${TMDB_BASE}${endpoint}`)
  url.searchParams.set('language', lang)
  for (const [key, val] of Object.entries(params)) {
    url.searchParams.set(key, val)
  }

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${process.env.TMDB_API_KEY}` },
    next: { revalidate: 3600 },
  })

  if (!res.ok) throw new Error(`TMDB error: ${res.status}`)
  return res.json()
}

export async function searchMovies(query: string): Promise<TMDBSearchResult[]> {
  const data = await tmdbFetch<{ results: TMDBSearchResult[] }>('/search/movie', { query })
  return data.results.slice(0, 10)
}

export async function getMovieDetails(id: number): Promise<TMDBMovie> {
  return tmdbFetch<TMDBMovie>(`/movie/${id}`, { append_to_response: 'credits' })
}

export async function getMovieDetailsFallback(id: number): Promise<TMDBMovie> {
  try {
    return await getMovieDetails(id)
  } catch {
    return tmdbFetch<TMDBMovie>(`/movie/${id}`, { append_to_response: 'credits' }, 'en-US')
  }
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
npm test tmdb
```

Expected: PASS — 8 tests

- [ ] **Step 5: Commit**

```bash
git add src/lib/tmdb.ts src/lib/__tests__/tmdb.test.ts
git commit -m "feat: add TMDB client with tests"
```

---

## Task 6: API Routes

**Files:**
- Create: `src/app/api/tmdb/search/route.ts`
- Create: `src/app/api/tmdb/movie/[id]/route.ts`
- Create: `src/app/api/movies/route.ts`
- Create: `src/app/api/movies/[id]/route.ts`

- [ ] **Step 1: Create `src/app/api/tmdb/search/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { searchMovies } from '@/lib/tmdb'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')
  if (!q || q.trim().length < 2) {
    return NextResponse.json({ results: [] })
  }
  try {
    const results = await searchMovies(q.trim())
    return NextResponse.json({ results })
  } catch {
    return NextResponse.json({ error: 'TMDB unavailable' }, { status: 502 })
  }
}
```

- [ ] **Step 2: Create `src/app/api/tmdb/movie/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getMovieDetailsFallback } from '@/lib/tmdb'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id)
  if (isNaN(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  try {
    const movie = await getMovieDetailsFallback(id)
    return NextResponse.json(movie)
  } catch {
    return NextResponse.json({ error: 'Movie not found' }, { status: 404 })
  }
}
```

- [ ] **Step 3: Create `src/app/api/movies/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { MovieStatus } from '@/types'

export async function GET() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('user_movies').select('*')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json() as { tmdb_id: number; status: MovieStatus }
  if (!body.tmdb_id || !body.status) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('user_movies')
    .insert({ user_id: user.id, tmdb_id: body.tmdb_id, status: body.status })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json(data, { status: 201 })
}
```

- [ ] **Step 4: Create `src/app/api/movies/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { MovieStatus } from '@/types'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()
  const body = await request.json() as { rating?: number | null; status?: MovieStatus }

  const { data, error } = await supabase
    .from('user_movies')
    .update(body)
    .eq('id', params.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json(data)
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()
  const { error } = await supabase.from('user_movies').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return new NextResponse(null, { status: 204 })
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/api/
git commit -m "feat: add TMDB proxy and movies CRUD API routes"
```

---

## Task 7: Authentication Pages

**Files:**
- Create: `src/app/login/page.tsx`
- Create: `src/app/register/page.tsx`

- [ ] **Step 1: Create `src/app/login/page.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError('Email ou mot de passe incorrect.')
      setLoading(false)
    } else {
      router.push('/library')
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="w-full max-w-sm bg-gray-900 rounded-xl p-8">
        <h1 className="text-2xl font-bold text-white mb-2">🎬 Ma Cinéthèque</h1>
        <p className="text-gray-400 mb-6">Connectez-vous à votre compte</p>

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Mot de passe</label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-lg transition disabled:opacity-50"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <p className="text-gray-400 text-sm mt-4 text-center">
          Pas encore de compte ?{' '}
          <Link href="/register" className="text-red-400 hover:underline">Créer un compte</Link>
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/app/register/page.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) { setError('Les mots de passe ne correspondent pas.'); return }
    if (password.length < 6) { setError('Le mot de passe doit contenir au moins 6 caractères.'); return }
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/library')
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="w-full max-w-sm bg-gray-900 rounded-xl p-8">
        <h1 className="text-2xl font-bold text-white mb-2">🎬 Ma Cinéthèque</h1>
        <p className="text-gray-400 mb-6">Créez votre compte</p>

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Mot de passe</label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Confirmer le mot de passe</label>
            <input
              type="password"
              required
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              className="w-full bg-gray-800 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-lg transition disabled:opacity-50"
          >
            {loading ? 'Création...' : 'Créer un compte'}
          </button>
        </form>

        <p className="text-gray-400 text-sm mt-4 text-center">
          Déjà un compte ?{' '}
          <Link href="/login" className="text-red-400 hover:underline">Se connecter</Link>
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/login/ src/app/register/
git commit -m "feat: add login and register pages"
```

---

## Task 8: StarRating Component

**Files:**
- Create: `src/components/StarRating.tsx`
- Create: `src/components/__tests__/StarRating.test.tsx`

- [ ] **Step 1: Write the failing tests**

Create `src/components/__tests__/StarRating.test.tsx`:

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import StarRating from '../StarRating'

describe('StarRating', () => {
  it('renders 5 star buttons', () => {
    render(<StarRating value={0} onChange={jest.fn()} />)
    expect(screen.getAllByRole('button')).toHaveLength(5)
  })

  it('calls onChange with the star index (1-based) on click', () => {
    const onChange = jest.fn()
    render(<StarRating value={0} onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('button')[2]) // 3rd star
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('calls onChange with 0 when clicking the current rating star (toggle off)', () => {
    const onChange = jest.fn()
    render(<StarRating value={3} onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('button')[2]) // 3rd star = current rating
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it('does not call onChange when disabled', () => {
    const onChange = jest.fn()
    render(<StarRating value={3} onChange={onChange} disabled />)
    fireEvent.click(screen.getAllByRole('button')[0])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('marks stars up to value as filled', () => {
    render(<StarRating value={3} onChange={jest.fn()} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons[0]).toHaveAttribute('data-filled', 'true')
    expect(buttons[1]).toHaveAttribute('data-filled', 'true')
    expect(buttons[2]).toHaveAttribute('data-filled', 'true')
    expect(buttons[3]).toHaveAttribute('data-filled', 'false')
    expect(buttons[4]).toHaveAttribute('data-filled', 'false')
  })
})
```

- [ ] **Step 2: Run tests — expect failure**

```bash
npm test StarRating
```

Expected: FAIL — `Cannot find module '../StarRating'`

- [ ] **Step 3: Create `src/components/StarRating.tsx`**

```tsx
'use client'

interface StarRatingProps {
  value: number
  onChange: (rating: number) => void
  disabled?: boolean
}

export default function StarRating({ value, onChange, disabled = false }: StarRatingProps) {
  return (
    <div className="flex gap-0.5" aria-label="Note">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          data-filled={star <= value ? 'true' : 'false'}
          onClick={() => !disabled && onChange(star === value ? 0 : star)}
          className={`text-xl transition ${
            star <= value ? 'text-yellow-400' : 'text-gray-600'
          } ${disabled ? 'cursor-default' : 'hover:text-yellow-300 cursor-pointer'}`}
          aria-label={`${star} étoile${star > 1 ? 's' : ''}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
npm test StarRating
```

Expected: PASS — 5 tests

- [ ] **Step 5: Commit**

```bash
git add src/components/StarRating.tsx src/components/__tests__/StarRating.test.tsx
git commit -m "feat: add StarRating component with tests"
```

---

## Task 9: SearchBar Component

**Files:**
- Create: `src/components/SearchBar.tsx`

- [ ] **Step 1: Create `src/components/SearchBar.tsx`**

```tsx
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
    await fetch('/api/movies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tmdb_id: tmdbId, status }),
    })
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
```

- [ ] **Step 2: Commit**

```bash
git add src/components/SearchBar.tsx
git commit -m "feat: add SearchBar component with TMDB search and add to collection"
```

---

## Task 10: FilterBar Component

**Files:**
- Create: `src/components/FilterBar.tsx`

- [ ] **Step 1: Create `src/components/FilterBar.tsx`**

```tsx
'use client'

import Link from 'next/link'
import type { SortOption, MovieStatus } from '@/types'

interface FilterBarProps {
  activeStatus: MovieStatus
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
      {/* Library / Wishlist tabs */}
      <Link
        href="/library"
        className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
          activeStatus === 'library'
            ? 'bg-red-600 text-white'
            : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
        }`}
      >
        Bibliothèque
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
      </Link>

      <div className="w-px h-5 bg-gray-700 mx-1" />

      {/* Genre filter */}
      <select
        value={genre}
        onChange={e => onGenreChange(e.target.value)}
        className="bg-gray-800 text-gray-300 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-red-600"
      >
        <option value="">Genre</option>
        {genres.map(g => <option key={g} value={g}>{g}</option>)}
      </select>

      {/* Director filter */}
      <select
        value={director}
        onChange={e => onDirectorChange(e.target.value)}
        className="bg-gray-800 text-gray-300 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-red-600"
      >
        <option value="">Réalisateur</option>
        {directors.map(d => <option key={d} value={d}>{d}</option>)}
      </select>

      {/* Sort */}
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

      {/* View toggle */}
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
```

- [ ] **Step 2: Commit**

```bash
git add src/components/FilterBar.tsx
git commit -m "feat: add FilterBar component"
```

---

## Task 11: Movie Display Components

**Files:**
- Create: `src/components/MovieCard.tsx`
- Create: `src/components/MovieRow.tsx`
- Create: `src/components/MovieGrid.tsx`
- Create: `src/components/MovieList.tsx`

- [ ] **Step 1: Create `src/components/MovieCard.tsx`**

```tsx
import Image from 'next/image'
import Link from 'next/link'
import { getPosterUrl } from '@/lib/tmdb'
import type { MovieWithDetails } from '@/types'

interface MovieCardProps {
  movie: MovieWithDetails
}

export default function MovieCard({ movie }: MovieCardProps) {
  const year = movie.tmdb.release_date?.slice(0, 4) ?? ''
  return (
    <Link href={`/movie/${movie.tmdb_id}`} className="group block">
      <div className="bg-gray-900 rounded-lg overflow-hidden hover:ring-2 hover:ring-red-600 transition">
        <div className="relative aspect-[2/3]">
          <Image
            src={getPosterUrl(movie.tmdb.poster_path)}
            alt={movie.tmdb.title}
            fill
            className="object-cover"
            unoptimized
          />
          {movie.rating !== null && movie.rating > 0 && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1">
              <span className="text-yellow-400 text-xs">
                {'★'.repeat(movie.rating)}{'☆'.repeat(5 - movie.rating)}
              </span>
            </div>
          )}
        </div>
        <div className="p-2">
          <p className="text-white text-xs font-medium truncate">{movie.tmdb.title}</p>
          <p className="text-gray-500 text-xs">{year}</p>
        </div>
      </div>
    </Link>
  )
}
```

- [ ] **Step 2: Create `src/components/MovieRow.tsx`**

```tsx
import Image from 'next/image'
import Link from 'next/link'
import { getPosterUrl } from '@/lib/tmdb'
import type { MovieWithDetails } from '@/types'

interface MovieRowProps {
  movie: MovieWithDetails
}

export default function MovieRow({ movie }: MovieRowProps) {
  const year = movie.tmdb.release_date?.slice(0, 4) ?? ''
  const genres = movie.tmdb.genres.map(g => g.name).join(', ')
  return (
    <Link
      href={`/movie/${movie.tmdb_id}`}
      className="flex items-center gap-4 bg-gray-900 rounded-lg p-3 hover:bg-gray-800 transition"
    >
      <Image
        src={getPosterUrl(movie.tmdb.poster_path, 'w342')}
        alt={movie.tmdb.title}
        width={36}
        height={54}
        className="rounded object-cover flex-shrink-0"
        unoptimized
      />
      <div className="flex-1 min-w-0">
        <p className="text-white font-medium truncate">{movie.tmdb.title}</p>
        <p className="text-gray-400 text-sm truncate">
          {year}{movie.director ? ` · ${movie.director}` : ''}{genres ? ` · ${genres}` : ''}
        </p>
      </div>
      <div className="flex-shrink-0 text-right">
        {movie.rating !== null && movie.rating > 0 ? (
          <span className="text-yellow-400 text-sm">
            {'★'.repeat(movie.rating)}{'☆'.repeat(5 - movie.rating)}
          </span>
        ) : (
          <span className="text-gray-600 text-sm">—</span>
        )}
      </div>
    </Link>
  )
}
```

- [ ] **Step 3: Create `src/components/MovieGrid.tsx`**

```tsx
import MovieCard from './MovieCard'
import type { MovieWithDetails } from '@/types'

interface MovieGridProps {
  movies: MovieWithDetails[]
}

export default function MovieGrid({ movies }: MovieGridProps) {
  if (movies.length === 0) {
    return <p className="text-gray-500 text-center py-16">Aucun film trouvé.</p>
  }
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
      {movies.map(m => <MovieCard key={m.id} movie={m} />)}
    </div>
  )
}
```

- [ ] **Step 4: Create `src/components/MovieList.tsx`**

```tsx
import MovieRow from './MovieRow'
import type { MovieWithDetails } from '@/types'

interface MovieListProps {
  movies: MovieWithDetails[]
}

export default function MovieList({ movies }: MovieListProps) {
  if (movies.length === 0) {
    return <p className="text-gray-500 text-center py-16">Aucun film trouvé.</p>
  }
  return (
    <div className="flex flex-col gap-2">
      {movies.map(m => <MovieRow key={m.id} movie={m} />)}
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/MovieCard.tsx src/components/MovieRow.tsx src/components/MovieGrid.tsx src/components/MovieList.tsx
git commit -m "feat: add movie display components (card, row, grid, list)"
```

---

## Task 12: NavBar & Root Layout

**Files:**
- Create: `src/components/NavBar.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Create `src/components/NavBar.tsx`**

```tsx
'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function NavBar() {
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
      <Link href="/library" className="text-red-500 font-bold text-xl">
        🎬 Ma Cinéthèque
      </Link>
      <button
        onClick={signOut}
        className="text-gray-400 hover:text-white text-sm transition"
        title="Se déconnecter"
      >
        👤
      </button>
    </nav>
  )
}
```

- [ ] **Step 2: Replace `src/app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Ma Cinéthèque',
  description: 'Ma collection personnelle de films',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={`${inter.className} bg-gray-950 text-white min-h-screen`}>
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Replace `src/app/page.tsx`**

```tsx
import { redirect } from 'next/navigation'

export default function Home() {
  redirect('/library')
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/NavBar.tsx src/app/layout.tsx src/app/page.tsx
git commit -m "feat: add NavBar and root layout"
```

---

## Task 13: Library Page

**Files:**
- Create: `src/app/library/page.tsx`
- Create: `src/app/library/LibraryClient.tsx`

- [ ] **Step 1: Create `src/app/library/LibraryClient.tsx`**

```tsx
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
}

export default function LibraryClient({ movies }: LibraryClientProps) {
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
```

- [ ] **Step 2: Create `src/app/library/page.tsx`**

```tsx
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

  const { data: userMovies } = await supabase
    .from('user_movies')
    .select('*')
    .eq('status', 'library')
    .order('added_at', { ascending: false })

  const movies: MovieWithDetails[] = await Promise.all(
    (userMovies ?? []).map(async um => {
      const tmdb = await getMovieDetailsFallback(um.tmdb_id)
      return { ...um, tmdb, director: getDirector(tmdb) }
    })
  )

  return (
    <>
      <NavBar />
      <LibraryClient movies={movies} />
    </>
  )
}
```

- [ ] **Step 3: Start dev server and verify library page loads**

```bash
npm run dev
```

Open http://localhost:3000 — should redirect to `/login`. Log in with your Supabase credentials and verify the library page renders (empty state is fine: "Aucun film trouvé.").

- [ ] **Step 4: Add a test movie via SearchBar**

Search for "Inception", click "+ Bibliothèque". Verify the page refreshes and the movie appears in the grid.

- [ ] **Step 5: Commit**

```bash
git add src/app/library/
git commit -m "feat: add library page with server-side TMDB enrichment"
```

---

## Task 14: Wishlist Page

**Files:**
- Create: `src/app/wishlist/page.tsx`
- Create: `src/app/wishlist/WishlistClient.tsx`

- [ ] **Step 1: Create `src/app/wishlist/WishlistClient.tsx`**

```tsx
'use client'

import { useState, useMemo } from 'react'
import SearchBar from '@/components/SearchBar'
import FilterBar from '@/components/FilterBar'
import MovieGrid from '@/components/MovieGrid'
import MovieList from '@/components/MovieList'
import { filterAndSort } from '@/lib/filters'
import type { MovieWithDetails, SortOption } from '@/types'

interface WishlistClientProps {
  movies: MovieWithDetails[]
}

export default function WishlistClient({ movies }: WishlistClientProps) {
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
        activeStatus="wishlist"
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
```

- [ ] **Step 2: Create `src/app/wishlist/page.tsx`**

```tsx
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

  const { data: userMovies } = await supabase
    .from('user_movies')
    .select('*')
    .eq('status', 'wishlist')
    .order('added_at', { ascending: false })

  const movies: MovieWithDetails[] = await Promise.all(
    (userMovies ?? []).map(async um => {
      const tmdb = await getMovieDetailsFallback(um.tmdb_id)
      return { ...um, tmdb, director: getDirector(tmdb) }
    })
  )

  return (
    <>
      <NavBar />
      <WishlistClient movies={movies} />
    </>
  )
}
```

- [ ] **Step 3: Verify wishlist page**

Navigate to http://localhost:3000/wishlist. Add a movie via SearchBar with "♡ Souhaits". Verify it appears. Verify it does NOT appear in /library.

- [ ] **Step 4: Commit**

```bash
git add src/app/wishlist/
git commit -m "feat: add wishlist page"
```

---

## Task 15: Movie Detail Page

**Files:**
- Create: `src/app/movie/[tmdb_id]/page.tsx`
- Create: `src/app/movie/[tmdb_id]/RatingActions.tsx`

- [ ] **Step 1: Create `src/app/movie/[tmdb_id]/RatingActions.tsx`**

```tsx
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
```

- [ ] **Step 2: Create `src/app/movie/[tmdb_id]/page.tsx`**

```tsx
import { notFound, redirect } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import NavBar from '@/components/NavBar'
import RatingActions from './RatingActions'
import { createClient } from '@/lib/supabase/server'
import { getMovieDetailsFallback, getPosterUrl, getDirector } from '@/lib/tmdb'

interface Props {
  params: { tmdb_id: string }
}

export default async function MovieDetailPage({ params }: Props) {
  const tmdbId = parseInt(params.tmdb_id)
  if (isNaN(tmdbId)) notFound()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userMovie } = await supabase
    .from('user_movies')
    .select('*')
    .eq('tmdb_id', tmdbId)
    .single()

  if (!userMovie) notFound()

  const tmdb = await getMovieDetailsFallback(tmdbId)
  const director = getDirector(tmdb)
  const year = tmdb.release_date?.slice(0, 4) ?? ''
  const runtime = tmdb.runtime ? `${Math.floor(tmdb.runtime / 60)}h${(tmdb.runtime % 60).toString().padStart(2, '0')}` : null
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
```

- [ ] **Step 3: Verify movie detail page**

Click a movie from the library. Verify: poster, title, year, director, synopsis, star rating display. Click stars to change rating. Navigate back — verify the rating appears on the card in the library.

- [ ] **Step 4: Test move and delete**

From the detail page, click "Déplacer vers Souhaits". Verify the movie disappears from /library and appears in /wishlist. Delete it and verify it's gone.

- [ ] **Step 5: Run all tests**

```bash
npm test
```

Expected: all test suites pass.

- [ ] **Step 6: Final commit**

```bash
git add src/app/movie/
git commit -m "feat: add movie detail page with rating, move, and delete actions"
```

---

## Task 16: Next.js Image Config & Placeholder

**Files:**
- Modify: `next.config.ts`
- Create: `public/placeholder-poster.png`

- [ ] **Step 1: Update `next.config.ts` to allow TMDB image domain**

```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/t/p/**',
      },
    ],
  },
}

export default nextConfig
```

- [ ] **Step 2: Add a placeholder poster**

Create a simple 2:3 ratio dark placeholder. Run this in your terminal:

```bash
# Download a simple dark placeholder (342×513px)
curl -o public/placeholder-poster.png \
  "https://via.placeholder.com/342x513/1a1a2e/555555?text=No+Poster"
```

If curl fails, create any dark 342×513 PNG and save it to `public/placeholder-poster.png`.

- [ ] **Step 3: Verify images load**

```bash
npm run dev
```

Add a movie with a known poster (e.g., "Inception"). Verify the poster image loads from TMDB. Verify no Next.js image domain errors in the console.

- [ ] **Step 4: Final commit**

```bash
git add next.config.ts public/placeholder-poster.png
git commit -m "feat: configure Next.js image domains and add placeholder poster"
```

---

## Deployment (Optional)

- [ ] Push to GitHub: `git remote add origin <your-repo> && git push -u origin main`
- [ ] Connect repo to [vercel.com](https://vercel.com) → Import Project
- [ ] Add environment variables in Vercel dashboard (same as `.env.local`)
- [ ] Deploy — Vercel auto-builds on every push to main

---

## Self-Review

**Spec coverage:**
- ✅ Web app — Next.js
- ✅ Remote DB — Supabase
- ✅ TMDB API with FR/EN — `getMovieDetailsFallback` + `language=fr-FR`
- ✅ Email/password auth — Supabase Auth + middleware
- ✅ No format tracking
- ✅ Grid/list switchable — view toggle in FilterBar
- ✅ Search bar at top → add to library or wishlist
- ✅ Filters: Genre, Réalisateur, Titre sort
- ✅ Star rating 0–5 — StarRating component + PATCH API
- ✅ Movie detail: poster, synopsis, director, year, genres, rating
- ✅ Wishlist separate from library
- ✅ Move between library/wishlist from detail page
- ✅ Delete from collection

**Type consistency:** `MovieWithDetails` extends `UserMovie` and is used consistently across LibraryClient, WishlistClient, MovieGrid, MovieList, MovieCard, MovieRow. `filterAndSort` uses the same type.

**No placeholders:** All steps contain actual code.
