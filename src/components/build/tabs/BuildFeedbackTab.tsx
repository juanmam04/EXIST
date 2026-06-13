import { useState } from 'react'
import type { Build } from '../../../types/build'
import { useFeedback } from '../../../hooks/useFeedback'
import { onEnterSubmit } from '../../../lib/onEnterSubmit'
import { Button } from '../../ui/Button'

export function BuildFeedbackTab({ build }: { build: Build }) {
  const { feedback, addRawFeedback, convertToScope, convertToSession } = useFeedback(build)
  const [raw, setRaw] = useState('')

  const handleSubmit = () => {
    addRawFeedback(raw)
    setRaw('')
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-exist-muted">
        Process feedback you add manually in this workspace. Public page feedback is not connected here yet.
      </p>

      <div className="space-y-3">
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Paste user feedback, interview notes, or your own observations…"
          rows={4}
          className="w-full resize-none rounded-xl border border-exist-border bg-exist-bg px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
          onKeyDown={(e) => onEnterSubmit(e, handleSubmit, { disabled: !raw.trim() })}
        />
        <Button onClick={handleSubmit} disabled={!raw.trim()}>
          Process feedback
        </Button>
      </div>

      {feedback.length === 0 ? (
        <p className="text-sm text-exist-muted">No feedback processed yet.</p>
      ) : (
        <ul className="space-y-4">
          {feedback.map((f) => (
            <li key={f.id} className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
              <p className="mb-3 text-sm italic text-zinc-500">&ldquo;{f.raw}&rdquo;</p>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-600">Insight</p>
                  <p className="text-zinc-300">{f.insight}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-600">Task</p>
                  <p className="text-zinc-300">{f.recommendedTask}</p>
                </div>
                {f.scopeItem && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-600">Scope item</p>
                    <p className="text-emerald-300/90">{f.scopeItem}</p>
                  </div>
                )}
                {f.githubIssueMock && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-600">GitHub issue</p>
                    <p className="text-zinc-400">{f.githubIssueMock}</p>
                  </div>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => convertToScope(f.id)}>
                  Add to scope
                </Button>
                <Button variant="secondary" size="sm" onClick={() => convertToSession(f.id)}>
                  Plan next session
                </Button>
                <Button variant="secondary" size="sm">Create GitHub issue (mock)</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
