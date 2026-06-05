import { Link } from 'react-router-dom'
import { Wordmark, type WordmarkSize } from './Wordmark'

interface LogoProps {
  to?: string
  size?: WordmarkSize
}

export function Logo({ to = '/', size = 'header' }: LogoProps) {
  return (
    <Link to={to} className="inline-flex shrink-0 items-center">
      <Wordmark size={size} />
    </Link>
  )
}
