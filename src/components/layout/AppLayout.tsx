import type { ReactNode } from 'react'
import { LandingNavbar } from './LandingNavbar'
import { NavbarMainOffset } from './NavbarShell'

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <LandingNavbar />
      <NavbarMainOffset>{children}</NavbarMainOffset>
    </div>
  )
}
