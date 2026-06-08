import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'

interface EmptyIdeasProps {
  onThink: () => void
}

export function EmptyIdeas({ onThink }: EmptyIdeasProps) {
  return (
    <div className="rounded-xl border border-exist-border bg-exist-surface/30 px-6 py-20 text-center">
      <p className="text-lg font-medium text-white">You haven&apos;t saved any ideas yet.</p>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-exist-muted">
        Think with EXIST and save the ones worth revisiting.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button onClick={onThink}>Think with EXIST</Button>
        <Link to="/think">
          <Button variant="secondary">Open Think Space</Button>
        </Link>
      </div>
    </div>
  )
}
