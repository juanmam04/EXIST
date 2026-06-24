import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { isAdminUser, getUserRole } from '../../lib/adminAuth'
import { Logo } from '../brand/Logo'
import { Button } from '../ui/Button'
import { LanguageSelector } from '../ui/LanguageSelector'
import { RoleBadge } from '../ui/RoleBadge'
import { NavbarShell } from './NavbarShell'

const navLink =
  'relative shrink-0 whitespace-nowrap px-3 py-2 text-[13px] font-medium text-zinc-500 transition-colors hover:text-white after:absolute after:inset-x-3 after:-bottom-px after:h-px after:scale-x-0 after:bg-exist-accent/60 after:transition-transform hover:after:scale-x-100'

/** v1 product nav — Think → Ideas → Builds → Pricing. No Studio, Explore, or Manifesto. */
const CENTER_NAV = [
  { to: '/think', labelKey: 'nav.think', public: true },
  { to: '/app/ideas', labelKey: 'nav.ideas', auth: true },
  { to: '/app/builds', labelKey: 'nav.builds', auth: true },
  { to: '/plans', labelKey: 'nav.pricing', public: true },
] as const

export function LandingNavbar() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isAuthenticated, user, profile, signOut } = useAuth()
  const createBuildHref = isAuthenticated ? '/app/builds/new' : '/signup'
  const isAdmin = user && isAdminUser(user, profile)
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
        <nav className="flex flex-nowrap items-center gap-0.5 sm:gap-1">
          {CENTER_NAV.map((item) => {
            if ('auth' in item && item.auth && !isAuthenticated) {
              return (
                <Link key={item.labelKey} to="/signup" className={navLink}>
                  {t(item.labelKey)}
                </Link>
              )
            }
            if ('public' in item && item.public) {
              return (
                <Link key={item.labelKey} to={item.to} className={navLink}>
                  {t(item.labelKey)}
                </Link>
              )
            }
            if ('auth' in item && item.auth && isAuthenticated) {
              return (
                <Link key={item.labelKey} to={item.to} className={navLink}>
                  {t(item.labelKey)}
                </Link>
              )
            }
            return null
          })}
        </nav>
      }
      end={
        <nav className="flex shrink-0 flex-nowrap items-center gap-2 sm:gap-3">
          <LanguageSelector compact className="!border-transparent !bg-transparent opacity-70 hover:opacity-100" />
          {!isAuthenticated ? (
            <>
              <Link
                to="/signin"
                className="hidden whitespace-nowrap px-2 py-1.5 text-[13px] font-medium text-zinc-500 transition-colors hover:text-white sm:inline"
              >
                {t('nav.signIn')}
              </Link>
              <Link to={createBuildHref}>
                <Button size="sm" className="whitespace-nowrap shadow-[0_0_20px_rgba(10,132,255,0.15)]">
                  {t('nav.createBuild')}
                </Button>
              </Link>
            </>
          ) : (
            <>
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((o) => !o)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-xs font-medium text-white transition-colors hover:border-white/[0.14]"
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
                      to="/app/profile"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-sm text-exist-muted transition-colors hover:bg-white/5 hover:text-white"
                    >
                      {t('nav.profile')}
                    </Link>
                    <Link
                      to="/plans"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-sm text-exist-muted transition-colors hover:bg-white/5 hover:text-white"
                    >
                      {t('nav.plans')}
                    </Link>
                    {isAdmin && (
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
              <Link to={createBuildHref}>
                <Button size="sm" className="whitespace-nowrap shadow-[0_0_20px_rgba(10,132,255,0.15)]">
                  {t('nav.createBuild')}
                </Button>
              </Link>
            </>
          )}
        </nav>
      }
    />
  )
}
