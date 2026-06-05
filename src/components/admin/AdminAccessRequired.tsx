import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { Logo } from '../brand/Logo'

export function AdminAccessRequired() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-exist-bg px-4">
      <Link to="/" className="mb-10">
        <Logo />
      </Link>
      <div className="w-full max-w-md rounded-2xl border border-exist-border bg-exist-surface p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-exist-border bg-black/40">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2Zm10-10V7a4 4 0 0 0-8 0v4h8Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-exist-muted"
            />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-white">Admin access required</h1>
        <p className="mt-2 text-sm leading-relaxed text-exist-muted">
          This area is restricted to EXIST administrators. Sign in with an admin account or contact
          the team for access.
        </p>
        <p className="mt-4 text-xs text-zinc-600">
          Admin access requires <code className="text-zinc-500">profiles.role = admin</code> in Supabase.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link to="/">
            <Button variant="secondary">Back to app</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
