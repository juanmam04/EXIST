import type { ThinkIdeaDraft } from '../../types/think'

interface EvolvingIdeaPanelProps {
  ideaDraft: ThinkIdeaDraft
  refinedIdea: string
  buildReady: boolean
}

const SLOT_LABELS: Record<keyof ThinkIdeaDraft, string> = {
  targetUser: 'Usuario',
  problem: 'Problema',
  solution: 'Solución',
  mvp: 'V1',
}

function SlotPill({ label, filled }: { label: string; filled: boolean }) {
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
        filled
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          : 'border-zinc-700 text-zinc-600'
      }`}
    >
      {filled ? '✓ ' : ''}
      {label}
    </span>
  )
}

export function EvolvingIdeaPanel({ ideaDraft, refinedIdea, buildReady }: EvolvingIdeaPanelProps) {
  const hasAnySlot = Object.values(ideaDraft).some(Boolean)
  if (!hasAnySlot && !refinedIdea) return null

  return (
    <div
      className={`mb-4 rounded-xl border p-4 transition-colors ${
        buildReady
          ? 'border-emerald-500/30 bg-emerald-500/5'
          : 'border-exist-border bg-exist-surface/50'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
          Idea en construcción
        </p>
        {buildReady && (
          <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-400">
            Lista para guardar
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {(Object.keys(SLOT_LABELS) as Array<keyof ThinkIdeaDraft>).map((key) => (
          <SlotPill key={key} label={SLOT_LABELS[key]} filled={Boolean(ideaDraft[key])} />
        ))}
      </div>

      {refinedIdea ? (
        <p className="mt-3 text-sm leading-relaxed text-zinc-200">{refinedIdea}</p>
      ) : (
        <p className="mt-3 text-xs leading-relaxed text-zinc-500">
          Seguí charlando — la idea se va armando acá a medida que definís usuario, problema y
          solución.
        </p>
      )}
    </div>
  )
}
