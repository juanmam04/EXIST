import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'

interface EmptyIdeasProps {
  onThink: () => void
}

export function EmptyIdeas({ onThink }: EmptyIdeasProps) {
  const { t } = useTranslation()
  return (
    <div className="rounded-xl border border-exist-border bg-exist-surface/30 px-6 py-20 text-center">
      <p className="text-lg font-medium text-white">{t('ideas.emptyTitle')}</p>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-exist-muted">
        {t('ideas.emptySubtitle')}
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button onClick={onThink}>{t('ideas.thinkWithExist')}</Button>
        <Link to="/think">
          <Button variant="secondary">{t('ideas.openThinkSpace')}</Button>
        </Link>
      </div>
    </div>
  )
}
