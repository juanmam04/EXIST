import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { isSupabaseConfigured } from '../../lib/supabase'
import { Logo } from '../brand/Logo'
import { NavbarShell } from './NavbarShell'
import { Button } from '../ui/Button'

const linkClass =
  'shrink-0 whitespace-nowrap px-2 py-1.5 text-[12px] text-exist-muted transition-colors hover:text-white lg:px-2.5 lg:text-[13px]'

function scrollTo(id: string) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function LaunchNavbar() {
  const { isAuthenticated, signOut } = useAuth()
  const authConfigured = isSupabaseConfigured()

  return (
    <NavbarShell
      logo={<Logo />}
      center={
        <nav className="flex flex-nowrap items-center">
          <button type="button" onClick={() => scrollTo('demo')} className={linkClass}>
            Demo
          </button>
          <button type="button" onClick={() => scrollTo('pricing')} className={linkClass}>
            Pricing
          </button>
        </nav>
      }
      end={
        <nav className="flex shrink-0 flex-nowrap items-center gap-1 sm:gap-2">
          {authConfigured && !isAuthenticated && (
            <Link to="/signin" className={linkClass}>
              Sign in
            </Link>
          )}
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => void signOut()}
              className={`${linkClass} hidden sm:inline`}
            >
              Sign out
            </button>
          )}
          <Button size="sm" onClick={() => scrollTo('demo')}>
            Create blueprint
          </Button>
        </nav>
      }
    />
  )
}
