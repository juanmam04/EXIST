import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { bundleCloudPreview } from '../../services/preview/cloudPreviewService'
import type { PreviewBundleFiles } from '../../services/preview/previewBundle'

interface StudioBrowserPreviewProps {
  files: PreviewBundleFiles
  bundleKey: string
  title: string
  onPreviewError?: (error: { message: string; stack?: string; failingUrl?: string; failingFile?: string }) => void
  onPreviewOk?: () => void
}

export function StudioBrowserPreview({ files, bundleKey, title, onPreviewError, onPreviewOk }: StudioBrowserPreviewProps) {
  const { t } = useTranslation()
  const [srcDoc, setSrcDoc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const filesRef = useRef(files)
  filesRef.current = files
  const onPreviewErrorRef = useRef(onPreviewError)
  onPreviewErrorRef.current = onPreviewError
  const onPreviewOkRef = useRef(onPreviewOk)
  onPreviewOkRef.current = onPreviewOk

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setSrcDoc(null)

    void bundleCloudPreview(filesRef.current, title)
      .then((result) => {
        if (cancelled) return
        if (!result.ok || !result.html) {
          const errText = result.error ?? t('studio.livePreview.cloudBundleFailed')
          setError(errText)
          onPreviewErrorRef.current?.({ message: errText })
          setLoading(false)
          return
        }
        setSrcDoc(result.html)
        onPreviewOkRef.current?.()
        setLoading(false)
      })
      .catch((e: unknown) => {
        if (cancelled) return
        const message = e instanceof Error ? e.message : t('studio.livePreview.cloudBundleFailed')
        setError(message)
        onPreviewErrorRef.current?.({ message, stack: e instanceof Error ? e.stack : undefined })
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
    // bundleKey is the sole cache-bust key — do not depend on `files` object identity (changes every parent render).
  }, [bundleKey, title, t])

  if (loading) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-zinc-400">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-600 border-t-exist-accent" />
        {t('studio.livePreview.cloudCompiling')}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-red-300">{t('studio.livePreview.cloudBundleFailed')}</p>
        <pre className="max-h-32 w-full max-w-lg overflow-auto rounded-lg bg-black/50 p-3 text-left text-[10px] leading-relaxed text-zinc-400">
          {error}
        </pre>
      </div>
    )
  }

  return (
    <iframe
      title={title}
      srcDoc={srcDoc ?? undefined}
      className="h-full w-full border-0 bg-[#0a0a0a]"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
    />
  )
}
