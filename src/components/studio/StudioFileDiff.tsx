import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

function computeLineDiff(before: string, after: string): { type: 'add' | 'del' | 'same'; line: string }[] {
  const a = before.split('\n')
  const b = after.split('\n')
  const result: { type: 'add' | 'del' | 'same'; line: string }[] = []

  const max = Math.max(a.length, b.length)
  for (let i = 0; i < max; i += 1) {
    const left = a[i]
    const right = b[i]
    if (left === right) {
      if (left !== undefined) result.push({ type: 'same', line: left })
    } else {
      if (left !== undefined) result.push({ type: 'del', line: left })
      if (right !== undefined) result.push({ type: 'add', line: right })
    }
  }
  return result.slice(0, 120)
}

interface FileDiffEntry {
  path: string
  beforeContent?: string
  afterContent: string
  type: 'create' | 'update' | 'delete'
}

interface StudioFileDiffProps {
  diffs: FileDiffEntry[]
}

export function StudioFileDiff({ diffs }: StudioFileDiffProps) {
  const { t } = useTranslation()

  const entries = useMemo(
    () =>
      diffs.filter((d) => d.type !== 'delete').map((d) => ({
        ...d,
        lines: computeLineDiff(d.beforeContent ?? '', d.afterContent),
      })),
    [diffs],
  )

  if (!entries.length) {
    return <p className="text-sm text-zinc-500">{t('studio.diff.empty')}</p>
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => (
        <div key={entry.path} className="rounded-xl border border-white/[0.06] bg-black/20">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
            <code className="text-[10px] text-zinc-400">{entry.path}</code>
            <span className="text-[9px] uppercase text-emerald-400/80">{entry.type}</span>
          </div>
          <pre className="max-h-40 overflow-auto p-2 font-mono text-[10px] leading-relaxed">
            {entry.lines.map((line, i) => (
              <div
                key={`${entry.path}-${i}`}
                className={
                  line.type === 'add'
                    ? 'bg-emerald-500/10 text-emerald-200'
                    : line.type === 'del'
                      ? 'bg-red-500/10 text-red-300 line-through opacity-70'
                      : 'text-zinc-500'
                }
              >
                {line.type === 'add' ? '+ ' : line.type === 'del' ? '- ' : '  '}
                {line.line}
              </div>
            ))}
          </pre>
        </div>
      ))}
    </div>
  )
}
