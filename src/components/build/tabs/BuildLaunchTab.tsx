import { useState } from 'react'
import type { Build } from '../../../types/build'
import { useLaunch } from '../../../hooks/useLaunch'
import { Button } from '../../ui/Button'

export function BuildLaunchTab({ build }: { build: Build }) {
  const {
    checklist,
    launchAssets,
    readiness,
    waitlistCount,
    toggleChecklistItem,
    prepareLaunch,
  } = useLaunch(build)
  const [copied, setCopied] = useState<string | null>(null)

  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Launch readiness</p>
          <p className="mt-1 font-mono text-2xl text-white">{readiness}%</p>
        </div>
        <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Waitlist</p>
          <p className="mt-1 font-mono text-2xl text-white">{waitlistCount}</p>
        </div>
        <div className="flex items-end">
          <Button onClick={prepareLaunch}>Prepare Launch</Button>
        </div>
      </div>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Launch checklist</h3>
        <ul className="space-y-2">
          {checklist.map((item) => (
            <li key={item.id}>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggleChecklistItem(item.id)}
                />
                {item.label}
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Landing copy</h3>
        <p className="text-sm leading-relaxed text-zinc-300">{launchAssets.positioning}</p>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">X / Twitter launch post</h3>
          <Button variant="secondary" size="sm" onClick={() => void copy(launchAssets.firstLaunchPost, 'x')}>
            {copied === 'x' ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <pre className="whitespace-pre-wrap rounded-lg border border-exist-border bg-exist-bg p-4 text-sm text-zinc-300">
          {launchAssets.firstLaunchPost}
        </pre>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Product Hunt tagline</h3>
          <Button variant="secondary" size="sm" onClick={() => void copy(launchAssets.productHuntTagline, 'ph')}>
            {copied === 'ph' ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <p className="rounded-lg border border-exist-border bg-exist-bg p-4 text-sm text-zinc-300">
          {launchAssets.productHuntTagline}
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">First comment</h3>
        <p className="rounded-lg border border-exist-border bg-exist-bg p-4 text-sm text-zinc-400">
          {launchAssets.firstComment}
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Email to waitlist</h3>
        <pre className="whitespace-pre-wrap rounded-lg border border-exist-border bg-exist-bg p-4 text-sm text-zinc-400">
          {launchAssets.waitlistEmail}
        </pre>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">DM script</h3>
        <p className="rounded-lg border border-exist-border bg-exist-bg p-4 text-sm text-zinc-400">
          {launchAssets.dmScript}
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Communities</h3>
        <div className="flex flex-wrap gap-2">
          {launchAssets.communities.map((c) => (
            <span key={c} className="rounded-full border border-exist-border px-2.5 py-1 text-xs text-zinc-400">
              {c}
            </span>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Post-launch feedback questions
        </h3>
        <ul className="space-y-1">
          {launchAssets.postLaunchQuestions.map((q) => (
            <li key={q} className="text-sm text-zinc-400">· {q}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
