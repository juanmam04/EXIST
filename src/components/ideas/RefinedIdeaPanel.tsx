import type { RefinedIdeaOutput } from '../../types/idea'
import { Button } from '../ui/Button'

interface RefinedIdeaPanelProps {
  refined: RefinedIdeaOutput
  loading?: boolean
  onSaveRefined: () => void
  onReplace: () => void
  onSaveAsNew: () => void
  onTurnIntoBuild: () => void
}

export function RefinedIdeaPanel({
  refined,
  loading,
  onSaveRefined,
  onReplace,
  onSaveAsNew,
  onTurnIntoBuild,
}: RefinedIdeaPanelProps) {
  const sections: { label: string; value: string | string[] }[] = [
    { label: 'Title', value: refined.title },
    { label: 'One-line concept', value: refined.oneLineConcept },
    { label: 'Target user', value: refined.targetUser },
    { label: 'Problem', value: refined.problem },
    { label: 'Product type', value: refined.productType },
    { label: 'MVP', value: refined.mvp },
    { label: 'Phase 2', value: refined.phase2 },
    { label: 'Why now', value: refined.whyNow },
    { label: 'First users', value: refined.firstUsers },
    { label: 'Monetization', value: refined.monetization },
    { label: 'Risks', value: refined.risks },
  ]

  return (
    <div className="rounded-xl border border-exist-accent/20 bg-exist-accent/[0.04] p-5 space-y-4">
      <div>
        <p className="text-[10px] uppercase tracking-wider text-exist-accent">Refined idea</p>
        <h3 className="mt-1 text-lg font-medium text-white">{refined.title}</h3>
      </div>

      <div className="space-y-3">
        {sections.map(({ label, value }) => (
          <div key={label}>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
            {Array.isArray(value) ? (
              <ul className="mt-1 space-y-0.5">
                {value.map((v) => (
                  <li key={v} className="text-sm text-zinc-300">
                    · {v}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm leading-relaxed text-zinc-300">{value}</p>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button onClick={onSaveRefined} disabled={loading}>
          Save refined version
        </Button>
        <Button variant="secondary" onClick={onReplace} disabled={loading}>
          Replace current idea
        </Button>
        <Button variant="secondary" onClick={onSaveAsNew} disabled={loading}>
          Save as new idea
        </Button>
        <Button variant="ghost" onClick={onTurnIntoBuild} disabled={loading}>
          Turn into Build
        </Button>
      </div>
    </div>
  )
}
