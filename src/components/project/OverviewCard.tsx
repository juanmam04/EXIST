import type { ReactNode } from 'react'

interface OverviewCardProps {
  title: string
  children: ReactNode
  index?: number
}

export function OverviewCard({ title, children, index }: OverviewCardProps) {
  return (
    <section className="rounded-xl border border-exist-border bg-exist-surface/50 p-6 sm:p-8">
      <div className="mb-4 flex items-center gap-3">
        {index !== undefined && (
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-exist-accent/10 text-xs font-medium text-exist-accent">
            {index}
          </span>
        )}
        <h2 className="text-sm font-medium tracking-wide text-white uppercase">{title}</h2>
      </div>
      <div className="text-[15px] leading-relaxed text-zinc-300">{children}</div>
    </section>
  )
}
