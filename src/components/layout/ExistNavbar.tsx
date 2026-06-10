import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { isAdminUser, getUserRole } from '../../lib/adminAuth'
import { Logo } from '../brand/Logo'
import { RoleBadge } from '../ui/RoleBadge'
import { Button } from '../ui/Button'
import { NavbarShell } from './NavbarShell'
import { InstallAppButton } from '../pwa/InstallAppButton'

const linkClass =
  'px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white sm:py-1.5 sm:text-sm'

export function ExistNavbar() {
  const { user, profile, signOut, isAuthenticated } = useAuth()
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
        <nav className="flex items-center gap-0.5">
          <Link to="/think" className={linkClass}>
            Think
          </Link>
          {isAuthenticated && (
            <>
              <Link to="/ideas" className={linkClass}>
                My Ideas
              </Link>
              <Link to="/app/builds" className={linkClass}>
                My Builds
              </Link>
            </>
          )}
          <Link to="/explore" className={linkClass}>
            Explore
          </Link>
          {isAuthenticated ? (
            <Link to="/app/builds/new" className={linkClass}>
              New Build
            </Link>
          ) : (
            <Link to="/plans" className={linkClass}>
              Pricing
            </Link>
          )}
          {!isAuthenticated && (
            <Link to="/manifesto" className={linkClass}>
              Manifesto
            </Link>
          )}
          {isAuthenticated && (
            <Link to="/plans" className={`${linkClass} hidden lg:inline`}>
              Pricing
            </Link>
          )}
          {user && isAdminUser(user, profile) && (
            <Link
              to="/admin"
              className="px-3 py-2 text-[13px] text-exist-accent transition-colors hover:text-exist-accent-hover sm:py-1.5 sm:text-sm"
            >
              Admin
            </Link>
          )}
          <InstallAppButton
            variant="ghost"
            label="Download"
            className="hidden !px-3 !py-2 !text-[13px] sm:!inline-flex sm:!py-1.5 sm:!text-sm"
          />
        </nav>
      }
      end={
        <nav className="flex items-center gap-0.5 sm:gap-1">
          <InstallAppButton size="sm" className="sm:!hidden" />

          {isAuthenticated ? (
            <>
              {searchOpen ? (
                <form onSubmit={handleSearch} className="flex items-center">
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search builds…"
                    className="w-32 rounded-lg border border-exist-border bg-exist-surface px-3 py-1.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none sm:w-44"
                    onBlur={() => !searchQuery && setSearchOpen(false)}
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search builds"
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
          ) : (
            <>
              <Link
                to="/signin"
                className="px-2.5 py-2 text-sm text-exist-muted transition-colors hover:text-white sm:px-3 sm:text-[13px]"
              >
                Sign in
              </Link>
              <Link to="/signup" className="ml-0.5 sm:ml-1">
                <Button size="sm" className="text-sm">
                  Start building
                </Button>
              </Link>
            </>
          )}
        </nav>
      }
    />
  )
}
