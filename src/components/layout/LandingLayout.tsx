import type { ReactNode } from 'react'
import { LandingNavbar } from './LandingNavbar'
import { NavbarMainOffset } from './NavbarShell'

export function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <LandingNavbar />
      <NavbarMainOffset>{children}</NavbarMainOffset>
    </div>
  )
}
