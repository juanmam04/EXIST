export function AuthLoadingScreen({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-exist-bg px-4">
      <div className="flex flex-col items-center gap-4">
        <span className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-exist-border border-t-exist-accent" />
        <p className="text-sm text-exist-muted">{message}</p>
      </div>
    </div>
  )
}
