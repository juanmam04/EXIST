import { Link } from 'react-router-dom'
import { ExistMark } from './ExistMark'
import { Wordmark } from './Wordmark'

interface BrandLockupProps {
  to?: string
  showTagline?: boolean
  markSize?: number
}

/** Centered brand — auth, empty states */
export function BrandLockup({ to = '/', showTagline = true, markSize = 32 }: BrandLockupProps) {
  const content = (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-3">
        <ExistMark size={markSize} />
        <Wordmark size="lg" />
      </div>
      {showTagline && (
        <p className="text-[13px] font-medium tracking-wide text-zinc-500">
          Make ideas exist
        </p>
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
