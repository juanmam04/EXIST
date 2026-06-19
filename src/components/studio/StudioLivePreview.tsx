import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import type { StudioConstructionPhase } from '../../types/studio'
import { buildContextFromBuild } from '../../services/buildStudio/types'
import type { Build } from '../../types/build'
import { previewRouteToPath } from '../../services/projectFiles/appTsxGenerator'
import {
  getPreviewApiPort,
  parsePortInput,
  setPreviewApiPort,
} from '../../services/preview/previewServerConfig'
import {
  checkLivePreviewServer,
  isLivePreviewAvailable,
  syncLivePreview,
  type LivePreviewSyncResult,
} from '../../services/preview/livePreviewService'
import { buildPreviewBundle, previewBundleKey } from '../../services/preview/previewBundle'

const StudioBrowserPreview = lazy(() =>
  import('./StudioBrowserPreview').then((m) => ({ default: m.StudioBrowserPreview })),
)

type PreviewMode = 'cloud' | 'local'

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
  onPreviewError?: (error: { message: string; stack?: string; failingUrl?: string; failingFile?: string }) => void
  onPreviewOk?: () => void
}

function resolveLocalErrorMessage(
  t: TFunction,
  result: Pick<LivePreviewSyncResult, 'error' | 'errorCode'>,
  apiPort: string,
): string {
  switch (result.errorCode) {
    case 'server_offline':
      return t('studio.livePreview.serverOffline', { port: apiPort })
    case 'no_preview_support':
      return t('studio.livePreview.noPreviewSupport')
    case 'sync_failed':
      if (result.error === 'no_files') return t('studio.livePreview.noFiles')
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
  onPreviewError,
  onPreviewOk,
}: StudioLivePreviewProps) {
  const { t } = useTranslation()
  const ctx = useMemo(() => buildContextFromBuild(build), [build])
  const canRunLocal = isLivePreviewAvailable()

  const [mode, setMode] = useState<PreviewMode>('cloud')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [serverOnline, setServerOnline] = useState<boolean | null>(null)
  const [apiPort, setApiPort] = useState(() => String(getPreviewApiPort()))
  const [portDraft, setPortDraft] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const sandpackFiles = useMemo(
    () => buildPreviewBundle(build.id, ctx, activeRoute),
    [build.id, ctx, activeRoute, syncKey],
  )
  const bundleKey = previewBundleKey(build.id, syncKey, activeRoute)
  const hasProject = sandpackFiles !== null

  const routePath = previewRouteToPath(activeRoute)
  const iframeSrc = previewUrl ? `${previewUrl}${routePath}` : null

  const probeServer = useCallback(async () => {
    const status = await checkLivePreviewServer()
    setServerOnline(status.ready)
    return status
  }, [])

  const runLocalSync = useCallback(async () => {
    setLoading(true)
    setError(null)

    const status = await probeServer()
    if (!status.ready) {
      setError(resolveLocalErrorMessage(t, { errorCode: status.errorCode }, apiPort))
      setLoading(false)
      return
    }

    const result = await syncLivePreview(build.id, ctx)
    if (!result.ok) {
      setError(resolveLocalErrorMessage(t, result, apiPort))
      setPreviewUrl(null)
      setLoading(false)
      return
    }

    setPreviewUrl(result.url)
    setServerOnline(true)
    setLoading(false)
  }, [build.id, ctx, probeServer, t, apiPort])

  useEffect(() => {
    if (mode !== 'local' || !canRunLocal) return
    void probeServer()
  }, [mode, canRunLocal, probeServer, apiPort])

  useEffect(() => {
    const onPortChange = () => setApiPort(String(getPreviewApiPort()))
    window.addEventListener('exist-preview-port-changed', onPortChange)
    return () => window.removeEventListener('exist-preview-port-changed', onPortChange)
  }, [])

  useEffect(() => {
    if (mode !== 'local' || !previewUrl) return
    void runLocalSync()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-sync after build
  }, [syncKey])

  useEffect(() => {
    if (!iframeRef.current || !previewUrl) return
    iframeRef.current.src = `${previewUrl}${routePath}`
  }, [previewUrl, routePath])

  useEffect(() => {
    if (mode === 'local' && canRunLocal && !previewUrl && !loading && hasProject) {
      void runLocalSync()
    }
  }, [mode, canRunLocal, previewUrl, loading, hasProject, runLocalSync])

  const commitPort = useCallback(
    (raw: string) => {
      const port = parsePortInput(raw)
      if (port === null) {
        setApiPort(String(getPreviewApiPort()))
        return
      }
      setPreviewApiPort(port)
      setApiPort(String(port))
      setPortDraft(false)
      setPreviewUrl(null)
      setServerOnline(null)
      void probeServer()
    },
    [probeServer],
  )

  const handleRefresh = () => {
    onRefresh()
    if (mode === 'local') void runLocalSync()
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0a0a0c]">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] bg-[#111113] px-3 py-2.5 sm:gap-3">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
        </div>

        <div className="exist-studio-segment shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('cloud')
              setError(null)
            }}
            className={`exist-studio-segment-btn ${mode === 'cloud' ? 'exist-studio-segment-btn-active' : 'exist-studio-segment-btn-idle'}`}
          >
            {t('studio.livePreview.modeCloud')}
          </button>
          {canRunLocal && (
            <button
              type="button"
              onClick={() => {
                setMode('local')
                setError(null)
              }}
              className={`exist-studio-segment-btn ${mode === 'local' ? 'exist-studio-segment-btn-active' : 'exist-studio-segment-btn-idle'}`}
            >
              {t('studio.livePreview.modeLocal')}
            </button>
          )}
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-white/[0.06] bg-black/40 px-2 py-1.5 sm:px-3">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
              mode === 'cloud'
                ? 'bg-emerald-400'
                : serverOnline === true
                  ? 'bg-emerald-400'
                  : serverOnline === false
                    ? 'bg-red-400'
                    : 'bg-zinc-500'
            }`}
            aria-hidden
          />
          <span className="truncate text-[11px] text-zinc-400">
            {mode === 'cloud'
              ? t('studio.livePreview.cloudReady')
              : previewUrl
                ? previewUrl.replace('http://', '')
                : t('studio.livePreview.serverDown')}
          </span>
          {mode === 'local' && canRunLocal && (
            <label className="flex shrink-0 items-center gap-1 text-[11px] text-zinc-500">
              <span>:</span>
              <input
                type="text"
                inputMode="numeric"
                value={apiPort}
                onChange={(e) => {
                  setPortDraft(true)
                  setApiPort(e.target.value)
                }}
                onBlur={() => {
                  if (portDraft) commitPort(apiPort)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                }}
                className="w-12 rounded border border-white/10 bg-black/50 px-1 py-0.5 text-center text-[11px] text-white outline-none focus:border-exist-accent/50"
                aria-label={t('studio.livePreview.portLabel')}
              />
            </label>
          )}
          {mode === 'local' && previewUrl && (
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
        {(loading || constructing) && mode === 'local' && (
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

        {!hasProject && (
          <div className="flex max-w-sm flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-sm text-zinc-400">{t('studio.livePreview.noFiles')}</p>
            <p className="text-xs text-zinc-600">{t('studio.previewEmpty')}</p>
          </div>
        )}

        {hasProject && mode === 'cloud' && (
          <div
            className={`h-full overflow-hidden bg-[#0a0a0c] ${
              deviceMode === 'mobile'
                ? 'w-[390px] max-w-full rounded-[2rem] border-[3px] border-zinc-800'
                : 'w-full rounded-xl border border-white/[0.08]'
            }`}
          >
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                  {t('studio.livePreview.loading')}
                </div>
              }
            >
              <StudioBrowserPreview
                files={sandpackFiles!}
                bundleKey={bundleKey}
                title={t('studio.livePreview.frameTitle', { name: build.name })}
                onPreviewError={onPreviewError}
                onPreviewOk={onPreviewOk}
              />
            </Suspense>
          </div>
        )}

        {hasProject && mode === 'local' && error && !loading && (
          <div className="flex max-w-md flex-col items-center justify-center gap-3 px-6 text-center text-sm text-zinc-400">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void runLocalSync()}
              className="rounded-xl bg-exist-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              {t('studio.livePreview.retry')}
            </button>
            <code className="block rounded-lg bg-black/40 px-3 py-2 text-[11px] text-zinc-500">npm run dev</code>
          </div>
        )}

        {hasProject && mode === 'local' && iframeSrc && !error && (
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

        {hasProject && mode === 'local' && !iframeSrc && !error && !loading && (
          <div className="flex flex-col items-center justify-center gap-3 text-sm text-zinc-400">
            <p>{t('studio.livePreview.localStarting')}</p>
            <button
              type="button"
              onClick={() => void runLocalSync()}
              className="rounded-xl bg-exist-accent px-4 py-2 text-xs font-semibold text-white"
            >
              {t('studio.livePreview.startButton')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
