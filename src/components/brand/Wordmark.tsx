export type WordmarkSize = 'header' | 'sm' | 'lg'

interface WordmarkProps {
  className?: string
  size?: WordmarkSize
}

const sizeClass: Record<WordmarkSize, string> = {
  header: 'text-[1.35rem] sm:text-[1.3rem]',
  sm: 'text-base',
  lg: 'text-[1.65rem]',
}

const pixelClass: Record<WordmarkSize, string> = {
  header: 'h-[5px] w-[5px] rounded-[1.25px]',
  sm: 'h-[4px] w-[4px] rounded-[1px]',
  lg: 'h-[5.5px] w-[5.5px] rounded-[1.35px]',
}

export function Wordmark({ className = '', size = 'header' }: WordmarkProps) {
  return (
    <span
      className={`inline-flex items-baseline gap-[3px] font-semibold tracking-[-0.04em] text-white ${sizeClass[size]} ${className}`.trim()}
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
