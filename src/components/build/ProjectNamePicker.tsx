import { useCallback, useState } from 'react'
import { Button } from '../ui/Button'
import { isSpanishText } from '../../lib/language'
import { regenerateProjectNames } from '../../services/regenerateProjectName'
import { GenerationError } from '../../services/generateExecutionSystem'

interface ProjectNamePickerProps {
  name: string
  idea: string
  context?: string
  onNameChange: (name: string) => void
  className?: string
}

export function ProjectNamePicker({
  name,
  idea,
  context,
  onNameChange,
  className = '',
}: ProjectNamePickerProps) {
  const es = isSpanishText(idea)
  const [loading, setLoading] = useState(false)
  const [options, setOptions] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [seenNames, setSeenNames] = useState<string[]>([name])

  const fetchNames = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const names = await regenerateProjectNames({
        idea,
        context,
        excludeNames: seenNames,
      })
      setOptions(names)
      setSeenNames((prev) => [...new Set([...prev, ...names])])
    } catch (err) {
      setError(
        err instanceof GenerationError
          ? err.message
          : es
            ? 'No se pudieron generar nombres. Inténtalo de nuevo.'
            : 'Could not generate names. Try again.',
      )
    } finally {
      setLoading(false)
    }
  }, [idea, context, seenNames, es])

  const handlePick = (picked: string) => {
    onNameChange(picked)
    setOptions([])
    setSeenNames((prev) => [...new Set([...prev, picked])])
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-start gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{name}</h1>
        <Button
          variant="secondary"
          size="sm"
          className="mt-1 shrink-0"
          disabled={loading}
          onClick={() => void fetchNames()}
        >
          {loading ? (
            <>
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-600 border-t-exist-accent" />
              {es ? 'Buscando…' : 'Finding names…'}
            </>
          ) : options.length > 0 ? (
            es ? 'Más opciones' : 'More options'
          ) : es ? (
            'Otro nombre'
          ) : (
            'New name'
          )}
        </Button>
      </div>

      {error && <p className="mt-2 text-sm text-red-400/90">{error}</p>}

      {options.length > 0 && (
        <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
            {es ? 'Elige un nombre' : 'Pick a name'}
          </p>
          <div className="flex flex-wrap gap-2">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => handlePick(option)}
                className={`rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-200 ${
                  option === name
                    ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
                    : 'border-exist-border bg-exist-surface text-white hover:border-exist-accent/30 hover:bg-exist-accent/5'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
