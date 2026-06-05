import { useState } from 'react'
import type { Build } from '../../../types/build'
import { Button } from '../../ui/Button'

export function BuildLaunchTab({ build }: { build: Build }) {
  const launch = build.executionSystem.launch
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(launch.firstLaunchPost)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const checklist = [
    'Landing page live',
    'Waitlist or signup working',
    'First 10 users identified',
    'Launch post drafted',
    'DM outreach list ready',
  ]

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Positioning</h3>
        <p className="text-sm leading-relaxed text-zinc-300">{launch.positioning}</p>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">First users</h3>
        <p className="text-sm text-zinc-300">{launch.firstUsers}</p>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            First launch post
          </h3>
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <pre className="whitespace-pre-wrap rounded-lg border border-exist-border bg-exist-bg p-4 text-sm leading-relaxed text-zinc-300">
          {launch.firstLaunchPost}
        </pre>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">DM script</h3>
        <p className="rounded-lg border border-exist-border bg-exist-bg p-4 text-sm text-zinc-400">
          Hey — building {build.name}. Looking for 5 people to test the first version. Interested?
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Launch checklist
        </h3>
        <ul className="space-y-1">
          {checklist.map((item) => (
            <li key={item} className="text-sm text-zinc-400">
              ☐ {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
