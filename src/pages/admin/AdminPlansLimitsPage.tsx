import { useState, type ReactNode } from 'react'
import { loadMockLimits, saveMockLimits } from '../../lib/adminStorage'
import { DEFAULT_MOCK_LIMITS } from '../../lib/adminMockData'
import type { AdminMockLimits } from '../../types/admin'
import { Button } from '../../components/ui/Button'

function LimitRow({
  label,
  value,
  onChange,
  type = 'number',
}: {
  label: string
  value: string | number | boolean
  onChange: (v: string | number | boolean) => void
  type?: 'number' | 'text' | 'checkbox'
}) {
  if (type === 'checkbox') {
    return (
      <label className="flex items-center justify-between gap-3 py-2 text-sm">
        <span className="text-zinc-300">{label}</span>
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-exist-border bg-exist-bg accent-exist-accent"
        />
      </label>
    )
  }
  return (
    <label className="block py-2 text-sm">
      <span className="text-zinc-300">{label}</span>
      <input
        type={type}
        value={String(value)}
        onChange={(e) =>
          onChange(type === 'number' ? Number(e.target.value) : e.target.value)
        }
        className="mt-1 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-1.5 text-sm text-white focus:border-exist-accent/40 focus:outline-none"
      />
    </label>
  )
}

function PlanCard({
  title,
  accent,
  children,
}: {
  title: string
  accent?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={`rounded-xl border bg-exist-surface p-5 ${
        accent ? 'border-exist-accent/30' : 'border-exist-border'
      }`}
    >
      <h3 className={`text-base font-semibold ${accent ? 'text-exist-accent' : 'text-white'}`}>
        {title}
      </h3>
      <div className="mt-4 divide-y divide-exist-border/60">{children}</div>
    </div>
  )
}

export function AdminPlansLimitsPage() {
  const [limits, setLimits] = useState<AdminMockLimits>(() => loadMockLimits())
  const [saved, setSaved] = useState(false)

  const updateFree = (key: keyof AdminMockLimits['free'], val: number) => {
    setLimits((l) => ({ ...l, free: { ...l.free, [key]: val } }))
    setSaved(false)
  }

  const updateBuilder = <K extends keyof AdminMockLimits['builder']>(
    key: K,
    val: AdminMockLimits['builder'][K],
  ) => {
    setLimits((l) => ({ ...l, builder: { ...l.builder, [key]: val } }))
    setSaved(false)
  }

  const updateStudio = <K extends keyof AdminMockLimits['studio']>(
    key: K,
    val: AdminMockLimits['studio'][K],
  ) => {
    setLimits((l) => ({ ...l, studio: { ...l.studio, [key]: val } }))
    setSaved(false)
  }

  const handleSave = () => {
    saveMockLimits(limits)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const handleReset = () => {
    setLimits(DEFAULT_MOCK_LIMITS)
    setSaved(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Plans & Limits</h2>
          <p className="mt-1 text-sm text-exist-muted">
            Mock plan limits — stored in localStorage until backend is ready.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={handleReset}>
            Reset defaults
          </Button>
          <Button size="sm" onClick={handleSave}>
            Save mock limits
          </Button>
        </div>
      </div>

      {saved && (
        <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-2 text-sm text-emerald-400">
          Limits saved to localStorage.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <PlanCard title="Free">
          <LimitRow
            label="Build snapshots"
            value={limits.free.buildSnapshots}
            onChange={(v) => updateFree('buildSnapshots', Number(v))}
          />
          <LimitRow
            label="Build sessions"
            value={limits.free.buildSessions}
            onChange={(v) => updateFree('buildSessions', Number(v))}
          />
        </PlanCard>

        <PlanCard title="Builder" accent>
          <LimitRow
            label="Active builds"
            value={limits.builder.activeBuilds}
            onChange={(v) => updateBuilder('activeBuilds', Number(v))}
          />
          <LimitRow
            label="Sessions"
            value={limits.builder.sessions}
            type="text"
            onChange={(v) =>
              updateBuilder('sessions', v === 'unlimited' ? 'unlimited' : Number(v))
            }
          />
          <LimitRow
            label="Decision memory"
            value={limits.builder.decisionMemory}
            type="checkbox"
            onChange={(v) => updateBuilder('decisionMemory', Boolean(v))}
          />
          <LimitRow
            label="Scope control"
            value={limits.builder.scopeControl}
            type="checkbox"
            onChange={(v) => updateBuilder('scopeControl', Boolean(v))}
          />
          <LimitRow
            label="Launch mode"
            value={limits.builder.launchMode}
            type="checkbox"
            onChange={(v) => updateBuilder('launchMode', Boolean(v))}
          />
          <LimitRow
            label="Feedback → tasks"
            value={limits.builder.feedbackToTasks}
            type="checkbox"
            onChange={(v) => updateBuilder('feedbackToTasks', Boolean(v))}
          />
        </PlanCard>

        <PlanCard title="Studio">
          <LimitRow
            label="Active builds"
            value={limits.studio.activeBuilds}
            onChange={(v) => updateStudio('activeBuilds', Number(v))}
          />
          <LimitRow
            label="Advanced version history"
            value={limits.studio.advancedVersionHistory}
            type="checkbox"
            onChange={(v) => updateStudio('advancedVersionHistory', Boolean(v))}
          />
          <LimitRow
            label="Public updates"
            value={limits.studio.publicUpdates}
            type="checkbox"
            onChange={(v) => updateStudio('publicUpdates', Boolean(v))}
          />
          <LimitRow
            label="Advanced exports"
            value={limits.studio.advancedExports}
            type="checkbox"
            onChange={(v) => updateStudio('advancedExports', Boolean(v))}
          />
        </PlanCard>
      </div>
    </div>
  )
}
