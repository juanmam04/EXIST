import type { ThinkIdeaDraft } from '../../types/think'
import { nextExploreLayer } from '../../lib/synthesizeThinkIdea'

interface EvolvingIdeaPanelProps {
  ideaDraft: ThinkIdeaDraft
  refinedIdea: string
  buildReady: boolean
  betterAngle?: string
  weakAssumptions?: string[]
}

const SLOT_LABELS: Record<keyof ThinkIdeaDraft, string> = {
  targetUser: 'Quién',
  problem: 'Dolor',
  insight: 'Por qué ahora',
  alternatives: 'Qué hacen hoy',
  solution: 'La idea',
  wedge: 'Ventaja',
  mvp: 'V1',
  firstUsers: 'Primeros usuarios',
}

const SLOT_ORDER: Array<keyof ThinkIdeaDraft> = [
  'targetUser',
  'problem',
  'insight',
  'alternatives',
  'solution',
  'wedge',
  'mvp',
  'firstUsers',
]

function filledCount(draft: ThinkIdeaDraft): number {
  return SLOT_ORDER.filter((k) => draft[k]?.trim()).length
}

export function EvolvingIdeaPanel({
  ideaDraft,
  refinedIdea,
  buildReady,
  betterAngle,
  weakAssumptions = [],
}: EvolvingIdeaPanelProps) {
  const hasAnySlot = Object.values(ideaDraft).some(Boolean)
  const next = nextExploreLayer(ideaDraft)
  const progress = filledCount(ideaDraft)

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
          Tu idea
        </p>
        <span className="text-[10px] text-zinc-600">
          {progress}/{SLOT_ORDER.length}
          {buildReady ? ' · lista' : next ? ` · explorando ${SLOT_LABELS[next].toLowerCase()}` : ''}
        </span>
      </div>

      <div className="mt-3 h-1 overflow-hidden rounded-full bg-zinc-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            buildReady ? 'bg-emerald-500' : 'bg-exist-accent'
          }`}
          style={{ width: `${Math.max(8, (progress / SLOT_ORDER.length) * 100)}%` }}
        />
      </div>

      {refinedIdea ? (
        <p className="mt-4 text-sm leading-relaxed text-zinc-100">{refinedIdea}</p>
      ) : (
        <p className="mt-4 text-xs leading-relaxed text-zinc-500">
          La idea se va armando a medida que charlás. No hace falta tenerla clara al principio.
        </p>
      )}

      <div className="mt-4 space-y-2">
        {SLOT_ORDER.map((key) => {
          const value = ideaDraft[key]?.trim()
          if (!value) return null
          return (
            <div key={key} className="rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                {SLOT_LABELS[key]}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">{value}</p>
            </div>
          )
        })}
      </div>

      {betterAngle && (
        <p className="mt-3 rounded-lg border border-exist-accent/20 bg-exist-accent/5 px-3 py-2 text-xs leading-relaxed text-exist-accent">
          Ángulo: {betterAngle}
        </p>
      )}

      {weakAssumptions.length > 0 && (
        <div className="mt-2 space-y-1">
          {weakAssumptions.map((a) => (
            <p key={a} className="text-[11px] leading-relaxed text-amber-500/80">
              ⚠ {a}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
