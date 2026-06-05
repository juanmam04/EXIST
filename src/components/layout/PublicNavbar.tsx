import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../ui/Button'
import { Logo } from '../brand/Logo'
import { NavbarShell } from './NavbarShell'

export function PublicNavbar() {
  const { isAuthenticated } = useAuth()

  return (
    <NavbarShell
      logo={<Logo />}
      end={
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
          <Link
            to="/plans"
            className="hidden px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white sm:inline"
          >
            Plans
          </Link>
          {isAuthenticated ? (
            <Link to="/app/builds" className="ml-1">
              <Button size="sm">My Builds</Button>
            </Link>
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
