import type { Build } from '../../../types/build'

export function BuildChangelogTab({ build }: { build: Build }) {
  const entries = build.workspace.changelog

  return (
    <ul className="space-y-4">
      {entries.map((entry) => (
        <li key={entry.id} className="border-l-2 border-exist-border pl-4">
          <p className="text-[11px] font-mono text-zinc-600">
            {new Date(entry.date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
            {entry.relatedSession != null && (
              <span className="ml-2 text-zinc-700">
                · Session {String(entry.relatedSession).padStart(2, '0')}
              </span>
            )}
          </p>
          <p className="mt-1 text-sm font-medium text-white">{entry.whatChanged}</p>
          <p className="mt-1 text-sm text-zinc-500">{entry.publicUpdate}</p>
        </li>
      ))}
    </ul>
  )
}
