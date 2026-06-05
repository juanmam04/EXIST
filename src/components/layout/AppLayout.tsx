import type { ReactNode } from 'react'
import { AppNavbar } from './AppNavbar'

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-exist-bg">
      <AppNavbar />
      <main className="pt-[4.5rem] sm:pt-[4.25rem]">{children}</main>
    </div>
  )
}
