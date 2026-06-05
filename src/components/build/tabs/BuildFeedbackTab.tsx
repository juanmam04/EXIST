import { useState } from 'react'
import type { Build } from '../../../types/build'
import { useBuilds } from '../../../context/BuildsContext'
import { Button } from '../../ui/Button'

export function BuildFeedbackTab({ build }: { build: Build }) {
  const { addFeedback } = useBuilds()
  const [raw, setRaw] = useState('')

  const handleSubmit = () => {
    addFeedback(build.id, raw)
    setRaw('')
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Paste user feedback, interview notes, or your own observations…"
          rows={4}
          className="w-full resize-none rounded-xl border border-exist-border bg-exist-bg px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
        />
        <Button onClick={handleSubmit} disabled={!raw.trim()}>
          Process feedback
        </Button>
      </div>

      {build.workspace.feedback.length === 0 ? (
        <p className="text-sm text-exist-muted">No feedback processed yet.</p>
      ) : (
        <ul className="space-y-4">
          {build.workspace.feedback.map((f) => (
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
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-600">Copy change</p>
                  <p className="text-zinc-400">{f.copyChange}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-600">Priority</p>
                  <p className="capitalize text-zinc-400">{f.priority}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
