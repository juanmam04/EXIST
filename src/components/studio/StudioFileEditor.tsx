import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import type { ProjectFile } from '../../types/projectFiles'
import { friendlyPartLabel } from '../../lib/studioFriendlyLabels'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'

const MonacoEditor = lazy(() => import('@monaco-editor/react'))

function languageForMonaco(path: string): string {
  if (path.endsWith('.tsx')) return 'typescript'
  if (path.endsWith('.ts')) return 'typescript'
  if (path.endsWith('.css')) return 'css'
  if (path.endsWith('.html')) return 'html'
  if (path.endsWith('.json')) return 'json'
  return 'plaintext'
}

interface StudioFileEditorProps {
  files: ProjectFile[]
  onSaveFile: (path: string, content: string) => void
}

export function StudioFileEditor({ files, onSaveFile }: StudioFileEditorProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language.startsWith('es') ? 'es' : 'en'
  const [selected, setSelected] = useState<string | null>(files[0]?.path ?? null)
  const [draft, setDraft] = useState('')
  const [dirty, setDirty] = useState(false)

  const active = files.find((f) => f.path === selected) ?? null

  useEffect(() => {
    if (active) {
      setDraft(active.content)
      setDirty(false)
    }
  }, [active?.path, active?.content])

  const handleSelect = useCallback(
    (path: string) => {
      if (dirty && selected && draft !== active?.content) {
        const ok = window.confirm(t('studio.editor.unsavedConfirm'))
        if (!ok) return
      }
      setSelected(path)
    },
    [active?.content, dirty, draft, selected, t],
  )

  const handleSave = () => {
    if (!selected) return
    onSaveFile(selected, draft)
    setDirty(false)
  }

  if (!files.length) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-zinc-500">{t('studio.drawer.filesEmpty')}</p>
        <p className="text-xs text-zinc-600">{t('studio.drawer.filesEmptyHint')}</p>
      </div>
    )
  }

  return (
    <div className="flex h-[min(420px,50vh)] min-h-[240px] flex-col gap-2 sm:flex-row">
      <ul className="max-h-32 shrink-0 space-y-0.5 overflow-y-auto sm:max-h-none sm:w-40 sm:shrink-0">
        {files.map((f) => (
          <li key={f.path}>
            <button
              type="button"
              onClick={() => handleSelect(f.path)}
              className={`w-full truncate rounded-lg px-2 py-1.5 text-left text-[11px] transition-colors ${
                selected === f.path
                  ? 'bg-exist-accent/15 text-white'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'
              }`}
              title={f.path}
            >
              {friendlyPartLabel(f.path, locale)}
            </button>
          </li>
        ))}
      </ul>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-[#0d0d0f]">
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-1.5">
          <code className="truncate text-[10px] text-zinc-500">{selected}</code>
          <Button
            size="sm"
            variant="secondary"
            className="!px-2 !py-1 text-[10px]"
            disabled={!dirty}
            onClick={handleSave}
          >
            {t('common.save')}
          </Button>
        </div>
        <div className="min-h-0 flex-1">
          {active ? (
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                  {t('common.loading')}
                </div>
              }
            >
              <MonacoEditor
                height="100%"
                language={languageForMonaco(active.path)}
                theme="vs-dark"
                value={draft}
                onChange={(v) => {
                  setDraft(v ?? '')
                  setDirty(true)
                }}
                options={{
                  minimap: { enabled: false },
                  fontSize: 12,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  padding: { top: 8 },
                }}
              />
            </Suspense>
          ) : (
            <p className="p-4 text-xs text-zinc-500">{t('studio.editor.selectFile')}</p>
          )}
        </div>
      </div>
    </div>
  )
}
