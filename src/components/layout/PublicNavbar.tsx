import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../ui/Button'
import { Logo } from '../brand/Logo'
import { NavbarShell } from './NavbarShell'
import { LanguageSelector } from '../ui/LanguageSelector'
import { useTranslation } from 'react-i18next'

const linkClass =
  'shrink-0 whitespace-nowrap px-2 py-1.5 text-[12px] text-exist-muted transition-colors hover:text-white lg:px-2.5 lg:text-[13px]'

export function PublicNavbar() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  return (
    <NavbarShell
      logo={<Logo />}
      startExtra={<LanguageSelector compact className="inline-flex shrink-0" />}
      center={
        <nav className="flex flex-nowrap items-center">
          <Link to="/explore" className={linkClass}>
            {t('nav.explore')}
          </Link>
          <Link to="/think" className={linkClass}>
            {t('nav.think')}
          </Link>
          <Link to="/plans" className={linkClass}>
            {t('nav.pricing')}
          </Link>
          <Link to="/manifesto" className={`${linkClass} hidden xl:inline`}>
            {t('nav.manifesto')}
          </Link>
        </nav>
      }
      end={
        <nav className="flex shrink-0 flex-nowrap items-center gap-0.5 sm:gap-1">
          {isAuthenticated ? (
            <>
              <Link
                to="/app/ideas"
                className="hidden px-2.5 py-2 text-sm text-exist-muted transition-colors hover:text-white sm:inline sm:px-3 sm:text-[13px]"
              >
                {t('nav.myIdeas')}
              </Link>
              <Link to="/app/builds" className="ml-1">
                <Button size="sm">{t('nav.myBuilds')}</Button>
              </Link>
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
