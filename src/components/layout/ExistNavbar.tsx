import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { isAdminUser, getUserRole } from '../../lib/adminAuth'
import { Logo } from '../brand/Logo'
import { RoleBadge } from '../ui/RoleBadge'
import { Button } from '../ui/Button'
import { NavbarShell } from './NavbarShell'
import { InstallAppButton } from '../pwa/InstallAppButton'
import { LanguageSelector } from '../ui/LanguageSelector'
import { useTranslation } from 'react-i18next'

const linkClass =
  'shrink-0 whitespace-nowrap px-2 py-1.5 text-[12px] text-exist-muted transition-colors hover:text-white lg:px-2.5 lg:text-[13px]'

export function ExistNavbar() {
  const { t } = useTranslation()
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
      startExtra={<LanguageSelector compact className="inline-flex shrink-0" />}
      center={
        <nav className="flex flex-nowrap items-center">
          <Link to="/think" className={linkClass}>
            {t('nav.think')}
          </Link>
          {isAuthenticated && (
            <>
              <Link to="/app/ideas" className={linkClass}>
                {t('nav.myIdeas')}
              </Link>
              <Link to="/app/builds" className={linkClass}>
                {t('nav.myBuilds')}
              </Link>
            </>
          )}
          <Link to="/explore" className={linkClass}>
            {t('nav.explore')}
          </Link>
          {isAuthenticated ? (
            <Link to="/app/builds/new" className={linkClass}>
              {t('nav.newBuild')}
            </Link>
          ) : (
            <Link to="/plans" className={linkClass}>
              {t('nav.pricing')}
            </Link>
          )}
          {!isAuthenticated && (
            <Link to="/manifesto" className={`${linkClass} hidden xl:inline`}>
              {t('nav.manifesto')}
            </Link>
          )}
          {isAuthenticated && (
            <Link to="/plans" className={`${linkClass} hidden lg:inline`}>
              {t('nav.pricing')}
            </Link>
          )}
          {user && isAdminUser(user, profile) && (
            <Link
              to="/admin"
              className="shrink-0 whitespace-nowrap px-2 py-1.5 text-[12px] text-exist-accent transition-colors hover:text-exist-accent-hover lg:px-2.5 lg:text-[13px]"
            >
              Admin
            </Link>
          )}
          <InstallAppButton
            variant="ghost"
            label={t('nav.download')}
            iconOnly
            className="hidden !px-2 !py-1.5 sm:!inline-flex xl:!hidden"
          />
          <InstallAppButton
            variant="ghost"
            label={t('nav.download')}
            className="hidden !px-2.5 !py-1.5 !text-[13px] xl:!inline-flex"
          />
        </nav>
      }
      end={
        <nav className="flex shrink-0 flex-nowrap items-center gap-0.5 sm:gap-1">
          <InstallAppButton size="sm" iconOnly className="sm:!hidden" />

          {isAuthenticated ? (
            <>
              {searchOpen ? (
                <form onSubmit={handleSearch} className="flex items-center">
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('nav.searchBuilds')}
                    className="w-32 rounded-lg border border-exist-border bg-exist-surface px-3 py-1.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none sm:w-44"
                    onBlur={() => !searchQuery && setSearchOpen(false)}
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label={t('common.search')}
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
                      {t('nav.plans')}
                    </Link>
                    <Link
                      to="/app/profile"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-sm text-exist-muted transition-colors hover:bg-white/5 hover:text-white"
                    >
                      {t('nav.profile')}
                    </Link>
                    {user && isAdminUser(user, profile) && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="block px-4 py-2 text-sm text-exist-accent transition-colors hover:bg-white/5 hover:text-exist-accent-hover"
                      >
                        {t('nav.adminPanel')}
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
                      {t('nav.logOut')}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to="/signin"
                className="shrink-0 whitespace-nowrap px-2 py-1.5 text-[12px] text-exist-muted transition-colors hover:text-white lg:px-2.5 lg:text-[13px]"
              >
                <span className="hidden lg:inline">{t('nav.signIn')}</span>
                <span className="lg:hidden">{t('nav.signInShort')}</span>
              </Link>
              <Link to="/signup" className="shrink-0">
                <Button size="sm" className="whitespace-nowrap !px-2.5 lg:!px-3">
                  <span className="hidden xl:inline">{t('nav.startBuilding')}</span>
                  <span className="xl:hidden">{t('nav.startBuildingShort')}</span>
                </Button>
              </Link>
            </>
          )}
        </nav>
      }
    />
  )
}
