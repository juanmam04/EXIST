import type { ReactNode } from 'react'
import { LaunchNavbar } from './LaunchNavbar'
import { NavbarMainOffset } from './NavbarShell'

interface BlueprintLayoutProps {
  children: ReactNode
}

export function BlueprintLayout({ children }: BlueprintLayoutProps) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <LaunchNavbar />
      <NavbarMainOffset>{children}</NavbarMainOffset>
    </div>
  )
}
