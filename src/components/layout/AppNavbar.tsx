import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { isAdminUser, getUserRole } from '../../lib/adminAuth'
import { Logo } from '../brand/Logo'
import { RoleBadge } from '../ui/RoleBadge'
import { NavbarShell } from './NavbarShell'
import { InstallAppButton } from '../pwa/InstallAppButton'

export function AppNavbar() {
  const { user, profile, signOut } = useAuth()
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
    <NavbarShell
      logo={<Logo />}
      center={
        <>
          <Link
            to="/think"
            className="px-3 py-1.5 text-sm text-exist-muted transition-colors hover:text-white"
          >
            Think
          </Link>
          <Link
            to="/ideas"
            className="px-3 py-1.5 text-sm text-exist-muted transition-colors hover:text-white"
          >
            My Ideas
          </Link>
          <Link
            to="/app/builds"
            className="px-3 py-1.5 text-sm text-exist-muted transition-colors hover:text-white"
          >
            My Builds
          </Link>
          <Link
            to="/explore"
            className="px-3 py-1.5 text-sm text-exist-muted transition-colors hover:text-white"
          >
            Explore
          </Link>
          <Link
            to="/app/builds/new"
            className="px-3 py-1.5 text-sm text-exist-muted transition-colors hover:text-white"
          >
            New Build
          </Link>
          <Link
            to="/plans"
            className="hidden px-3 py-1.5 text-sm text-exist-muted transition-colors hover:text-white sm:inline"
          >
            Pricing
          </Link>
          {user && isAdminUser(user, profile) && (
            <Link
              to="/admin"
              className="px-3 py-1.5 text-sm text-exist-accent transition-colors hover:text-exist-accent-hover"
            >
              Admin
            </Link>
          )}
          <InstallAppButton variant="ghost" label="Download" className="!px-3 !py-1.5 !text-sm" />
        </>
      }
      end={
        <>
          <InstallAppButton />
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
              className="rounded-lg p-2 text-exist-muted transition-colors hover:bg-white/5 hover:text-white"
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
              className="flex h-8 w-8 items-center justify-center rounded-full border border-exist-border bg-exist-surface text-xs font-medium text-white transition-colors hover:border-zinc-600"
            >
              {initials}
            </button>

            {profileOpen && (
              <div className="absolute top-full right-0 mt-2 w-48 rounded-xl border border-exist-border bg-exist-surface py-1 shadow-xl">
                <div className="border-b border-exist-border px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{user?.name}</p>
                      <p className="truncate text-xs text-exist-muted">{user?.email}</p>
                    </div>
                    {user && <RoleBadge role={getUserRole(user, profile)} />}
                  </div>
                </div>
                <Link
                  to="/plans"
                  onClick={() => setProfileOpen(false)}
                  className="block px-4 py-2 text-sm text-exist-muted transition-colors hover:bg-white/5 hover:text-white"
                >
                  Plans
                </Link>
                <Link
                  to="/app/profile"
                  onClick={() => setProfileOpen(false)}
                  className="block px-4 py-2 text-sm text-exist-muted transition-colors hover:bg-white/5 hover:text-white"
                >
                  Profile
                </Link>
                {user && isAdminUser(user, profile) && (
                  <Link
                    to="/admin"
                    onClick={() => setProfileOpen(false)}
                    className="block px-4 py-2 text-sm text-exist-accent transition-colors hover:bg-white/5 hover:text-exist-accent-hover"
                  >
                    Admin Panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    void signOut()
                    setProfileOpen(false)
                    navigate('/')
                  }}
                  className="block w-full px-4 py-2 text-left text-sm text-exist-muted transition-colors hover:bg-white/5 hover:text-white"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </>
      }
    />
  )
}
