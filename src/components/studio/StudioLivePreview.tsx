import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { StudioConstructionPhase } from '../../types/studio'
import { buildContextFromBuild } from '../../services/buildStudio/types'
import type { Build } from '../../types/build'
import { previewRouteToPath } from '../../services/projectFiles/appTsxGenerator'
import {
  checkLivePreviewServer,
  isLivePreviewAvailable,
  syncLivePreview,
  type LivePreviewSyncResult,
} from '../../services/preview/livePreviewService'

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

function resolveErrorMessage(
  t: (key: string) => string,
  result: Pick<LivePreviewSyncResult, 'error' | 'errorCode'>,
): string {
  switch (result.errorCode) {
    case 'remote_host':
      return t('studio.livePreview.remoteHost')
    case 'server_offline':
      return t('studio.livePreview.serverOffline')
    case 'no_preview_support':
      return t('studio.livePreview.noPreviewSupport')
    case 'sync_failed':
      if (result.error === 'no_files') return t('studio.livePreview.noFiles')
      if (result.error === 'local_server_required') return t('studio.livePreview.serverOffline')
      return t('studio.livePreview.failed')
    default:
      return t('studio.livePreview.failed')
  }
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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [serverOnline, setServerOnline] = useState<boolean | null>(null)
  const [started, setStarted] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const routePath = previewRouteToPath(activeRoute)
  const iframeSrc = previewUrl ? `${previewUrl}${routePath}` : null
  const canRunLocal = isLivePreviewAvailable()

  const probeServer = useCallback(async () => {
    const status = await checkLivePreviewServer()
    setServerOnline(status.ready)
    return status
  }, [])

  const runSync = useCallback(async () => {
    setLoading(true)
    setError(null)
    setStarted(true)

    const status = await probeServer()
    if (!status.ready) {
      setError(resolveErrorMessage(t, { errorCode: status.errorCode }))
      setLoading(false)
      return
    }

    const result = await syncLivePreview(build.id, ctx)
    if (!result.ok) {
      setError(resolveErrorMessage(t, result))
      setPreviewUrl(null)
      setLoading(false)
      return
    }

    setPreviewUrl(result.url)
    setServerOnline(true)
    setLoading(false)
  }, [build.id, ctx, probeServer, t])

  useEffect(() => {
    if (!canRunLocal) return
    void probeServer()
  }, [canRunLocal, probeServer])

  useEffect(() => {
    if (!previewUrl || !started) return
    void runSync()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-sync files after each build version
  }, [syncKey])

  useEffect(() => {
    if (!iframeRef.current || !previewUrl) return
    iframeRef.current.src = `${previewUrl}${routePath}`
  }, [previewUrl, routePath])

  const handleStart = () => {
    void runSync()
  }

  const handleRefresh = () => {
    onRefresh()
    void runSync()
  }

  const showIdle = !previewUrl && !loading && !constructing

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0a0a0c]">
      <div className="flex items-center gap-2 border-b border-white/[0.06] bg-[#111113] px-3 py-2.5 sm:gap-3">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-white/[0.06] bg-black/40 px-2 py-1.5 sm:px-3">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
              serverOnline === true ? 'bg-emerald-400' : serverOnline === false ? 'bg-red-400' : 'bg-zinc-500'
            }`}
            aria-hidden
          />
          <span className="truncate text-[11px] text-zinc-400">
            {previewUrl
              ? previewUrl.replace('http://', '')
              : serverOnline
                ? t('studio.livePreview.serverReady')
                : t('studio.livePreview.serverDown')}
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
        {!showIdle && (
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
        )}
        {previewUrl && (
          <button
            type="button"
            onClick={handleRefresh}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-500 transition-colors hover:border-white/20 hover:text-white"
            title={t('studio.previewRefresh')}
          >
            ↻
          </button>
        )}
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

        {showIdle && (
          <div className="flex max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">
              <p className="text-sm font-medium text-white">{t('studio.livePreview.idleTitle')}</p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-500">{t('studio.livePreview.idleHint')}</p>
              <button
                type="button"
                onClick={handleStart}
                disabled={!canRunLocal}
                className="mt-5 w-full rounded-xl bg-exist-accent px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('studio.livePreview.startButton')}
              </button>
              {!canRunLocal && (
                <p className="mt-3 text-xs text-amber-400/90">{t('studio.livePreview.remoteHost')}</p>
              )}
              {canRunLocal && serverOnline === false && (
                <p className="mt-3 text-xs text-amber-400/90">{t('studio.livePreview.serverOffline')}</p>
              )}
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="flex max-w-md flex-col items-center justify-center gap-3 px-6 text-center text-sm text-zinc-400">
            <p>{error}</p>
            {canRunLocal && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleStart}
                  className="rounded-xl bg-exist-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  {t('studio.livePreview.startButton')}
                </button>
                <button
                  type="button"
                  onClick={() => void probeServer()}
                  className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white hover:bg-white/5"
                >
                  {t('studio.livePreview.retry')}
                </button>
              </div>
            )}
            <code className="mt-1 block rounded-lg bg-black/40 px-3 py-2 text-[11px] text-zinc-500">
              npm run dev
            </code>
          </div>
        )}

        {iframeSrc && !error && (
          <div
            className={`flex h-full items-center justify-center ${
              deviceMode === 'mobile' ? 'px-2' : 'w-full'
            }`}
          >
            <div
              className={`relative overflow-hidden bg-black shadow-2xl transition-all ${
                deviceMode === 'mobile'
                  ? 'h-full max-h-[844px] w-[390px] max-w-full rounded-[2rem] border-[3px] border-zinc-800 ring-1 ring-white/10'
                  : 'h-full w-full max-w-none rounded-xl border border-white/[0.08]'
              }`}
            >
              {deviceMode === 'mobile' && (
                <div
                  className="pointer-events-none absolute left-1/2 top-2 z-10 h-6 w-28 -translate-x-1/2 rounded-full bg-black"
                  aria-hidden
                />
              )}
              <iframe
                ref={iframeRef}
                title={t('studio.livePreview.frameTitle', { name: build.name })}
                src={iframeSrc}
                className="h-full w-full border-0 bg-white"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
