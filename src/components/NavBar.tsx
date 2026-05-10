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
