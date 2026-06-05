import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { Wordmark } from '../brand/Wordmark'

export function EmptyBuilds() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-exist-border px-6 py-20 text-center">
      <Wordmark size="sm" className="mb-5 opacity-90" />
      <p className="text-lg font-medium text-white">Nothing exists yet.</p>
      <p className="mt-2 max-w-sm text-sm text-exist-muted">
        Start one important build and keep it moving from idea to launch.
      </p>
      <Link to="/app/builds/new" className="mt-8">
        <Button size="lg">Start your first Build</Button>
      </Link>
    </div>
  )
}
