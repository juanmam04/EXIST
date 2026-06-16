import { Link, useNavigate, useParams } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { useIdea } from '../hooks/useIdea'
import { useBuilds } from '../context/BuildsContext'
import { useAuth } from '../context/AuthContext'
import { getUserPlan } from '../lib/planLimits'
import { isAdminUser } from '../lib/adminAuth'
import { ideaToBuildPrompt } from '../lib/ideaFromThink'
import { savePendingIdea, savePendingIdeaSourceId } from '../lib/pendingIdea'
import { Button } from '../components/ui/Button'
import { useTranslation } from 'react-i18next'

export function IdeaTurnIntoBuildPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { idea, loading } = useIdea(id)
  const { canCreateNewBuild, openUpgradeModal } = useBuilds()
  const { profile, user } = useAuth()
  const isAdmin = isAdminUser(user, profile)
  const plan = getUserPlan(profile?.plan, { isAdmin })

  const handleCreateBuildPreview = () => {
    if (!idea) return
    const prompt = ideaToBuildPrompt(idea)
    savePendingIdea(prompt)
    savePendingIdeaSourceId(idea.id)
    if (!canCreateNewBuild) {
      openUpgradeModal()
      return
    }
    navigate('/app/builds/new', { state: { pendingIdea: prompt, sourceIdeaId: idea.id } })
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-2xl px-5 py-16 text-center text-exist-muted">{t('common.loading')}</div>
      </AppLayout>
    )
  }

  if (!idea) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-2xl px-5 py-16 text-center">
          <p className="text-exist-muted">{t('ideas.notFound')}</p>
          <Link to="/app/ideas" className="mt-4 inline-block text-sm text-exist-accent">
            {t('ideas.backToIdeas')}
          </Link>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="exist-landing-bg relative min-h-[calc(100vh-var(--exist-navbar-h))]">
        <div className="relative mx-auto max-w-2xl px-5 py-14 sm:px-6 sm:py-20">
          <Link
            to={`/app/ideas/${idea.id}`}
            className="inline-flex text-sm text-exist-muted transition-colors hover:text-white"
          >
            ← {t('build.backToIdea')}
          </Link>

          <header className="mt-8 text-center">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
              {t('build.ideaToBuild')}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
              {t('build.readyToBuildThis')}
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-exist-muted sm:text-base">
              {t('build.readyToBuildSubtitle')}
            </p>
          </header>

          <div className="mt-10 rounded-xl border border-exist-border bg-exist-surface/50 p-6">
            <h2 className="text-lg font-medium text-white">{idea.title}</h2>
            <p className="mt-2 text-sm text-zinc-400">{idea.summary || idea.rawText}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-[10px]">
              {idea.productType && (
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-zinc-400">
                  {idea.productType}
                </span>
              )}
              {idea.mvpSummary && (
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-zinc-400">
                  {t('build.mvpDefined')}
                </span>
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button onClick={handleCreateBuildPreview} className="sm:min-w-[180px]">
              {t('build.createBuildPreview')}
            </Button>
            {plan === 'free' && !isAdmin && (
              <Button variant="secondary" onClick={openUpgradeModal} className="sm:min-w-[180px]">
                {t('build.upgradeToBuilder')}
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => navigate(`/app/ideas/${idea.id}`)}
              className="sm:min-w-[180px]"
            >
              {t('build.saveForLater')}
            </Button>
          </div>

          <p className="mt-10 text-center text-xs text-zinc-600">
            {t('build.prefillNote')}
          </p>
        </div>
      </div>
    </AppLayout>
  )
}
