import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../ui/Button'
import { Logo } from '../brand/Logo'

export function PublicNavbar() {
  const { isAuthenticated, openAuth } = useAuth()

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-exist-bg/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between px-4 sm:h-[4.25rem] sm:px-6">
        <Logo />

        <nav className="flex items-center gap-0.5 sm:gap-1">
          <Link
            to="/examples"
            className="hidden px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white sm:inline"
          >
            Examples
          </Link>
          <Link
            to="/manifesto"
            className="hidden px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white sm:inline"
          >
            Manifesto
          </Link>
          {isAuthenticated ? (
            <Link to="/app/builds" className="ml-1">
              <Button size="sm">My Builds</Button>
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => openAuth('signin')}
                className="px-2.5 py-2 text-sm text-exist-muted transition-colors hover:text-white sm:px-3 sm:text-[13px]"
              >
                Sign in
              </button>
              <Button size="sm" onClick={() => openAuth('signup')} className="ml-0.5 text-sm sm:ml-1">
                Start building
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
