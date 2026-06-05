import { useState } from 'react'
import type { Build } from '../../../types/build'
import { useBuilds } from '../../../context/BuildsContext'
import { Button } from '../../ui/Button'

export function BuildDecisionsTab({ build }: { build: Build }) {
  const { addDecision } = useBuilds()
  const [text, setText] = useState('')

  const handleAdd = () => {
    addDecision(build.id, text)
    setText('')
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a product decision…"
          className="flex-1 rounded-lg border border-exist-border bg-exist-bg px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <Button onClick={handleAdd} disabled={!text.trim()}>
          Add
        </Button>
      </div>

      <ul className="space-y-2">
        {build.workspace.decisions.map((d) => (
          <li
            key={d.id}
            className="rounded-lg border border-exist-border bg-exist-surface/30 px-4 py-3 text-sm text-zinc-300"
          >
            {d.text}
          </li>
        ))}
      </ul>
    </div>
  )
}
