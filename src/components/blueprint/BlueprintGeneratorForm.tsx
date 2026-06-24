import { useState } from 'react'
import {
  BLUEPRINT_GOALS,
  BLUEPRINT_STAGES,
  type BlueprintGoal,
  type BlueprintInput,
  type BlueprintStage,
} from '../../types/blueprint'
import { Button } from '../ui/Button'

interface BlueprintGeneratorFormProps {
  onSubmit: (input: BlueprintInput) => void
  isLoading: boolean
  error: string | null
  initialValues?: BlueprintInput
}

const fieldClass =
  'w-full rounded-lg border border-exist-border bg-exist-surface px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none'

export function BlueprintGeneratorForm({
  onSubmit,
  isLoading,
  error,
  initialValues,
}: BlueprintGeneratorFormProps) {
  const [idea, setIdea] = useState(initialValues?.idea ?? '')
  const [targetUser, setTargetUser] = useState(initialValues?.target_user ?? '')
  const [problem, setProblem] = useState(initialValues?.problem ?? '')
  const [stage, setStage] = useState<BlueprintStage>(initialValues?.stage ?? 'just an idea')
  const [goal, setGoal] = useState<BlueprintGoal>(initialValues?.goal ?? 'define MVP')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      idea: idea.trim(),
      target_user: targetUser.trim(),
      problem: problem.trim(),
      stage,
      goal,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="blueprint-idea" className="mb-1.5 block text-sm font-medium text-white">
          What are you building?
        </label>
        <textarea
          id="blueprint-idea"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          rows={4}
          placeholder="Paste your rough product idea — messy is fine."
          className={`${fieldClass} resize-y min-h-[100px]`}
          disabled={isLoading}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="blueprint-user" className="mb-1.5 block text-sm font-medium text-white">
            Who is it for?
          </label>
          <input
            id="blueprint-user"
            type="text"
            value={targetUser}
            onChange={(e) => setTargetUser(e.target.value)}
            placeholder="e.g. solo founders, devs with side projects"
            className={fieldClass}
            disabled={isLoading}
          />
        </div>
        <div>
          <label htmlFor="blueprint-problem" className="mb-1.5 block text-sm font-medium text-white">
            What problem does it solve?
          </label>
          <input
            id="blueprint-problem"
            type="text"
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="The painful moment before your product exists"
            className={fieldClass}
            disabled={isLoading}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="blueprint-stage" className="mb-1.5 block text-sm font-medium text-white">
            Stage
          </label>
          <select
            id="blueprint-stage"
            value={stage}
            onChange={(e) => setStage(e.target.value as BlueprintStage)}
            className={fieldClass}
            disabled={isLoading}
          >
            {BLUEPRINT_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="blueprint-goal" className="mb-1.5 block text-sm font-medium text-white">
            Goal
          </label>
          <select
            id="blueprint-goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value as BlueprintGoal)}
            className={fieldClass}
            disabled={isLoading}
          >
            {BLUEPRINT_GOALS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isLoading}>
        {isLoading ? 'Generating blueprint…' : 'Generate blueprint'}
      </Button>
    </form>
  )
}
