import type { ReactNode } from 'react'
import { ExistNavbar } from './ExistNavbar'
import { NavbarMainOffset } from './NavbarShell'

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <ExistNavbar />
      <NavbarMainOffset>{children}</NavbarMainOffset>
    </div>
  )
}
