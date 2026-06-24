import type { ReactNode } from 'react'
import { LandingNavbar } from './LandingNavbar'
import { NavbarMainOffset } from './NavbarShell'

interface PublicLayoutProps {
  children: ReactNode
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <LandingNavbar />
      <NavbarMainOffset>{children}</NavbarMainOffset>
    </div>
  )
}
