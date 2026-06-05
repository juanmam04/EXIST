export type WordmarkSize = 'header' | 'sm' | 'lg'

interface WordmarkProps {
  className?: string
  size?: WordmarkSize
}

const sizeClass: Record<WordmarkSize, string> = {
  header: 'logo-wordmark',
  sm: 'logo-wordmark logo-wordmark-sm',
  lg: 'logo-wordmark logo-wordmark-lg',
}

export function Wordmark({ className = '', size = 'header' }: WordmarkProps) {
  return (
    <span className={`${sizeClass[size]} ${className}`.trim()} aria-label="exist.">
      exist<span className="logo-square-dot" aria-hidden="true" />
    </span>
  )
}
