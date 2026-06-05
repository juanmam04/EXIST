interface LogoMarkProps {
  className?: string
}

/** Compact mark — favicon companion & tight spaces */
export function LogoMark({ className = '' }: LogoMarkProps) {
  return (
    <span className={`logo-mark ${className}`.trim()} aria-hidden="true">
      e<span className="logo-square-dot logo-square-dot-mark" aria-hidden="true" />
    </span>
  )
}
