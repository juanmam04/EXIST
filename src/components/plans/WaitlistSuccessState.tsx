interface WaitlistSuccessStateProps {
  planName: string
}

export function WaitlistSuccessState({ planName }: WaitlistSuccessStateProps) {
  return (
    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-center">
      <p className="text-sm font-medium text-emerald-400">You&apos;re on the waitlist.</p>
      <p className="mt-1 text-xs text-zinc-500">
        We&apos;ll notify you when {planName} opens — payments aren&apos;t live yet.
      </p>
    </div>
  )
}
