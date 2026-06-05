import type { ReactNode } from 'react'

interface NavbarShellProps {
  logo: ReactNode
  center?: ReactNode
  end: ReactNode
}

export function NavbarShell({ logo, center, end }: NavbarShellProps) {
  return (
    <header className="exist-navbar">
      <div className="exist-navbar-inner">
        <div className="exist-navbar-logo">{logo}</div>
        <div className="exist-navbar-center">{center}</div>
        <div className="exist-navbar-end">{end}</div>
      </div>
    </header>
  )
}

export function NavbarMainOffset({ children }: { children: ReactNode }) {
  return <main className="exist-navbar-offset">{children}</main>
}
