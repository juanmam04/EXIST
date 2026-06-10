import type { ReactNode } from 'react'
import { ExistNavbar } from './ExistNavbar'
import { NavbarMainOffset } from './NavbarShell'

interface PublicLayoutProps {
  children: ReactNode
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <ExistNavbar />
      <NavbarMainOffset>{children}</NavbarMainOffset>
    </div>
  )
}
