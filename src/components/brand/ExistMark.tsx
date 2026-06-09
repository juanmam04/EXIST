interface ExistMarkProps {
  size?: number
  className?: string
}

/** Brand mark — official favicon asset */
export function ExistMark({ size = 32, className = '' }: ExistMarkProps) {
  return (
    <img
      src="/logo-mark.png"
      width={size}
      height={size}
      alt=""
      className={`rounded-[22%] ${className}`.trim()}
      aria-hidden="true"
      draggable={false}
    />
  )
}
