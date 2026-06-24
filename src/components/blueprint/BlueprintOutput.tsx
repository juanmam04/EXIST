import type { BlueprintResult } from '../../types/blueprint'
import { getUnlockHref, getUnlockLabel } from '../../lib/blueprintConfig'
import { Button } from '../ui/Button'

interface BlueprintOutputProps {
  blueprint: BlueprintResult
}

function PreviewCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 sm:p-5">
      <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-exist-accent">
        {label}
      </p>
      <div className="text-sm leading-relaxed text-zinc-200">{children}</div>
    </div>
  )
}

function LockedCard({ label }: { label: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 sm:p-5">
      <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
        {label}
      </p>
      <div className="select-none blur-[6px]">
        <p className="text-sm text-zinc-400">
          Unlock the full blueprint to see this section — concrete steps, not generic advice.
        </p>
        <ul className="mt-2 space-y-1 text-sm text-zinc-500">
          <li>• Specific action item one</li>
          <li>• Specific action item two</li>
          <li>• Specific action item three</li>
        </ul>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-exist-bg/20 to-exist-bg/80" />
    </div>
  )
}

export function BlueprintOutput({ blueprint }: BlueprintOutputProps) {
  const unlockHref = getUnlockHref()
  const unlockLabel = getUnlockLabel()
  const isExternal = unlockHref.startsWith('http')

  return (
    <section id="output" className="scroll-mt-24 space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-white">Your MVP blueprint</h2>
        <p className="mt-1 text-sm text-exist-muted">Free preview — unlock the rest to launch with focus.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <PreviewCard label="Product promise">{blueprint.product_promise}</PreviewCard>
        <PreviewCard label="Target user">{blueprint.target_user}</PreviewCard>
        <PreviewCard label="Core pain">{blueprint.core_pain}</PreviewCard>
        <PreviewCard label="MVP scope">{blueprint.mvp_scope}</PreviewCard>
      </div>

      <div className="relative rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-white">Full blueprint</p>
          <span className="rounded-full border border-exist-border px-2.5 py-0.5 text-[11px] text-exist-muted">
            Locked
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LockedCard label="What to build first" />
          <LockedCard label="What to avoid for now" />
          <LockedCard label="Landing headline" />
          <LockedCard label="Landing subheadline" />
          <LockedCard label="Pricing suggestion" />
          <LockedCard label="Launch tweet" />
          <div className="sm:col-span-2">
            <LockedCard label="7-day action plan" />
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-white/[0.06] pt-6 text-center">
          <p className="max-w-md text-sm text-exist-muted">
            Get build-first priorities, landing copy, pricing angle, launch tweet, and a 7-day plan.
          </p>
          {isExternal ? (
            <a href={unlockHref} target="_blank" rel="noopener noreferrer">
              <Button size="lg">{unlockLabel}</Button>
            </a>
          ) : (
            <a href={unlockHref}>
              <Button size="lg">{unlockLabel}</Button>
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
