export type WordmarkSize = 'header' | 'sm' | 'lg'

interface WordmarkProps {
  className?: string
  size?: WordmarkSize
}

const sizeClass: Record<WordmarkSize, string> = {
  header: 'text-[2.125rem] sm:text-[2rem]',
  sm: 'text-[1.375rem]',
  lg: 'text-[2rem]',
}

const pixelClass: Record<WordmarkSize, string> = {
  header: 'h-[6px] w-[6px] rounded-[1.5px]',
  sm: 'h-[5px] w-[5px] rounded-[1.25px]',
  lg: 'h-[6px] w-[6px] rounded-[1.5px]',
}

export function Wordmark({ className = '', size = 'header' }: WordmarkProps) {
  return (
    <span
      className={`inline-flex items-baseline gap-[3px] font-extrabold tracking-[-0.06em] text-white ${sizeClass[size]} ${className}`.trim()}
      aria-label="exist"
    >
      exist
      <span
        className={`inline-block shrink-0 bg-exist-accent translate-y-[-1px] ${pixelClass[size]}`}
        aria-hidden="true"
      />
    </span>
  )
}
