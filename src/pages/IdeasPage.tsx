import { useNavigate } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { IdeaCard } from '../components/ideas/IdeaCard'
import { EmptyIdeas } from '../components/ideas/EmptyIdeas'
import { useIdeas } from '../hooks/useIdeas'
import { useTranslation } from 'react-i18next'

export function IdeasPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { ideas, loading, archiveIdea } = useIdeas()

  const activeIdeas = ideas.filter((i) => i.status !== 'archived')

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
        <div className="mb-10">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{t('ideas.title')}</h1>
          <p className="mt-2 text-exist-muted">
            {t('ideas.subtitle')}
          </p>
        </div>

        {activeIdeas.length > 0 && (
          <div className="mb-8">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
              {t('ideas.futureBuilds')}
            </p>
            <p className="mt-1 max-w-2xl text-sm text-exist-muted">
              {t('ideas.futureBuildsNote')}
            </p>
            <p className="mt-3 text-xs text-zinc-600">{t('ideas.freeNote')}</p>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-exist-border px-6 py-16 text-center">
            <p className="text-exist-muted">{t('ideas.loading')}</p>
          </div>
        ) : activeIdeas.length === 0 ? (
          <EmptyIdeas onThink={() => navigate('/think')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {activeIdeas.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} onArchive={archiveIdea} />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
