import type { Build } from '../../../types/build'

function ScopeColumn({ title, items, accent }: { title: string; items: { id: string; text: string }[]; accent?: string }) {
  return (
    <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
      <p className={`mb-3 text-[10px] font-medium uppercase tracking-[0.14em] ${accent ?? 'text-zinc-500'}`}>
        {title}
      </p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="text-sm leading-snug text-zinc-300">
            {item.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function BuildScopeTab({ build }: { build: Build }) {
  const { scope } = build.workspace

  return (
    <div>
      <p className="mb-4 text-sm text-exist-muted">
        Scope Police — keep V1 tight. Everything else waits or dies.
      </p>
      <div className="grid gap-4 lg:grid-cols-3">
        <ScopeColumn title="V1" items={scope.v1} accent="text-exist-accent" />
        <ScopeColumn title="Later" items={scope.later} />
        <ScopeColumn title="Killed" items={scope.killed} accent="text-zinc-600" />
      </div>
    </div>
  )
}
