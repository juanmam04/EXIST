import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../ui/Button'
import { Logo } from '../brand/Logo'
import { NavbarShell } from './NavbarShell'
import { InstallAppButton } from '../pwa/InstallAppButton'

export function PublicNavbar() {
  const { isAuthenticated } = useAuth()

  return (
    <NavbarShell
      logo={<Logo />}
      center={
        <nav className="flex items-center gap-0.5">
          <Link
            to="/think"
            className="px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white"
          >
            Think
          </Link>
          {isAuthenticated && (
            <Link
              to="/ideas"
              className="px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white"
            >
              My Ideas
            </Link>
          )}
          <Link
            to="/explore"
            className="px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white"
          >
            Explore
          </Link>
          <Link
            to="/plans"
            className="px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white"
          >
            Pricing
          </Link>
          <Link
            to="/manifesto"
            className="px-3 py-2 text-[13px] text-exist-muted transition-colors hover:text-white"
          >
            Manifesto
          </Link>
          <InstallAppButton variant="ghost" label="Download" className="!px-3 !py-2 !text-[13px]" />
        </nav>
      }
      end={
        <nav className="flex items-center gap-0.5 sm:gap-1">
          <InstallAppButton size="sm" className="sm:hidden" />
          {isAuthenticated ? (
            <>
              <Link
                to="/ideas"
                className="hidden px-2.5 py-2 text-sm text-exist-muted transition-colors hover:text-white sm:inline sm:px-3 sm:text-[13px]"
              >
                My Ideas
              </Link>
              <Link to="/app/builds" className="ml-1">
                <Button size="sm">My Builds</Button>
              </Link>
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
