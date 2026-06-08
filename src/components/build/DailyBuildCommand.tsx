import type { Build } from '../../types/build'

interface DailyBuildCommandProps {
  build: Build
}

export function DailyBuildCommand({ build }: DailyBuildCommandProps) {
  const { dailyCommand } = build.workspace

  return (
    <div className="rounded-xl border border-exist-border bg-exist-surface/40 p-5">
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
        Today&apos;s Build Command
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-exist-accent">Build</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-300">{dailyCommand.buildAction}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-amber-400/90">Feedback</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-300">{dailyCommand.feedbackAction}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-violet-400/90">Public update</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-300">{dailyCommand.publicAction}</p>
        </div>
      </div>
    </div>
  )
}
