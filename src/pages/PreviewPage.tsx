import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PublicLayout } from '../components/layout/PublicLayout'
import { BuildBlueprintExperience } from '../components/build/blueprint/BuildBlueprintExperience'
import { SavePromptModal } from '../components/auth/SavePromptModal'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { useBuilds } from '../context/BuildsContext'
import { createBuildFromBlueprint } from '../lib/createBuildFromSystem'
import { clearPreview, loadPreview, savePreview } from '../lib/storage'
import { executionSystemToBlueprint } from '../lib/blueprintAdapter'
import type { ExecutionBlueprint } from '../types/executionBlueprint'
import type { ExecutionSystem } from '../types/executionSystem'
import { useTranslation } from 'react-i18next'

function isBlueprint(data: ExecutionBlueprint | ExecutionSystem): data is ExecutionBlueprint {
  return 'product_promise' in data
}

export function PreviewPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { saveBuild, openUpgradeModal } = useBuilds()
  const [raw, setRaw] = useState<ExecutionBlueprint | ExecutionSystem | null>(() => loadPreview())
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const savedRef = useRef(false)

  const blueprint = useMemo(
    () => (raw ? (isBlueprint(raw) ? raw : executionSystemToBlueprint(raw)) : null),
    [raw],
  )

  const previewBuild = useMemo(
    () => (blueprint ? createBuildFromBlueprint(blueprint, 'preview') : null),
    [blueprint],
  )

  useEffect(() => {
    if (!raw) navigate('/')
  }, [raw, navigate])

  useEffect(() => {
    if (isAuthenticated && blueprint && !savedRef.current) {
      savedRef.current = true
      const build = saveBuild(blueprint)
      clearPreview()
      if (build) navigate(`/app/builds/${build.id}`, { replace: true })
      else openUpgradeModal()
    }
  }, [isAuthenticated, blueprint, saveBuild, navigate, openUpgradeModal])

  if (!raw || !previewBuild || !blueprint) return null

  const handleNameChange = (name: string) => {
    const next = { ...blueprint, name }
    setRaw(next)
    savePreview(next)
  }

  const goToAuth = (path: '/signin' | '/signup') => {
    setSaveModalOpen(false)
    navigate(path, { state: { from: '/preview' } })
  }

  return (
    <PublicLayout>
      <div className="exist-landing-bg relative min-h-[calc(100vh-var(--exist-navbar-h))]">
        <div className="relative mx-auto max-w-4xl px-5 py-8 sm:px-6 sm:py-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-exist-muted">{t('workspace.previewMode')}</p>
            {!isAuthenticated && (
              <Button size="sm" onClick={() => setSaveModalOpen(true)}>
                {t('workspace.saveBuild')}
              </Button>
            )}
          </div>

          <BuildBlueprintExperience
            build={previewBuild}
            onNameChange={handleNameChange}
            onBlueprintUpdate={(updated) => {
              if (updated.blueprint) {
                setRaw(updated.blueprint)
                savePreview(updated.blueprint)
              }
            }}
          />
        </div>
      </div>

      <SavePromptModal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onSignIn={() => goToAuth('/signin')}
        onCreateAccount={() => goToAuth('/signup')}
      />
    </PublicLayout>
  )
}
