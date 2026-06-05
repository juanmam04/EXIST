import type { ReactNode } from 'react'
import { PublicNavbar } from './PublicNavbar'
import { NavbarMainOffset } from './NavbarShell'

interface PublicLayoutProps {
  children: ReactNode
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <PublicNavbar />
      <NavbarMainOffset>{children}</NavbarMainOffset>
    </div>
  )
}
