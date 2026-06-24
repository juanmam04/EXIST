function PreviewSection({
  title,
  badge,
  children,
}: {
  title: string
  badge?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">{title}</p>
        {badge && (
          <span className="shrink-0 text-[9px] font-medium tracking-wide text-zinc-600">{badge}</span>
        )}
      </div>
      <div className="text-[14px] leading-relaxed text-zinc-300">{children}</div>
    </div>
  )
}

function StatusBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[9px] font-medium tracking-wide text-zinc-500">
      {children}
    </span>
  )
}

export function ExecutionSystemPreview() {
  const buildSteps = ['Define core loop', 'Ship onboarding', 'First user test', 'Launch landing']

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0a0a0c] shadow-[0_0_0_1px_rgba(255,255,255,0.02)_inset,0_8px_40px_rgba(0,0,0,0.35)] lg:rounded-[1.125rem]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-exist-accent shadow-[0_0_6px_rgba(10,132,255,0.5)]" />
          <span className="text-xs font-medium tracking-wide text-zinc-300">Build plan preview</span>
        </div>
        <span className="rounded border border-exist-accent/20 bg-exist-accent/8 px-2 py-0.5 text-[10px] font-medium text-exist-accent">
          Generated
        </span>
      </div>

      <div className="border-b border-white/[0.05] px-5 py-3 sm:px-6">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <span className="text-[10px] text-zinc-500">Execution clarity</span>
          <span className="font-mono text-[10px] text-zinc-400">78%</span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full w-[78%] rounded-full bg-exist-accent/60" />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-white/[0.05] px-5 py-2.5 sm:px-6">
        <StatusBadge>MVP scope locked</StatusBadge>
        <StatusBadge>First build order</StatusBadge>
        <StatusBadge>Risks detected</StatusBadge>
        <StatusBadge>Launch angle</StatusBadge>
      </div>

      <div className="space-y-5 p-5 sm:space-y-6 sm:p-6">
        <PreviewSection title="MVP scope">
          Profiles, weekly check-ins, partner matching — nothing else until users complete one loop.
        </PreviewSection>

        <PreviewSection title="First build order" badge="4 steps">
          <ol className="space-y-1.5">
            {buildSteps.map((step, i) => (
              <li key={step} className="flex items-baseline gap-3 font-mono text-[13px]">
                <span className="w-5 text-zinc-600">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-zinc-300">{step}</span>
              </li>
            ))}
          </ol>
        </PreviewSection>

        <PreviewSection title="Risks detected">
          <span className="text-zinc-400">
            Matching quality unproven — validate with 5 manual pairs before automating.
          </span>
        </PreviewSection>

        <PreviewSection title="Launch angle">
          <span className="text-zinc-400">
            &ldquo;Stop starting alone. One accountability partner, one weekly check-in.&rdquo;
          </span>
        </PreviewSection>
      </div>
    </div>
  )
}
