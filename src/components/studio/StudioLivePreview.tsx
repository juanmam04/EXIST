import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { StudioConstructionPhase } from '../../types/studio'
import { buildContextFromBuild } from '../../services/buildStudio/types'
import type { Build } from '../../types/build'
import { previewRouteToPath } from '../../services/projectFiles/appTsxGenerator'
import { isLivePreviewAvailable, syncLivePreview } from '../../services/preview/livePreviewService'

interface StudioLivePreviewProps {
  build: Build
  syncKey: number
  activeRoute: string
  deviceMode: 'desktop' | 'mobile'
  constructing?: boolean
  constructionPhase?: StudioConstructionPhase
  constructionFileCount?: number
  constructionVersion?: number
  onDeviceChange: (mode: 'desktop' | 'mobile') => void
  onRefresh: () => void
}

export function StudioLivePreview({
  build,
  syncKey,
  activeRoute,
  deviceMode,
  constructing = false,
  constructionPhase,
  constructionFileCount,
  constructionVersion,
  onDeviceChange,
  onRefresh,
}: StudioLivePreviewProps) {
  const { t } = useTranslation()
  const ctx = useMemo(() => buildContextFromBuild(build), [build])
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const routePath = previewRouteToPath(activeRoute)
  const iframeSrc = previewUrl ? `${previewUrl}${routePath}` : null

  const runSync = useCallback(async () => {
    if (!isLivePreviewAvailable()) {
      setLoading(false)
      setError(t('studio.livePreview.localOnly'))
      return
    }

    setLoading(true)
    setError(null)

    const result = await syncLivePreview(build.id, ctx)
    if (!result.ok) {
      setError(result.error ?? t('studio.livePreview.failed'))
      setLoading(false)
      return
    }

    setPreviewUrl(result.url)
    setLoading(false)
  }, [build.id, ctx, t])

  useEffect(() => {
    void runSync()
  }, [runSync, syncKey])

  useEffect(() => {
    if (!iframeRef.current || !previewUrl) return
    iframeRef.current.src = `${previewUrl}${routePath}`
  }, [previewUrl, routePath])

  const handleRefresh = () => {
    onRefresh()
    void runSync()
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0a0a0c]">
      <div className="flex items-center gap-3 border-b border-white/[0.06] bg-[#111113] px-3 py-2.5">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-white/[0.06] bg-black/40 px-3 py-1.5">
          <span className="truncate text-[11px] text-zinc-400">
            {previewUrl ? previewUrl.replace('http://', '') : t('studio.livePreview.starting')}
          </span>
          {previewUrl && (
            <a
              href={iframeSrc ?? previewUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 text-[10px] text-exist-accent hover:underline"
            >
              {t('studio.livePreview.openTab')}
            </a>
          )}
        </div>
        <div className="exist-studio-segment shrink-0">
          <button
            type="button"
            onClick={() => onDeviceChange('desktop')}
            className={`exist-studio-segment-btn ${deviceMode === 'desktop' ? 'exist-studio-segment-btn-active' : 'exist-studio-segment-btn-idle'}`}
          >
            {t('studio.device.desktop')}
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange('mobile')}
            className={`exist-studio-segment-btn ${deviceMode === 'mobile' ? 'exist-studio-segment-btn-active' : 'exist-studio-segment-btn-idle'}`}
          >
            {t('studio.device.mobile')}
          </button>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-500 transition-colors hover:border-white/20 hover:text-white"
          title={t('studio.previewRefresh')}
        >
          ↻
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-stretch justify-center overflow-hidden bg-[#0d0d0f] p-3">
        {(loading || constructing) && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#0a0a0c]/80 text-sm text-zinc-400">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-600 border-t-exist-accent" />
            {constructing
              ? constructionPhase === 'write'
                ? t('studio.construction.writing', { count: constructionFileCount ?? 0 })
                : constructionPhase === 'preview'
                  ? t('studio.construction.preview')
                  : t('studio.construction.version', { n: constructionVersion ?? 0 })
              : t('studio.livePreview.loading')}
          </div>
        )}

        {error && !loading && (
          <div className="flex max-w-md flex-col items-center justify-center gap-3 px-6 text-center text-sm text-zinc-400">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void runSync()}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white hover:bg-white/5"
            >
              {t('studio.livePreview.retry')}
            </button>
          </div>
        )}

        {iframeSrc && !error && (
          <div
            className={`h-full overflow-hidden rounded-xl border border-white/[0.08] bg-white shadow-2xl transition-all ${
              deviceMode === 'mobile' ? 'w-[390px] max-w-full' : 'w-full max-w-none'
            }`}
          >
            <iframe
              ref={iframeRef}
              title={t('studio.livePreview.frameTitle', { name: build.name })}
              src={iframeSrc}
              className="h-full w-full border-0 bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            />
          </div>
        )}
      </div>
    </div>
  )
}
