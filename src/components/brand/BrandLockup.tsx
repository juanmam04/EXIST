import { Link } from 'react-router-dom'
import { Wordmark } from './Wordmark'

interface BrandLockupProps {
  to?: string
  showTagline?: boolean
}

/** Centered brand — auth, empty states */
export function BrandLockup({ to = '/', showTagline = true }: BrandLockupProps) {
  const content = (
    <div className="flex flex-col items-center gap-3">
      <Wordmark size="lg" />
      {showTagline && (
        <p className="text-[13px] font-medium tracking-wide text-zinc-500">Make ideas exist</p>
      )}
    </div>
  )

  if (to) {
    return (
      <Link to={to} className="inline-flex transition-opacity hover:opacity-90">
        {content}
      </Link>
    )
  }

  return content
}
