import { ExistMark } from './ExistMark'

interface LogoMarkProps {
  className?: string
  size?: number
}

/** Compact mark for tight spaces */
export function LogoMark({ className = '', size = 28 }: LogoMarkProps) {
  return <ExistMark size={size} className={className} />
}
