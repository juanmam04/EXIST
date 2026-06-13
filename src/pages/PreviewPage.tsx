import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { PublicLayout } from '../components/layout/PublicLayout'
import { ProjectView } from '../components/project/ProjectView'
import { SavePromptModal } from '../components/auth/SavePromptModal'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { useBuilds } from '../context/BuildsContext'
import { clearPreview, loadPreview, savePreview } from '../lib/storage'
import { formatFullPack } from '../lib/formatAIBuildPack'
import type { ExecutionSystem } from '../types/executionSystem'
import { useTranslation } from 'react-i18next'

export function PreviewPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { saveBuild, openUpgradeModal } = useBuilds()
  const [data, setData] = useState<ExecutionSystem | null>(() => loadPreview())
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const savedRef = useRef(false)

  useEffect(() => {
    if (!data) navigate('/')
  }, [data, navigate])

  useEffect(() => {
    if (isAuthenticated && data && !savedRef.current) {
      savedRef.current = true
      const build = saveBuild(data)
      clearPreview()
      if (build) navigate(`/app/builds/${build.id}`, { replace: true })
      else openUpgradeModal()
    }
  }, [isAuthenticated, data, saveBuild, navigate, openUpgradeModal])

  if (!data) return null

  const handleNameChange = (name: string) => {
    setData((prev) => {
      if (!prev) return prev
      const next = { ...prev, projectName: name }
      savePreview(next)
      return next
    })
  }

  const handleCopyPack = async () => {
    await navigator.clipboard.writeText(formatFullPack(data.aiBuildPack))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const goToAuth = (path: '/signin' | '/signup') => {
    setSaveModalOpen(false)
    navigate(path, { state: { from: '/preview' } })
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
            {t('workspace.backToHome')}
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={handleCopyPack}>
              {copied ? t('workspace.copied') : t('workspace.copyPack')}
            </Button>
            <Button size="sm" onClick={() => setSaveModalOpen(true)}>
              {t('workspace.saveBuild')}
            </Button>
          </div>
        </div>

        <div className="mb-8 rounded-xl border border-exist-accent/20 bg-exist-accent/5 px-4 py-3 text-sm text-zinc-300">
          {t('workspace.previewMode')}
        </div>

        <ProjectView data={data} onNameChange={handleNameChange} />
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
