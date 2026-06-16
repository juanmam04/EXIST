import type { ReactNode } from 'react'

interface NavbarShellProps {
  logo: ReactNode
  startExtra?: ReactNode
  center?: ReactNode
  end: ReactNode
}

export function NavbarShell({ logo, startExtra, center, end }: NavbarShellProps) {
  return (
    <header className="exist-navbar">
      <div className="exist-navbar-inner">
        <div className="exist-navbar-start">
          <div className="exist-navbar-logo">{logo}</div>
          {startExtra}
        </div>
        {center ? <div className="exist-navbar-center">{center}</div> : <div className="exist-navbar-center" aria-hidden />}
        <div className="exist-navbar-end">{end}</div>
      </div>
    </header>
  )
}

export function NavbarMainOffset({ children }: { children: ReactNode }) {
  return <main className="exist-navbar-offset">{children}</main>
}
