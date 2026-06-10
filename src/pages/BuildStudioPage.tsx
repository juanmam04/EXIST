import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { StudioPreview } from '../components/studio/StudioPreview'
import { Button } from '../components/ui/Button'
import { useBuilds } from '../context/BuildsContext'
import {
  applyStudioCommand,
  appendStudioVersion,
  createInitialStudio,
  restoreStudioVersion,
  templateBaseBlocks,
} from '../lib/studioEngine'
import { STUDIO_TEMPLATES } from '../types/studio'
import type { StudioTemplate, StudioVersion } from '../types/studio'

const QUICK_COMMANDS = [
  'Create landing',
  'Add features',
  'Add auth',
  'Add payments',
  'Add admin',
  'Add waitlist CTA',
]

export function BuildStudioPage() {
  const { id } = useParams<{ id: string }>()
  const { getBuild, updateBuild } = useBuilds()
  const build = id ? getBuild(id) : undefined

  const [command, setCommand] = useState('')
  const [lastChanges, setLastChanges] = useState<string[]>([])

  if (!build) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-3xl px-6 py-24 text-center">
          <p className="text-exist-muted">Build not found.</p>
          <Link to="/app/builds" className="mt-4 inline-block text-sm text-exist-accent">
            Back to My Builds
          </Link>
        </div>
      </AppLayout>
    )
  }

  const studio = build.workspace.studio ?? createInitialStudio(build)
  const activeVersion = studio.versions.find((v) => v.id === studio.activeVersionId) ?? studio.versions[0]

  const persistStudio = (nextStudio: typeof studio) => {
    updateBuild(build.id, (b) => ({
      ...b,
      workspace: { ...b.workspace, studio: nextStudio },
    }))
  }

  const runCommand = (cmd: string) => {
    const trimmed = cmd.trim()
    if (!trimmed) return
    const { version, changes } = applyStudioCommand(studio, trimmed, build.name)
    setLastChanges(changes)
    persistStudio(appendStudioVersion(studio, version))
    setCommand('')
  }

  const handleTemplateChange = (template: StudioTemplate) => {
    const blocks = templateBaseBlocks(template, build.name)
    const version: StudioVersion = {
      id: crypto.randomUUID(),
      command: `Switch to ${template} template`,
      summary: `Switched to ${template} template`,
      blocks,
      createdAt: new Date().toISOString(),
    }
    persistStudio({
      template,
      versions: [version, ...studio.versions].slice(0, 20),
      activeVersionId: version.id,
    })
    setLastChanges([`Switched to ${template} template`])
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to={`/app/builds/${build.id}`} className="text-sm text-exist-muted hover:text-white">
              ← Workspace
            </Link>
            <h1 className="mt-2 text-xl font-semibold text-white">Build Studio</h1>
            <p className="text-sm text-exist-muted">{build.name} — build with prompts, preview updates live.</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          <div className="space-y-4">
            <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Template</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {STUDIO_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleTemplateChange(t.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs ${
                      studio.template === t.id
                        ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
                        : 'border-exist-border text-exist-muted hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
              <label className="text-[10px] uppercase tracking-wider text-zinc-500">Command</label>
              <textarea
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                rows={3}
                placeholder="e.g. Create landing, Add auth, Add payments…"
                className="mt-2 w-full resize-none rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
              />
              <Button className="mt-3" size="sm" onClick={() => runCommand(command)} disabled={!command.trim()}>
                Run command
              </Button>
              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_COMMANDS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => runCommand(c)}
                    className="rounded-full border border-exist-border px-3 py-1 text-xs text-exist-muted hover:text-white"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {lastChanges.length > 0 && (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <p className="text-[10px] uppercase tracking-wider text-emerald-400">Changes applied</p>
                <ul className="mt-2 space-y-1">
                  {lastChanges.map((c) => (
                    <li key={c} className="text-sm text-emerald-100/80">· {c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Versions</p>
              <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                {studio.versions.map((v) => (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => {
                        persistStudio(restoreStudioVersion(studio, v.id))
                        setLastChanges([`Restored: ${v.summary}`])
                      }}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        v.id === studio.activeVersionId
                          ? 'border-exist-accent/30 bg-exist-accent/10 text-white'
                          : 'border-exist-border text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span className="font-medium">{v.command.slice(0, 48)}</span>
                      <span className="mt-0.5 block text-zinc-600">{v.summary}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <p className="mb-3 text-[10px] uppercase tracking-wider text-zinc-500">Live preview</p>
            <StudioPreview blocks={activeVersion?.blocks ?? []} />
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
