export type WordmarkSize = 'header' | 'sm' | 'lg'

interface WordmarkProps {
  className?: string
  size?: WordmarkSize
}

const textClass: Record<WordmarkSize, string> = {
  header: 'text-[1.75rem] sm:text-[2rem]',
  sm: 'text-[1.25rem]',
  lg: 'text-[2rem] sm:text-[2.375rem]',
}

export function Wordmark({ className = '', size = 'header' }: WordmarkProps) {
  return (
    <span
      className={`inline-flex items-baseline font-semibold tracking-[-0.04em] ${textClass[size]} ${className}`.trim()}
      aria-label="exist"
    >
      <span className="text-white">exist</span>
      <span className="text-exist-accent">.</span>
    </span>
  )
}
