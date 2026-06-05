import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Logo } from '../brand/Logo'

export function AppNavbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/app/builds?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchOpen(false)
      setSearchQuery('')
    }
  }

  const initials = user?.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-exist-border/40 bg-exist-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-3 px-4 sm:h-[4.25rem] sm:gap-4 sm:px-6">
        <Logo to="/app/builds" />

        <nav className="hidden items-center gap-1 md:flex">
          <Link
            to="/app/builds"
            className="px-3 py-1.5 text-sm text-exist-muted hover:text-white transition-colors"
          >
            My Builds
          </Link>
          <Link
            to="/app/builds/new"
            className="px-3 py-1.5 text-sm text-exist-muted hover:text-white transition-colors"
          >
            New Build
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {searchOpen ? (
            <form onSubmit={handleSearch} className="flex items-center">
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search builds..."
                className="w-36 rounded-lg border border-exist-border bg-exist-surface px-3 py-1.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none sm:w-48"
                onBlur={() => !searchQuery && setSearchOpen(false)}
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="rounded-lg p-2 text-exist-muted hover:bg-white/5 hover:text-white transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10Zm4.5 1.5-2.7-2.7"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-exist-border bg-exist-surface text-xs font-medium text-white hover:border-zinc-600 transition-colors"
            >
              {initials}
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-exist-border bg-exist-surface py-1 shadow-xl">
                <div className="border-b border-exist-border px-4 py-3">
                  <p className="truncate text-sm font-medium text-white">{user?.name}</p>
                  <p className="truncate text-xs text-exist-muted">{user?.email}</p>
                </div>
                <Link
                  to="/app/profile"
                  onClick={() => setProfileOpen(false)}
                  className="block px-4 py-2 text-sm text-exist-muted hover:bg-white/5 hover:text-white transition-colors"
                >
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    signOut()
                    setProfileOpen(false)
                    navigate('/')
                  }}
                  className="block w-full px-4 py-2 text-left text-sm text-exist-muted hover:bg-white/5 hover:text-white transition-colors"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
