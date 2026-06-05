import type { ReactNode } from 'react'
import { AppNavbar } from './AppNavbar'
import { NavbarMainOffset } from './NavbarShell'

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <AppNavbar />
      <NavbarMainOffset>{children}</NavbarMainOffset>
    </div>
  )
}
