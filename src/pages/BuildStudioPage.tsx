import { Link, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { BuildStudioChat } from '../components/studio/BuildStudioChat'
import { StudioPreview } from '../components/studio/StudioPreview'
import { StudioSidePanel, type SideTab } from '../components/studio/StudioSidePanel'
import { useBuilds } from '../context/BuildsContext'
import { getStudioForBuild, useBuildStudioAgent } from '../hooks/useBuildStudioAgent'
import { createInitialStudio } from '../lib/studioEngine'
import type { Build } from '../types/build'

function BuildStudioContent({ build }: { build: Build }) {
  const { updateBuild } = useBuilds()
  const [sideTab, setSideTab] = useState<SideTab>('changes')
  const studio = getStudioForBuild(build)

  const persistStudio = (nextStudio: typeof studio) => {
    updateBuild(build.id, (b) => ({
      ...b,
      workspace: { ...b.workspace, studio: nextStudio },
    }))
  }

  useEffect(() => {
    if (!build.workspace.studio) {
      persistStudio(createInitialStudio(build))
    }
  }, [build.id, build.workspace.studio])

  const agent = useBuildStudioAgent({
    build,
    studio,
    onStudioChange: persistStudio,
  })

  const activeVersion =
    studio.versions.find((v) => v.id === studio.activeVersionId) ?? studio.versions[0]

  const activeTheme = activeVersion?.theme ?? studio.theme

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/app/builds/${build.id}`} className="text-sm text-exist-muted hover:text-white">
            ← Workspace
          </Link>
          <h1 className="mt-2 text-xl font-semibold text-white">Build Studio</h1>
          <p className="text-sm text-exist-muted">
            {build.name} — construí con prompts, imágenes y preview en vivo.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={agent.togglePreviewMode}
            className="rounded-lg border border-exist-border px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
          >
            Preview: {agent.previewMode === 'mobile' ? '📱 Mobile' : '🖥 Desktop'}
          </button>
          {!studio.gitStatus.synced && (
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300">
              Git: sin sync
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <BuildStudioChat
            messages={agent.messages}
            input={agent.input}
            onInputChange={agent.setInput}
            attachedImages={agent.attachedImages}
            onAddImages={agent.addImages}
            onRemoveImage={agent.removeImage}
            onSend={agent.sendMessage}
            onApply={agent.applyPlan}
            onCancel={agent.cancelPlan}
            loading={agent.loading}
          />
          <StudioSidePanel
            studio={studio}
            activeTab={sideTab}
            onTabChange={setSideTab}
            onRestoreVersion={agent.restoreVersion}
            onCreatePr={agent.createPr}
          />
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Live preview</p>
            {studio.modules.length > 0 && (
              <p className="text-[10px] text-zinc-600">Módulos: {studio.modules.join(', ')}</p>
            )}
          </div>
          <StudioPreview
            blocks={activeVersion?.blocks ?? []}
            theme={activeTheme}
            previewMode={agent.previewMode}
          />
          {studio.previewErrors.length > 0 && (
            <div className="mt-3 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-200">
              {studio.previewErrors.map((e) => (
                <p key={e}>{e}</p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function BuildStudioPage() {
  const { id } = useParams<{ id: string }>()
  const { getBuild } = useBuilds()
  const build = id ? getBuild(id) : undefined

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

  return (
    <AppLayout>
      <BuildStudioContent build={build} />
    </AppLayout>
  )
}
